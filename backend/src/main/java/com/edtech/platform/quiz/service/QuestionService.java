
package com.edtech.platform.quiz.service;

import com.edtech.platform.quiz.dto.QuestionOptionRequest;
import com.edtech.platform.quiz.dto.QuestionOptionResponse;
import com.edtech.platform.quiz.dto.QuestionRequest;
import com.edtech.platform.quiz.dto.QuestionResponse;

import com.edtech.platform.quiz.entity.Question;
import com.edtech.platform.quiz.entity.QuestionOption;
import com.edtech.platform.quiz.entity.Quiz;

import com.edtech.platform.quiz.repository.QuestionRepository;
import com.edtech.platform.quiz.repository.QuestionOptionRepository;
import com.edtech.platform.quiz.repository.QuizRepository;
import com.edtech.platform.quiz.repository.QuizAttemptRepository;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;

import com.edtech.platform.lesson.entity.Lesson;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class QuestionService {

    private static final int MIN_OPTIONS = 2;
    private static final int MAX_OPTIONS = 6;
    private static final int MAX_OPTION_LENGTH = 1000;

    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository optionRepository;
    private final QuizRepository quizRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;

    public QuestionService(
            QuestionRepository questionRepository,
            QuestionOptionRepository optionRepository,
            QuizRepository quizRepository,
            QuizAttemptRepository quizAttemptRepository,
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository) {

        this.questionRepository = questionRepository;
        this.optionRepository = optionRepository;
        this.quizRepository = quizRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    // ADMIN: Create a question
    @Transactional
    public QuestionResponse createQuestion(QuestionRequest request) {

        validateQuestionText(request.getQuestionText());
        validateMarks(request.getMarks());
        validateQuestionOrder(request.getQuestionOrder());
        validateOptions(request.getOptions());

        Quiz quiz = lockQuizAndValidateNoAttempts(request.getQuizId());

        if (questionRepository.existsByQuizIdAndQuestionOrder(
                request.getQuizId(),
                request.getQuestionOrder())) {

            throw new IllegalStateException(
                    "A question already exists at this position");
        }

        Question question = new Question();

        question.setQuiz(quiz);
        question.setQuestionText(request.getQuestionText().trim());
        question.setMarks(request.getMarks());
        question.setQuestionOrder(request.getQuestionOrder());

        Question savedQuestion = questionRepository.save(question);

        saveOptions(savedQuestion, request.getOptions());

        return convertToResponse(savedQuestion);
    }

    // STUDENT: Get questions for an accessible published quiz
    @Transactional(readOnly = true)
    public List<QuestionResponse> getQuestionsByQuiz(
            Long quizId,
            String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.getRole() != UserRole.STUDENT) {
            throw new IllegalStateException(
                    "Only students can access quiz questions");
        }

        Quiz quiz = quizRepository.findByIdAndPublishedTrue(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Published quiz not found"));

        Lesson lesson = quiz.getLesson();

        if (!lesson.isFreePreview()) {

            boolean enrolled = enrollmentRepository
                    .findByUserIdAndCourseIdAndStatus(
                            user.getId(),
                            lesson.getCourse().getId(),
                            EnrollmentStatus.ACTIVE)
                    .isPresent();

            if (!enrolled) {
                throw new IllegalStateException(
                        "Active course enrollment required to access this quiz");
            }
        }

        return questionRepository
                .findByQuizIdOrderByQuestionOrderAsc(quizId)
                .stream()
                .filter(Question::isActive)
                .map(this::convertToResponse)
                .toList();
    }

    // ADMIN: Get all active questions for a quiz (includes correct flag for editor)
    @Transactional(readOnly = true)
    public List<QuestionResponse> getQuestionsByQuizAdmin(Long quizId) {
        if (!quizRepository.existsById(quizId)) {
            throw new IllegalArgumentException("Quiz not found");
        }
        return questionRepository
                .findByQuizIdOrderByQuestionOrderAsc(quizId)
                .stream()
                .filter(Question::isActive)
                .map(q -> convertToResponse(q, true))
                .toList();
    }

    // ADMIN: Get a question by ID
    @Transactional(readOnly = true)
    public QuestionResponse getQuestionById(Long questionId) {

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Question not found"));

        if (!question.isActive()) {
            throw new IllegalStateException("Question is inactive");
        }

        return convertToResponse(question);
    }

    // ADMIN: Update a question
    @Transactional
    public QuestionResponse updateQuestion(
            Long questionId,
            QuestionRequest request) {

        validateQuestionText(request.getQuestionText());
        validateMarks(request.getMarks());
        validateQuestionOrder(request.getQuestionOrder());
        validateOptions(request.getOptions());

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Question not found"));

        if (!question.isActive()) {
            throw new IllegalStateException("Question is inactive");
        }

        Long quizId = question.getQuiz().getId();

        lockQuizAndValidateNoAttempts(quizId);

        if (!quizId.equals(request.getQuizId())) {
            throw new IllegalArgumentException(
                    "Question cannot be moved to another quiz");
        }

        boolean duplicateOrder =
                questionRepository.existsByQuizIdAndQuestionOrderAndIdNot(
                        quizId,
                        request.getQuestionOrder(),
                        questionId);

        if (duplicateOrder) {
            throw new IllegalStateException(
                    "Another question already uses this position");
        }

        question.setQuestionText(request.getQuestionText().trim());
        question.setMarks(request.getMarks());
        question.setQuestionOrder(request.getQuestionOrder());

        Question savedQuestion = questionRepository.save(question);

        optionRepository.deleteByQuestionId(questionId);

        saveOptions(savedQuestion, request.getOptions());

        return convertToResponse(savedQuestion);
    }

    // ADMIN: Soft-delete a question
    @Transactional
    public void deleteQuestion(Long questionId) {

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Question not found"));

        if (!question.isActive()) {
            throw new IllegalStateException(
                    "Question is already inactive");
        }

        lockQuizAndValidateNoAttempts(question.getQuiz().getId());

        question.setActive(false);

        questionRepository.save(question);
    }

    // Lock quiz and prevent changes after attempts exist
    private Quiz lockQuizAndValidateNoAttempts(Long quizId) {

        Quiz quiz = quizAttemptRepository.findQuizForUpdate(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz not found"));

        if (quizAttemptRepository.existsByQuizId(quizId)) {
            throw new IllegalStateException(
                    "Questions cannot be modified after students have attempted this quiz");
        }

        return quiz;
    }

    // Validate question text
    private void validateQuestionText(String questionText) {

        if (questionText == null || questionText.isBlank()) {
            throw new IllegalArgumentException(
                    "Question text cannot be empty");
        }

        if (questionText.trim().length() > 5000) {
            throw new IllegalArgumentException(
                    "Question text cannot exceed 5000 characters");
        }
    }

    // Validate marks
    private void validateMarks(Integer marks) {

        if (marks == null || marks <= 0) {
            throw new IllegalArgumentException(
                    "Question marks must be greater than zero");
        }
    }

    // Validate question order
    private void validateQuestionOrder(Integer questionOrder) {

        if (questionOrder == null || questionOrder <= 0) {
            throw new IllegalArgumentException(
                    "Question order must be greater than zero");
        }
    }

    // Validate options
    private void validateOptions(List<QuestionOptionRequest> options) {

        if (options == null ||
                options.size() < MIN_OPTIONS ||
                options.size() > MAX_OPTIONS) {

            throw new IllegalArgumentException(
                    "A question must have between 2 and 6 options");
        }

        for (QuestionOptionRequest option : options) {

            if (option == null ||
                    option.getOptionText() == null ||
                    option.getOptionText().isBlank()) {

                throw new IllegalArgumentException(
                        "Option text cannot be empty");
            }

            if (option.getOptionText().trim().length() > MAX_OPTION_LENGTH) {
                throw new IllegalArgumentException(
                        "Option text cannot exceed 1000 characters");
            }
        }

        long correctCount = options.stream()
                .filter(QuestionOptionRequest::isCorrect)
                .count();

        if (correctCount != 1) {
            throw new IllegalArgumentException(
                    "Each question must have exactly one correct option");
        }
    }

    // Save options
    private void saveOptions(
            Question question,
            List<QuestionOptionRequest> options) {

        for (QuestionOptionRequest optionRequest : options) {

            QuestionOption option = new QuestionOption();

            option.setQuestion(question);
            option.setOptionText(optionRequest.getOptionText().trim());
            option.setCorrect(optionRequest.isCorrect());

            optionRepository.save(option);
        }
    }

    // Convert entity to response without exposing correct answers
    private QuestionResponse convertToResponse(Question question) {
        return convertToResponse(question, false);
    }

    private QuestionResponse convertToResponse(Question question, boolean includeCorrect) {

        List<QuestionOptionResponse> options =
                optionRepository.findByQuestionId(question.getId())
                        .stream()
                        .map(option -> includeCorrect
                                ? new QuestionOptionResponse(
                                        option.getId(),
                                        option.getOptionText(),
                                        option.isCorrect())
                                : new QuestionOptionResponse(
                                        option.getId(),
                                        option.getOptionText()))
                        .toList();

        return new QuestionResponse(
                question.getId(),
                question.getQuiz().getId(),
                question.getQuestionText(),
                question.getMarks(),
                question.getQuestionOrder(),
                options,
                question.getCreatedAt());
    }
}
