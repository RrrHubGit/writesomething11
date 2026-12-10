
package com.edtech.platform.quiz.repository;

import com.edtech.platform.quiz.entity.Quiz;
import com.edtech.platform.quiz.entity.QuizAttempt;
import com.edtech.platform.quiz.entity.QuizAttemptStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface QuizAttemptRepository
        extends JpaRepository<QuizAttempt, Long> {

    // Attempt history
    List<QuizAttempt> findByUserIdAndQuizIdOrderByAttemptNumberDesc(
            Long userId,
            Long quizId
    );

    Optional<QuizAttempt> findByIdAndUserId(
            Long attemptId,
            Long userId
    );

    // Lock attempt during answer submission or evaluation
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT a
            FROM QuizAttempt a
            WHERE a.id = :attemptId
            AND a.user.id = :userId
            """)
    Optional<QuizAttempt> findByIdAndUserIdForUpdate(
            @Param("attemptId") Long attemptId,
            @Param("userId") Long userId
    );

    // Find active attempt
    Optional<QuizAttempt> findByUserIdAndQuizIdAndStatus(
            Long userId,
            Long quizId,
            QuizAttemptStatus status
    );

    // Student attempt counts
    long countByUserIdAndQuizId(Long userId, Long quizId);

    long countByUserIdAndQuizIdAndStatus(
            Long userId,
            Long quizId,
            QuizAttemptStatus status
    );

    // Attempt retrieval
    List<QuizAttempt> findByQuizId(Long quizId);

    List<QuizAttempt> findByUserId(Long userId);

    // Quiz analytics
    long countByQuizId(Long quizId);

    long countByQuizIdAndStatus(
            Long quizId,
            QuizAttemptStatus status
    );

    long countByQuizIdAndPassedTrue(Long quizId);

    long countByQuizIdAndPassedFalse(Long quizId);

    // Average score of evaluated and timed-out attempts only
    @Query("""
            SELECT COALESCE(AVG(a.scorePercentage), 0)
            FROM QuizAttempt a
            WHERE a.quiz.id = :quizId
            AND a.status IN (
                com.edtech.platform.quiz.entity.QuizAttemptStatus.EVALUATED,
                com.edtech.platform.quiz.entity.QuizAttemptStatus.TIMED_OUT
            )
            """)
    BigDecimal calculateAverageScore(
            @Param("quizId") Long quizId
    );

    boolean existsByQuizId(Long quizId);

    // Lock quiz row to serialize concurrent attempt creation
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT q
            FROM Quiz q
            WHERE q.id = :quizId
            """)
    Optional<Quiz> findQuizForUpdate(
            @Param("quizId") Long quizId
    );
}
