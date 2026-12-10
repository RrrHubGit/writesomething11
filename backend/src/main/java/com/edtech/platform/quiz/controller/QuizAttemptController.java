
package com.edtech.platform.quiz.controller;

import com.edtech.platform.quiz.dto.QuizAnswerRequest;
import com.edtech.platform.quiz.dto.QuizAttemptResponse;
import com.edtech.platform.quiz.dto.QuizAttemptHistoryResponse;
import com.edtech.platform.quiz.dto.QuizResultResponse;
import com.edtech.platform.quiz.service.QuizAttemptService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quizzes")
public class QuizAttemptController {

    private final QuizAttemptService quizAttemptService;

    public QuizAttemptController(QuizAttemptService quizAttemptService) {
        this.quizAttemptService = quizAttemptService;
    }

    // Start a quiz
    @PostMapping("/{quizId}/attempts")
    public ResponseEntity<QuizAttemptResponse> startAttempt(
            @PathVariable Long quizId,
            Authentication authentication) {

        QuizAttemptResponse response =
                quizAttemptService.startAttempt(
                        authentication.getName(),
                        quizId
                );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Save or update an answer
    @PostMapping("/attempts/{attemptId}/answers")
    public ResponseEntity<Void> saveAnswer(
            @PathVariable Long attemptId,
            @Valid @RequestBody QuizAnswerRequest request,
            Authentication authentication) {

        quizAttemptService.saveAnswer(
                authentication.getName(),
                attemptId,
                request
        );

        return ResponseEntity.ok().build();
    }

    // Submit quiz
    @PostMapping("/attempts/{attemptId}/submit")
    public ResponseEntity<QuizResultResponse> submitAttempt(
            @PathVariable Long attemptId,
            Authentication authentication) {

        QuizResultResponse response =
                quizAttemptService.submitAttempt(
                        authentication.getName(),
                        attemptId
                );

        return ResponseEntity.ok(response);
    }

    // View attempt history
    @GetMapping("/{quizId}/attempts/history")
    public ResponseEntity<List<QuizAttemptHistoryResponse>> getAttemptHistory(
            @PathVariable Long quizId,
            Authentication authentication) {

        List<QuizAttemptHistoryResponse> response =
                quizAttemptService.getAttemptHistory(
                        authentication.getName(),
                        quizId
                );

        return ResponseEntity.ok(response);
    }

    // View individual attempt result
    @GetMapping("/attempts/{attemptId}/result")
    public ResponseEntity<QuizResultResponse> getAttemptResult(
            @PathVariable Long attemptId,
            Authentication authentication) {

        QuizResultResponse response =
                quizAttemptService.getAttemptResult(
                        authentication.getName(),
                        attemptId
                );

        return ResponseEntity.ok(response);
    }
}
