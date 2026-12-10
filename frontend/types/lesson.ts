export interface LessonRequest {
  title: string;
  content?: string;
  videoUrl?: string;
  lessonOrder: number;
  freePreview: boolean;
}

export interface LessonResponse {
  id: number;
  courseId: number;
  title: string;
  content?: string;
  videoUrl?: string;
  lessonOrder: number;
  freePreview: boolean;
  createdAt: string;
}