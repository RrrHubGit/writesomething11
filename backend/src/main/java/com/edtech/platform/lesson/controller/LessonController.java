
package com.edtech.platform.lesson.controller;

import com.edtech.platform.lesson.dto.LessonRequest;
import com.edtech.platform.lesson.dto.LessonResponse;
import com.edtech.platform.lesson.service.LessonService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/courses/{courseId}/lessons")
public class LessonController {

    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    // Add a lesson to a course (ADMIN only)
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<LessonResponse> createLesson(
            @PathVariable Long courseId,
            @Valid @RequestBody LessonRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(lessonService.createLesson(courseId, request));
    }

    // Get all accessible lessons of a course
    @GetMapping
    public ResponseEntity<List<LessonResponse>> getLessonsByCourse(
            @PathVariable Long courseId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                lessonService.getLessonsByCourse(
                        courseId,
                        authentication != null ? authentication.getName() : null
                )
        );
    }

    // Get a specific accessible lesson
    @GetMapping("/{lessonId}")
    public ResponseEntity<LessonResponse> getLesson(
            @PathVariable Long courseId,
            @PathVariable Long lessonId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                lessonService.getLessonById(
                        courseId,
                        lessonId,
                        authentication != null ? authentication.getName() : null
                )
        );
    }

    // Update a lesson (ADMIN only)
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{lessonId}")
    public ResponseEntity<LessonResponse> updateLesson(
            @PathVariable Long courseId,
            @PathVariable Long lessonId,
            @Valid @RequestBody LessonRequest request
    ) {
        return ResponseEntity.ok(
                lessonService.updateLesson(courseId, lessonId, request)
        );
    }

    // Delete a lesson (ADMIN only)
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{lessonId}")
    public ResponseEntity<String> deleteLesson(
            @PathVariable Long courseId,
            @PathVariable Long lessonId
    ) {
        lessonService.deleteLesson(courseId, lessonId);

        return ResponseEntity.ok("Lesson deleted successfully");
    }
}
