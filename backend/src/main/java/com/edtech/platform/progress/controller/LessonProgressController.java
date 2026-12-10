package com.edtech.platform.progress.controller;

import com.edtech.platform.progress.dto.AdminStudentCourseProgressResponse;
import com.edtech.platform.progress.dto.CourseProgressResponse;
import com.edtech.platform.progress.dto.LessonProgressResponse;
import com.edtech.platform.progress.dto.LessonStudyUpdateRequest;
import com.edtech.platform.progress.service.LessonProgressService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/progress")
public class LessonProgressController {

    private final LessonProgressService progressService;

    public LessonProgressController(LessonProgressService progressService) {
        this.progressService = progressService;
    }

    @PostMapping("/lessons/{lessonId}/complete")
    public ResponseEntity<LessonProgressResponse> markLessonCompleted(
            @PathVariable Long lessonId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.markLessonCompleted(authentication.getName(), lessonId)
        );
    }

    @DeleteMapping("/lessons/{lessonId}/complete")
    public ResponseEntity<LessonProgressResponse> unmarkLessonCompleted(
            @PathVariable Long lessonId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.unmarkLessonCompleted(authentication.getName(), lessonId)
        );
    }

    @PostMapping("/lessons/{lessonId}/access")
    public ResponseEntity<LessonProgressResponse> recordLessonAccess(
            @PathVariable Long lessonId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.recordLessonAccess(authentication.getName(), lessonId)
        );
    }

    @PatchMapping("/lessons/{lessonId}/study")
    public ResponseEntity<LessonProgressResponse> updateStudyState(
            @PathVariable Long lessonId,
            @RequestBody LessonStudyUpdateRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.updateLessonStudyState(authentication.getName(), lessonId, request)
        );
    }

    @GetMapping("/courses/{courseId}")
    public ResponseEntity<List<LessonProgressResponse>> getCourseProgress(
            @PathVariable Long courseId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.getCourseProgress(authentication.getName(), courseId)
        );
    }

    @GetMapping("/courses/{courseId}/summary")
    public ResponseEntity<CourseProgressResponse> getCourseProgressSummary(
            @PathVariable Long courseId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.getCourseProgressSummary(authentication.getName(), courseId)
        );
    }

    @GetMapping("/courses/{courseId}/percentage")
    public ResponseEntity<Map<String, Object>> calculateCourseProgress(
            @PathVariable Long courseId,
            Authentication authentication
    ) {
        double percentage = progressService.calculateCourseProgress(
                authentication.getName(),
                courseId
        );
        return ResponseEntity.ok(Map.of(
                "courseId", courseId,
                "progressPercentage", percentage
        ));
    }

    @GetMapping("/my")
    public ResponseEntity<List<CourseProgressResponse>> getMyAllCoursesProgress(
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.getMyAllCoursesProgress(authentication.getName())
        );
    }

    @GetMapping("/my/recent")
    public ResponseEntity<List<LessonProgressResponse>> getMyRecentActivity(
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                progressService.getMyRecentActivity(authentication.getName())
        );
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/courses/{courseId}")
    public ResponseEntity<List<AdminStudentCourseProgressResponse>> getCourseProgressOverviewAdmin(
            @PathVariable Long courseId
    ) {
        return ResponseEntity.ok(
                progressService.getCourseProgressOverviewAdmin(courseId)
        );
    }
}
