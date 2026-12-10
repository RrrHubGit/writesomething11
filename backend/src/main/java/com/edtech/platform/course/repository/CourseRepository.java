
package com.edtech.platform.course.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.edtech.platform.course.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findByPublishedTrue();

    List<Course> findByCategoryIgnoreCaseAndPublishedTrue(String category);

    List<Course> findByLevelIgnoreCaseAndPublishedTrue(String level);

    List<Course> findByTitleContainingIgnoreCaseAndPublishedTrue(String title);

    Page<Course> findByPublishedTrue(Pageable pageable);

Page<Course> findByCategoryIgnoreCaseAndPublishedTrue(
        String category, Pageable pageable);

 long countByPublishedTrue();       
}
