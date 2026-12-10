
package com.edtech.platform.handwriting.service;

import com.edtech.platform.handwriting.entity.HandwritingFeedback;
import com.edtech.platform.handwriting.entity.HandwritingPracticeAttempt;
import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;
import com.edtech.platform.handwriting.repository.HandwritingFeedbackRepository;
import com.edtech.platform.handwriting.repository.HandwritingPracticeAttemptRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HandwritingFeedbackService {

    private final HandwritingFeedbackRepository feedbackRepository;
    private final HandwritingPracticeAttemptRepository attemptRepository;
    private final UserRepository userRepository;

    public HandwritingFeedbackService(
            HandwritingFeedbackRepository feedbackRepository,
            HandwritingPracticeAttemptRepository attemptRepository,
            UserRepository userRepository
    ) {
        this.feedbackRepository = feedbackRepository;
        this.attemptRepository = attemptRepository;
        this.userRepository = userRepository;
    }

    // Submit feedback for a student's practice attempt

    @Transactional
    public HandwritingFeedback submitFeedback(
            String email,
            Long attemptId,
            Double score,
            String feedbackText
    ) {
        User reviewer = findUser(email);

        validateReviewer(reviewer);

        HandwritingPracticeAttempt attempt =
                attemptRepository.findById(attemptId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Practice attempt not found"
                                )
                        );

        validateAttempt(attempt);

        validateReviewerAccess(reviewer, attempt);

        if (feedbackRepository.existsByAttemptId(attemptId)) {
            throw new IllegalStateException(
                    "Feedback has already been submitted for this attempt"
            );
        }

        validateFeedback(score, feedbackText);

        HandwritingFeedback feedback = new HandwritingFeedback();

        feedback.setAttempt(attempt);
        feedback.setReviewedBy(reviewer);
        feedback.setScore(score);
        feedback.setFeedbackText(feedbackText.trim());

        attempt.setStatus(HandwritingAttemptStatus.REVIEWED);

        attemptRepository.save(attempt);

        return feedbackRepository.save(feedback);
    }

    // Retrieve feedback for a student's own attempt

    @Transactional(readOnly = true)
    public HandwritingFeedback getMyFeedback(
            String email,
            Long attemptId
    ) {
        User student = findUser(email);

        if (student.getRole() != UserRole.STUDENT) {
            throw new IllegalStateException(
                    "Only students can access this operation"
            );
        }

        HandwritingPracticeAttempt attempt =
                attemptRepository.findByIdAndStudentId(
                        attemptId,
                        student.getId()
                ).orElseThrow(() ->
                        new IllegalArgumentException(
                                "Practice attempt not found"
                        )
                );

        return feedbackRepository.findByAttemptId(attempt.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Feedback is not available yet"
                        )
                );
    }

    // Retrieve feedback submitted by the logged-in reviewer

    @Transactional(readOnly = true)
    public HandwritingFeedback getReviewedFeedback(
            String email,
            Long feedbackId
    ) {
        User reviewer = findUser(email);

        validateReviewer(reviewer);

        if (reviewer.getRole() == UserRole.ADMIN) {
            return feedbackRepository.findById(feedbackId)
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "Feedback not found"
                            )
                    );
        }

        return feedbackRepository
                .findByIdAndReviewedById(
                        feedbackId,
                        reviewer.getId()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Feedback not found or access denied"
                        )
                );
    }

    // Find user by email

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found")
                );
    }

    // Only teachers and admins can review attempts

    private void validateReviewer(User user) {
        if (user.getRole() != UserRole.TEACHER
                && user.getRole() != UserRole.ADMIN) {
            throw new IllegalStateException(
                    "Only teachers and admins can provide handwriting feedback"
            );
        }
    }

    // Validate attempt status

    private void validateAttempt(
            HandwritingPracticeAttempt attempt
    ) {
        if (attempt.getStatus() != HandwritingAttemptStatus.UNDER_REVIEW) {
            throw new IllegalStateException(
                    "Feedback can only be submitted for attempts under review"
            );
        }
    }

    // Validate reviewer ownership and access

    private void validateReviewerAccess(
            User reviewer,
            HandwritingPracticeAttempt attempt
    ) {
        // Admins can review submissions from all exercises.

        if (reviewer.getRole() == UserRole.ADMIN) {
            return;
        }

        // Teachers can review only their own exercises.

        if (reviewer.getRole() == UserRole.TEACHER) {

            Long exerciseCreatorId =
                    attempt.getExercise().getCreatedBy().getId();

            if (!exerciseCreatorId.equals(reviewer.getId())) {
                throw new IllegalStateException(
                        "You can only evaluate submissions for your own exercises"
                );
            }

            return;
        }

        throw new IllegalStateException(
                "You are not authorized to evaluate this submission"
        );
    }

    // Validate feedback details

    private void validateFeedback(
            Double score,
            String feedbackText
    ) {
        if (score == null || score < 0 || score > 100) {
            throw new IllegalArgumentException(
                    "Score must be between 0 and 100"
            );
        }

        if (feedbackText == null || feedbackText.isBlank()) {
            throw new IllegalArgumentException(
                    "Feedback text is required"
            );
        }

        if (feedbackText.trim().length() > 5000) {
            throw new IllegalArgumentException(
                    "Feedback cannot exceed 5000 characters"
            );
        }
    }
}
