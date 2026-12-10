
package com.edtech.platform.handwriting.repository;

import com.edtech.platform.handwriting.entity.HandwritingExercise;

import org.springframework.data.jpa.repository.JpaRepository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface HandwritingExerciseRepository
        extends JpaRepository<HandwritingExercise, Long> {

    List<HandwritingExercise> findByLessonIdAndActiveTrueOrderByCreatedAtDesc(
            Long lessonId
    );

    Optional<HandwritingExercise> findByIdAndActiveTrue(
            Long id
    );

    List<HandwritingExercise> findByLessonId(Long lessonId);

    List<HandwritingExercise> findByCreatedById(Long createdById);

    boolean existsByLessonIdAndTitleIgnoreCase(
            Long lessonId,
            String title
    );


@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("""
       SELECT e
       FROM HandwritingExercise e
       WHERE e.id = :exerciseId
       AND e.active = true
       """)
Optional<HandwritingExercise> findActiveExerciseForUpdate(
        @Param("exerciseId") Long exerciseId
);

}
