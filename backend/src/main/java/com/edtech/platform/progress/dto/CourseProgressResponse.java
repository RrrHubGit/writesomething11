package com.edtech.platform.progress.dto;

import java.time.LocalDateTime;

public class CourseProgressResponse {

    private Long courseId;
    private String courseTitle;
    private String category;
    private String level;
    private String enrollmentStatus;
    private long totalLessons;
    private long completedLessons;
    private double progressPercentage;
    private Long lastAccessedLessonId;
    private String lastAccessedLessonTitle;
    private LocalDateTime lastAccessedAt;
    private long totalTimeSpentSeconds;

    public CourseProgressResponse(
            Long courseId,
            String courseTitle,
            long totalLessons,
            long completedLessons,
            double progressPercentage
    ) {
        this(
                courseId,
                courseTitle,
                null,
                null,
                null,
                totalLessons,
                completedLessons,
                progressPercentage,
                null,
                null,
                null,
                0L
        );
    }

    public CourseProgressResponse(
            Long courseId,
            String courseTitle,
            String category,
            String level,
            String enrollmentStatus,
            long totalLessons,
            long completedLessons,
            double progressPercentage,
            Long lastAccessedLessonId,
            String lastAccessedLessonTitle,
            LocalDateTime lastAccessedAt,
            long totalTimeSpentSeconds
    ) {
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        this.category = category;
        this.level = level;
        this.enrollmentStatus = enrollmentStatus;
        this.totalLessons = totalLessons;
        this.completedLessons = completedLessons;
        this.progressPercentage = progressPercentage;
        this.lastAccessedLessonId = lastAccessedLessonId;
        this.lastAccessedLessonTitle = lastAccessedLessonTitle;
        this.lastAccessedAt = lastAccessedAt;
        this.totalTimeSpentSeconds = totalTimeSpentSeconds;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getCourseTitle() {
        return courseTitle;
    }

    public String getCategory() {
        return category;
    }

    public String getLevel() {
        return level;
    }

    public String getEnrollmentStatus() {
        return enrollmentStatus;
    }

    public long getTotalLessons() {
        return totalLessons;
    }

    public long getCompletedLessons() {
        return completedLessons;
    }

    public double getProgressPercentage() {
        return progressPercentage;
    }

    public Long getLastAccessedLessonId() {
        return lastAccessedLessonId;
    }

    public String getLastAccessedLessonTitle() {
        return lastAccessedLessonTitle;
    }

    public LocalDateTime getLastAccessedAt() {
        return lastAccessedAt;
    }

    public long getTotalTimeSpentSeconds() {
        return totalTimeSpentSeconds;
    }
}
