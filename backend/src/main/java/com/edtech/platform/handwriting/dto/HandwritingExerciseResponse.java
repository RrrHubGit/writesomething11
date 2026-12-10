
package com.edtech.platform.handwriting.dto;

import com.edtech.platform.handwriting.enums.HandwritingDifficulty;
import com.edtech.platform.handwriting.enums.HandwritingExerciseType;

import java.time.LocalDateTime;

public class HandwritingExerciseResponse {

    private Long id;
    private String title;
    private String description;
    private HandwritingExerciseType exerciseType;
    private HandwritingDifficulty difficulty;
    private String instructions;
    private String referenceFileUrl;
    private Integer maximumAttempts;
    private boolean active;
    private Long lessonId;
    private String lessonTitle;
    private String createdByName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public HandwritingExerciseResponse() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public HandwritingExerciseType getExerciseType() { return exerciseType; }
    public void setExerciseType(HandwritingExerciseType exerciseType) { this.exerciseType = exerciseType; }

    public HandwritingDifficulty getDifficulty() { return difficulty; }
    public void setDifficulty(HandwritingDifficulty difficulty) { this.difficulty = difficulty; }

    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }

    public String getReferenceFileUrl() { return referenceFileUrl; }
    public void setReferenceFileUrl(String referenceFileUrl) { this.referenceFileUrl = referenceFileUrl; }

    public Integer getMaximumAttempts() { return maximumAttempts; }
    public void setMaximumAttempts(Integer maximumAttempts) { this.maximumAttempts = maximumAttempts; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public Long getLessonId() { return lessonId; }
    public void setLessonId(Long lessonId) { this.lessonId = lessonId; }

    public String getLessonTitle() { return lessonTitle; }
    public void setLessonTitle(String lessonTitle) { this.lessonTitle = lessonTitle; }

    public String getCreatedByName() { return createdByName; }
    public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
