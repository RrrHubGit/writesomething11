import { EnrollmentStatus } from './enrollment';

export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

export type PaymentMethod = 'CARD' | 'UPI' | 'NET_BANKING' | 'WALLET' | 'ADMIN_MANUAL';

export interface PaymentInitiateRequest {
  courseId?: number;
  enrollmentId?: number;
  paymentMethod?: PaymentMethod;
  couponCode?: string;
  billingName?: string;
  billingEmail?: string;
  notes?: string;
}

export interface PaymentConfirmRequest {
  paymentMethod?: PaymentMethod;
  paymentDetails?: string;
  simulateOutcome?: 'SUCCESS' | 'FAILED';
  failureReason?: string;
}

export interface AdminRecordPaymentRequest {
  studentId: number;
  courseId: number;
  paymentMethod?: PaymentMethod;
  amount?: number;
  status?: PaymentStatus;
  paymentDetails?: string;
  notes?: string;
}

export interface PaymentResponse {
  paymentId: number;
  enrollmentId: number;
  courseId: number;
  courseTitle: string;
  courseCategory?: string | null;
  courseLevel?: string | null;
  studentId: number;
  studentName: string;
  studentEmail: string;
  originalAmount: number;
  discountAmount: number;
  amount: number;
  currency: string;
  couponCode?: string | null;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  transactionReference: string;
  receiptNumber?: string | null;
  billingName?: string | null;
  billingEmail?: string | null;
  paymentDetails?: string | null;
  failureReason?: string | null;
  notes?: string | null;
  enrollmentStatus?: EnrollmentStatus | null;
  createdAt: string;
  paidAt?: string | null;
  refundedAt?: string | null;
}
