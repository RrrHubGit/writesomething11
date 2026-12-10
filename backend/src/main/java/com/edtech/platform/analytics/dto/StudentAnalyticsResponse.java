
package com.edtech.platform.analytics.dto;

public class StudentAnalyticsResponse {

    private Long studentId;
    private String studentName;
    private String email;

    private long totalEnrollments;
    private long activeEnrollments;
    private long completedEnrollments;
    private long pendingPayments;
    private long cancelledEnrollments;

    public StudentAnalyticsResponse(
            Long studentId,
            String studentName,
            String email,
            long totalEnrollments,
            long activeEnrollments,
            long completedEnrollments,
            long pendingPayments,
            long cancelledEnrollments
    ) {
        this.studentId = studentId;
        this.studentName = studentName;
        this.email = email;
        this.totalEnrollments = totalEnrollments;
        this.activeEnrollments = activeEnrollments;
        this.completedEnrollments = completedEnrollments;
        this.pendingPayments = pendingPayments;
        this.cancelledEnrollments = cancelledEnrollments;
    }

    public Long getStudentId() {
        return studentId;
    }

    public String getStudentName() {
        return studentName;
    }

    public String getEmail() {
        return email;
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
