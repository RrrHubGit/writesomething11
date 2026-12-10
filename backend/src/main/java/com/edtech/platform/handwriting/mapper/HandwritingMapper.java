
package com.edtech.platform.handwriting.mapper;

import com.edtech.platform.handwriting.dto.*;
import com.edtech.platform.handwriting.entity.*;
import com.edtech.platform.handwriting.entity.HandwritingPracticeAttempt;
import com.edtech.platform.handwriting.entity.HandwritingSubmissionFile;

import java.util.List;

public class HandwritingMapper {

    private HandwritingMapper() {
    }

    // Exercise Entity -> Exercise Response

    public static HandwritingExerciseResponse toExerciseResponse(
            HandwritingExercise exercise
    ) {
        HandwritingExerciseResponse response =
                new HandwritingExerciseResponse();

        response.setId(exercise.getId());
        response.setTitle(exercise.getTitle());
        response.setDescription(exercise.getDescription());
        response.setExerciseType(exercise.getExerciseType());
        response.setDifficulty(exercise.getDifficulty());
        response.setInstructions(exercise.getInstructions());
        response.setReferenceFileUrl(exercise.getReferenceFileUrl());
        response.setMaximumAttempts(exercise.getMaximumAttempts());
        response.setActive(exercise.isActive());

        response.setLessonId(exercise.getLesson().getId());
        response.setLessonTitle(exercise.getLesson().getTitle());

        response.setCreatedByName(
                exercise.getCreatedBy().getFullName()
        );

        response.setCreatedAt(exercise.getCreatedAt());
        response.setUpdatedAt(exercise.getUpdatedAt());

        return response;
    }

    // Attempt Entity -> Attempt Response

    public static HandwritingAttemptResponse toAttemptResponse(
            HandwritingPracticeAttempt attempt,
            boolean feedbackAvailable
    ) {
        HandwritingAttemptResponse response =
                new HandwritingAttemptResponse();

        response.setId(attempt.getId());

        response.setExerciseId(
                attempt.getExercise().getId()
        );

        response.setExerciseTitle(
                attempt.getExercise().getTitle()
        );

        response.setAttemptNumber(attempt.getAttemptNumber());
        response.setStatus(attempt.getStatus());
        response.setStudentRemarks(attempt.getStudentRemarks());
        response.setSubmittedAt(attempt.getSubmittedAt());
        response.setFeedbackAvailable(feedbackAvailable);

        return response;
    }

    // Submission File Entity -> File Response

    public static HandwritingSubmissionFileResponse toFileResponse(
            HandwritingSubmissionFile file
    ) {
        HandwritingSubmissionFileResponse response =
                new HandwritingSubmissionFileResponse();

        response.setId(file.getId());

        response.setAttemptId(
                file.getAttempt().getId()
        );

        response.setOriginalFilename(file.getOriginalFilename());
        response.setContentType(file.getContentType());
        response.setFileSize(file.getFileSize());
        response.setUploadedAt(file.getUploadedAt());

        return response;
    }

    // Feedback Entity -> Feedback Response

    public static HandwritingFeedbackResponse toFeedbackResponse(
            HandwritingFeedback feedback
    ) {
        HandwritingFeedbackResponse response =
                new HandwritingFeedbackResponse();

        response.setId(feedback.getId());

        response.setAttemptId(
                feedback.getAttempt().getId()
        );

        response.setStudentName(
                feedback.getAttempt().getStudent().getFullName()
        );

        response.setReviewerName(
                feedback.getReviewedBy().getFullName()
        );

        response.setScore(feedback.getScore());
        response.setFeedbackText(feedback.getFeedbackText());
        response.setReviewedAt(feedback.getReviewedAt());

        return response;
    }


public static HandwritingPendingSubmissionResponse toPendingSubmissionResponse(
        HandwritingPracticeAttempt attempt,
        List<HandwritingSubmissionFile> files
) {
    HandwritingPendingSubmissionResponse response =
            new HandwritingPendingSubmissionResponse();

    response.setAttemptId(attempt.getId());
    response.setStudentId(attempt.getStudent().getId());
    response.setStudentName(attempt.getStudent().getFullName());

    response.setExerciseId(attempt.getExercise().getId());
    response.setExerciseTitle(attempt.getExercise().getTitle());

    response.setAttemptNumber(attempt.getAttemptNumber());
    response.setStatus(attempt.getStatus());
    response.setStudentRemarks(attempt.getStudentRemarks());
    response.setSubmittedAt(attempt.getSubmittedAt());

    response.setFiles(
            files.stream()
                    .map(HandwritingMapper::toFileResponse)
                    .toList()
    );

    return response;
}

}
