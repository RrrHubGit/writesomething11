import { httpClient } from '@/lib/httpClient';
import {
  HandwritingAttemptRequest,
  HandwritingAttemptResponse,
  HandwritingPendingSubmissionResponse,
} from '@/types/handwriting';

export const attemptService = {
  async createAttempt(
    exerciseId: number,
    payload: HandwritingAttemptRequest = {}
  ): Promise<HandwritingAttemptResponse> {
    const { data } = await httpClient.post<HandwritingAttemptResponse>(
      `/api/handwriting/attempts/exercise/${exerciseId}`,
      payload
    );
    return data;
  },

  async getMyAttemptsByExercise(exerciseId: number): Promise<HandwritingAttemptResponse[]> {
    const { data } = await httpClient.get<HandwritingAttemptResponse[]>(
      `/api/handwriting/attempts/exercise/${exerciseId}`
    );
    return data;
  },

  async getMyAttemptById(attemptId: number): Promise<HandwritingAttemptResponse> {
    const { data } = await httpClient.get<HandwritingAttemptResponse>(
      `/api/handwriting/attempts/${attemptId}`
    );
    return data;
  },

  async getPendingSubmissions(): Promise<HandwritingPendingSubmissionResponse[]> {
    const { data } = await httpClient.get<HandwritingPendingSubmissionResponse[]>(
      '/api/handwriting/attempts/review/pending'
    );
    return data;
  },

  async submitAttempt(attemptId: number): Promise<HandwritingAttemptResponse> {
    const { data } = await httpClient.post<HandwritingAttemptResponse>(
      `/api/handwriting/attempts/${attemptId}/submit`
    );
    return data;
  },

  async startReview(attemptId: number): Promise<HandwritingAttemptResponse> {
    const { data } = await httpClient.post<HandwritingAttemptResponse>(
      `/api/handwriting/attempts/${attemptId}/review/start`
    );
    return data;
  },
};