
package com.edtech.platform.handwriting.dto;

import com.edtech.platform.handwriting.enums.HandwritingDifficulty;
import com.edtech.platform.handwriting.enums.HandwritingExerciseType;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class HandwritingExerciseRequest {

    @NotBlank(message = "Exercise title is required")
    @Size(max = 200, message = "Title cannot exceed 200 characters")
    private String title;

    private String description;

    @NotNull(message = "Exercise type is required")
    private HandwritingExerciseType exerciseType;

    @NotNull(message = "Difficulty is required")
    private HandwritingDifficulty difficulty;

    @NotBlank(message = "Instructions are required")
    private String instructions;

    @Size(max = 500, message = "Reference file URL cannot exceed 500 characters")
    private String referenceFileUrl;

    @NotNull(message = "Maximum attempts is required")
    @Min(value = 1, message = "Maximum attempts must be at least 1")
    @Max(value = 20, message = "Maximum attempts cannot exceed 20")
    private Integer maximumAttempts = 5;

    public HandwritingExerciseRequest() {
    }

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

    public HandwritingExerciseType getExerciseType() {
        return exerciseType;
    }

    public void setExerciseType(HandwritingExerciseType exerciseType) {
        this.exerciseType = exerciseType;
    }

    public HandwritingDifficulty getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(HandwritingDifficulty difficulty) {
        this.difficulty = difficulty;
    }

    public String getInstructions() {
        return instructions;
    }

    public void setInstructions(String instructions) {
        this.instructions = instructions;
    }

    public String getReferenceFileUrl() {
        return referenceFileUrl;
    }

    public void setReferenceFileUrl(String referenceFileUrl) {
        this.referenceFileUrl = referenceFileUrl;
    }

    public Integer getMaximumAttempts() {
        return maximumAttempts;
    }

    public void setMaximumAttempts(Integer maximumAttempts) {
        this.maximumAttempts = maximumAttempts;
    }
}
