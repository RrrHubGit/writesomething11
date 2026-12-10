
package com.edtech.platform.quiz.repository;

import com.edtech.platform.quiz.entity.Question;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findByQuizIdOrderByQuestionOrderAsc(Long quizId);

    List<Question> findByQuizIdAndActiveTrueOrderByQuestionOrderAsc(
            Long quizId
    );

    Optional<Question> findByIdAndQuizId(
            Long questionId,
            Long quizId
    );

    boolean existsByQuizIdAndQuestionOrder(
            Long quizId,
            Integer questionOrder
    );

    boolean existsByQuizIdAndQuestionOrderAndIdNot(
            Long quizId,
            Integer questionOrder,
            Long questionId
    );

    long countByQuizId(Long quizId);
}
