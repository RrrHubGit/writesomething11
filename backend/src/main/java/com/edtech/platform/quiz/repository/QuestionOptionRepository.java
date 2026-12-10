
package com.edtech.platform.quiz.repository;

import com.edtech.platform.quiz.entity.QuestionOption;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionOptionRepository
        extends JpaRepository<QuestionOption, Long> {

    List<QuestionOption> findByQuestionId(Long questionId);

    Optional<QuestionOption> findByIdAndQuestionId(
            Long optionId,
            Long questionId
    );

    long countByQuestionId(Long questionId);

    long countByQuestionIdAndCorrectTrue(Long questionId);

    void deleteByQuestionId(Long questionId);
}
