
package com.edtech.platform.quiz.service;

import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;

import com.edtech.platform.lesson.entity.Lesson;
import com.edtech.platform.lesson.repository.LessonRepository;

import com.edtech.platform.quiz.dto.QuizAnswerRequest;
import com.edtech.platform.quiz.dto.QuizAttemptResponse;
import com.edtech.platform.quiz.dto.QuizAttemptHistoryResponse;
import com.edtech.platform.quiz.dto.QuizResultResponse;

import com.edtech.platform.quiz.entity.*;
import com.edtech.platform.quiz.repository.*;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class QuizAttemptService {

    private final QuizRepository quizRepository;
    private final QuizAttemptRepository attemptRepository;
    private final QuizAnswerRepository answerRepository;
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository optionRepository;
    private final UserRepository userRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;

    public QuizAttemptService(
            QuizRepository quizRepository,
            QuizAttemptRepository attemptRepository,
            QuizAnswerRepository answerRepository,
            QuestionRepository questionRepository,
            QuestionOptionRepository optionRepository,
            UserRepository userRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.quizRepository = quizRepository;
        this.attemptRepository = attemptRepository;
        this.answerRepository = answerRepository;
        this.questionRepository = questionRepository;
        this.optionRepository = optionRepository;
        this.userRepository = userRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    // Start a quiz attempt
    @Transactional(noRollbackFor = QuizMaxAttemptsReachedException.class)
    public QuizAttemptResponse startAttempt(String email, Long quizId) {

        User user = findStudent(email);

        // Lock the quiz to prevent concurrent attempt creation
        // and configuration changes.
        Quiz quiz = attemptRepository.findQuizForUpdate(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz not found"));

        if (!quiz.isPublished()) {
            throw new IllegalStateException("Quiz is not published");
        }

        validateLessonAccess(user, quiz);

        Optional<QuizAttempt> activeAttempt =
                attemptRepository.findByUserIdAndQuizIdAndStatus(
                        user.getId(),
                        quizId,
                        QuizAttemptStatus.IN_PROGRESS
                );

        if (activeAttempt.isPresent()) {

            QuizAttempt existingAttempt = activeAttempt.get();

            LocalDateTime deadline = existingAttempt.getStartedAt()
                    .plusMinutes(quiz.getTimeLimitMinutes());

            if (!LocalDateTime.now().isBefore(deadline)) {

                // Automatically evaluate an expired attempt.
                evaluateAttempt(existingAttempt, true);

            } else {

                throw new IllegalStateException(
                        "You already have an active attempt for this quiz"
                );
            }
        }

        long totalAttempts = attemptRepository.countByUserIdAndQuizId(
                user.getId(),
                quizId
        );

        if (totalAttempts >= quiz.getMaxAttempts()) {
            throw new QuizMaxAttemptsReachedException(
                    "Maximum quiz attempts reached"
            );
        }

        QuizAttempt attempt = new QuizAttempt();

        attempt.setQuiz(quiz);
        attempt.setUser(user);
        attempt.setAttemptNumber((int) totalAttempts + 1);
        attempt.setStatus(QuizAttemptStatus.IN_PROGRESS);

        QuizAttempt savedAttempt = attemptRepository.save(attempt);

        LocalDateTime deadline = savedAttempt.getStartedAt()
                .plusMinutes(quiz.getTimeLimitMinutes());

        return new QuizAttemptResponse(
                savedAttempt.getId(),
                quiz.getId(),
                quiz.getTitle(),
                savedAttempt.getAttemptNumber(),
                savedAttempt.getStatus(),
                savedAttempt.getStartedAt(),
                deadline
        );
    }

    // Save or update a student's answer
    @Transactional(noRollbackFor = QuizTimeExpiredException.class)
    public void saveAnswer(
            String email,
            Long attemptId,
            QuizAnswerRequest request
    ) {

        if (request == null
                || request.getQuestionId() == null
                || request.getSelectedOptionId() == null) {

            throw new IllegalArgumentException(
                    "Question ID and selected option ID are required"
            );
        }

        User user = findStudent(email);

        QuizAttempt attempt = attemptRepository.findByIdAndUserIdForUpdate(
                        attemptId,
                        user.getId()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz attempt not found"));

        validateAttemptInProgress(attempt);

        LocalDateTime deadline = attempt.getStartedAt()
                .plusMinutes(attempt.getQuiz().getTimeLimitMinutes());

        if (!LocalDateTime.now().isBefore(deadline)) {

            evaluateAttempt(attempt, true);

            // Commit automatic evaluation before reporting expiration.
            throw new QuizTimeExpiredException(
                    "Quiz time limit has expired. Your attempt has been automatically submitted."
            );
        }

        Question question = questionRepository
                .findByIdAndQuizId(
                        request.getQuestionId(),
                        attempt.getQuiz().getId()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Question does not belong to this quiz"
                        ));

        if (!question.isActive()) {
            throw new IllegalStateException(
                    "Question is no longer active"
            );
        }

        QuestionOption selectedOption = optionRepository
                .findByIdAndQuestionId(
                        request.getSelectedOptionId(),
                        question.getId()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Selected option does not belong to this question"
                        ));

        QuizAnswer answer = answerRepository
                .findByAttemptIdAndQuestionId(
                        attemptId,
                        question.getId()
                )
                .orElseGet(QuizAnswer::new);

        answer.setAttempt(attempt);
        answer.setQuestion(question);
        answer.setSelectedOption(selectedOption);

        answerRepository.save(answer);
    }

    // Submit and evaluate a quiz attempt
    @Transactional
    public QuizResultResponse submitAttempt(
            String email,
            Long attemptId
    ) {

        User user = findStudent(email);

        QuizAttempt attempt = attemptRepository.findByIdAndUserIdForUpdate(
                        attemptId,
                        user.getId()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz attempt not found"));

        validateAttemptInProgress(attempt);

        Quiz quiz = attempt.getQuiz();

        LocalDateTime deadline = attempt.getStartedAt()
                .plusMinutes(quiz.getTimeLimitMinutes());

        boolean timedOut = !LocalDateTime.now().isBefore(deadline);

        return evaluateAttempt(attempt, timedOut);
    }

    // Common evaluation logic for submission and timeout
    private QuizResultResponse evaluateAttempt(
            QuizAttempt attempt,
            boolean timedOut
    ) {

        Quiz quiz = attempt.getQuiz();

        int totalMarks = 0;
        int obtainedMarks = 0;

        List<Question> questions =
                questionRepository.findByQuizIdAndActiveTrueOrderByQuestionOrderAsc(
                        quiz.getId()
                );

        if (questions.isEmpty()) {
            throw new IllegalStateException(
                    "This quiz has no active questions"
            );
        }

        for (Question question : questions) {

            if (question.getMarks() == null || question.getMarks() <= 0) {
                throw new IllegalStateException(
                        "Active questions must have valid positive marks"
                );
            }

            totalMarks += question.getMarks();

            Optional<QuizAnswer> answer =
                    answerRepository.findByAttemptIdAndQuestionId(
                            attempt.getId(),
                            question.getId()
                    );

            if (answer.isPresent()) {

                QuizAnswer quizAnswer = answer.get();

                QuestionOption selectedOption =
                        quizAnswer.getSelectedOption();

                if (selectedOption == null
                        || selectedOption.getQuestion() == null
                        || !Objects.equals(
                                selectedOption.getQuestion().getId(),
                                question.getId()
                        )) {

                    throw new IllegalStateException(
                            "Invalid answer option detected"
                    );
                }

                if (selectedOption.isCorrect()) {
                    obtainedMarks += question.getMarks();
                }
            }
        }

        if (totalMarks <= 0) {
            throw new IllegalStateException(
                    "This quiz has no valid marks"
            );
        }

        BigDecimal percentage = BigDecimal.valueOf(obtainedMarks)
                .multiply(BigDecimal.valueOf(100))
                .divide(
                        BigDecimal.valueOf(totalMarks),
                        2,
                        RoundingMode.HALF_UP
                );

        boolean passed = percentage.compareTo(
                BigDecimal.valueOf(quiz.getPassingScore())
        ) >= 0;

        LocalDateTime evaluatedAt = LocalDateTime.now();

        attempt.setTotalMarks(totalMarks);
        attempt.setObtainedMarks(obtainedMarks);
        attempt.setScorePercentage(percentage);
        attempt.setPassed(passed);
        attempt.setSubmittedAt(evaluatedAt);
        attempt.setEvaluatedAt(evaluatedAt);

        attempt.setStatus(
                timedOut
                        ? QuizAttemptStatus.TIMED_OUT
                        : QuizAttemptStatus.EVALUATED
        );

        QuizAttempt savedAttempt = attemptRepository.save(attempt);

        return new QuizResultResponse(
                savedAttempt.getId(),
                quiz.getId(),
                quiz.getTitle(),
                savedAttempt.getAttemptNumber(),
                totalMarks,
                obtainedMarks,
                percentage,
                quiz.getPassingScore(),
                passed,
                evaluatedAt
        );
    }

    // Validate student and role
    private User findStudent(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.getRole() != UserRole.STUDENT) {
            throw new IllegalStateException(
                    "Only students can attempt quizzes"
            );
        }

        if (!user.isEnabled()) {
            throw new IllegalStateException(
                    "User account is disabled"
            );
        }

        return user;
    }

    // Validate access to the lesson containing the quiz
    private void validateLessonAccess(User user, Quiz quiz) {

        Lesson lesson = lessonRepository.findById(
                        quiz.getLesson().getId()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException("Lesson not found"));

        if (lesson.isFreePreview()) {
            return;
        }

        boolean enrolled = enrollmentRepository
                .findByUserIdAndCourseIdAndStatus(
                        user.getId(),
                        lesson.getCourse().getId(),
                        EnrollmentStatus.ACTIVE
                )
                .isPresent();

        if (!enrolled) {
            throw new IllegalStateException(
                    "Active course enrollment required to attempt this quiz"
            );
        }
    }

    // Validate attempt status
    private void validateAttemptInProgress(QuizAttempt attempt) {

        if (attempt.getStatus() != QuizAttemptStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "This quiz attempt is no longer active"
            );
        }
    }

    // Get a student's attempt history for a quiz
    @Transactional(readOnly = true)
    public List<QuizAttemptHistoryResponse> getAttemptHistory(
            String email,
            Long quizId
    ) {

        User user = findStudent(email);

        if (!quizRepository.existsById(quizId)) {
            throw new IllegalArgumentException("Quiz not found");
        }

        return attemptRepository
                .findByUserIdAndQuizIdOrderByAttemptNumberDesc(
                        user.getId(),
                        quizId
                )
                .stream()
                .map(attempt -> new QuizAttemptHistoryResponse(
                        attempt.getId(),
                        attempt.getQuiz().getId(),
                        attempt.getQuiz().getTitle(),
                        attempt.getAttemptNumber(),
                        attempt.getStatus(),
                        attempt.getTotalMarks(),
                        attempt.getObtainedMarks(),
                        attempt.getScorePercentage(),
                        attempt.getPassed(),
                        attempt.getStartedAt(),
                        attempt.getSubmittedAt()
                ))
                .toList();
    }

    // Get the result of a completed attempt
    @Transactional(readOnly = true)
    public QuizResultResponse getAttemptResult(
            String email,
            Long attemptId
    ) {

        User user = findStudent(email);

        QuizAttempt attempt = attemptRepository
                .findByIdAndUserId(attemptId, user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Quiz attempt not found"
                        ));

        if (attempt.getStatus() == QuizAttemptStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "Submit the quiz before viewing its result"
            );
        }

        if (attempt.getObtainedMarks() == null
                || attempt.getTotalMarks() == null
                || attempt.getScorePercentage() == null
                || attempt.getPassed() == null) {

            throw new IllegalStateException(
                    "Quiz result has not been evaluated"
            );
        }

        Quiz quiz = attempt.getQuiz();

        return new QuizResultResponse(
                attempt.getId(),
                quiz.getId(),
                quiz.getTitle(),
                attempt.getAttemptNumber(),
                attempt.getTotalMarks(),
                attempt.getObtainedMarks(),
                attempt.getScorePercentage(),
                quiz.getPassingScore(),
                attempt.getPassed(),
                attempt.getSubmittedAt()
        );
    }
}
