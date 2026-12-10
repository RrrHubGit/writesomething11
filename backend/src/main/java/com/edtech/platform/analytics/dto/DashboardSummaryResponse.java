
package com.edtech.platform.analytics.dto;

public class DashboardSummaryResponse {

    private long totalUsers;
    private long totalStudents;
    private long totalTeachers;
    private long totalCourses;
    private long publishedCourses;
    private long totalEnrollments;
    private long activeEnrollments;
    private long completedEnrollments;
    private long pendingPayments;

    public DashboardSummaryResponse(
            long totalUsers,
            long totalStudents,
            long totalTeachers,
            long totalCourses,
            long publishedCourses,
            long totalEnrollments,
            long activeEnrollments,
            long completedEnrollments,
            long pendingPayments
    ) {
        this.totalUsers = totalUsers;
        this.totalStudents = totalStudents;
        this.totalTeachers = totalTeachers;
        this.totalCourses = totalCourses;
        this.publishedCourses = publishedCourses;
        this.totalEnrollments = totalEnrollments;
        this.activeEnrollments = activeEnrollments;
        this.completedEnrollments = completedEnrollments;
        this.pendingPayments = pendingPayments;
    }

    public long getTotalUsers() {
        return totalUsers;
    }

    public long getTotalStudents() {
        return totalStudents;
    }

    public long getTotalTeachers() {
        return totalTeachers;
    }

    public long getTotalCourses() {
        return totalCourses;
    }

    public long getPublishedCourses() {
        return publishedCourses;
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
}
