
package com.edtech.platform.quiz.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class QuestionOptionResponse {

    private Long id;
    private String optionText;
    private Boolean correct;

    public QuestionOptionResponse(Long id, String optionText) {
        this.id = id;
        this.optionText = optionText;
    }

    public QuestionOptionResponse(Long id, String optionText, Boolean correct) {
        this.id = id;
        this.optionText = optionText;
        this.correct = correct;
    }

    public Long getId() {
        return id;
    }

    public String getOptionText() {
        return optionText;
    }

    public Boolean getCorrect() {
        return correct;
    }
}
