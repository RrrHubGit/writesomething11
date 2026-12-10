
package com.edtech.platform.quiz.repository;

import com.edtech.platform.quiz.entity.Quiz;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizRepository extends JpaRepository<Quiz, Long> {

    List<Quiz> findByLessonId(Long lessonId);

    List<Quiz> findByLessonIdAndPublishedTrue(Long lessonId);

    Optional<Quiz> findByIdAndPublishedTrue(Long id);

    boolean existsByLessonIdAndTitleIgnoreCase(
            Long lessonId,
            String title
    );

    long countByLessonId(Long lessonId);
}
