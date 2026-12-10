
package com.edtech.platform.handwriting.service;

import com.edtech.platform.handwriting.entity.HandwritingExercise;
import com.edtech.platform.handwriting.enums.HandwritingDifficulty;
import com.edtech.platform.handwriting.enums.HandwritingExerciseType;
import com.edtech.platform.handwriting.repository.HandwritingExerciseRepository;
import com.edtech.platform.lesson.entity.Lesson;
import com.edtech.platform.lesson.repository.LessonRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class HandwritingExerciseService {

    private final HandwritingExerciseRepository exerciseRepository;
    private final LessonRepository lessonRepository;
    private final UserRepository userRepository;

    public HandwritingExerciseService(
            HandwritingExerciseRepository exerciseRepository,
            LessonRepository lessonRepository,
            UserRepository userRepository
    ) {
        this.exerciseRepository = exerciseRepository;
        this.lessonRepository = lessonRepository;
        this.userRepository = userRepository;
    }

    // Create a new exercise

    @Transactional
    public HandwritingExercise createExercise(
            String email,
            Long lessonId,
            String title,
            String description,
            HandwritingExerciseType exerciseType,
            HandwritingDifficulty difficulty,
            String instructions,
            String referenceFileUrl,
            Integer maximumAttempts
    ) {
        User user = findUser(email);

        validateManagementPermission(user);

        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lesson not found"));

        validateExerciseDetails(title, instructions, maximumAttempts);

        if (exerciseRepository.existsByLessonIdAndTitleIgnoreCase(
                lessonId, title.trim())) {
            throw new IllegalArgumentException(
                    "An exercise with this title already exists in this lesson"
            );
        }

        HandwritingExercise exercise = new HandwritingExercise();

        exercise.setTitle(title.trim());
        exercise.setDescription(description);
        exercise.setExerciseType(exerciseType);
        exercise.setDifficulty(difficulty);
        exercise.setInstructions(instructions);
        exercise.setReferenceFileUrl(referenceFileUrl);
        exercise.setMaximumAttempts(maximumAttempts);
        exercise.setLesson(lesson);
        exercise.setCreatedBy(user);
        exercise.setActive(true);

        return exerciseRepository.save(exercise);
    }

    // Update an existing exercise

    @Transactional
    public HandwritingExercise updateExercise(
            String email,
            Long exerciseId,
            String title,
            String description,
            HandwritingExerciseType exerciseType,
            HandwritingDifficulty difficulty,
            String instructions,
            String referenceFileUrl,
            Integer maximumAttempts
    ) {
        User user = findUser(email);

        HandwritingExercise exercise = exerciseRepository.findById(exerciseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Exercise not found"));

        validateExerciseOwnership(user, exercise);
        validateExerciseDetails(title, instructions, maximumAttempts);

        if (!exercise.getTitle().equalsIgnoreCase(title.trim())
                && exerciseRepository.existsByLessonIdAndTitleIgnoreCase(
                        exercise.getLesson().getId(), title.trim())) {
            throw new IllegalArgumentException(
                    "An exercise with this title already exists in this lesson"
            );
        }

        exercise.setTitle(title.trim());
        exercise.setDescription(description);
        exercise.setExerciseType(exerciseType);
        exercise.setDifficulty(difficulty);
        exercise.setInstructions(instructions);
        exercise.setReferenceFileUrl(referenceFileUrl);
        exercise.setMaximumAttempts(maximumAttempts);

        return exerciseRepository.save(exercise);
    }

    // Get all active exercises for a lesson

    @Transactional(readOnly = true)
    public List<HandwritingExercise> getActiveExercisesByLesson(
            Long lessonId
    ) {
        if (!lessonRepository.existsById(lessonId)) {
            throw new IllegalArgumentException("Lesson not found");
        }

        return exerciseRepository
                .findByLessonIdAndActiveTrueOrderByCreatedAtDesc(lessonId);
    }

    // Get a single active exercise

    @Transactional(readOnly = true)
    public HandwritingExercise getActiveExercise(Long exerciseId) {
        return exerciseRepository.findByIdAndActiveTrue(exerciseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Exercise not found or inactive"));
    }

    // Get all exercises for a lesson (teacher/admin)

    @Transactional(readOnly = true)
    public List<HandwritingExercise> getAllExercisesByLesson(
            String email,
            Long lessonId
    ) {
        User user = findUser(email);

        validateManagementPermission(user);

        if (!lessonRepository.existsById(lessonId)) {
            throw new IllegalArgumentException("Lesson not found");
        }

        return exerciseRepository.findByLessonId(lessonId);
    }

    // Activate or deactivate an exercise

    @Transactional
    public HandwritingExercise updateExerciseStatus(
            String email,
            Long exerciseId,
            boolean active
    ) {
        User user = findUser(email);

        HandwritingExercise exercise = exerciseRepository.findById(exerciseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Exercise not found"));

        validateExerciseOwnership(user, exercise);

        exercise.setActive(active);

        return exerciseRepository.save(exercise);
    }

    // Find user by email

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));
    }

    // Validate teacher/admin permissions

    private void validateManagementPermission(User user) {
        if (user.getRole() != UserRole.TEACHER
                && user.getRole() != UserRole.ADMIN) {
            throw new IllegalStateException(
                    "Only teachers and admins can manage handwriting exercises"
            );
        }
    }

    // Teachers can manage their own exercises.
    // Admins can manage all exercises.

    private void validateExerciseOwnership(
            User user,
            HandwritingExercise exercise
    ) {
        validateManagementPermission(user);

        if (user.getRole() == UserRole.TEACHER
                && !exercise.getCreatedBy().getId().equals(user.getId())) {
            throw new IllegalStateException(
                    "You are not authorized to manage this exercise"
            );
        }
    }

    // Validate exercise details

    private void validateExerciseDetails(
            String title,
            String instructions,
            Integer maximumAttempts
    ) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException(
                    "Exercise title is required"
            );
        }

        if (instructions == null || instructions.isBlank()) {
            throw new IllegalArgumentException(
                    "Exercise instructions are required"
            );
        }

        if (maximumAttempts == null || maximumAttempts < 1) {
            throw new IllegalArgumentException(
                    "Maximum attempts must be at least 1"
            );
        }
    }
}
