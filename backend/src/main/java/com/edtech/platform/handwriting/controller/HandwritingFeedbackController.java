
package com.edtech.platform.handwriting.controller;

import com.edtech.platform.handwriting.dto.HandwritingFeedbackRequest;
import com.edtech.platform.handwriting.dto.HandwritingFeedbackResponse;
import com.edtech.platform.handwriting.entity.HandwritingFeedback;
import com.edtech.platform.handwriting.mapper.HandwritingMapper;
import com.edtech.platform.handwriting.service.HandwritingFeedbackService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/handwriting/feedback")
public class HandwritingFeedbackController {

    private final HandwritingFeedbackService feedbackService;

    public HandwritingFeedbackController(
            HandwritingFeedbackService feedbackService
    ) {
        this.feedbackService = feedbackService;
    }

    // Teacher/Admin submits manual feedback for a practice attempt

    @PostMapping("/attempt/{attemptId}")
    public ResponseEntity<HandwritingFeedbackResponse> submitFeedback(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long attemptId,
            @Valid @RequestBody HandwritingFeedbackRequest request
    ) {
        HandwritingFeedback feedback =
                feedbackService.submitFeedback(
                        userDetails.getUsername(),
                        attemptId,
                        request.getScore(),
                        request.getFeedbackText()
                );

        return ResponseEntity.ok(
                HandwritingMapper.toFeedbackResponse(feedback)
        );
    }

    // Student retrieves feedback for their own attempt

    @GetMapping("/attempt/{attemptId}")
    public ResponseEntity<HandwritingFeedbackResponse> getMyFeedback(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long attemptId
    ) {
        HandwritingFeedback feedback =
                feedbackService.getMyFeedback(
                        userDetails.getUsername(),
                        attemptId
                );

        return ResponseEntity.ok(
                HandwritingMapper.toFeedbackResponse(feedback)
        );
    }

    // Teacher retrieves feedback they submitted.
    // Admin can retrieve any feedback.

    @GetMapping("/{feedbackId}")
    public ResponseEntity<HandwritingFeedbackResponse> getReviewedFeedback(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long feedbackId
    ) {
        HandwritingFeedback feedback =
                feedbackService.getReviewedFeedback(
                        userDetails.getUsername(),
                        feedbackId
                );

        return ResponseEntity.ok(
                HandwritingMapper.toFeedbackResponse(feedback)
        );
    }
}
