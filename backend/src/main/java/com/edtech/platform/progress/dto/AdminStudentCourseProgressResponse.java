package com.edtech.platform.progress.dto;

import java.time.LocalDateTime;

public class AdminStudentCourseProgressResponse {

    private Long studentId;
    private String studentName;
    private String studentEmail;
    private String enrollmentStatus;
    private long totalLessons;
    private long completedLessons;
    private double progressPercentage;
    private long totalTimeSpentSeconds;
    private LocalDateTime lastAccessedAt;

    public AdminStudentCourseProgressResponse(
            Long studentId,
            String studentName,
            String studentEmail,
            String enrollmentStatus,
            long totalLessons,
            long completedLessons,
            double progressPercentage,
            long totalTimeSpentSeconds,
            LocalDateTime lastAccessedAt
    ) {
        this.studentId = studentId;
        this.studentName = studentName;
        this.studentEmail = studentEmail;
        this.enrollmentStatus = enrollmentStatus;
        this.totalLessons = totalLessons;
        this.completedLessons = completedLessons;
        this.progressPercentage = progressPercentage;
        this.totalTimeSpentSeconds = totalTimeSpentSeconds;
        this.lastAccessedAt = lastAccessedAt;
    }

    public Long getStudentId() {
        return studentId;
    }

    public String getStudentName() {
        return studentName;
    }

    public String getStudentEmail() {
        return studentEmail;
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

    public long getTotalTimeSpentSeconds() {
        return totalTimeSpentSeconds;
    }

    public LocalDateTime getLastAccessedAt() {
        return lastAccessedAt;
    }
}
