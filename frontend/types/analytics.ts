export interface DashboardSummaryResponse {
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  publishedCourses: number;
  totalEnrollments: number;
  activeEnrollments: number;
  completedEnrollments: number;
  pendingPayments: number;
}

export interface CourseEnrollmentAnalyticsResponse {
  courseId: number;
  courseTitle: string;
  totalEnrollments: number;
  activeEnrollments: number;
  completedEnrollments: number;
  pendingPayments: number;
  cancelledEnrollments: number;
}

export interface StudentAnalyticsResponse {
  studentId: number;
  studentName: string;
  email: string;
  totalEnrollments: number;
  activeEnrollments: number;
  completedEnrollments: number;
  pendingPayments: number;
  cancelledEnrollments: number;
}

export interface RevenueAnalyticsResponse {
  totalRevenue: number;
  totalSuccessfulPayments: number;
  totalPendingPayments: number;
  totalFailedPayments: number;
}
