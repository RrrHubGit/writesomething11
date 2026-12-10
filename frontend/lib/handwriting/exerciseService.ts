import { httpClient } from '@/lib/httpClient';
import {
  HandwritingExerciseRequest,
  HandwritingExerciseResponse,
} from '@/types/handwriting';

export const exerciseService = {
  async createExercise(
    lessonId: number,
    payload: HandwritingExerciseRequest
  ): Promise<HandwritingExerciseResponse> {
    const { data } = await httpClient.post<HandwritingExerciseResponse>(
      `/api/handwriting/exercises/lesson/${lessonId}`,
      payload
    );
    return data;
  },

  async updateExercise(
    exerciseId: number,
    payload: HandwritingExerciseRequest
  ): Promise<HandwritingExerciseResponse> {
    const { data } = await httpClient.put<HandwritingExerciseResponse>(
      `/api/handwriting/exercises/${exerciseId}`,
      payload
    );
    return data;
  },

  async getActiveExercisesByLesson(lessonId: number): Promise<HandwritingExerciseResponse[]> {
    const { data } = await httpClient.get<HandwritingExerciseResponse[]>(
      `/api/handwriting/exercises/lesson/${lessonId}`
    );
    return data;
  },

  async getExerciseById(exerciseId: number): Promise<HandwritingExerciseResponse> {
    const { data } = await httpClient.get<HandwritingExerciseResponse>(
      `/api/handwriting/exercises/${exerciseId}`
    );
    return data;
  },

  async getAllExercisesByLessonManage(lessonId: number): Promise<HandwritingExerciseResponse[]> {
    const { data } = await httpClient.get<HandwritingExerciseResponse[]>(
      `/api/handwriting/exercises/lesson/${lessonId}/manage`
    );
    return data;
  },

  async updateExerciseStatus(
    exerciseId: number,
    active: boolean
  ): Promise<HandwritingExerciseResponse> {
    const { data } = await httpClient.patch<HandwritingExerciseResponse>(
      `/api/handwriting/exercises/${exerciseId}/status`,
      null,
      { params: { active } }
    );
    return data;
  },
};