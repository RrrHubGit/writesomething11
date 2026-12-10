
package com.edtech.platform.quiz.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class QuizResultResponse {

    private Long attemptId;
    private Long quizId;
    private String quizTitle;
    private Integer attemptNumber;
    private Integer totalMarks;
    private Integer obtainedMarks;
    private BigDecimal scorePercentage;
    private Integer passingScore;
    private Boolean passed;
    private LocalDateTime submittedAt;

    public QuizResultResponse(
            Long attemptId,
            Long quizId,
            String quizTitle,
            Integer attemptNumber,
            Integer totalMarks,
            Integer obtainedMarks,
            BigDecimal scorePercentage,
            Integer passingScore,
            Boolean passed,
            LocalDateTime submittedAt) {

        this.attemptId = attemptId;
        this.quizId = quizId;
        this.quizTitle = quizTitle;
        this.attemptNumber = attemptNumber;
        this.totalMarks = totalMarks;
        this.obtainedMarks = obtainedMarks;
        this.scorePercentage = scorePercentage;
        this.passingScore = passingScore;
        this.passed = passed;
        this.submittedAt = submittedAt;
    }

    public Long getAttemptId() {
        return attemptId;
    }

    public Long getQuizId() {
        return quizId;
    }

    public String getQuizTitle() {
        return quizTitle;
    }

    public Integer getAttemptNumber() {
        return attemptNumber;
    }

    public Integer getTotalMarks() {
        return totalMarks;
    }

    public Integer getObtainedMarks() {
        return obtainedMarks;
    }

    public BigDecimal getScorePercentage() {
        return scorePercentage;
    }

    public Integer getPassingScore() {
        return passingScore;
    }

    public Boolean getPassed() {
        return passed;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }
}
