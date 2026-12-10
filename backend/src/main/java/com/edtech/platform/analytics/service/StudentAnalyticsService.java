
package com.edtech.platform.analytics.service;

import com.edtech.platform.analytics.dto.StudentAnalyticsResponse;

import com.edtech.platform.enrollment.entity.Enrollment;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StudentAnalyticsService {

    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;

    public StudentAnalyticsService(
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional(readOnly = true)
    public List<StudentAnalyticsResponse> getStudentAnalytics() {

        List<User> students =
                userRepository.findByRoleOrderByCreatedAtDescIdDesc(UserRole.STUDENT);

        return students.stream()
                .map(student -> {

                    List<Enrollment> enrollments =
                            enrollmentRepository.findByUserId(
                                    student.getId()
                            );

                    long totalEnrollments = enrollments.size();

                    long activeEnrollments =
                            countByStatus(
                                    enrollments,
                                    EnrollmentStatus.ACTIVE
                            );

                    long completedEnrollments =
                            countByStatus(
                                    enrollments,
                                    EnrollmentStatus.COMPLETED
                            );

                    long pendingPayments =
                            countByStatus(
                                    enrollments,
                                    EnrollmentStatus.PENDING_PAYMENT
                            );

                    long cancelledEnrollments =
                            countByStatus(
                                    enrollments,
                                    EnrollmentStatus.CANCELLED
                            );

                    return new StudentAnalyticsResponse(
                            student.getId(),
                            student.getFullName(),
                            student.getEmail(),
                            totalEnrollments,
                            activeEnrollments,
                            completedEnrollments,
                            pendingPayments,
                            cancelledEnrollments
                    );
                })
                .toList();
    }

    private long countByStatus(
            List<Enrollment> enrollments,
            EnrollmentStatus status
    ) {
        return enrollments.stream()
                .filter(enrollment ->
                        enrollment.getStatus() == status
                )
                .count();
    }
}
