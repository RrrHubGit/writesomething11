
package com.edtech.platform.quiz.dto;

import com.edtech.platform.quiz.entity.QuizAttemptStatus;

import java.time.LocalDateTime;

public class QuizAttemptResponse {

    private Long attemptId;
    private Long quizId;
    private String quizTitle;
    private Integer attemptNumber;
    private QuizAttemptStatus status;
    private LocalDateTime startedAt;
    private LocalDateTime deadline;

    public QuizAttemptResponse(
            Long attemptId,
            Long quizId,
            String quizTitle,
            Integer attemptNumber,
            QuizAttemptStatus status,
            LocalDateTime startedAt,
            LocalDateTime deadline
    ) {
        this.attemptId = attemptId;
        this.quizId = quizId;
        this.quizTitle = quizTitle;
        this.attemptNumber = attemptNumber;
        this.status = status;
        this.startedAt = startedAt;
        this.deadline = deadline;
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

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public LocalDateTime getDeadline() {
        return deadline;
    }
}
