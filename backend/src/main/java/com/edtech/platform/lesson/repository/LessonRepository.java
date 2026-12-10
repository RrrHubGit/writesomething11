
package com.edtech.platform.lesson.repository;

import com.edtech.platform.lesson.entity.Lesson;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LessonRepository extends JpaRepository<Lesson, Long> {

    // GET ALL LESSONS OF A COURSE
    List<Lesson> findByCourseIdOrderByLessonOrderAsc(Long courseId);

    // GET A SPECIFIC LESSON OF A COURSE
    Optional<Lesson> findByIdAndCourseId(Long id, Long courseId);

    // COUNT LESSONS IN A COURSE
    long countByCourseId(Long courseId);

    // CHECK WHETHER LESSON ORDER ALREADY EXISTS
    boolean existsByCourseIdAndLessonOrder(
            Long courseId,
            Integer lessonOrder
    );
}
