
package com.edtech.platform.quiz.service;

import com.edtech.platform.lesson.entity.Lesson;
import com.edtech.platform.lesson.repository.LessonRepository;

import com.edtech.platform.quiz.dto.QuizRequest;
import com.edtech.platform.quiz.dto.QuizResponse;

import com.edtech.platform.quiz.entity.Quiz;
import com.edtech.platform.quiz.entity.Question;
import com.edtech.platform.quiz.entity.QuestionOption;

import com.edtech.platform.quiz.repository.QuizRepository;
import com.edtech.platform.quiz.repository.QuestionRepository;
import com.edtech.platform.quiz.repository.QuestionOptionRepository;
import com.edtech.platform.quiz.repository.QuizAttemptRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class QuizService {

    private static final int MIN_OPTIONS = 2;
    private static final int MAX_OPTIONS = 6;
    private static final int MAX_OPTION_LENGTH = 1000;
    private static final int MAX_QUESTION_LENGTH = 5000;

    private final QuizRepository quizRepository;
    private final LessonRepository lessonRepository;
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository optionRepository;
    private final QuizAttemptRepository quizAttemptRepository;

    public QuizService(
            QuizRepository quizRepository,
            LessonRepository lessonRepository,
            QuestionRepository questionRepository,
            QuestionOptionRepository optionRepository,
            QuizAttemptRepository quizAttemptRepository
    ) {
        this.quizRepository = quizRepository;
        this.lessonRepository = lessonRepository;
        this.questionRepository = questionRepository;
        this.optionRepository = optionRepository;
        this.quizAttemptRepository = quizAttemptRepository;
    }

    @Transactional
    public QuizResponse createQuiz(QuizRequest request) {

        Lesson lesson = lessonRepository.findById(request.getLessonId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Lesson not found"));

        if (request.isPublished()) {
            throw new IllegalStateException(
                    "Create the quiz as unpublished, add questions, and then publish it."
            );
        }

        if (quizRepository.existsByLessonIdAndTitleIgnoreCase(
                request.getLessonId(),
                request.getTitle().trim()
        )) {
            throw new IllegalStateException(
                    "A quiz with this title already exists for this lesson"
            );
        }

        Quiz quiz = new Quiz();

        quiz.setTitle(request.getTitle().trim());
        quiz.setDescription(request.getDescription());
        quiz.setLesson(lesson);
        quiz.setTimeLimitMinutes(request.getTimeLimitMinutes());
        quiz.setPassingScore(request.getPassingScore());
        quiz.setMaxAttempts(request.getMaxAttempts());
        quiz.setPublished(false);

        return convertToResponse(quizRepository.save(quiz));
    }

    @Transactional(readOnly = true)
    public List<QuizResponse> getAllQuizzes() {

        return quizRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<QuizResponse> getQuizzesByLesson(Long lessonId) {

        if (!lessonRepository.existsById(lessonId)) {
            throw new IllegalArgumentException("Lesson not found");
        }

        return quizRepository.findByLessonId(lessonId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<QuizResponse> getPublishedQuizzesByLesson(Long lessonId) {

        if (!lessonRepository.existsById(lessonId)) {
            throw new IllegalArgumentException("Lesson not found");
        }

        return quizRepository
                .findByLessonIdAndPublishedTrue(lessonId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuizResponse getQuizById(Long quizId) {

        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz not found"));

        return convertToResponse(quiz);
    }

    @Transactional(readOnly = true)
    public QuizResponse getPublishedQuizById(Long quizId) {

        Quiz quiz = quizRepository.findById(quizId)
                .filter(Quiz::isPublished)
                .orElseThrow(() ->
                        new IllegalArgumentException("Published quiz not found"));

        return convertToResponse(quiz);
    }

    @Transactional
    public QuizResponse updateQuiz(
            Long quizId,
            QuizRequest request
    ) {

        Quiz quiz = quizAttemptRepository.findQuizForUpdate(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz not found"));

        Lesson lesson = lessonRepository.findById(request.getLessonId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Lesson not found"));

        String newTitle = request.getTitle().trim();

        boolean duplicateTitle =
                quizRepository.existsByLessonIdAndTitleIgnoreCase(
                        request.getLessonId(),
                        newTitle
                );

        if (duplicateTitle
                && (!quiz.getLesson().getId().equals(request.getLessonId())
                || !quiz.getTitle().equalsIgnoreCase(newTitle))) {

            throw new IllegalStateException(
                    "A quiz with this title already exists for this lesson"
            );
        }

        if (quizAttemptRepository.existsByQuizId(quizId)) {

            boolean configurationChanged =
                    !quiz.getTitle().equals(newTitle)
                    || !quiz.getLesson().getId().equals(request.getLessonId())
                    || !Objects.equals(
                            quiz.getTimeLimitMinutes(),
                            request.getTimeLimitMinutes())
                    || !Objects.equals(
                            quiz.getPassingScore(),
                            request.getPassingScore())
                    || !Objects.equals(
                            quiz.getMaxAttempts(),
                            request.getMaxAttempts());

            if (configurationChanged) {
                throw new IllegalStateException(
                        "Quiz configuration cannot be changed after students have attempted it"
                );
            }
        }

        if (request.isPublished() && !quiz.isPublished()) {
            validateQuizForPublishing(quizId);
        }

        quiz.setTitle(newTitle);
        quiz.setDescription(request.getDescription());
        quiz.setLesson(lesson);
        quiz.setTimeLimitMinutes(request.getTimeLimitMinutes());
        quiz.setPassingScore(request.getPassingScore());
        quiz.setMaxAttempts(request.getMaxAttempts());
        quiz.setPublished(request.isPublished());

        return convertToResponse(quizRepository.save(quiz));
    }

    @Transactional
    public void deleteQuiz(Long quizId) {

        Quiz quiz = quizAttemptRepository.findQuizForUpdate(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz not found"));

        boolean hasQuestions =
                questionRepository.countByQuizId(quizId) > 0;

        boolean hasAttempts =
                quizAttemptRepository.existsByQuizId(quizId);

        if (hasQuestions || hasAttempts) {
            throw new IllegalStateException(
                    "This quiz cannot be deleted because it contains questions or examination history. Unpublish it instead."
            );
        }

        quizRepository.delete(quiz);
    }

    @Transactional
    public QuizResponse updatePublishStatus(
            Long quizId,
            boolean published
    ) {

        Quiz quiz = quizAttemptRepository.findQuizForUpdate(quizId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Quiz not found"));

        if (published && !quiz.isPublished()) {
            validateQuizForPublishing(quizId);
        }

        quiz.setPublished(published);

        return convertToResponse(quizRepository.save(quiz));
    }

    private void validateQuizForPublishing(Long quizId) {

        List<Question> questions =
                questionRepository
                        .findByQuizIdAndActiveTrueOrderByQuestionOrderAsc(
                                quizId
                        );

        if (questions.isEmpty()) {
            throw new IllegalStateException(
                    "A quiz must contain at least one active question before publishing."
            );
        }

        for (Question question : questions) {

            if (question.getQuestionText() == null
                    || question.getQuestionText().isBlank()
                    || question.getQuestionText().length()
                    > MAX_QUESTION_LENGTH) {

                throw new IllegalStateException(
                        "Question " + question.getId()
                                + " has invalid question text."
                );
            }

            if (question.getMarks() == null
                    || question.getMarks() <= 0) {

                throw new IllegalStateException(
                        "Question " + question.getId()
                                + " must have positive marks."
                );
            }

            if (question.getQuestionOrder() == null
                    || question.getQuestionOrder() <= 0) {

                throw new IllegalStateException(
                        "Question " + question.getId()
                                + " has an invalid question order."
                );
            }

            List<QuestionOption> options =
                    optionRepository.findByQuestionId(question.getId());

            if (options.size() < MIN_OPTIONS
                    || options.size() > MAX_OPTIONS) {

                throw new IllegalStateException(
                        "Question " + question.getId()
                                + " must have between 2 and 6 options."
                );
            }

            long correctOptions = 0;

            for (QuestionOption option : options) {

                if (option.getOptionText() == null
                        || option.getOptionText().isBlank()
                        || option.getOptionText().length()
                        > MAX_OPTION_LENGTH) {

                    throw new IllegalStateException(
                            "Question " + question.getId()
                                    + " contains an invalid option."
                    );
                }

                if (option.isCorrect()) {
                    correctOptions++;
                }
            }

            if (correctOptions != 1) {
                throw new IllegalStateException(
                        "Question " + question.getId()
                                + " must have exactly one correct option."
                );
            }
        }
    }

    private QuizResponse convertToResponse(Quiz quiz) {

        return new QuizResponse(
                quiz.getId(),
                quiz.getLesson().getId(),
                quiz.getTitle(),
                quiz.getDescription(),
                quiz.getTimeLimitMinutes(),
                quiz.getPassingScore(),
                quiz.getMaxAttempts(),
                quiz.isPublished(),
                quiz.getCreatedAt(),
                quiz.getUpdatedAt()
        );
    }
}
