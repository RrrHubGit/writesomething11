
package com.edtech.platform.quiz.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class QuizAnswerRequest {

    @NotNull(message = "Question ID is required")
    @Min(value = 1, message = "Invalid question ID")
    private Long questionId;

    @NotNull(message = "Selected option ID is required")
    @Min(value = 1, message = "Invalid option ID")
    private Long selectedOptionId;

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public Long getSelectedOptionId() {
        return selectedOptionId;
    }

    public void setSelectedOptionId(Long selectedOptionId) {
        this.selectedOptionId = selectedOptionId;
    }
}
