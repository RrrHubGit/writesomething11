
package com.edtech.platform.lesson.service;

import com.edtech.platform.course.entity.Course;
import com.edtech.platform.course.repository.CourseRepository;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;
import com.edtech.platform.lesson.dto.LessonRequest;
import com.edtech.platform.lesson.dto.LessonResponse;
import com.edtech.platform.lesson.entity.Lesson;
import com.edtech.platform.lesson.repository.LessonRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LessonService {

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;

    public LessonService(
            LessonRepository lessonRepository,
            CourseRepository courseRepository,
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional
    public LessonResponse createLesson(
            Long courseId,
            LessonRequest request
    ) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Course not found"));

        if (lessonRepository.existsByCourseIdAndLessonOrder(
                courseId, request.getLessonOrder())) {
            throw new IllegalArgumentException(
                    "Lesson order already exists in this course");
        }

        Lesson lesson = new Lesson();

        lesson.setTitle(request.getTitle());
        lesson.setContent(request.getContent());
        lesson.setVideoUrl(request.getVideoUrl());
        lesson.setLessonOrder(request.getLessonOrder());
        lesson.setFreePreview(request.isFreePreview());
        lesson.setCourse(course);

        return convertToResponse(lessonRepository.save(lesson));
    }

    @Transactional(readOnly = true)
    public List<LessonResponse> getLessonsByCourse(
            Long courseId,
            String email
    ) {
        if (!courseRepository.existsById(courseId)) {
            throw new IllegalArgumentException("Course not found");
        }

        boolean fullAccess = canAccessAllLessons(email, courseId);

        return lessonRepository
                .findByCourseIdOrderByLessonOrderAsc(courseId)
                .stream()
                .filter(lesson -> fullAccess || lesson.isFreePreview())
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public LessonResponse getLessonById(
            Long courseId,
            Long lessonId,
            String email
    ) {
        Lesson lesson = lessonRepository
                .findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lesson not found"));

        if (!lesson.isFreePreview()
                && !canAccessAllLessons(email, courseId)) {
            throw new IllegalStateException(
                    "Active course enrollment required to access this lesson");
        }

        return convertToResponse(lesson);
    }

    @Transactional
    public LessonResponse updateLesson(
            Long courseId,
            Long lessonId,
            LessonRequest request
    ) {
        Lesson lesson = lessonRepository
                .findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lesson not found"));

        boolean orderUsed = lessonRepository
                .existsByCourseIdAndLessonOrder(
                        courseId, request.getLessonOrder());

        if (orderUsed &&
                !lesson.getLessonOrder().equals(request.getLessonOrder())) {
            throw new IllegalArgumentException(
                    "Lesson order already exists in this course");
        }

        lesson.setTitle(request.getTitle());
        lesson.setContent(request.getContent());
        lesson.setVideoUrl(request.getVideoUrl());
        lesson.setLessonOrder(request.getLessonOrder());
        lesson.setFreePreview(request.isFreePreview());

        return convertToResponse(lessonRepository.save(lesson));
    }

    @Transactional
    public void deleteLesson(Long courseId, Long lessonId) {

        Lesson lesson = lessonRepository
                .findByIdAndCourseId(lessonId, courseId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Lesson not found"));

        lessonRepository.delete(lesson);
    }

    private boolean canAccessAllLessons(
            String email,
            Long courseId
    ) {
        if (email == null || email.isBlank() || "anonymousUser".equals(email)) {
            return false;
        }

        User user = userRepository.findByEmail(email)
                .orElse(null);
        if (user == null) {
            return false;
        }

        if (user.getRole() == UserRole.ADMIN) {
            return true;
        }

        return enrollmentRepository
                .findByUserIdAndCourseIdAndStatus(
                        user.getId(),
                        courseId,
                        EnrollmentStatus.ACTIVE
                )
                .isPresent()
                || enrollmentRepository
                .findByUserIdAndCourseIdAndStatus(
                        user.getId(),
                        courseId,
                        EnrollmentStatus.COMPLETED
                )
                .isPresent();
    }

    private LessonResponse convertToResponse(Lesson lesson) {

        return new LessonResponse(
                lesson.getId(),
                lesson.getCourse().getId(),
                lesson.getTitle(),
                lesson.getContent(),
                lesson.getVideoUrl(),
                lesson.getLessonOrder(),
                lesson.isFreePreview(),
                lesson.getCreatedAt()
        );
    }
}
