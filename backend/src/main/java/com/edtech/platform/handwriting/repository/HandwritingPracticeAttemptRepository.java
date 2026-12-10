
package com.edtech.platform.handwriting.repository;

import com.edtech.platform.handwriting.entity.HandwritingPracticeAttempt;
import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HandwritingPracticeAttemptRepository
        extends JpaRepository<HandwritingPracticeAttempt, Long> {

    List<HandwritingPracticeAttempt> findByStudentId(Long studentId);

    List<HandwritingPracticeAttempt> findByExerciseId(Long exerciseId);

    List<HandwritingPracticeAttempt>
    findByStudentIdAndExerciseIdOrderByAttemptNumberDesc(
            Long studentId, Long exerciseId
    );

    Optional<HandwritingPracticeAttempt> findByIdAndStudentId(
            Long attemptId, Long studentId
    );

    long countByStudentIdAndExerciseId(
            Long studentId, Long exerciseId
    );

    boolean existsByStudentIdAndExerciseIdAndStatus(
            Long studentId,
            Long exerciseId,
            HandwritingAttemptStatus status
    );

    // Retrieve all submissions awaiting evaluation

    List<HandwritingPracticeAttempt>
    findByStatusOrderBySubmittedAtAsc(
            HandwritingAttemptStatus status
    );

    // Retrieve submissions for exercises created by a particular teacher

    List<HandwritingPracticeAttempt>
    findByExercise_CreatedBy_IdAndStatusOrderBySubmittedAtAsc(
            Long teacherId,
            HandwritingAttemptStatus status
    );
}
