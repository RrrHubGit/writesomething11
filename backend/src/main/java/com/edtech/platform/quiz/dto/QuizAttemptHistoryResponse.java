
package com.edtech.platform.quiz.dto;

import com.edtech.platform.quiz.entity.QuizAttemptStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class QuizAttemptHistoryResponse {

    private Long attemptId;
    private Long quizId;
    private String quizTitle;
    private Integer attemptNumber;
    private QuizAttemptStatus status;
    private Integer totalMarks;
    private Integer obtainedMarks;
    private BigDecimal scorePercentage;
    private Boolean passed;
    private LocalDateTime startedAt;
    private LocalDateTime submittedAt;

    public QuizAttemptHistoryResponse(
            Long attemptId,
            Long quizId,
            String quizTitle,
            Integer attemptNumber,
            QuizAttemptStatus status,
            Integer totalMarks,
            Integer obtainedMarks,
            BigDecimal scorePercentage,
            Boolean passed,
            LocalDateTime startedAt,
            LocalDateTime submittedAt) {

        this.attemptId = attemptId;
        this.quizId = quizId;
        this.quizTitle = quizTitle;
        this.attemptNumber = attemptNumber;
        this.status = status;
        this.totalMarks = totalMarks;
        this.obtainedMarks = obtainedMarks;
        this.scorePercentage = scorePercentage;
        this.passed = passed;
        this.startedAt = startedAt;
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

    public QuizAttemptStatus getStatus() {
        return status;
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

    public Boolean getPassed() {
        return passed;
    }

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public LocalDateTime getSubmittedAt() {
        return submittedAt;
    }
}
