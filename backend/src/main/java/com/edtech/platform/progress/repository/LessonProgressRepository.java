package com.edtech.platform.progress.repository;

import com.edtech.platform.progress.entity.LessonProgress;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LessonProgressRepository
        extends JpaRepository<LessonProgress, Long> {

    List<LessonProgress> findByUserId(Long userId);

    List<LessonProgress> findByUserIdOrderByLastAccessedAtDesc(Long userId);

    Optional<LessonProgress> findByUserIdAndLessonId(
            Long userId,
            Long lessonId
    );

    List<LessonProgress> findByUserIdAndLessonCourseId(
            Long userId,
            Long courseId
    );

    List<LessonProgress> findByUserIdAndLessonCourseIdOrderByLessonLessonOrderAsc(
            Long userId,
            Long courseId
    );

    List<LessonProgress> findByLessonCourseId(Long courseId);

    @Query("""
        SELECT COUNT(lp)
        FROM LessonProgress lp
        WHERE lp.user.id = :userId
        AND lp.lesson.course.id = :courseId
        AND lp.completed = true
    """)
    long countCompletedLessons(
            @Param("userId") Long userId,
            @Param("courseId") Long courseId
    );

    @Query("""
        SELECT COALESCE(SUM(COALESCE(lp.timeSpentSeconds, 0)), 0)
        FROM LessonProgress lp
        WHERE lp.user.id = :userId
        AND lp.lesson.course.id = :courseId
    """)
    long sumTimeSpentSeconds(
            @Param("userId") Long userId,
            @Param("courseId") Long courseId
    );

    long countByLessonCourseId(Long courseId);
}
