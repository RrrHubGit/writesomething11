
package com.edtech.platform.analytics.dto;

public class CourseEnrollmentAnalyticsResponse {

    private Long courseId;
    private String courseTitle;
    private long totalEnrollments;
    private long activeEnrollments;
    private long completedEnrollments;
    private long pendingPayments;
    private long cancelledEnrollments;

    public CourseEnrollmentAnalyticsResponse(
            Long courseId,
            String courseTitle,
            long totalEnrollments,
            long activeEnrollments,
            long completedEnrollments,
            long pendingPayments,
            long cancelledEnrollments
    ) {
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        this.totalEnrollments = totalEnrollments;
        this.activeEnrollments = activeEnrollments;
        this.completedEnrollments = completedEnrollments;
        this.pendingPayments = pendingPayments;
        this.cancelledEnrollments = cancelledEnrollments;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getCourseTitle() {
        return courseTitle;
    }

    public long getTotalEnrollments() {
        return totalEnrollments;
    }

    public long getActiveEnrollments() {
        return activeEnrollments;
    }

    public long getCompletedEnrollments() {
        return completedEnrollments;
    }

    public long getPendingPayments() {
        return pendingPayments;
    }

    public long getCancelledEnrollments() {
        return cancelledEnrollments;
    }
}
