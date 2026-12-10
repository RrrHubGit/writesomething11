import { httpClient } from '@/lib/httpClient';
import {
  HandwritingFeedbackRequest,
  HandwritingFeedbackResponse,
} from '@/types/handwriting';

export const feedbackService = {
  async submitFeedback(
    attemptId: number,
    payload: HandwritingFeedbackRequest
  ): Promise<HandwritingFeedbackResponse> {
    const { data } = await httpClient.post<HandwritingFeedbackResponse>(
      `/api/handwriting/feedback/attempt/${attemptId}`,
      payload
    );
    return data;
  },

  async getMyFeedback(attemptId: number): Promise<HandwritingFeedbackResponse> {
    const { data } = await httpClient.get<HandwritingFeedbackResponse>(
      `/api/handwriting/feedback/attempt/${attemptId}`
    );
    return data;
  },

  async getReviewedFeedback(feedbackId: number): Promise<HandwritingFeedbackResponse> {
    const { data } = await httpClient.get<HandwritingFeedbackResponse>(
      `/api/handwriting/feedback/${feedbackId}`
    );
    return data;
  },
};