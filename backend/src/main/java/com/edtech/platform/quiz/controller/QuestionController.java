
package com.edtech.platform.quiz.controller;

import com.edtech.platform.quiz.dto.QuestionRequest;
import com.edtech.platform.quiz.dto.QuestionResponse;
import com.edtech.platform.quiz.service.QuestionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    // Admin: Create a question
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/questions")
    public ResponseEntity<QuestionResponse> createQuestion(
            @Valid @RequestBody QuestionRequest request) {

        QuestionResponse response =
                questionService.createQuestion(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Authenticated student: Get accessible quiz questions
    @GetMapping("/quizzes/{quizId}/questions")
    public ResponseEntity<List<QuestionResponse>> getQuestionsByQuiz(
            @PathVariable Long quizId,
            Authentication authentication) {

        return ResponseEntity.ok(
                questionService.getQuestionsByQuiz(
                        quizId,
                        authentication.getName()
                )
        );
    }

    // Admin: Get all questions for a quiz (with correct flag)
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/quizzes/{quizId}/questions")
    public ResponseEntity<List<QuestionResponse>> getQuestionsByQuizAdmin(
            @PathVariable Long quizId) {
        return ResponseEntity.ok(
                questionService.getQuestionsByQuizAdmin(quizId)
        );
    }

    // Admin: Get a question by ID
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/questions/{questionId}")
    public ResponseEntity<QuestionResponse> getQuestionById(
            @PathVariable Long questionId) {

        return ResponseEntity.ok(
                questionService.getQuestionById(questionId)
        );
    }

    // Admin: Update a question
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/questions/{questionId}")
    public ResponseEntity<QuestionResponse> updateQuestion(
            @PathVariable Long questionId,
            @Valid @RequestBody QuestionRequest request) {

        return ResponseEntity.ok(
                questionService.updateQuestion(questionId, request)
        );
    }

    // Admin: Soft-delete a question
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/questions/{questionId}")
    public ResponseEntity<Void> deleteQuestion(
            @PathVariable Long questionId) {

        questionService.deleteQuestion(questionId);

        return ResponseEntity.noContent().build();
    }
}
