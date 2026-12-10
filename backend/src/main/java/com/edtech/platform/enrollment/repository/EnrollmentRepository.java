
package com.edtech.platform.enrollment.repository;

import com.edtech.platform.enrollment.entity.Enrollment;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    Optional<Enrollment> findByUserIdAndCourseId(Long userId, Long courseId);

    List<Enrollment> findByUserId(Long userId);

    List<Enrollment> findByUserIdOrderByEnrolledAtDescIdDesc(Long userId);

    List<Enrollment> findByCourseId(Long courseId);

    List<Enrollment> findAllByOrderByEnrolledAtDescIdDesc();

    List<Enrollment> findByCourseIdOrderByEnrolledAtDescIdDesc(Long courseId);

    List<Enrollment> findByUserIdAndStatus(
            Long userId,
            EnrollmentStatus status
    );

    boolean existsByUserIdAndCourseId(Long userId, Long courseId);

    long countByCourseId(Long courseId);

    long countByStatus(EnrollmentStatus status);

long countByCourseIdAndStatus(
        Long courseId,
        EnrollmentStatus status
);

Optional<Enrollment> findByUserIdAndCourseIdAndStatus(
        Long userId,
        Long courseId,
        EnrollmentStatus status
);
}
