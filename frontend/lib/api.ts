import {
  clearStoredSession,
  getValidStoredToken,
} from '@/lib/authSession';
import {
  AccountApprovalStatus,
  AdminCreateRequest,
  AdminPendingUserResponse,
  AdminUserDetailResponse,
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  UpdateProfileRequest,
  UserResponse,
  UserRole,
} from '@/types/user';
import {
  CourseLevel,
  CourseRequest,
  CourseResponse,
  SpringPage,
} from '@/types/course';
import {
  LessonRequest,
  LessonResponse,
} from '@/types/lesson';
import {
  QuestionRequest,
  QuestionResponse,
  QuizAnalyticsResponse,
  QuizAnswerRequest,
  QuizAttemptHistoryResponse,
  QuizAttemptResponse,
  QuizRequest,
  QuizResponse,
  QuizResultResponse,
} from '@/types/quiz';

import {
  BlogCategoryRequest,
  BlogCategoryResponse,
  BlogCommentResponse,
  BlogEngagementSummaryResponse,
  BlogImageResponse,
  BlogImageStorageSummaryResponse,
  BlogImageUploadResponse,
  BlogLikerResponse,
  BlogModerationAuditResponse,
  BlogModerationStatsResponse,
  BlogRequest,
  BlogResponse,
  BlogRevisionResponse,
  BlogTagRequest,
  BlogTagResponse,
} from '@/types/blog';
import {
  ArticleAdminStatsResponse,
  ArticleAudience,
  ArticlePublicOverviewResponse,
  ArticleRequest,
  ArticleResponse,
  ArticleStatus,
  ArticleTopic,
} from '@/types/article';
import {
  EnrollmentResponse,
  EnrollmentSummaryResponse,
} from '@/types/enrollment';
import {
  CourseEnrollmentAnalyticsResponse,
  DashboardSummaryResponse,
  RevenueAnalyticsResponse,
  StudentAnalyticsResponse,
} from '@/types/analytics';
import {
  AdminStudentCourseProgressResponse,
  CourseProgressResponse,
  LessonProgressResponse,
  LessonStudyUpdateRequest,
} from '@/types/progress';
import {
  AdminRecordPaymentRequest,
  PaymentConfirmRequest,
  PaymentInitiateRequest,
  PaymentResponse,
  PaymentStatus,
} from '@/types/payment';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080')
  .trim()
  .replace(/\/+$/, '');

export class ApiHttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

class ApiService {
  private getAuthHeader(): Record<string, string> {
    const token = getValidStoredToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit & { skipAuth?: boolean } = {}
  ): Promise<T> {
    const { skipAuth = false, ...fetchOptions } = options;
    const url = `${API_BASE_URL}${endpoint}`;
    const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
    const authHeader = skipAuth ? {} : this.getAuthHeader();
    const headers: Record<string, string> = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...authHeader,
      ...((fetchOptions.headers as Record<string, string>) || {}),
    };

    const response = await fetch(url, {
      ...fetchOptions,
      headers,
    });

    if (!response.ok) {
      let errorMessage = 'An error occurred';
      try {
        const text = await response.text();
        try {
          const json = JSON.parse(text);
          if (json.details && typeof json.details === 'object') {
            const detailMessages = Object.values(json.details).filter(
              (v): v is string => typeof v === 'string' && v.trim().length > 0
            );
            errorMessage =
              detailMessages.length > 0
                ? detailMessages.join(' ')
                : json.message || text;
          } else {
            errorMessage = json.message || text;
          }
        } catch {
          errorMessage = text || response.statusText;
        }
      } catch {
        errorMessage = response.statusText;
      }

      if (response.status === 401 && !skipAuth && Boolean(authHeader.Authorization)) {
        clearStoredSession(true);
      }

      throw new ApiHttpError(
        errorMessage || `Request failed with status ${response.status}`,
        response.status
      );
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return (await response.json()) as T;
    }
    return (await response.text()) as unknown as T;
  }

  // ================= AUTH & USER =================
  async register(data: RegisterRequest, photo?: File | null): Promise<UserResponse> {
    const formData = new FormData();
    formData.append(
      'request',
      new Blob([JSON.stringify(data)], { type: 'application/json' })
    );
    if (photo) {
      formData.append('photo', photo);
    }

    return this.request<UserResponse>('/api/users/register', {
      method: 'POST',
      body: formData,
      skipAuth: true,
    });
  }

  async login(data: LoginRequest): Promise<LoginResponse> {
    return this.request<LoginResponse>('/api/users/login', {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuth: true,
    });
  }

  async logout(): Promise<string> {
    return this.request<string>('/api/users/logout', {
      method: 'POST',
    });
  }

  async getCurrentUser(): Promise<UserResponse> {
    return this.request<UserResponse>('/api/users/me', { method: 'GET' });
  }

  async updateProfile(data: UpdateProfileRequest): Promise<UserResponse> {
    return this.request<UserResponse>('/api/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async changePassword(data: ChangePasswordRequest): Promise<string> {
    return this.request<string>('/api/users/change-password', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // ================= ADMIN USER DIRECTORY & APPROVALS =================
  async getAllUserDetails(
    role?: UserRole,
    approvalStatus?: AccountApprovalStatus
  ): Promise<AdminUserDetailResponse[]> {
    const params = new URLSearchParams();
    if (role) params.set('role', role);
    if (approvalStatus) params.set('approvalStatus', approvalStatus);
    const qs = params.toString();
    return this.request<AdminUserDetailResponse[]>(
      `/api/admin/users${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
  }

  async getUserDetailById(userId: number): Promise<AdminUserDetailResponse> {
    return this.request<AdminUserDetailResponse>(`/api/admin/users/${userId}`, {
      method: 'GET',
    });
  }

  async getPendingUsers(): Promise<AdminPendingUserResponse[]> {
    return this.request<AdminPendingUserResponse[]>('/api/admin/users/pending', {
      method: 'GET',
    });
  }

  async getPendingUsersByRole(role: UserRole): Promise<AdminPendingUserResponse[]> {
    return this.request<AdminPendingUserResponse[]>(
      `/api/admin/users/pending/role/${encodeURIComponent(role)}`,
      { method: 'GET' }
    );
  }

  async getPendingUserCount(): Promise<{ pendingCount: number }> {
    return this.request<{ pendingCount: number }>('/api/admin/users/pending/count', {
      method: 'GET',
    });
  }

  async approvePendingUser(userId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/admin/users/${userId}/approve`, {
      method: 'PATCH',
    });
  }

  async rejectPendingUser(userId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/admin/users/${userId}/reject`, {
      method: 'PATCH',
    });
  }

  async deactivateUser(userId: number): Promise<AdminUserDetailResponse> {
    return this.request<AdminUserDetailResponse>(`/api/admin/users/${userId}/deactivate`, {
      method: 'PATCH',
    });
  }

  async activateUser(userId: number): Promise<AdminUserDetailResponse> {
    return this.request<AdminUserDetailResponse>(`/api/admin/users/${userId}/activate`, {
      method: 'PATCH',
    });
  }

  async removeUser(userId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    });
  }

  async createAdminAccount(data: AdminCreateRequest): Promise<UserResponse> {
    return this.request<UserResponse>('/api/admin/users/create-admin', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async fetchPendingUserPhotoBlobUrl(userId: number): Promise<string | null> {
    const authHeader = this.getAuthHeader();
    const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/photo`, {
      method: 'GET',
      headers: {
        ...authHeader,
      },
    });
    if (response.status === 401 && Boolean(authHeader.Authorization)) {
      clearStoredSession(true);
    }
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  // ================= COURSES =================
  async getPublishedCourses(): Promise<CourseResponse[]> {
    return this.request<CourseResponse[]>('/api/courses', { method: 'GET' });
  }

  async getCourseById(id: number): Promise<CourseResponse> {
    return this.request<CourseResponse>(`/api/courses/${id}`, { method: 'GET' });
  }

  async searchCourses(title: string): Promise<CourseResponse[]> {
    return this.request<CourseResponse[]>(`/api/courses/search?title=${encodeURIComponent(title)}`, {
      method: 'GET',
    });
  }

  async getCoursesByCategory(category: string): Promise<CourseResponse[]> {
    return this.request<CourseResponse[]>(`/api/courses/category/${encodeURIComponent(category)}`, {
      method: 'GET',
    });
  }

  async getCoursesByLevel(level: CourseLevel): Promise<CourseResponse[]> {
    return this.request<CourseResponse[]>(`/api/courses/level/${encodeURIComponent(level)}`, {
      method: 'GET',
    });
  }

  async getCoursesPaginated(page: number = 0, size: number = 10): Promise<SpringPage<CourseResponse>> {
    return this.request<SpringPage<CourseResponse>>(`/api/courses/page?page=${page}&size=${size}`, {
      method: 'GET',
    });
  }

  async getCoursesByCategoryPaginated(
    category: string,
    page: number = 0,
    size: number = 10
  ): Promise<SpringPage<CourseResponse>> {
    return this.request<SpringPage<CourseResponse>>(
      `/api/courses/page/category/${encodeURIComponent(category)}?page=${page}&size=${size}`,
      { method: 'GET' }
    );
  }

  async getAllCoursesAdmin(): Promise<CourseResponse[]> {
    return this.request<CourseResponse[]>('/api/courses/admin/all', { method: 'GET' });
  }

  async createCourse(data: CourseRequest): Promise<CourseResponse> {
    return this.request<CourseResponse>('/api/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCourse(id: number, data: CourseRequest): Promise<CourseResponse> {
    return this.request<CourseResponse>(`/api/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCourse(id: number): Promise<string> {
    return this.request<string>(`/api/courses/${id}`, { method: 'DELETE' });
  }

  async updateCourseStatus(id: number, published: boolean): Promise<CourseResponse> {
    return this.request<CourseResponse>(`/api/courses/${id}/publish?published=${published}`, {
      method: 'PATCH',
    });
  }

  // ================= LESSONS =================
  async getLessonsByCourse(courseId: number): Promise<LessonResponse[]> {
    return this.request<LessonResponse[]>(`/api/courses/${courseId}/lessons`, { method: 'GET' });
  }

  async getLessonById(courseId: number, lessonId: number): Promise<LessonResponse> {
    return this.request<LessonResponse>(`/api/courses/${courseId}/lessons/${lessonId}`, { method: 'GET' });
  }

  async createLesson(courseId: number, data: LessonRequest): Promise<LessonResponse> {
    return this.request<LessonResponse>(`/api/courses/${courseId}/lessons`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateLesson(courseId: number, lessonId: number, data: LessonRequest): Promise<LessonResponse> {
    return this.request<LessonResponse>(`/api/courses/${courseId}/lessons/${lessonId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteLesson(courseId: number, lessonId: number): Promise<string> {
    return this.request<string>(`/api/courses/${courseId}/lessons/${lessonId}`, { method: 'DELETE' });
  }

  // ================= QUIZZES & ASSESSMENTS =================
  async getPublishedQuizzesByLesson(lessonId: number): Promise<QuizResponse[]> {
    return this.request<QuizResponse[]>(`/api/lessons/${lessonId}/quizzes`, { method: 'GET' });
  }

  async getPublishedQuizById(quizId: number): Promise<QuizResponse> {
    return this.request<QuizResponse>(`/api/quizzes/${quizId}`, { method: 'GET' });
  }

  async getAllQuizzesAdmin(): Promise<QuizResponse[]> {
    return this.request<QuizResponse[]>('/api/admin/quizzes', { method: 'GET' });
  }

  async getAdminQuizzesByLesson(lessonId: number): Promise<QuizResponse[]> {
    return this.request<QuizResponse[]>(`/api/admin/lessons/${lessonId}/quizzes`, { method: 'GET' });
  }

  async getQuizById(quizId: number): Promise<QuizResponse> {
    return this.request<QuizResponse>(`/api/admin/quizzes/${quizId}`, { method: 'GET' });
  }

  async createQuizAdmin(data: QuizRequest): Promise<QuizResponse> {
    return this.request<QuizResponse>('/api/admin/quizzes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateQuizAdmin(quizId: number, data: QuizRequest): Promise<QuizResponse> {
    return this.request<QuizResponse>(`/api/admin/quizzes/${quizId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async publishQuizAdmin(quizId: number, published: boolean): Promise<QuizResponse> {
    return this.request<QuizResponse>(`/api/admin/quizzes/${quizId}/publish?published=${published}`, {
      method: 'PATCH',
    });
  }

  async deleteQuizAdmin(quizId: number): Promise<void> {
    return this.request<void>(`/api/admin/quizzes/${quizId}`, {
      method: 'DELETE',
    });
  }

  async getQuestionsByQuizAdmin(quizId: number): Promise<QuestionResponse[]> {
    return this.request<QuestionResponse[]>(`/api/admin/quizzes/${quizId}/questions`, {
      method: 'GET',
    });
  }

  async createQuestionAdmin(data: QuestionRequest): Promise<QuestionResponse> {
    return this.request<QuestionResponse>('/api/admin/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateQuestionAdmin(questionId: number, data: QuestionRequest): Promise<QuestionResponse> {
    return this.request<QuestionResponse>(`/api/admin/questions/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteQuestionAdmin(questionId: number): Promise<void> {
    return this.request<void>(`/api/admin/questions/${questionId}`, {
      method: 'DELETE',
    });
  }

  async getQuestionsByQuiz(quizId: number): Promise<QuestionResponse[]> {
    return this.request<QuestionResponse[]>(`/api/quizzes/${quizId}/questions`, { method: 'GET' });
  }

  async startAttempt(quizId: number): Promise<QuizAttemptResponse> {
    return this.request<QuizAttemptResponse>(`/api/quizzes/${quizId}/attempts`, { method: 'POST' });
  }

  async saveAnswer(attemptId: number, data: QuizAnswerRequest): Promise<void> {
    return this.request<void>(`/api/quizzes/attempts/${attemptId}/answers`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async submitAttempt(attemptId: number): Promise<QuizResultResponse> {
    return this.request<QuizResultResponse>(`/api/quizzes/attempts/${attemptId}/submit`, {
      method: 'POST',
    });
  }

  async getAttemptHistory(quizId: number): Promise<QuizAttemptHistoryResponse[]> {
    return this.request<QuizAttemptHistoryResponse[]>(`/api/quizzes/${quizId}/attempts/history`, {
      method: 'GET',
    });
  }

  async getAttemptResult(attemptId: number): Promise<QuizResultResponse> {
    return this.request<QuizResultResponse>(`/api/quizzes/attempts/${attemptId}/result`, {
      method: 'GET',
    });
  }

  async getQuizAnalytics(quizId: number): Promise<QuizAnalyticsResponse> {
    return this.request<QuizAnalyticsResponse>(`/api/admin/analytics/quizzes/${quizId}`, {
      method: 'GET',
    });
  }

  // ================= ENROLLMENTS & ADMIN ANALYTICS =================
  async enrollInCourse(courseId: number): Promise<EnrollmentResponse> {
    return this.request<EnrollmentResponse>(`/api/enrollments/courses/${courseId}`, {
      method: 'POST',
    });
  }

  async getMyEnrollments(): Promise<EnrollmentResponse[]> {
    return this.request<EnrollmentResponse[]>('/api/enrollments/my', {
      method: 'GET',
    });
  }

  async cancelEnrollment(enrollmentId: number): Promise<EnrollmentResponse> {
    return this.request<EnrollmentResponse>(`/api/enrollments/${enrollmentId}/cancel`, {
      method: 'PUT',
    });
  }

  async getEnrollmentSummary(): Promise<EnrollmentSummaryResponse> {
    return this.request<EnrollmentSummaryResponse>('/api/enrollments/admin/summary', {
      method: 'GET',
    });
  }

  async getAllEnrollmentsAdmin(): Promise<EnrollmentResponse[]> {
    return this.request<EnrollmentResponse[]>('/api/enrollments/admin/all', {
      method: 'GET',
    });
  }

  async getEnrollmentsByCourseAdmin(courseId: number): Promise<EnrollmentResponse[]> {
    return this.request<EnrollmentResponse[]>(
      `/api/enrollments/admin/course/${courseId}`,
      { method: 'GET' }
    );
  }

  async updateEnrollmentStatusAdmin(
    enrollmentId: number,
    status: EnrollmentResponse['status']
  ): Promise<EnrollmentResponse> {
    return this.request<EnrollmentResponse>(
      `/api/enrollments/admin/${enrollmentId}/status?status=${encodeURIComponent(status)}`,
      { method: 'PATCH' }
    );
  }

  async assignEnrollmentAdmin(
    studentId: number,
    courseId: number,
    status?: EnrollmentResponse['status']
  ): Promise<EnrollmentResponse> {
    const params = new URLSearchParams({
      studentId: String(studentId),
      courseId: String(courseId),
    });
    if (status) {
      params.set('status', status);
    }
    return this.request<EnrollmentResponse>(
      `/api/enrollments/admin/assign?${params.toString()}`,
      { method: 'POST' }
    );
  }

  async getAdminDashboardSummary(): Promise<DashboardSummaryResponse> {
    return this.request<DashboardSummaryResponse>('/api/admin/analytics/dashboard', {
      method: 'GET',
    });
  }

  async getAdminCourseAnalytics(): Promise<CourseEnrollmentAnalyticsResponse[]> {
    return this.request<CourseEnrollmentAnalyticsResponse[]>('/api/admin/analytics/courses', {
      method: 'GET',
    });
  }

  async getAdminStudentAnalytics(): Promise<StudentAnalyticsResponse[]> {
    return this.request<StudentAnalyticsResponse[]>('/api/admin/analytics/students', {
      method: 'GET',
    });
  }

  async getAllQuizAnalytics(): Promise<QuizAnalyticsResponse[]> {
    return this.request<QuizAnalyticsResponse[]>('/api/admin/analytics/quizzes', {
      method: 'GET',
    });
  }

  async getAdminRevenueAnalytics(): Promise<RevenueAnalyticsResponse> {
    return this.request<RevenueAnalyticsResponse>('/api/admin/analytics/revenue', {
      method: 'GET',
    });
  }

  // ================= PROGRESS TRACKING =================
  async markLessonCompleted(lessonId: number): Promise<LessonProgressResponse> {
    return this.request<LessonProgressResponse>(`/api/progress/lessons/${lessonId}/complete`, {
      method: 'POST',
    });
  }

  async unmarkLessonCompleted(lessonId: number): Promise<LessonProgressResponse> {
    return this.request<LessonProgressResponse>(`/api/progress/lessons/${lessonId}/complete`, {
      method: 'DELETE',
    });
  }

  async recordLessonAccess(lessonId: number): Promise<LessonProgressResponse> {
    return this.request<LessonProgressResponse>(`/api/progress/lessons/${lessonId}/access`, {
      method: 'POST',
    });
  }

  async updateLessonStudyState(
    lessonId: number,
    data: LessonStudyUpdateRequest
  ): Promise<LessonProgressResponse> {
    return this.request<LessonProgressResponse>(`/api/progress/lessons/${lessonId}/study`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async getCourseProgress(courseId: number): Promise<LessonProgressResponse[]> {
    return this.request<LessonProgressResponse[]>(`/api/progress/courses/${courseId}`, {
      method: 'GET',
    });
  }

  async getCourseProgressSummary(courseId: number): Promise<CourseProgressResponse> {
    return this.request<CourseProgressResponse>(`/api/progress/courses/${courseId}/summary`, {
      method: 'GET',
    });
  }

  async getCourseProgressPercentage(
    courseId: number
  ): Promise<{ courseId: number; progressPercentage: number }> {
    return this.request<{ courseId: number; progressPercentage: number }>(
      `/api/progress/courses/${courseId}/percentage`,
      { method: 'GET' }
    );
  }

  async getMyProgressOverview(): Promise<CourseProgressResponse[]> {
    return this.request<CourseProgressResponse[]>('/api/progress/my', {
      method: 'GET',
    });
  }

  async getMyRecentProgressActivity(): Promise<LessonProgressResponse[]> {
    return this.request<LessonProgressResponse[]>('/api/progress/my/recent', {
      method: 'GET',
    });
  }

  async getCourseProgressOverviewAdmin(
    courseId: number
  ): Promise<AdminStudentCourseProgressResponse[]> {
    return this.request<AdminStudentCourseProgressResponse[]>(
      `/api/progress/admin/courses/${courseId}`,
      { method: 'GET' }
    );
  }

  // ================= PAYMENTS & CHECKOUT =================
  async initiatePayment(data: PaymentInitiateRequest): Promise<PaymentResponse> {
    return this.request<PaymentResponse>('/api/payments/initiate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async confirmPayment(
    paymentId: number,
    data?: PaymentConfirmRequest
  ): Promise<PaymentResponse> {
    return this.request<PaymentResponse>(`/api/payments/${paymentId}/confirm`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
  }

  async retryPayment(
    paymentId: number,
    data?: PaymentConfirmRequest
  ): Promise<PaymentResponse> {
    return this.request<PaymentResponse>(`/api/payments/${paymentId}/retry`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
  }

  async getMyPayments(): Promise<PaymentResponse[]> {
    return this.request<PaymentResponse[]>('/api/payments/my', {
      method: 'GET',
    });
  }

  async getPaymentById(paymentId: number): Promise<PaymentResponse> {
    return this.request<PaymentResponse>(`/api/payments/${paymentId}`, {
      method: 'GET',
    });
  }

  async getAllPaymentsAdmin(status?: PaymentStatus): Promise<PaymentResponse[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return this.request<PaymentResponse[]>(`/api/payments/admin/all${qs}`, {
      method: 'GET',
    });
  }

  async getRevenueAnalytics(): Promise<RevenueAnalyticsResponse> {
    return this.request<RevenueAnalyticsResponse>('/api/payments/admin/revenue', {
      method: 'GET',
    });
  }

  async verifyPaymentAdmin(paymentId: number): Promise<PaymentResponse> {
    return this.request<PaymentResponse>(`/api/payments/admin/${paymentId}/verify`, {
      method: 'PATCH',
    });
  }

  async refundPaymentAdmin(
    paymentId: number,
    revokeEnrollment: boolean = false
  ): Promise<PaymentResponse> {
    return this.request<PaymentResponse>(
      `/api/payments/admin/${paymentId}/refund?revokeEnrollment=${revokeEnrollment}`,
      { method: 'PATCH' }
    );
  }

  async recordManualPaymentAdmin(
    data: AdminRecordPaymentRequest
  ): Promise<PaymentResponse> {
    return this.request<PaymentResponse>('/api/payments/admin/record', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ================= BLOGS & COMMUNITY EDITORIAL =================
  resolveAssetUrl(pathOrUrl?: string | null): string | null {
    if (!pathOrUrl) return null;
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      return pathOrUrl;
    }
    return `${API_BASE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
  }

  async getPublishedBlogsPaginated(
    page: number = 0,
    size: number = 9
  ): Promise<SpringPage<BlogResponse>> {
    return this.request<SpringPage<BlogResponse>>(
      `/api/blogs/public?page=${page}&size=${size}&sort=publishedAt,desc`,
      { method: 'GET', skipAuth: true }
    );
  }

  async searchPublishedBlogs(
    keyword: string,
    page: number = 0,
    size: number = 9
  ): Promise<SpringPage<BlogResponse>> {
    return this.request<SpringPage<BlogResponse>>(
      `/api/blogs/public/search?keyword=${encodeURIComponent(keyword)}&page=${page}&size=${size}`,
      { method: 'GET', skipAuth: true }
    );
  }

  async getPublishedBlogsByCategory(
    categoryId: number,
    page: number = 0,
    size: number = 9
  ): Promise<SpringPage<BlogResponse>> {
    return this.request<SpringPage<BlogResponse>>(
      `/api/blogs/public/category/${categoryId}?page=${page}&size=${size}`,
      { method: 'GET', skipAuth: true }
    );
  }

  async getPublishedBlogsByTag(
    tagId: number,
    page: number = 0,
    size: number = 9
  ): Promise<SpringPage<BlogResponse>> {
    return this.request<SpringPage<BlogResponse>>(
      `/api/blogs/public/tag/${tagId}?page=${page}&size=${size}`,
      { method: 'GET', skipAuth: true }
    );
  }

  async getPublishedBlogBySlug(slug: string): Promise<BlogResponse> {
    return this.request<BlogResponse>(
      `/api/blogs/public/slug/${encodeURIComponent(slug)}`,
      { method: 'GET', skipAuth: true }
    );
  }

  async getPublishedBlogById(blogId: number): Promise<BlogResponse> {
    return this.request<BlogResponse>(`/api/blogs/public/${blogId}`, {
      method: 'GET',
      skipAuth: true,
    });
  }

  async getPublishedBlogs(): Promise<BlogResponse[]> {
    const res = await this.getPublishedBlogsPaginated(0, 24);
    return res.content || [];
  }

  async getBlogById(id: number): Promise<BlogResponse> {
    if (typeof window !== 'undefined' && getValidStoredToken()) {
      return this.request<BlogResponse>(`/api/blogs/${id}`, { method: 'GET' });
    }
    return this.getPublishedBlogById(id);
  }

  async getMyBlogs(page: number = 0, size: number = 20): Promise<SpringPage<BlogResponse>> {
    return this.request<SpringPage<BlogResponse>>(
      `/api/blogs/mine?page=${page}&size=${size}&sort=updatedAt,desc`,
      { method: 'GET' }
    );
  }

  async createBlog(data: BlogRequest): Promise<BlogResponse> {
    return this.request<BlogResponse>('/api/blogs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBlog(blogId: number, data: BlogRequest): Promise<BlogResponse> {
    return this.request<BlogResponse>(`/api/blogs/${blogId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async submitBlog(blogId: number): Promise<BlogResponse> {
    return this.request<BlogResponse>(`/api/blogs/${blogId}/submit`, {
      method: 'POST',
    });
  }

  async deleteBlog(blogId: number): Promise<void> {
    return this.request<void>(`/api/blogs/${blogId}`, {
      method: 'DELETE',
    });
  }

  async getBlogRevisions(
    blogId: number,
    page: number = 0,
    size: number = 20
  ): Promise<SpringPage<BlogRevisionResponse>> {
    return this.request<SpringPage<BlogRevisionResponse>>(
      `/api/blogs/${blogId}/revisions?page=${page}&size=${size}`,
      { method: 'GET' }
    );
  }

  async getMyBlogAuditHistory(
    blogId: number,
    page: number = 0,
    size: number = 20
  ): Promise<SpringPage<BlogModerationAuditResponse>> {
    return this.request<SpringPage<BlogModerationAuditResponse>>(
      `/api/blogs/${blogId}/audit?page=${page}&size=${size}`,
      { method: 'GET' }
    );
  }

  // Blog Categories & Tags
  async getBlogCategories(): Promise<BlogCategoryResponse[]> {
    return this.request<BlogCategoryResponse[]>('/api/blog-categories', {
      method: 'GET',
      skipAuth: true,
    });
  }

  async createBlogCategory(data: BlogCategoryRequest): Promise<BlogCategoryResponse> {
    return this.request<BlogCategoryResponse>('/api/blog-categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deactivateBlogCategory(categoryId: number): Promise<void> {
    return this.request<void>(`/api/blog-categories/${categoryId}/deactivate`, {
      method: 'PATCH',
    });
  }

  async getBlogTags(): Promise<BlogTagResponse[]> {
    return this.request<BlogTagResponse[]>('/api/blog-tags', {
      method: 'GET',
      skipAuth: true,
    });
  }

  async createBlogTag(data: BlogTagRequest): Promise<BlogTagResponse> {
    return this.request<BlogTagResponse>('/api/blog-tags', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Blog Images Library
  async uploadBlogImage(file: File): Promise<BlogImageUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.request<BlogImageUploadResponse>('/api/blog-images/upload', {
      method: 'POST',
      body: formData,
    });
  }

  async getMyBlogImages(
    page: number = 0,
    size: number = 24
  ): Promise<SpringPage<BlogImageResponse>> {
    return this.request<SpringPage<BlogImageResponse>>(
      `/api/blog-images/my-images?page=${page}&size=${size}`,
      { method: 'GET' }
    );
  }

  async getBlogImageStorageSummary(): Promise<BlogImageStorageSummaryResponse> {
    return this.request<BlogImageStorageSummaryResponse>('/api/blog-images/storage-summary', {
      method: 'GET',
    });
  }

  async deleteBlogImage(imageId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/blog-images/${imageId}`, {
      method: 'DELETE',
    });
  }

  // Blog Engagement (Views, Likes, Bookmarks, Comments)
  async getBlogEngagement(blogId: number): Promise<BlogEngagementSummaryResponse> {
    return this.request<BlogEngagementSummaryResponse>(
      `/api/blogs/public/${blogId}/engagement`,
      { method: 'GET' }
    );
  }

  async recordBlogView(blogId: number): Promise<BlogEngagementSummaryResponse> {
    return this.request<BlogEngagementSummaryResponse>(
      `/api/blogs/public/${blogId}/view`,
      { method: 'POST' }
    );
  }

  async likeBlog(blogId: number): Promise<BlogEngagementSummaryResponse> {
    return this.request<BlogEngagementSummaryResponse>(`/api/blogs/${blogId}/like`, {
      method: 'POST',
    });
  }

  async toggleBlogBookmark(blogId: number): Promise<BlogEngagementSummaryResponse> {
    return this.request<BlogEngagementSummaryResponse>(`/api/blogs/${blogId}/bookmark`, {
      method: 'POST',
    });
  }

  async getMyBookmarkedBlogs(): Promise<BlogResponse[]> {
    return this.request<BlogResponse[]>('/api/blogs/bookmarks/my', {
      method: 'GET',
    });
  }

  async getBlogComments(blogId: number): Promise<BlogCommentResponse[]> {
    return this.request<BlogCommentResponse[]>(`/api/blogs/public/${blogId}/comments`, {
      method: 'GET',
      skipAuth: true,
    });
  }

  async addBlogComment(blogId: number, content: string): Promise<BlogCommentResponse> {
    return this.request<BlogCommentResponse>(`/api/blogs/${blogId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  async deleteBlogComment(commentId: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/blogs/comments/${commentId}`, {
      method: 'DELETE',
    });
  }

  async getBlogLikersAdmin(blogId: number): Promise<BlogLikerResponse[]> {
    return this.request<BlogLikerResponse[]>(`/api/blogs/admin/${blogId}/likes`, {
      method: 'GET',
    });
  }

  // Admin Blog Moderation & Audit
  async getBlogModerationStats(): Promise<BlogModerationStatsResponse> {
    return this.request<BlogModerationStatsResponse>('/api/blogs/admin/moderation-stats', {
      method: 'GET',
    });
  }

  async getPendingBlogs(page: number = 0, size: number = 20): Promise<SpringPage<BlogResponse>> {
    return this.request<SpringPage<BlogResponse>>(
      `/api/blogs/admin/pending?page=${page}&size=${size}`,
      { method: 'GET' }
    );
  }

  async approveBlog(blogId: number): Promise<BlogResponse> {
    return this.request<BlogResponse>(`/api/blogs/admin/${blogId}/approve`, {
      method: 'POST',
    });
  }

  async rejectBlog(blogId: number, reason: string): Promise<BlogResponse> {
    return this.request<BlogResponse>(`/api/blogs/admin/${blogId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async getPendingBlogRevisions(): Promise<BlogRevisionResponse[]> {
    return this.request<BlogRevisionResponse[]>('/api/blogs/admin/pending-revisions', {
      method: 'GET',
    });
  }

  async approveBlogRevision(blogId: number, revisionId: number): Promise<BlogResponse> {
    return this.request<BlogResponse>(
      `/api/blogs/admin/${blogId}/revisions/${revisionId}/approve`,
      { method: 'POST' }
    );
  }

  async rejectBlogRevision(
    blogId: number,
    revisionId: number,
    reason: string
  ): Promise<void> {
    return this.request<void>(
      `/api/blogs/admin/${blogId}/revisions/${revisionId}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }
    );
  }

  async getAllBlogModerationAudits(
    page: number = 0,
    size: number = 20
  ): Promise<SpringPage<BlogModerationAuditResponse>> {
    return this.request<SpringPage<BlogModerationAuditResponse>>(
      `/api/blogs/admin/audit?page=${page}&size=${size}`,
      { method: 'GET' }
    );
  }

  async getBlogAuditHistoryAdmin(
    blogId: number,
    page: number = 0,
    size: number = 20
  ): Promise<SpringPage<BlogModerationAuditResponse>> {
    return this.request<SpringPage<BlogModerationAuditResponse>>(
      `/api/blogs/admin/${blogId}/audit?page=${page}&size=${size}`,
      { method: 'GET' }
    );
  }

  // ================= EDITORIAL ARTICLES (ADMIN-CURATED TRENDS) =================
  async getPublicArticlesOverview(): Promise<ArticlePublicOverviewResponse> {
    return this.request<ArticlePublicOverviewResponse>('/api/articles/public/overview', {
      method: 'GET',
      skipAuth: true,
    });
  }

  async getPublishedArticles(params?: {
    audience?: ArticleAudience;
    topic?: ArticleTopic;
    q?: string;
    sort?: 'latest' | 'views' | 'helpful';
    page?: number;
    size?: number;
  }): Promise<SpringPage<ArticleResponse>> {
    const query = new URLSearchParams();
    if (params?.audience && params.audience !== 'ALL') {
      query.set('audience', params.audience);
    }
    if (params?.topic) {
      query.set('topic', params.topic);
    }
    if (params?.q && params.q.trim()) {
      query.set('q', params.q.trim());
    }
    if (params?.sort) {
      query.set('sort', params.sort);
    }
    query.set('page', String(params?.page ?? 0));
    query.set('size', String(params?.size ?? 9));

    return this.request<SpringPage<ArticleResponse>>(
      `/api/articles/public?${query.toString()}`,
      { method: 'GET', skipAuth: true }
    );
  }

  async getPublishedArticleById(articleId: number): Promise<ArticleResponse> {
    return this.request<ArticleResponse>(`/api/articles/public/${articleId}`, {
      method: 'GET',
      skipAuth: true,
    });
  }

  async getPublishedArticleBySlug(slug: string): Promise<ArticleResponse> {
    return this.request<ArticleResponse>(
      `/api/articles/public/slug/${encodeURIComponent(slug)}`,
      { method: 'GET', skipAuth: true }
    );
  }

  async getRelatedArticles(articleId: number): Promise<ArticleResponse[]> {
    return this.request<ArticleResponse[]>(`/api/articles/public/${articleId}/related`, {
      method: 'GET',
      skipAuth: true,
    });
  }

  async recordArticleView(
    articleId: number
  ): Promise<{ viewsCount: number; helpfulCount: number }> {
    return this.request<{ viewsCount: number; helpfulCount: number }>(
      `/api/articles/public/${articleId}/view`,
      { method: 'POST', skipAuth: true }
    );
  }

  async markArticleHelpful(
    articleId: number
  ): Promise<{ viewsCount: number; helpfulCount: number }> {
    return this.request<{ viewsCount: number; helpfulCount: number }>(
      `/api/articles/public/${articleId}/helpful`,
      { method: 'POST', skipAuth: true }
    );
  }

  async getAdminArticles(params?: {
    status?: ArticleStatus;
    audience?: ArticleAudience;
    topic?: ArticleTopic;
    q?: string;
    page?: number;
    size?: number;
  }): Promise<SpringPage<ArticleResponse>> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.audience) query.set('audience', params.audience);
    if (params?.topic) query.set('topic', params.topic);
    if (params?.q && params.q.trim()) query.set('q', params.q.trim());
    query.set('page', String(params?.page ?? 0));
    query.set('size', String(params?.size ?? 25));

    return this.request<SpringPage<ArticleResponse>>(
      `/api/admin/articles?${query.toString()}`,
      { method: 'GET' }
    );
  }

  async getAdminArticleStats(): Promise<ArticleAdminStatsResponse> {
    return this.request<ArticleAdminStatsResponse>('/api/admin/articles/stats', {
      method: 'GET',
    });
  }

  async getAdminArticleById(articleId: number): Promise<ArticleResponse> {
    return this.request<ArticleResponse>(`/api/admin/articles/${articleId}`, {
      method: 'GET',
    });
  }

  async createArticleAdmin(data: ArticleRequest): Promise<ArticleResponse> {
    return this.request<ArticleResponse>('/api/admin/articles', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateArticleAdmin(articleId: number, data: ArticleRequest): Promise<ArticleResponse> {
    return this.request<ArticleResponse>(`/api/admin/articles/${articleId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateArticleStatusAdmin(
    articleId: number,
    status: ArticleStatus
  ): Promise<ArticleResponse> {
    return this.request<ArticleResponse>(
      `/api/admin/articles/${articleId}/status?status=${encodeURIComponent(status)}`,
      { method: 'PATCH' }
    );
  }

  async updateArticleFeaturedAdmin(
    articleId: number,
    featured: boolean
  ): Promise<ArticleResponse> {
    return this.request<ArticleResponse>(
      `/api/admin/articles/${articleId}/featured?featured=${featured}`,
      { method: 'PATCH' }
    );
  }

  async deleteArticleAdmin(articleId: number): Promise<void> {
    return this.request<void>(`/api/admin/articles/${articleId}`, {
      method: 'DELETE',
    });
  }

  async uploadArticleCoverImage(
    file: File
  ): Promise<{ filename: string; imageUrl: string; message: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.request<{ filename: string; imageUrl: string; message: string }>(
      '/api/admin/articles/images/upload',
      {
        method: 'POST',
        body: formData,
      }
    );
  }
}

export const api = new ApiService();
