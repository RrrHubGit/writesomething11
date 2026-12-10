
package com.edtech.platform.analytics.dto;

import java.math.BigDecimal;

public class RevenueAnalyticsResponse {

    private BigDecimal totalRevenue;
    private long totalSuccessfulPayments;
    private long totalPendingPayments;
    private long totalFailedPayments;

    public RevenueAnalyticsResponse(
            BigDecimal totalRevenue,
            long totalSuccessfulPayments,
            long totalPendingPayments,
            long totalFailedPayments
    ) {
        this.totalRevenue = totalRevenue;
        this.totalSuccessfulPayments = totalSuccessfulPayments;
        this.totalPendingPayments = totalPendingPayments;
        this.totalFailedPayments = totalFailedPayments;
    }

    public BigDecimal getTotalRevenue() {
        return totalRevenue;
    }

    public long getTotalSuccessfulPayments() {
        return totalSuccessfulPayments;
    }

    public long getTotalPendingPayments() {
        return totalPendingPayments;
    }

    public long getTotalFailedPayments() {
        return totalFailedPayments;
    }
}
