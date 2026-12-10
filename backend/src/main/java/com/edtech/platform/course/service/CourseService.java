
package com.edtech.platform.course.service;

import com.edtech.platform.course.dto.CourseRequest;
import com.edtech.platform.course.dto.CourseResponse;
import com.edtech.platform.course.entity.Course;
import com.edtech.platform.course.repository.CourseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CourseService {

    private final CourseRepository courseRepository;

    public CourseService(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    // CREATE COURSE
    public CourseResponse createCourse(CourseRequest request) {

        Course course = new Course();

        course.setTitle(request.getTitle());
        course.setDescription(request.getDescription());
        course.setCategory(request.getCategory());
        course.setLevel(request.getLevel());
        course.setPrice(request.getPrice());
        course.setPublished(request.isPublished());

        Course savedCourse = courseRepository.save(course);

        return convertToResponse(savedCourse);
    }

    // GET ALL COURSES (ADMIN)
    public List<CourseResponse> getAllCourses() {

        return courseRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // GET PUBLISHED COURSES (STUDENTS)
    public List<CourseResponse> getPublishedCourses() {

        return courseRepository.findByPublishedTrue()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // GET COURSE BY ID (Non-admins may only view published courses)
    public CourseResponse getCourseById(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        if (!course.isPublished() && !isCurrentUserAdmin()) {
            throw new IllegalArgumentException("Course not found");
        }

        return convertToResponse(course);
    }

    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    // UPDATE COURSE
    public CourseResponse updateCourse(Long id, CourseRequest request) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        course.setTitle(request.getTitle());
        course.setDescription(request.getDescription());
        course.setCategory(request.getCategory());
        course.setLevel(request.getLevel());
        course.setPrice(request.getPrice());
        course.setPublished(request.isPublished());

        Course updatedCourse = courseRepository.save(course);

        return convertToResponse(updatedCourse);
    }

    // DELETE COURSE
    @Transactional
    public void deleteCourse(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        courseRepository.delete(course);
    }

    // SEARCH COURSES
    public List<CourseResponse> searchCourses(String title) {

        return courseRepository
                .findByTitleContainingIgnoreCaseAndPublishedTrue(title)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // FILTER BY CATEGORY
    public List<CourseResponse> getCoursesByCategory(String category) {

        return courseRepository
                .findByCategoryIgnoreCaseAndPublishedTrue(category)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // FILTER BY LEVEL
    public List<CourseResponse> getCoursesByLevel(String level) {

        return courseRepository
                .findByLevelIgnoreCaseAndPublishedTrue(level)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // ENTITY TO RESPONSE DTO
    private CourseResponse convertToResponse(Course course) {

        return new CourseResponse(
                course.getId(),
                course.getTitle(),
                course.getDescription(),
                course.getCategory(),
                course.getLevel(),
                course.getPrice(),
                course.isPublished(),
                course.getCreatedAt(),
                course.getUpdatedAt()
        );
    }


    // PUBLISH OR UNPUBLISH COURSE
    public CourseResponse updateCourseStatus(Long id, boolean published) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        course.setPublished(published);

        Course updatedCourse = courseRepository.save(course);

        return convertToResponse(updatedCourse);
    }


    // GET PUBLISHED COURSES WITH PAGINATION
    public Page<CourseResponse> getPublishedCoursesPaginated(
            Pageable pageable) {

        return courseRepository.findByPublishedTrue(pageable)
                .map(this::convertToResponse);
    }

    // GET COURSES BY CATEGORY WITH PAGINATION
    public Page<CourseResponse> getCoursesByCategoryPaginated(
            String category, Pageable pageable) {

        return courseRepository
                .findByCategoryIgnoreCaseAndPublishedTrue(category, pageable)
                .map(this::convertToResponse);
    }


}
