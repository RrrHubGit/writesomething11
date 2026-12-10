
package com.edtech.platform.handwriting.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class HandwritingFeedbackRequest {

    @NotNull(message = "Score is required")
    @DecimalMin(value = "0.0", message = "Score cannot be below 0")
    @DecimalMax(value = "100.0", message = "Score cannot exceed 100")
    private Double score;

    @NotBlank(message = "Feedback text is required")
    @Size(max = 5000, message = "Feedback cannot exceed 5000 characters")
    private String feedbackText;

    public HandwritingFeedbackRequest() {
    }

    public Double getScore() {
        return score;
    }

    public void setScore(Double score) {
        this.score = score;
    }

    public String getFeedbackText() {
        return feedbackText;
    }

    public void setFeedbackText(String feedbackText) {
        this.feedbackText = feedbackText;
    }
}
