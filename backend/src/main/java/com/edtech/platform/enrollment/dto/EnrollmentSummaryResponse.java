
package com.edtech.platform.enrollment.dto;

public class EnrollmentSummaryResponse {

    private long totalEnrollments;
    private long activeEnrollments;
    private long pendingPayments;
    private long completedEnrollments;
    private long cancelledEnrollments;

    public EnrollmentSummaryResponse(
            long totalEnrollments,
            long activeEnrollments,
            long pendingPayments,
            long completedEnrollments,
            long cancelledEnrollments
    ) {
        this.totalEnrollments = totalEnrollments;
        this.activeEnrollments = activeEnrollments;
        this.pendingPayments = pendingPayments;
        this.completedEnrollments = completedEnrollments;
        this.cancelledEnrollments = cancelledEnrollments;
    }

    public long getTotalEnrollments() {
        return totalEnrollments;
    }

    public long getActiveEnrollments() {
        return activeEnrollments;
    }

    public long getPendingPayments() {
        return pendingPayments;
    }

    public long getCompletedEnrollments() {
        return completedEnrollments;
    }

    public long getCancelledEnrollments() {
        return cancelledEnrollments;
    }
}
