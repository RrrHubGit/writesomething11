
package com.edtech.platform.quiz.dto;

import java.time.LocalDateTime;
import java.util.List;

public class QuestionResponse {

    private Long id;
    private Long quizId;
    private String questionText;
    private Integer marks;
    private Integer questionOrder;
    private List<QuestionOptionResponse> options;
    private LocalDateTime createdAt;

    public QuestionResponse(
            Long id,
            Long quizId,
            String questionText,
            Integer marks,
            Integer questionOrder,
            List<QuestionOptionResponse> options,
            LocalDateTime createdAt
    ) {
        this.id = id;
        this.quizId = quizId;
        this.questionText = questionText;
        this.marks = marks;
        this.questionOrder = questionOrder;
        this.options = options;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getQuizId() {
        return quizId;
    }

    public String getQuestionText() {
        return questionText;
    }

    public Integer getMarks() {
        return marks;
    }

    public Integer getQuestionOrder() {
        return questionOrder;
    }

    public List<QuestionOptionResponse> getOptions() {
        return options;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
