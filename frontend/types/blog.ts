export type BlogStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export type BlogModerationAction = 'APPROVED' | 'REJECTED';

export interface BlogResponse {
  id: number;
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  coverImageUrl?: string | null;
  authorId: number;
  authorName: string;
  categoryId?: number | null;
  categoryName?: string | null;
  tags: string[];
  status: BlogStatus;
  rejectionReason?: string | null;
  reviewedByName?: string | null;
  hasPendingRevision: boolean;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  readTimeMinutes: number;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  publishedAt?: string | null;
}

export interface BlogRequest {
  title: string;
  content: string;
  excerpt?: string;
  coverImageUrl?: string;
  categoryId?: number;
  tagIds?: number[];
}

export interface BlogCategoryResponse {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  active: boolean;
  createdAt: string;
}

export interface BlogCategoryRequest {
  name: string;
  description?: string;
}

export interface BlogTagResponse {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
}

export interface BlogTagRequest {
  name: string;
}

export interface BlogImageResponse {
  id: number;
  filename: string;
  imageUrl: string;
  contentType: string;
  fileSize: number;
  uploadedAt: string;
}

export interface BlogImageUploadResponse {
  message: string;
  imageId: number;
  filename: string;
  imageUrl: string;
  contentType: string;
  fileSize: number;
}

export interface BlogImageStorageSummaryResponse {
  totalImages: number;
  totalStorageBytes: number;
  maximumImages: number;
  remainingImages: number;
  maximumImageSizeBytes: number;
}

export interface BlogRevisionResponse {
  id: number;
  blogId: number;
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  coverImageUrl?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  tags: string[];
  status: BlogStatus;
  rejectionReason?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  reviewedById?: number | null;
  reviewedByName?: string | null;
}

export interface BlogModerationAuditResponse {
  id: number;
  blogId: number;
  blogTitle: string;
  revisionId?: number | null;
  adminId: number;
  adminName: string;
  adminEmail: string;
  action: BlogModerationAction;
  reason?: string | null;
  createdAt: string;
}

export interface BlogModerationStatsResponse {
  pendingBlogs: number;
  pendingRevisions: number;
  approvedBlogs: number;
  rejectedBlogs: number;
  publishedBlogs: number;
}

export interface BlogEngagementSummaryResponse {
  blogId: number;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  likedByCurrentUser: boolean;
  bookmarkedByCurrentUser: boolean;
}

export interface BlogCommentResponse {
  id: number;
  blogId: number;
  authorId: number;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: string;
}

export interface BlogLikerResponse {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  likedAt: string;
}
