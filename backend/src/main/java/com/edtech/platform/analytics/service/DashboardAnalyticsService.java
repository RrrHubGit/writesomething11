
package com.edtech.platform.analytics.service;

import com.edtech.platform.analytics.dto.DashboardSummaryResponse;
import com.edtech.platform.analytics.dto.CourseEnrollmentAnalyticsResponse;

import com.edtech.platform.course.entity.Course;
import com.edtech.platform.course.repository.CourseRepository;

import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;

import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DashboardAnalyticsService {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public DashboardAnalyticsService(
            UserRepository userRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary() {

        long totalUsers = userRepository.count();

        long totalStudents =
                userRepository.countByRole(UserRole.STUDENT);

        long totalTeachers =
                userRepository.countByRole(UserRole.TEACHER);

        long totalCourses = courseRepository.count();

        long publishedCourses =
                courseRepository.countByPublishedTrue();

        long totalEnrollments = enrollmentRepository.count();

        long activeEnrollments =
                enrollmentRepository.countByStatus(
                        EnrollmentStatus.ACTIVE
                );

        long completedEnrollments =
                enrollmentRepository.countByStatus(
                        EnrollmentStatus.COMPLETED
                );

        long pendingPayments =
                enrollmentRepository.countByStatus(
                        EnrollmentStatus.PENDING_PAYMENT
                );

        return new DashboardSummaryResponse(
                totalUsers,
                totalStudents,
                totalTeachers,
                totalCourses,
                publishedCourses,
                totalEnrollments,
                activeEnrollments,
                completedEnrollments,
                pendingPayments
        );
    }

    @Transactional(readOnly = true)
    public List<CourseEnrollmentAnalyticsResponse>
    getCourseEnrollmentAnalytics() {

        List<Course> courses = courseRepository.findAll();

        return courses.stream()
                .map(course -> {

                    Long courseId = course.getId();

                    long totalEnrollments =
                            enrollmentRepository.countByCourseId(courseId);

                    long activeEnrollments =
                            enrollmentRepository.countByCourseIdAndStatus(
                                    courseId,
                                    EnrollmentStatus.ACTIVE
                            );

                    long completedEnrollments =
                            enrollmentRepository.countByCourseIdAndStatus(
                                    courseId,
                                    EnrollmentStatus.COMPLETED
                            );

                    long pendingPayments =
                            enrollmentRepository.countByCourseIdAndStatus(
                                    courseId,
                                    EnrollmentStatus.PENDING_PAYMENT
                            );

                    long cancelledEnrollments =
                            enrollmentRepository.countByCourseIdAndStatus(
                                    courseId,
                                    EnrollmentStatus.CANCELLED
                            );

                    return new CourseEnrollmentAnalyticsResponse(
                            courseId,
                            course.getTitle(),
                            totalEnrollments,
                            activeEnrollments,
                            completedEnrollments,
                            pendingPayments,
                            cancelledEnrollments
                    );
                })
                .toList();
    }
}
