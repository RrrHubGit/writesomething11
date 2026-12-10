export type QuizAttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'TIMED_OUT' | 'EVALUATED';

export interface QuestionOptionRequest {
  optionText: string;
  correct: boolean;
}

export interface QuestionOptionResponse {
  id: number;
  optionText: string;
  correct?: boolean;
}

export interface QuestionRequest {
  quizId: number;
  questionText: string;
  marks: number;
  questionOrder: number;
  options: QuestionOptionRequest[];
}

export interface QuestionResponse {
  id: number;
  quizId: number;
  questionText: string;
  marks: number;
  questionOrder: number;
  options: QuestionOptionResponse[];
  createdAt: string;
}

export interface QuizRequest {
  title: string;
  description?: string;
  lessonId: number;
  timeLimitMinutes: number;
  passingScore: number;
  maxAttempts: number;
  published: boolean;
}

export interface QuizResponse {
  id: number;
  lessonId: number;
  title: string;
  description?: string;
  timeLimitMinutes: number;
  passingScore: number;
  maxAttempts: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAttemptResponse {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  attemptNumber: number;
  status: QuizAttemptStatus;
  startedAt: string;
  deadline: string;
}

export interface QuizAnswerRequest {
  questionId: number;
  selectedOptionId: number;
}

export interface QuizResultResponse {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  attemptNumber: number;
  totalMarks: number;
  obtainedMarks: number;
  scorePercentage: number;
  passingScore: number;
  passed: boolean;
  submittedAt: string;
}

export interface QuizAttemptHistoryResponse {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  attemptNumber: number;
  status: QuizAttemptStatus;
  totalMarks: number;
  obtainedMarks: number;
  scorePercentage: number;
  passed: boolean;
  startedAt: string;
  submittedAt: string;
}

export interface QuizAnalyticsResponse {
  quizId: number;
  quizTitle: string;
  totalAttempts: number;
  evaluatedAttempts: number;
  inProgressAttempts: number;
  timedOutAttempts: number;
  passedAttempts: number;
  failedAttempts: number;
  averageScorePercentage: number;
  passRate: number;
}