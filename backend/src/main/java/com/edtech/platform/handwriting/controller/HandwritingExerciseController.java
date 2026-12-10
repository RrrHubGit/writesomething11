
package com.edtech.platform.handwriting.controller;

import com.edtech.platform.handwriting.dto.HandwritingExerciseRequest;
import com.edtech.platform.handwriting.dto.HandwritingExerciseResponse;
import com.edtech.platform.handwriting.entity.HandwritingExercise;
import com.edtech.platform.handwriting.mapper.HandwritingMapper;
import com.edtech.platform.handwriting.service.HandwritingExerciseService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/handwriting/exercises")
public class HandwritingExerciseController {

    private final HandwritingExerciseService exerciseService;

    public HandwritingExerciseController(
            HandwritingExerciseService exerciseService
    ) {
        this.exerciseService = exerciseService;
    }

    // Create a handwriting exercise
    // Teacher/Admin only

    @PostMapping("/lesson/{lessonId}")
    public ResponseEntity<HandwritingExerciseResponse> createExercise(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long lessonId,
            @Valid @RequestBody HandwritingExerciseRequest request
    ) {
        HandwritingExercise exercise = exerciseService.createExercise(
                userDetails.getUsername(),
                lessonId,
                request.getTitle(),
                request.getDescription(),
                request.getExerciseType(),
                request.getDifficulty(),
                request.getInstructions(),
                request.getReferenceFileUrl(),
                request.getMaximumAttempts()
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(HandwritingMapper.toExerciseResponse(exercise));
    }

    // Update a handwriting exercise
    // Owner teacher/Admin only

    @PutMapping("/{exerciseId}")
    public ResponseEntity<HandwritingExerciseResponse> updateExercise(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long exerciseId,
            @Valid @RequestBody HandwritingExerciseRequest request
    ) {
        HandwritingExercise exercise = exerciseService.updateExercise(
                userDetails.getUsername(),
                exerciseId,
                request.getTitle(),
                request.getDescription(),
                request.getExerciseType(),
                request.getDifficulty(),
                request.getInstructions(),
                request.getReferenceFileUrl(),
                request.getMaximumAttempts()
        );

        return ResponseEntity.ok(
                HandwritingMapper.toExerciseResponse(exercise)
        );
    }

    // Get active exercises belonging to a lesson

    @GetMapping("/lesson/{lessonId}")
    public ResponseEntity<List<HandwritingExerciseResponse>>
    getActiveExercises(
            @PathVariable Long lessonId
    ) {
        List<HandwritingExerciseResponse> responses =
                exerciseService.getActiveExercisesByLesson(lessonId)
                        .stream()
                        .map(HandwritingMapper::toExerciseResponse)
                        .toList();

        return ResponseEntity.ok(responses);
    }

    // Get one active exercise

    @GetMapping("/{exerciseId}")
    public ResponseEntity<HandwritingExerciseResponse> getExercise(
            @PathVariable Long exerciseId
    ) {
        HandwritingExercise exercise =
                exerciseService.getActiveExercise(exerciseId);

        return ResponseEntity.ok(
                HandwritingMapper.toExerciseResponse(exercise)
        );
    }

    // Get all exercises, including inactive ones
    // Teacher/Admin only

    @GetMapping("/lesson/{lessonId}/manage")
    public ResponseEntity<List<HandwritingExerciseResponse>>
    getAllExercises(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long lessonId
    ) {
        List<HandwritingExerciseResponse> responses =
                exerciseService.getAllExercisesByLesson(
                        userDetails.getUsername(),
                        lessonId
                )
                .stream()
                .map(HandwritingMapper::toExerciseResponse)
                .toList();

        return ResponseEntity.ok(responses);
    }

    // Activate or deactivate an exercise
    // Owner teacher/Admin only

    @PatchMapping("/{exerciseId}/status")
    public ResponseEntity<HandwritingExerciseResponse> updateStatus(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long exerciseId,
            @RequestParam boolean active
    ) {
        HandwritingExercise exercise =
                exerciseService.updateExerciseStatus(
                        userDetails.getUsername(),
                        exerciseId,
                        active
                );

        return ResponseEntity.ok(
                HandwritingMapper.toExerciseResponse(exercise)
        );
    }
}
