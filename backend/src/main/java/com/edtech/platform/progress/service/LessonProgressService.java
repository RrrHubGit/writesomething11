package com.edtech.platform.progress.service;

import com.edtech.platform.course.entity.Course;
import com.edtech.platform.course.repository.CourseRepository;
import com.edtech.platform.enrollment.entity.Enrollment;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;
import com.edtech.platform.lesson.entity.Lesson;
import com.edtech.platform.lesson.repository.LessonRepository;
import com.edtech.platform.progress.dto.AdminStudentCourseProgressResponse;
import com.edtech.platform.progress.dto.CourseProgressResponse;
import com.edtech.platform.progress.dto.LessonProgressResponse;
import com.edtech.platform.progress.dto.LessonStudyUpdateRequest;
import com.edtech.platform.progress.entity.LessonProgress;
import com.edtech.platform.progress.repository.LessonProgressRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class LessonProgressService {

    private final LessonProgressRepository progressRepository;
    private final LessonRepository lessonRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public LessonProgressService(
            LessonProgressRepository progressRepository,
            LessonRepository lessonRepository,
            UserRepository userRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.progressRepository = progressRepository;
        this.lessonRepository = lessonRepository;
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional
    public LessonProgressResponse markLessonCompleted(
            String email,
            Long lessonId
    ) {
        User user = findUser(email);
        Lesson lesson = findLesson(lessonId);

        validateLessonAccess(user, lesson);

        LessonProgress progress = getOrCreateProgress(user, lesson);
        if (!progress.isCompleted()) {
            progress.setCompleted(true);
        }
        progress.setLastAccessedAt(LocalDateTime.now());

        LessonProgress saved = progressRepository.save(progress);
        syncEnrollmentCompletion(user, lesson.getCourse());

        return convertToResponse(saved);
    }

    @Transactional
    public LessonProgressResponse unmarkLessonCompleted(
            String email,
            Long lessonId
    ) {
        User user = findUser(email);
        Lesson lesson = findLesson(lessonId);

        validateLessonAccess(user, lesson);

        LessonProgress progress = getOrCreateProgress(user, lesson);
        progress.setCompleted(false);
        progress.setLastAccessedAt(LocalDateTime.now());

        LessonProgress saved = progressRepository.save(progress);
        syncEnrollmentCompletion(user, lesson.getCourse());

        return convertToResponse(saved);
    }

    @Transactional
    public LessonProgressResponse recordLessonAccess(
            String email,
            Long lessonId
    ) {
        User user = findUser(email);
        Lesson lesson = findLesson(lessonId);

        validateLessonAccess(user, lesson);

        LessonProgress progress = getOrCreateProgress(user, lesson);
        progress.setLastAccessedAt(LocalDateTime.now());

        return convertToResponse(progressRepository.save(progress));
    }

    @Transactional
    public LessonProgressResponse updateLessonStudyState(
            String email,
            Long lessonId,
            LessonStudyUpdateRequest request
    ) {
        User user = findUser(email);
        Lesson lesson = findLesson(lessonId);

        validateLessonAccess(user, lesson);

        LessonProgress progress = getOrCreateProgress(user, lesson);
        if (request != null) {
            if (request.getAddSeconds() != null && request.getAddSeconds() > 0) {
                progress.addTimeSpentSeconds(Math.min(request.getAddSeconds(), 14400L));
            }
            if (request.getNotes() != null) {
                progress.setNotes(request.getNotes());
            }
        }
        progress.setLastAccessedAt(LocalDateTime.now());

        return convertToResponse(progressRepository.save(progress));
    }

    @Transactional(readOnly = true)
    public List<LessonProgressResponse> getCourseProgress(
            String email,
            Long courseId
    ) {
        User user = findUser(email);
        validateCourseProgressReadAccess(user, courseId);

        return progressRepository
                .findByUserIdAndLessonCourseIdOrderByLessonLessonOrderAsc(user.getId(), courseId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public double calculateCourseProgress(
            String email,
            Long courseId
    ) {
        User user = findUser(email);
        validateCourseProgressReadAccess(user, courseId);

        long totalLessons = lessonRepository.countByCourseId(courseId);
        if (totalLessons == 0) {
            return 0.0;
        }

        long completedLessons = progressRepository.countCompletedLessons(user.getId(), courseId);
        return Math.round((completedLessons * 10000.0) / totalLessons) / 100.0;
    }

    @Transactional(readOnly = true)
    public CourseProgressResponse getCourseProgressSummary(
            String email,
            Long courseId
    ) {
        User user = findUser(email);
        Enrollment enrollment = validateCourseProgressReadAccess(user, courseId);

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new IllegalArgumentException("Course not found"));

        return buildCourseProgressSummary(user.getId(), course, enrollment);
    }

    @Transactional(readOnly = true)
    public List<CourseProgressResponse> getMyAllCoursesProgress(String email) {
        User user = findUser(email);

        List<Enrollment> enrollments = enrollmentRepository
                .findByUserIdOrderByEnrolledAtDescIdDesc(user.getId());

        return enrollments.stream()
                .filter(e -> e.getStatus() == EnrollmentStatus.ACTIVE
                        || e.getStatus() == EnrollmentStatus.COMPLETED)
                .map(e -> buildCourseProgressSummary(user.getId(), e.getCourse(), e))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LessonProgressResponse> getMyRecentActivity(String email) {
        User user = findUser(email);
        return progressRepository.findByUserIdOrderByLastAccessedAtDesc(user.getId())
                .stream()
                .limit(20)
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AdminStudentCourseProgressResponse> getCourseProgressOverviewAdmin(Long courseId) {
        if (!courseRepository.existsById(courseId)) {
            throw new IllegalArgumentException("Course not found");
        }

        long totalLessons = lessonRepository.countByCourseId(courseId);
        List<Enrollment> enrollments = enrollmentRepository.findByCourseIdOrderByEnrolledAtDescIdDesc(courseId);

        return enrollments.stream()
                .filter(e -> e.getStatus() != EnrollmentStatus.CANCELLED)
                .map(e -> {
                    User student = e.getUser();
                    long completedLessons = progressRepository.countCompletedLessons(student.getId(), courseId);
                    double percentage = totalLessons == 0
                            ? 0.0
                            : Math.round((completedLessons * 10000.0) / totalLessons) / 100.0;
                    long totalTime = progressRepository.sumTimeSpentSeconds(student.getId(), courseId);
                    LocalDateTime lastAccessed = progressRepository
                            .findByUserIdAndLessonCourseId(student.getId(), courseId)
                            .stream()
                            .map(LessonProgress::getLastAccessedAt)
                            .filter(dt -> dt != null)
                            .max(Comparator.naturalOrder())
                            .orElse(null);

                    return new AdminStudentCourseProgressResponse(
                            student.getId(),
                            student.getFullName(),
                            student.getEmail(),
                            e.getStatus().name(),
                            totalLessons,
                            completedLessons,
                            percentage,
                            totalTime,
                            lastAccessed
                    );
                })
                .toList();
    }

    private CourseProgressResponse buildCourseProgressSummary(
            Long userId,
            Course course,
            Enrollment enrollment
    ) {
        Long courseId = course.getId();
        long totalLessons = lessonRepository.countByCourseId(courseId);
        long completedLessons = progressRepository.countCompletedLessons(userId, courseId);
        double percentage = totalLessons == 0
                ? 0.0
                : Math.round((completedLessons * 10000.0) / totalLessons) / 100.0;

        List<LessonProgress> records = progressRepository.findByUserIdAndLessonCourseId(userId, courseId);
        long totalTimeSeconds = records.stream()
                .mapToLong(LessonProgress::getTimeSpentSeconds)
                .sum();

        LessonProgress latestRecord = records.stream()
                .filter(r -> r.getLastAccessedAt() != null)
                .max(Comparator.comparing(LessonProgress::getLastAccessedAt))
                .orElse(null);

        return new CourseProgressResponse(
                course.getId(),
                course.getTitle(),
                course.getCategory(),
                course.getLevel(),
                enrollment != null ? enrollment.getStatus().name() : "ADMIN_PREVIEW",
                totalLessons,
                completedLessons,
                percentage,
                latestRecord != null ? latestRecord.getLesson().getId() : null,
                latestRecord != null ? latestRecord.getLesson().getTitle() : null,
                latestRecord != null ? latestRecord.getLastAccessedAt() : null,
                totalTimeSeconds
        );
    }

    private void syncEnrollmentCompletion(User user, Course course) {
        if (user.getRole() != UserRole.STUDENT) {
            return;
        }
        Optional<Enrollment> enrollmentOpt = enrollmentRepository
                .findByUserIdAndCourseId(user.getId(), course.getId());
        if (enrollmentOpt.isEmpty()) {
            return;
        }
        Enrollment enrollment = enrollmentOpt.get();
        if (enrollment.getStatus() != EnrollmentStatus.ACTIVE
                && enrollment.getStatus() != EnrollmentStatus.COMPLETED) {
            return;
        }

        long totalLessons = lessonRepository.countByCourseId(course.getId());
        if (totalLessons == 0) {
            return;
        }
        long completedLessons = progressRepository.countCompletedLessons(user.getId(), course.getId());
        if (completedLessons >= totalLessons && enrollment.getStatus() == EnrollmentStatus.ACTIVE) {
            enrollment.setStatus(EnrollmentStatus.COMPLETED);
            enrollmentRepository.save(enrollment);
        } else if (completedLessons < totalLessons && enrollment.getStatus() == EnrollmentStatus.COMPLETED) {
            enrollment.setStatus(EnrollmentStatus.ACTIVE);
            enrollmentRepository.save(enrollment);
        }
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private Lesson findLesson(Long lessonId) {
        return lessonRepository.findById(lessonId)
                .orElseThrow(() -> new IllegalArgumentException("Lesson not found"));
    }

    private LessonProgress getOrCreateProgress(User user, Lesson lesson) {
        return progressRepository
                .findByUserIdAndLessonId(user.getId(), lesson.getId())
                .orElseGet(() -> {
                    LessonProgress progress = new LessonProgress();
                    progress.setUser(user);
                    progress.setLesson(lesson);
                    return progress;
                });
    }

    private void validateLessonAccess(User user, Lesson lesson) {
        if (user.getRole() == UserRole.ADMIN || lesson.isFreePreview()) {
            return;
        }
        validateEnrollment(user.getId(), lesson.getCourse().getId());
    }

    private Enrollment validateCourseProgressReadAccess(User user, Long courseId) {
        if (user.getRole() == UserRole.ADMIN) {
            return null;
        }
        return validateEnrollment(user.getId(), courseId);
    }

    private Enrollment validateEnrollment(Long userId, Long courseId) {
        return enrollmentRepository
                .findByUserIdAndCourseIdAndStatus(userId, courseId, EnrollmentStatus.ACTIVE)
                .or(() -> enrollmentRepository.findByUserIdAndCourseIdAndStatus(
                        userId,
                        courseId,
                        EnrollmentStatus.COMPLETED
                ))
                .orElseThrow(() -> new IllegalStateException("Active course enrollment required"));
    }

    private LessonProgressResponse convertToResponse(LessonProgress progress) {
        Lesson lesson = progress.getLesson();
        Course course = lesson.getCourse();
        return new LessonProgressResponse(
                lesson.getId(),
                lesson.getTitle(),
                lesson.getLessonOrder(),
                progress.isCompleted(),
                progress.getCompletedAt(),
                progress.getLastAccessedAt(),
                progress.getTimeSpentSeconds(),
                progress.getNotes(),
                course != null ? course.getId() : null,
                course != null ? course.getTitle() : null,
                lesson.isFreePreview()
        );
    }
}
