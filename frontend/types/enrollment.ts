export type EnrollmentStatus = 'PENDING_PAYMENT' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface EnrollmentResponse {
  enrollmentId: number;
  courseId: number;
  courseTitle: string;
  category: string;
  level: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  studentId?: number | null;
  studentName?: string | null;
  studentEmail?: string | null;
}

export interface EnrollmentSummaryResponse {
  totalEnrollments: number;
  activeEnrollments: number;
  pendingPayments: number;
  completedEnrollments: number;
  cancelledEnrollments: number;
}
