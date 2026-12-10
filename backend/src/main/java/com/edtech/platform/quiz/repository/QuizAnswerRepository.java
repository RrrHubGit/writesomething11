
package com.edtech.platform.quiz.repository;

import com.edtech.platform.quiz.entity.QuizAnswer;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizAnswerRepository
        extends JpaRepository<QuizAnswer, Long> {

    List<QuizAnswer> findByAttemptIdOrderByQuestionQuestionOrderAsc(
            Long attemptId
    );

    Optional<QuizAnswer> findByAttemptIdAndQuestionId(
            Long attemptId,
            Long questionId
    );

    boolean existsByAttemptIdAndQuestionId(
            Long attemptId,
            Long questionId
    );

    long countByAttemptId(Long attemptId);

    void deleteByAttemptId(Long attemptId);
}
