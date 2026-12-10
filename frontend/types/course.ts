export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface CourseRequest {
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  price: number;
  published: boolean;
}

export interface CourseResponse {
  id: number;
  title: string;
  description: string;
  category: string;
  level: CourseLevel;
  price: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SpringPage<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}