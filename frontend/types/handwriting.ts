export type HandwritingExerciseType =
  | 'ALPHABET'
  | 'WORD_WRITING'
  | 'SENTENCE_WRITING'
  | 'PARAGRAPH_WRITING'
  | 'CURSIVE_WRITING'
  | 'SPACING_AND_ALIGNMENT'
  | 'SPEED_AND_CONSISTENCY'
  | 'FREE_WRITING';

export type HandwritingDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type HandwritingAttemptStatus =
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'REVIEWED';

export interface HandwritingExerciseRequest {
  title: string;
  description?: string;
  exerciseType: HandwritingExerciseType;
  difficulty: HandwritingDifficulty;
  instructions: string;
  referenceFileUrl?: string;
  maximumAttempts: number;
}

export interface HandwritingExerciseResponse {
  id: number;
  title: string;
  description?: string | null;
  exerciseType: HandwritingExerciseType;
  difficulty: HandwritingDifficulty;
  instructions: string;
  referenceFileUrl?: string | null;
  maximumAttempts: number;
  active: boolean;
  lessonId: number;
  lessonTitle: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface HandwritingAttemptRequest {
  studentRemarks?: string;
}

export interface HandwritingAttemptResponse {
  id: number;
  exerciseId: number;
  exerciseTitle: string;
  attemptNumber: number;
  status: HandwritingAttemptStatus;
  studentRemarks?: string | null;
  submittedAt?: string | null;
  feedbackAvailable: boolean;
}

export interface HandwritingSubmissionFileResponse {
  id: number;
  attemptId: number;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  uploadedAt: string;
}

export interface HandwritingPendingSubmissionResponse {
  attemptId: number;
  studentId: number;
  studentName: string;
  exerciseId: number;
  exerciseTitle: string;
  attemptNumber: number;
  status: HandwritingAttemptStatus;
  studentRemarks?: string | null;
  submittedAt?: string | null;
  files: HandwritingSubmissionFileResponse[];
}

export interface HandwritingFeedbackRequest {
  score: number;
  feedbackText: string;
}

export interface HandwritingFeedbackResponse {
  id: number;
  attemptId: number;
  studentName: string;
  reviewerName: string;
  score: number;
  feedbackText: string;
  reviewedAt: string;
}

export const EXERCISE_TYPES: { value: HandwritingExerciseType; label: string }[] = [
  { value: 'ALPHABET', label: 'Alphabet Formation' },
  { value: 'WORD_WRITING', label: 'Word Writing' },
  { value: 'SENTENCE_WRITING', label: 'Sentence Writing' },
  { value: 'PARAGRAPH_WRITING', label: 'Paragraph Writing' },
  { value: 'CURSIVE_WRITING', label: 'Cursive Writing' },
  { value: 'SPACING_AND_ALIGNMENT', label: 'Spacing & Alignment' },
  { value: 'SPEED_AND_CONSISTENCY', label: 'Speed & Consistency' },
  { value: 'FREE_WRITING', label: 'Free Writing' },
];

export const DIFFICULTY_LEVELS: { value: HandwritingDifficulty; label: string }[] = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
];

export const ALLOWED_HANDWRITING_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export const ALLOWED_HANDWRITING_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
export const MAX_FILES_PER_ATTEMPT = 5;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB