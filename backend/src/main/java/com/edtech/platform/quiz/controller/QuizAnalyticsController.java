
package com.edtech.platform.quiz.controller;

import com.edtech.platform.quiz.dto.QuizAnalyticsResponse;
import com.edtech.platform.quiz.service.QuizAnalyticsService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@RequestMapping("/api/admin/analytics/quizzes")
@PreAuthorize("hasRole('ADMIN')")
public class QuizAnalyticsController {

    private final QuizAnalyticsService quizAnalyticsService;

    public QuizAnalyticsController(
            QuizAnalyticsService quizAnalyticsService) {

        this.quizAnalyticsService = quizAnalyticsService;
    }

    // Get analytics for all quizzes
    @GetMapping
    public ResponseEntity<List<QuizAnalyticsResponse>> getAllQuizAnalytics() {

        List<QuizAnalyticsResponse> response =
                quizAnalyticsService.getAllQuizAnalytics();

        return ResponseEntity.ok(response);
    }

    // Get analytics for a specific quiz
    @GetMapping("/{quizId}")
    public ResponseEntity<QuizAnalyticsResponse> getQuizAnalytics(
            @PathVariable Long quizId) {

        QuizAnalyticsResponse response =
                quizAnalyticsService.getQuizAnalytics(quizId);

        return ResponseEntity.ok(response);
    }
}
