
package com.edtech.platform.quiz.service;

import com.edtech.platform.quiz.dto.QuizAnalyticsResponse;
import com.edtech.platform.quiz.entity.Quiz;
import com.edtech.platform.quiz.entity.QuizAttemptStatus;
import com.edtech.platform.quiz.repository.QuizAttemptRepository;
import com.edtech.platform.quiz.repository.QuizRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class QuizAnalyticsService {

    private final QuizRepository quizRepository;
    private final QuizAttemptRepository attemptRepository;

    public QuizAnalyticsService(
            QuizRepository quizRepository,
            QuizAttemptRepository attemptRepository
    ) {
        this.quizRepository = quizRepository;
        this.attemptRepository = attemptRepository;
    }

    // Get analytics for all quizzes
    @Transactional(readOnly = true)
    public List<QuizAnalyticsResponse> getAllQuizAnalytics() {

        List<Quiz> quizzes = quizRepository.findAll();

        return quizzes.stream()
                .map(this::calculateQuizAnalytics)
                .toList();
    }

    // Get analytics for one quiz
    @Transactional(readOnly = true)
    public QuizAnalyticsResponse getQuizAnalytics(Long quizId) {

        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz not found"));

        return calculateQuizAnalytics(quiz);
    }

    // Calculate statistics for a quiz
    private QuizAnalyticsResponse calculateQuizAnalytics(Quiz quiz) {

        Long quizId = quiz.getId();

        long totalAttempts =
                attemptRepository.countByQuizId(quizId);

        long evaluatedStatusCount =
                attemptRepository.countByQuizIdAndStatus(
                        quizId,
                        QuizAttemptStatus.EVALUATED
                );

        long timedOutAttempts =
                attemptRepository.countByQuizIdAndStatus(
                        quizId,
                        QuizAttemptStatus.TIMED_OUT
                );

        long evaluatedAttempts =
                evaluatedStatusCount + timedOutAttempts;

        long inProgressAttempts =
                attemptRepository.countByQuizIdAndStatus(
                        quizId,
                        QuizAttemptStatus.IN_PROGRESS
                );

        long passedAttempts =
                attemptRepository.countByQuizIdAndPassedTrue(quizId);

        long failedAttempts =
                attemptRepository.countByQuizIdAndPassedFalse(quizId);

        // Handle quizzes that have no evaluated attempts.
        BigDecimal averageScore =
                attemptRepository.calculateAverageScore(quizId);

        if (averageScore == null) {
            averageScore = BigDecimal.ZERO;
        } else {
            averageScore = averageScore.setScale(
                    2,
                    RoundingMode.HALF_UP
            );
        }

        // Calculate pass rate using completed attempts only.
        long completedAttempts = passedAttempts + failedAttempts;

        BigDecimal passRate = BigDecimal.ZERO;

        if (completedAttempts > 0) {
            passRate = BigDecimal.valueOf(passedAttempts)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(
                            BigDecimal.valueOf(completedAttempts),
                            2,
                            RoundingMode.HALF_UP
                    );
        }

        return new QuizAnalyticsResponse(
                quizId,
                quiz.getTitle(),
                totalAttempts,
                evaluatedAttempts,
                inProgressAttempts,
                timedOutAttempts,
                passedAttempts,
                failedAttempts,
                averageScore,
                passRate
        );
    }
}
