
package com.edtech.platform.quiz.controller;

import com.edtech.platform.quiz.dto.QuizRequest;
import com.edtech.platform.quiz.dto.QuizResponse;
import com.edtech.platform.quiz.service.QuizService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class QuizController {

    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    // Admin: Create quiz
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/quizzes")
    public ResponseEntity<QuizResponse> createQuiz(
            @Valid @RequestBody QuizRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(quizService.createQuiz(request));
    }

    // Admin: Get all quizzes
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/quizzes")
    public ResponseEntity<List<QuizResponse>> getAllQuizzes() {

        return ResponseEntity.ok(
                quizService.getAllQuizzes()
        );
    }

    // Admin: Get quizzes by lesson
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/lessons/{lessonId}/quizzes")
    public ResponseEntity<List<QuizResponse>> getQuizzesByLesson(
            @PathVariable Long lessonId
    ) {
        return ResponseEntity.ok(
                quizService.getQuizzesByLesson(lessonId)
        );
    }

    // Student / Authenticated: Get published quizzes for a lesson
    @GetMapping("/lessons/{lessonId}/quizzes")
    public ResponseEntity<List<QuizResponse>> getPublishedQuizzesByLesson(
            @PathVariable Long lessonId
    ) {
        return ResponseEntity.ok(
                quizService.getPublishedQuizzesByLesson(lessonId)
        );
    }

    // Student / Authenticated: Get single published quiz metadata by ID
    @GetMapping("/quizzes/{quizId:[0-9]+}")
    public ResponseEntity<QuizResponse> getPublishedQuizById(
            @PathVariable Long quizId
    ) {
        return ResponseEntity.ok(
                quizService.getPublishedQuizById(quizId)
        );
    }

    // Admin: Get quiz by ID
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/quizzes/{quizId}")
    public ResponseEntity<QuizResponse> getQuizById(
            @PathVariable Long quizId
    ) {
        return ResponseEntity.ok(
                quizService.getQuizById(quizId)
        );
    }

    // Admin: Update quiz
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/quizzes/{quizId}")
    public ResponseEntity<QuizResponse> updateQuiz(
            @PathVariable Long quizId,
            @Valid @RequestBody QuizRequest request
    ) {
        return ResponseEntity.ok(
                quizService.updateQuiz(quizId, request)
        );
    }

    // Admin: Delete quiz
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/quizzes/{quizId}")
    public ResponseEntity<Void> deleteQuiz(
            @PathVariable Long quizId
    ) {
        quizService.deleteQuiz(quizId);
        return ResponseEntity.noContent().build();
    }

    // Admin: Publish or unpublish quiz
    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/quizzes/{quizId}/publish")
    public ResponseEntity<QuizResponse> updatePublishStatus(
            @PathVariable Long quizId,
            @RequestParam boolean published
    ) {
        return ResponseEntity.ok(
                quizService.updatePublishStatus(quizId, published)
        );
    }
}
