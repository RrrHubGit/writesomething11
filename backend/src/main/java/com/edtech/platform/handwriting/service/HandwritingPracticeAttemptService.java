
package com.edtech.platform.handwriting.service;

import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;

import com.edtech.platform.handwriting.dto.HandwritingPendingSubmissionResponse;
import com.edtech.platform.handwriting.entity.HandwritingExercise;
import com.edtech.platform.handwriting.entity.HandwritingPracticeAttempt;
import com.edtech.platform.handwriting.entity.HandwritingSubmissionFile;
import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;
import com.edtech.platform.handwriting.mapper.HandwritingMapper;
import com.edtech.platform.handwriting.repository.HandwritingExerciseRepository;
import com.edtech.platform.handwriting.repository.HandwritingPracticeAttemptRepository;
import com.edtech.platform.handwriting.repository.HandwritingSubmissionFileRepository;

import com.edtech.platform.lesson.entity.Lesson;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class HandwritingPracticeAttemptService {

    private final HandwritingPracticeAttemptRepository attemptRepository;
    private final HandwritingExerciseRepository exerciseRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final HandwritingSubmissionFileRepository fileRepository;

    public HandwritingPracticeAttemptService(
            HandwritingPracticeAttemptRepository attemptRepository,
            HandwritingExerciseRepository exerciseRepository,
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository,
            HandwritingSubmissionFileRepository fileRepository
    ) {
        this.attemptRepository = attemptRepository;
        this.exerciseRepository = exerciseRepository;
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.fileRepository = fileRepository;
    }

    // Create a new handwriting practice attempt

    @Transactional
    public HandwritingPracticeAttempt createAttempt(
            String email,
            Long exerciseId,
            String studentRemarks
    ) {

        User student = findUser(email);

        validateStudentPermission(student);

        // Lock the exercise row to prevent concurrent attempt creation.
        HandwritingExercise exercise = exerciseRepository
                .findActiveExerciseForUpdate(exerciseId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Active exercise not found"
                        )
                );

        validateLessonAccess(student, exercise.getLesson());

        long totalAttempts =
                attemptRepository.countByStudentIdAndExerciseId(
                        student.getId(),
                        exerciseId
                );

        if (totalAttempts >= exercise.getMaximumAttempts()) {
            throw new IllegalStateException(
                    "You have reached the maximum number of attempts"
            );
        }

        HandwritingPracticeAttempt attempt =
                new HandwritingPracticeAttempt();

        attempt.setStudent(student);
        attempt.setExercise(exercise);
        attempt.setAttemptNumber((int) totalAttempts + 1);

        // A new attempt must always begin in progress.
        attempt.setStatus(HandwritingAttemptStatus.IN_PROGRESS);

        attempt.setStudentRemarks(studentRemarks);

        return attemptRepository.save(attempt);
    }

    // Get all attempts belonging to a student for an exercise

    @Transactional(readOnly = true)
    public List<HandwritingPracticeAttempt> getMyAttempts(
            String email,
            Long exerciseId
    ) {

        User student = findUser(email);

        validateStudentPermission(student);

        if (!exerciseRepository.existsById(exerciseId)) {
            throw new IllegalArgumentException(
                    "Exercise not found"
            );
        }

        return attemptRepository
                .findByStudentIdAndExerciseIdOrderByAttemptNumberDesc(
                        student.getId(),
                        exerciseId
                );
    }

    // Get one attempt belonging to the logged-in student

    @Transactional(readOnly = true)
    public HandwritingPracticeAttempt getMyAttempt(
            String email,
            Long attemptId
    ) {

        User student = findUser(email);

        validateStudentPermission(student);

        return attemptRepository.findByIdAndStudentId(
                attemptId,
                student.getId()
        ).orElseThrow(() ->
                new IllegalArgumentException(
                        "Attempt not found"
                )
        );
    }

    // Find user by email

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User not found"
                        )
                );
    }

    // Only students can submit and access their practice attempts

    private void validateStudentPermission(User user) {

        if (user.getRole() != UserRole.STUDENT) {
            throw new IllegalStateException(
                    "Only students can perform this operation"
            );
        }
    }

    // Validate lesson access using existing enrollment rules

    private void validateLessonAccess(
            User student,
            Lesson lesson
    ) {

        if (lesson.isFreePreview()) {
            return;
        }

        enrollmentRepository
                .findByUserIdAndCourseIdAndStatus(
                        student.getId(),
                        lesson.getCourse().getId(),
                        EnrollmentStatus.ACTIVE
                )
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Active course enrollment required"
                        )
                );
    }

    // Get pending submissions for an authorized evaluator

    @Transactional(readOnly = true)
    public List<HandwritingPracticeAttempt> getPendingSubmissions(
            String email
    ) {

        User evaluator = findUser(email);

        if (evaluator.getRole() == UserRole.ADMIN) {

            return attemptRepository
                    .findByStatusOrderBySubmittedAtAsc(
                            HandwritingAttemptStatus.SUBMITTED
                    );
        }

        if (evaluator.getRole() == UserRole.TEACHER) {

            return attemptRepository
                    .findByExercise_CreatedBy_IdAndStatusOrderBySubmittedAtAsc(
                            evaluator.getId(),
                            HandwritingAttemptStatus.SUBMITTED
                    );
        }

        throw new IllegalStateException(
                "You are not authorized to review handwriting submissions"
        );
    }

    // Submit a practice attempt

    @Transactional
    public HandwritingPracticeAttempt submitAttempt(
            String email,
            Long attemptId
    ) {

        User student = findUser(email);

        validateStudentPermission(student);

        HandwritingPracticeAttempt attempt =
                attemptRepository.findByIdAndStudentId(
                        attemptId,
                        student.getId()
                ).orElseThrow(() ->
                        new IllegalArgumentException(
                                "Handwriting attempt not found"
                        )
                );

        if (attempt.getStatus() != HandwritingAttemptStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "Only in-progress attempts can be submitted"
            );
        }

        if (!fileRepository.existsByAttemptId(attemptId)) {
            throw new IllegalStateException(
                    "Upload at least one handwriting file before submitting"
            );
        }

        attempt.setSubmittedAt(LocalDateTime.now());

        attempt.setStatus(
                HandwritingAttemptStatus.SUBMITTED
        );

        return attemptRepository.save(attempt);
    }

    // Start reviewing a submitted attempt

    @Transactional
    public HandwritingPracticeAttempt startReview(
            String email,
            Long attemptId
    ) {

        User evaluator = findUser(email);

        HandwritingPracticeAttempt attempt =
                attemptRepository.findById(attemptId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Handwriting attempt not found"
                                )
                        );

        if (evaluator.getRole() != UserRole.ADMIN &&
                evaluator.getRole() != UserRole.TEACHER) {

            throw new IllegalStateException(
                    "You are not authorized to review submissions"
            );
        }

        if (evaluator.getRole() == UserRole.TEACHER &&
                !attempt.getExercise().getCreatedBy().getId()
                        .equals(evaluator.getId())) {

            throw new IllegalStateException(
                    "You can only review submissions for your own exercises"
            );
        }

        if (attempt.getStatus() != HandwritingAttemptStatus.SUBMITTED) {
            throw new IllegalStateException(
                    "Only submitted attempts can enter review"
            );
        }

        attempt.setStatus(
                HandwritingAttemptStatus.UNDER_REVIEW
        );

        return attemptRepository.save(attempt);
    }

    // Get pending submissions with their uploaded file metadata

    @Transactional(readOnly = true)
    public List<HandwritingPendingSubmissionResponse>
            getPendingSubmissionResponses(String email) {

        List<HandwritingPracticeAttempt> pendingAttempts =
                getPendingSubmissions(email);

        return pendingAttempts.stream()
                .map(attempt -> {

                    List<HandwritingSubmissionFile> files =
                            fileRepository
                                    .findByAttemptIdOrderByUploadedAtAsc(
                                            attempt.getId()
                                    );

                    return HandwritingMapper.toPendingSubmissionResponse(
                            attempt,
                            files
                    );
                })
                .collect(Collectors.toList());
    }
}
