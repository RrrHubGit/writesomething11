
package com.edtech.platform.course.controller;

import com.edtech.platform.course.dto.CourseRequest;
import com.edtech.platform.course.dto.CourseResponse;
import com.edtech.platform.course.service.CourseService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;

@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    // GET ALL PUBLISHED COURSES
    @GetMapping
    public ResponseEntity<List<CourseResponse>> getPublishedCourses() {

        return ResponseEntity.ok(
                courseService.getPublishedCourses()
        );
    }

    // GET COURSE BY ID
    @GetMapping("/{id}")
    public ResponseEntity<CourseResponse> getCourseById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                courseService.getCourseById(id)
        );
    }

    // SEARCH COURSES
    @GetMapping("/search")
    public ResponseEntity<List<CourseResponse>> searchCourses(
            @RequestParam String title) {

        return ResponseEntity.ok(
                courseService.searchCourses(title)
        );
    }

    // FILTER BY CATEGORY
    @GetMapping("/category/{category}")
    public ResponseEntity<List<CourseResponse>> getCoursesByCategory(
            @PathVariable String category) {

        return ResponseEntity.ok(
                courseService.getCoursesByCategory(category)
        );
    }

    // FILTER BY LEVEL
    @GetMapping("/level/{level}")
    public ResponseEntity<List<CourseResponse>> getCoursesByLevel(
            @PathVariable String level) {

        return ResponseEntity.ok(
                courseService.getCoursesByLevel(level)
        );
    }

    // ADMIN: CREATE COURSE
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<CourseResponse> createCourse(
            @Valid @RequestBody CourseRequest request) {

        CourseResponse response =
                courseService.createCourse(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    // ADMIN: GET ALL COURSES
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<List<CourseResponse>> getAllCourses() {

        return ResponseEntity.ok(
                courseService.getAllCourses()
        );
    }

    // ADMIN: UPDATE COURSE
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<CourseResponse> updateCourse(
            @PathVariable Long id,
            @Valid @RequestBody CourseRequest request) {

        return ResponseEntity.ok(
                courseService.updateCourse(id, request)
        );
    }

    // ADMIN: DELETE COURSE
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCourse(
            @PathVariable Long id) {

        courseService.deleteCourse(id);

        return ResponseEntity.ok("Course deleted successfully");
    }


    // ADMIN: PUBLISH OR UNPUBLISH COURSE
    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/publish")
    public ResponseEntity<CourseResponse> updateCourseStatus(
            @PathVariable Long id,
            @RequestParam boolean published) {

        return ResponseEntity.ok(
                courseService.updateCourseStatus(id, published)
        );
    }


    // GET PUBLISHED COURSES WITH PAGINATION
    @GetMapping("/page")
    public ResponseEntity<Page<CourseResponse>> getCoursesPaginated(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Invalid page or size");
        }

        Pageable pageable = PageRequest.of(page, size);

        return ResponseEntity.ok(
                courseService.getPublishedCoursesPaginated(pageable)
        );
    }

    // GET COURSES BY CATEGORY WITH PAGINATION
    @GetMapping("/page/category/{category}")
    public ResponseEntity<Page<CourseResponse>> getCoursesByCategoryPaginated(
            @PathVariable String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Invalid page or size");
        }

        Pageable pageable = PageRequest.of(page, size);

        return ResponseEntity.ok(
                courseService.getCoursesByCategoryPaginated(
                        category, pageable
                )
        );
    }


}
