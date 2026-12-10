
package com.edtech.platform.quiz.dto;

import java.time.LocalDateTime;

public class QuizResponse {

    private Long id;
    private Long lessonId;
    private String title;
    private String description;
    private Integer timeLimitMinutes;
    private Integer passingScore;
    private Integer maxAttempts;
    private boolean published;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public QuizResponse(
            Long id,
            Long lessonId,
            String title,
            String description,
            Integer timeLimitMinutes,
            Integer passingScore,
            Integer maxAttempts,
            boolean published,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        this.id = id;
        this.lessonId = lessonId;
        this.title = title;
        this.description = description;
        this.timeLimitMinutes = timeLimitMinutes;
        this.passingScore = passingScore;
        this.maxAttempts = maxAttempts;
        this.published = published;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getLessonId() {
        return lessonId;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public Integer getTimeLimitMinutes() {
        return timeLimitMinutes;
    }

    public Integer getPassingScore() {
        return passingScore;
    }

    public Integer getMaxAttempts() {
        return maxAttempts;
    }

    public boolean isPublished() {
        return published;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
