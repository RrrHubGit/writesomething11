
package com.edtech.platform.quiz.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class QuizRequest {

    @NotBlank(message = "Quiz title is required")
    @Size(max = 150, message = "Quiz title cannot exceed 150 characters")
    private String title;

    @Size(max = 2000, message = "Description cannot exceed 2000 characters")
    private String description;

    @NotNull(message = "Lesson ID is required")
    @Min(value = 1, message = "Invalid lesson ID")
    private Long lessonId;

    @NotNull(message = "Time limit is required")
    @Min(value = 1, message = "Time limit must be at least 1 minute")
    @Max(value = 300, message = "Time limit cannot exceed 300 minutes")
    private Integer timeLimitMinutes;

    @NotNull(message = "Passing score is required")
    @Min(value = 1, message = "Passing score must be at least 1")
    @Max(value = 100, message = "Passing score cannot exceed 100")
    private Integer passingScore;

    @NotNull(message = "Maximum attempts is required")
    @Min(value = 1, message = "At least one attempt is required")
    @Max(value = 20, message = "Maximum attempts cannot exceed 20")
    private Integer maxAttempts;

    private boolean published;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Long getLessonId() {
        return lessonId;
    }

    public void setLessonId(Long lessonId) {
        this.lessonId = lessonId;
    }

    public Integer getTimeLimitMinutes() {
        return timeLimitMinutes;
    }

    public void setTimeLimitMinutes(Integer timeLimitMinutes) {
        this.timeLimitMinutes = timeLimitMinutes;
    }

    public Integer getPassingScore() {
        return passingScore;
    }

    public void setPassingScore(Integer passingScore) {
        this.passingScore = passingScore;
    }

    public Integer getMaxAttempts() {
        return maxAttempts;
    }

    public void setMaxAttempts(Integer maxAttempts) {
        this.maxAttempts = maxAttempts;
    }

    public boolean isPublished() {
        return published;
    }

    public void setPublished(boolean published) {
        this.published = published;
    }
}
