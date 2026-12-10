
package com.edtech.platform.enrollment.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.edtech.platform.course.entity.Course;
import com.edtech.platform.course.repository.CourseRepository;
import com.edtech.platform.enrollment.dto.EnrollmentResponse;
import com.edtech.platform.enrollment.entity.Enrollment;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;
import com.edtech.platform.enrollment.dto.EnrollmentSummaryResponse;
@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;

    public EnrollmentService(
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository,
            CourseRepository courseRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
    }

    @Transactional
    public EnrollmentResponse enrollInCourse(String email, Long courseId) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.getRole() != UserRole.STUDENT) {
            throw new IllegalStateException(
                    "Only students can enroll in courses");
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        if (!course.isPublished()) {
            throw new IllegalStateException(
                    "Cannot enroll in an unpublished course");
        }

        if (course.getPrice() != null
        && course.getPrice().compareTo(BigDecimal.ZERO) < 0) {
    throw new IllegalStateException(
            "Course price cannot be negative");
}

        EnrollmentStatus initialStatus = (course.getPrice() == null ||
                course.getPrice().compareTo(BigDecimal.ZERO) == 0)
                ? EnrollmentStatus.ACTIVE
                : EnrollmentStatus.PENDING_PAYMENT;

        Enrollment existing = enrollmentRepository
                .findByUserIdAndCourseId(user.getId(), courseId)
                .orElse(null);

        Enrollment enrollment;
        if (existing != null) {
            if (existing.getStatus() != EnrollmentStatus.CANCELLED) {
                throw new IllegalStateException(
                        "You are already enrolled in this course");
            }
            existing.setStatus(initialStatus);
            existing.setEnrolledAt(java.time.LocalDateTime.now());
            enrollment = existing;
        } else {
            enrollment = new Enrollment();
            enrollment.setUser(user);
            enrollment.setCourse(course);
            enrollment.setStatus(initialStatus);
        }

        Enrollment saved = enrollmentRepository.save(enrollment);

        return convertToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        return enrollmentRepository.findByUserIdOrderByEnrolledAtDescIdDesc(user.getId())
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    private EnrollmentResponse convertToResponse(Enrollment enrollment) {

        Course course = enrollment.getCourse();
        User student = enrollment.getUser();

        return new EnrollmentResponse(
                enrollment.getId(),
                course.getId(),
                course.getTitle(),
                course.getCategory(),
                course.getLevel(),
                enrollment.getStatus(),
                enrollment.getEnrolledAt(),
                student != null ? student.getId() : null,
                student != null ? student.getFullName() : null,
                student != null ? student.getEmail() : null
        );
    }

    @Transactional(readOnly = true)
public EnrollmentSummaryResponse getEnrollmentSummary() {

    long total = enrollmentRepository.count();

    long active = enrollmentRepository.countByStatus(
            EnrollmentStatus.ACTIVE
    );

    long pending = enrollmentRepository.countByStatus(
            EnrollmentStatus.PENDING_PAYMENT
    );

    long completed = enrollmentRepository.countByStatus(
            EnrollmentStatus.COMPLETED
    );

    long cancelled = enrollmentRepository.countByStatus(
            EnrollmentStatus.CANCELLED
    );

    return new EnrollmentSummaryResponse(
            total,
            active,
            pending,
            completed,
            cancelled
    );
}

@Transactional
public EnrollmentResponse cancelEnrollment(String email, Long enrollmentId) {

    User user = userRepository.findByEmail(email)
            .orElseThrow(() ->
                    new IllegalArgumentException("User not found"));

    Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
            .orElseThrow(() ->
                    new IllegalArgumentException("Enrollment not found"));

    if (!enrollment.getUser().getId().equals(user.getId())) {
        throw new IllegalStateException(
                "You cannot cancel another student's enrollment");
    }

    if (enrollment.getStatus() != EnrollmentStatus.ACTIVE
            && enrollment.getStatus() != EnrollmentStatus.PENDING_PAYMENT) {
        throw new IllegalStateException(
                "This enrollment cannot be cancelled");
    }

    enrollment.setStatus(EnrollmentStatus.CANCELLED);

    Enrollment saved = enrollmentRepository.save(enrollment);

    return convertToResponse(saved);
}


@Transactional(readOnly = true)
public List<EnrollmentResponse> getAllEnrollments() {

    return enrollmentRepository.findAllByOrderByEnrolledAtDescIdDesc()
            .stream()
            .map(this::convertToResponse)
            .toList();
}


@Transactional(readOnly = true)
public List<EnrollmentResponse> getEnrollmentsByCourse(Long courseId) {

    if (!courseRepository.existsById(courseId)) {
        throw new IllegalArgumentException("Course not found");
    }

    return enrollmentRepository.findByCourseIdOrderByEnrolledAtDescIdDesc(courseId)
            .stream()
            .map(this::convertToResponse)
            .toList();
}

@Transactional
public EnrollmentResponse updateEnrollmentStatusAdmin(
        Long enrollmentId,
        EnrollmentStatus status
) {
    if (status == null) {
        throw new IllegalArgumentException("Target enrollment status is required");
    }

    Enrollment enrollment = enrollmentRepository.findById(enrollmentId)
            .orElseThrow(() ->
                    new IllegalArgumentException("Enrollment not found"));

    enrollment.setStatus(status);
    Enrollment saved = enrollmentRepository.save(enrollment);

    return convertToResponse(saved);
}

@Transactional
public EnrollmentResponse assignEnrollmentAdmin(
        Long studentId,
        Long courseId,
        EnrollmentStatus requestedStatus
) {
    User student = userRepository.findById(studentId)
            .orElseThrow(() ->
                    new IllegalArgumentException("Student account not found"));

    if (student.getRole() != UserRole.STUDENT) {
        throw new IllegalArgumentException("Only student accounts can be assigned course enrollments");
    }

    Course course = courseRepository.findById(courseId)
            .orElseThrow(() ->
                    new IllegalArgumentException("Course not found"));

    EnrollmentStatus targetStatus = requestedStatus != null
            ? requestedStatus
            : EnrollmentStatus.ACTIVE;

    Enrollment existing = enrollmentRepository
            .findByUserIdAndCourseId(studentId, courseId)
            .orElse(null);

    Enrollment enrollment;
    if (existing != null) {
        if (existing.getStatus() != EnrollmentStatus.CANCELLED) {
            throw new IllegalStateException("Student already has an enrollment record for this course");
        }
        existing.setStatus(targetStatus);
        existing.setEnrolledAt(java.time.LocalDateTime.now());
        enrollment = existing;
    } else {
        enrollment = new Enrollment();
        enrollment.setUser(student);
        enrollment.setCourse(course);
        enrollment.setStatus(targetStatus);
    }

    Enrollment saved = enrollmentRepository.save(enrollment);

    return convertToResponse(saved);
}


}
