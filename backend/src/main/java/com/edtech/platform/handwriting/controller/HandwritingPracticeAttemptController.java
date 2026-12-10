
package com.edtech.platform.handwriting.controller;

import com.edtech.platform.handwriting.dto.HandwritingAttemptRequest;
import com.edtech.platform.handwriting.dto.HandwritingAttemptResponse;
import com.edtech.platform.handwriting.entity.HandwritingPracticeAttempt;
import com.edtech.platform.handwriting.mapper.HandwritingMapper;
import com.edtech.platform.handwriting.repository.HandwritingFeedbackRepository;
import com.edtech.platform.handwriting.service.HandwritingPracticeAttemptService;
import com.edtech.platform.handwriting.dto.HandwritingPendingSubmissionResponse;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/handwriting/attempts")
public class HandwritingPracticeAttemptController {

    private final HandwritingPracticeAttemptService attemptService;
    private final HandwritingFeedbackRepository feedbackRepository;

    public HandwritingPracticeAttemptController(
            HandwritingPracticeAttemptService attemptService,
            HandwritingFeedbackRepository feedbackRepository
    ) {
        this.attemptService = attemptService;
        this.feedbackRepository = feedbackRepository;
    }

    // Create a new practice attempt

    @PostMapping("/exercise/{exerciseId}")
    public ResponseEntity<HandwritingAttemptResponse> createAttempt(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long exerciseId,
            @Valid @RequestBody HandwritingAttemptRequest request
    ) {
        HandwritingPracticeAttempt attempt =
                attemptService.createAttempt(
                        userDetails.getUsername(),
                        exerciseId,
                        request.getStudentRemarks()
                );

        HandwritingAttemptResponse response =
                HandwritingMapper.toAttemptResponse(
                        attempt,
                        false
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Get all attempts for an exercise belonging to the logged-in student

    @GetMapping("/exercise/{exerciseId}")
    public ResponseEntity<List<HandwritingAttemptResponse>> getMyAttempts(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long exerciseId
    ) {
        List<HandwritingAttemptResponse> responses =
                attemptService.getMyAttempts(
                        userDetails.getUsername(),
                        exerciseId
                )
                .stream()
                .map(attempt -> HandwritingMapper.toAttemptResponse(
                        attempt,
                        feedbackRepository.existsByAttemptId(attempt.getId())
                ))
                .toList();

        return ResponseEntity.ok(responses);
    }

    // Get one attempt belonging to the logged-in student

    @GetMapping("/{attemptId}")
    public ResponseEntity<HandwritingAttemptResponse> getMyAttempt(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long attemptId
    ) {
        HandwritingPracticeAttempt attempt =
                attemptService.getMyAttempt(
                        userDetails.getUsername(),
                        attemptId
                );

        boolean feedbackAvailable =
                feedbackRepository.existsByAttemptId(attemptId);

        return ResponseEntity.ok(
                HandwritingMapper.toAttemptResponse(
                        attempt,
                        feedbackAvailable
                )
        );
    }


@GetMapping("/review/pending")
public ResponseEntity<List<HandwritingPendingSubmissionResponse>>
        getPendingSubmissions(
                @AuthenticationPrincipal UserDetails userDetails
        ) {

    List<HandwritingPendingSubmissionResponse> responses =
            attemptService.getPendingSubmissionResponses(
                    userDetails.getUsername()
            );

    return ResponseEntity.ok(responses);
}



@PostMapping("/{attemptId}/submit")
public ResponseEntity<HandwritingAttemptResponse> submitAttempt(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long attemptId
) {
    HandwritingPracticeAttempt attempt =
            attemptService.submitAttempt(
                    userDetails.getUsername(),
                    attemptId
            );

    boolean feedbackAvailable =
            feedbackRepository.existsByAttemptId(attempt.getId());

    return ResponseEntity.ok(
            HandwritingMapper.toAttemptResponse(
                    attempt,
                    feedbackAvailable
            )
    );
}


@PostMapping("/{attemptId}/review/start")
public ResponseEntity<HandwritingAttemptResponse> startReview(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long attemptId
) {
    HandwritingPracticeAttempt attempt =
            attemptService.startReview(
                    userDetails.getUsername(),
                    attemptId
            );

    boolean feedbackAvailable =
            feedbackRepository.existsByAttemptId(attempt.getId());

    return ResponseEntity.ok(
            HandwritingMapper.toAttemptResponse(
                    attempt,
                    feedbackAvailable
            )
    );
}


}
