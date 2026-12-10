import { httpClient } from '@/lib/httpClient';
import { CourseResponse } from '@/types/course';
import { LessonResponse } from '@/types/lesson';
import {
  HandwritingAttemptResponse,
  HandwritingExerciseResponse,
} from '@/types/handwriting';
import { exerciseService } from './exerciseService';
import { attemptService } from './attemptService';

export interface LessonCourseOption {
  courseId: number;
  courseTitle: string;
  lessonId: number;
  lessonTitle: string;
  lessonOrder: number;
}

export interface StudentAttemptRecord extends HandwritingAttemptResponse {
  fileCount: number;
}

export const discoveryService = {
  async getAccessibleCourses(preferAdminList: boolean): Promise<CourseResponse[]> {
    let canUseAdminEndpoint = preferAdminList;
    if (canUseAdminEndpoint && typeof window !== 'undefined') {
      try {
        const rawUser = localStorage.getItem('proscore_user');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          if (parsed?.role !== 'ADMIN') {
            canUseAdminEndpoint = false;
          }
        }
      } catch {
        // Fall through cleanly
      }
    }

    if (canUseAdminEndpoint) {
      try {
        const { data } = await httpClient.get<CourseResponse[]>('/api/courses/admin/all');
        return data || [];
      } catch (err: unknown) {
        const status = (err as { status?: number })?.status;
        if (status === 401 || status === 403) {
          const { data } = await httpClient.get<CourseResponse[]>('/api/courses');
          return data || [];
        }
        throw err;
      }
    }

    const { data } = await httpClient.get<CourseResponse[]>('/api/courses');
    return data || [];
  },

  async getLessonsForCourse(courseId: number): Promise<LessonResponse[]> {
    const { data } = await httpClient.get<LessonResponse[]>(`/api/courses/${courseId}/lessons`);
    return data || [];
  },

  async getAccessibleLessons(includeUnpublishedCourses: boolean): Promise<LessonCourseOption[]> {
    const courses = await this.getAccessibleCourses(includeUnpublishedCourses);
    const lessonResults = await Promise.allSettled(
      courses.map(async (course) => {
        const lessons = await this.getLessonsForCourse(course.id);
        return lessons
          .sort((a, b) => a.lessonOrder - b.lessonOrder)
          .map((lesson) => ({
            courseId: course.id,
            courseTitle: course.title,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            lessonOrder: lesson.lessonOrder,
          }));
      })
    );

    const options: LessonCourseOption[] = [];
    for (const res of lessonResults) {
      if (res.status === 'fulfilled') {
        options.push(...res.value);
      }
    }
    return options;
  },

  async discoverExercises(isManageMode: boolean): Promise<{
    lessons: LessonCourseOption[];
    exercises: HandwritingExerciseResponse[];
  }> {
    const lessons = await this.getAccessibleLessons(isManageMode);
    const exerciseResults = await Promise.allSettled(
      lessons.map((l) =>
        isManageMode
          ? exerciseService.getAllExercisesByLessonManage(l.lessonId)
          : exerciseService.getActiveExercisesByLesson(l.lessonId)
      )
    );

    const byId = new Map<number, HandwritingExerciseResponse>();
    for (const res of exerciseResults) {
      if (res.status === 'fulfilled') {
        for (const ex of res.value) {
          byId.set(ex.id, ex);
        }
      }
    }

    const exercises = Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return { lessons, exercises };
  },

  async discoverAllStudentAttempts(): Promise<HandwritingAttemptResponse[]> {
    const { exercises } = await this.discoverExercises(false);
    const attemptResults = await Promise.allSettled(
      exercises.map((ex) => attemptService.getMyAttemptsByExercise(ex.id))
    );

    const allAttempts: HandwritingAttemptResponse[] = [];
    for (const res of attemptResults) {
      if (res.status === 'fulfilled') {
        allAttempts.push(...res.value);
      }
    }

    return allAttempts.sort((a, b) => b.id - a.id);
  },
};