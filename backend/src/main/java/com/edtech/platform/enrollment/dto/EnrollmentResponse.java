package com.edtech.platform.enrollment.dto;

import java.time.LocalDateTime;

import com.edtech.platform.enrollment.entity.EnrollmentStatus;

public class EnrollmentResponse {

    private Long enrollmentId;
    private Long courseId;
    private String courseTitle;
    private String category;
    private String level;
    private EnrollmentStatus status;
    private LocalDateTime enrolledAt;
    private Long studentId;
    private String studentName;
    private String studentEmail;

    public EnrollmentResponse(
            Long enrollmentId,
            Long courseId,
            String courseTitle,
            String category,
            String level,
            EnrollmentStatus status,
            LocalDateTime enrolledAt
    ) {
        this(
                enrollmentId,
                courseId,
                courseTitle,
                category,
                level,
                status,
                enrolledAt,
                null,
                null,
                null
        );
    }

    public EnrollmentResponse(
            Long enrollmentId,
            Long courseId,
            String courseTitle,
            String category,
            String level,
            EnrollmentStatus status,
            LocalDateTime enrolledAt,
            Long studentId,
            String studentName,
            String studentEmail
    ) {
        this.enrollmentId = enrollmentId;
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        this.category = category;
        this.level = level;
        this.status = status;
        this.enrolledAt = enrolledAt;
        this.studentId = studentId;
        this.studentName = studentName;
        this.studentEmail = studentEmail;
    }

    public Long getEnrollmentId() {
        return enrollmentId;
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

    public EnrollmentStatus getStatus() {
        return status;
    }

    public LocalDateTime getEnrolledAt() {
        return enrolledAt;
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
}
