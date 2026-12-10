export interface LessonProgressResponse {
  lessonId: number;
  lessonTitle: string;
  lessonOrder: number;
  completed: boolean;
  completedAt?: string | null;
  lastAccessedAt?: string | null;
  timeSpentSeconds: number;
  notes?: string | null;
  courseId?: number | null;
  courseTitle?: string | null;
  freePreview: boolean;
}

export interface CourseProgressResponse {
  courseId: number;
  courseTitle: string;
  category?: string | null;
  level?: string | null;
  enrollmentStatus?: string | null;
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
  lastAccessedLessonId?: number | null;
  lastAccessedLessonTitle?: string | null;
  lastAccessedAt?: string | null;
  totalTimeSpentSeconds: number;
}

export interface LessonStudyUpdateRequest {
  addSeconds?: number;
  notes?: string;
}

export interface AdminStudentCourseProgressResponse {
  studentId: number;
  studentName: string;
  studentEmail: string;
  enrollmentStatus: string;
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
  totalTimeSpentSeconds: number;
  lastAccessedAt?: string | null;
}
