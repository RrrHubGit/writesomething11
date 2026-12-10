
package com.edtech.platform.quiz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class QuestionOptionRequest {

    @NotBlank(message = "Option text is required")
    @Size(max = 1000, message = "Option text cannot exceed 1000 characters")
    private String optionText;

    private boolean correct;

    public String getOptionText() {
        return optionText;
    }

    public void setOptionText(String optionText) {
        this.optionText = optionText;
    }

    public boolean isCorrect() {
        return correct;
    }

    public void setCorrect(boolean correct) {
        this.correct = correct;
    }
}
