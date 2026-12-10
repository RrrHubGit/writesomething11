
package com.edtech.platform.quiz.dto;

import java.math.BigDecimal;

public class QuizAnalyticsResponse {

    private Long quizId;
    private String quizTitle;

    private Long totalAttempts;
    private Long evaluatedAttempts;
    private Long inProgressAttempts;
    private Long timedOutAttempts;

    private Long passedAttempts;
    private Long failedAttempts;

    private BigDecimal averageScorePercentage;
    private BigDecimal passRate;

    public QuizAnalyticsResponse(
            Long quizId,
            String quizTitle,
            Long totalAttempts,
            Long evaluatedAttempts,
            Long inProgressAttempts,
            Long timedOutAttempts,
            Long passedAttempts,
            Long failedAttempts,
            BigDecimal averageScorePercentage,
            BigDecimal passRate) {

        this.quizId = quizId;
        this.quizTitle = quizTitle;
        this.totalAttempts = totalAttempts;
        this.evaluatedAttempts = evaluatedAttempts;
        this.inProgressAttempts = inProgressAttempts;
        this.timedOutAttempts = timedOutAttempts;
        this.passedAttempts = passedAttempts;
        this.failedAttempts = failedAttempts;
        this.averageScorePercentage = averageScorePercentage;
        this.passRate = passRate;
    }

    public Long getQuizId() {
        return quizId;
    }

    public String getQuizTitle() {
        return quizTitle;
    }

    public Long getTotalAttempts() {
        return totalAttempts;
    }

    public Long getEvaluatedAttempts() {
        return evaluatedAttempts;
    }

    public Long getInProgressAttempts() {
        return inProgressAttempts;
    }

    public Long getTimedOutAttempts() {
        return timedOutAttempts;
    }

    public Long getPassedAttempts() {
        return passedAttempts;
    }

    public Long getFailedAttempts() {
        return failedAttempts;
    }

    public BigDecimal getAverageScorePercentage() {
        return averageScorePercentage;
    }

    public BigDecimal getPassRate() {
        return passRate;
    }
}
