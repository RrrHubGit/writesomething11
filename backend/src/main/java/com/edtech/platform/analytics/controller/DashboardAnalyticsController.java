
package com.edtech.platform.analytics.controller;

import com.edtech.platform.analytics.dto.DashboardSummaryResponse;
import com.edtech.platform.analytics.dto.CourseEnrollmentAnalyticsResponse;
import com.edtech.platform.analytics.dto.RevenueAnalyticsResponse;
import com.edtech.platform.analytics.dto.StudentAnalyticsResponse;

import com.edtech.platform.analytics.service.DashboardAnalyticsService;
import com.edtech.platform.analytics.service.StudentAnalyticsService;
import com.edtech.platform.payment.service.PaymentService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/analytics")
@PreAuthorize("hasRole('ADMIN')")
public class DashboardAnalyticsController {

    private final DashboardAnalyticsService analyticsService;
    private final StudentAnalyticsService studentAnalyticsService;
    private final PaymentService paymentService;

    public DashboardAnalyticsController(
            DashboardAnalyticsService analyticsService,
            StudentAnalyticsService studentAnalyticsService,
            PaymentService paymentService
    ) {
        this.analyticsService = analyticsService;
        this.studentAnalyticsService = studentAnalyticsService;
        this.paymentService = paymentService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardSummaryResponse> getDashboardSummary() {

        DashboardSummaryResponse response =
                analyticsService.getDashboardSummary();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/courses")
    public ResponseEntity<List<CourseEnrollmentAnalyticsResponse>>
    getCourseEnrollmentAnalytics() {

        List<CourseEnrollmentAnalyticsResponse> response =
                analyticsService.getCourseEnrollmentAnalytics();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/students")
    public ResponseEntity<List<StudentAnalyticsResponse>>
    getStudentAnalytics() {

        List<StudentAnalyticsResponse> response =
                studentAnalyticsService.getStudentAnalytics();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/revenue")
    public ResponseEntity<RevenueAnalyticsResponse> getRevenueAnalytics() {
        return ResponseEntity.ok(paymentService.getRevenueAnalytics());
    }
}
