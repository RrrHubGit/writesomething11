
package com.edtech.platform.handwriting.repository;

import com.edtech.platform.handwriting.entity.HandwritingFeedback;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HandwritingFeedbackRepository
        extends JpaRepository<HandwritingFeedback, Long> {

    Optional<HandwritingFeedback> findByAttemptId(Long attemptId);

    List<HandwritingFeedback> findByReviewedById(Long reviewerId);

    Optional<HandwritingFeedback> findByIdAndReviewedById(
            Long feedbackId,
            Long reviewerId
    );

    boolean existsByAttemptId(Long attemptId);
}
