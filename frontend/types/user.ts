import { EnrollmentResponse } from '@/types/enrollment';

export type UserRole = 'STUDENT' | 'TEACHER' | 'PROFESSIONAL' | 'ADMIN';

export type AccountApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  approvalStatus: AccountApprovalStatus;
  createdAt: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  approvalStatus: AccountApprovalStatus;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  // Student fields
  school?: string;
  className?: string;
  phoneNumber?: string;
  alternatePhoneNumber?: string;
  // Teacher fields
  specialization?: string;
  experience?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  email: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AdminPendingUserResponse {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  approvalStatus: AccountApprovalStatus;
  createdAt: string;
  school?: string | null;
  className?: string | null;
  phoneNumber?: string | null;
  alternatePhoneNumber?: string | null;
  specialization?: string | null;
  experience?: number | null;
}

export interface AdminCreateRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface AdminUserDetailResponse {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  approvalStatus: AccountApprovalStatus;
  enabled: boolean;
  hasProfilePhoto: boolean;
  createdAt: string;
  school?: string | null;
  className?: string | null;
  phoneNumber?: string | null;
  alternatePhoneNumber?: string | null;
  specialization?: string | null;
  experience?: number | null;
  totalEnrollments: number;
  activeEnrollments: number;
  completedEnrollments: number;
  enrollments: EnrollmentResponse[];
}
