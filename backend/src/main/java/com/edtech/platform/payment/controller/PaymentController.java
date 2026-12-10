package com.edtech.platform.payment.controller;

import com.edtech.platform.analytics.dto.RevenueAnalyticsResponse;
import com.edtech.platform.payment.dto.AdminRecordPaymentRequest;
import com.edtech.platform.payment.dto.PaymentConfirmRequest;
import com.edtech.platform.payment.dto.PaymentInitiateRequest;
import com.edtech.platform.payment.dto.PaymentResponse;
import com.edtech.platform.payment.entity.PaymentStatus;
import com.edtech.platform.payment.service.PaymentService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/initiate")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse initiatePayment(
            @RequestBody PaymentInitiateRequest request,
            Authentication authentication
    ) {
        return paymentService.initiatePayment(authentication.getName(), request);
    }

    @PostMapping("/{paymentId}/confirm")
    public ResponseEntity<PaymentResponse> confirmPayment(
            @PathVariable Long paymentId,
            @RequestBody(required = false) PaymentConfirmRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                paymentService.confirmPayment(authentication.getName(), paymentId, request)
        );
    }

    @PostMapping("/{paymentId}/retry")
    public ResponseEntity<PaymentResponse> retryPayment(
            @PathVariable Long paymentId,
            @RequestBody(required = false) PaymentConfirmRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                paymentService.retryPayment(authentication.getName(), paymentId, request)
        );
    }

    @GetMapping("/my")
    public ResponseEntity<List<PaymentResponse>> getMyPayments(Authentication authentication) {
        return ResponseEntity.ok(paymentService.getMyPayments(authentication.getName()));
    }

    @GetMapping("/{paymentId}")
    public ResponseEntity<PaymentResponse> getPaymentById(
            @PathVariable Long paymentId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(paymentService.getPaymentById(authentication.getName(), paymentId));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<List<PaymentResponse>> getAllPaymentsAdmin(
            @RequestParam(required = false) PaymentStatus status
    ) {
        return ResponseEntity.ok(paymentService.getAllPaymentsAdmin(status));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/revenue")
    public ResponseEntity<RevenueAnalyticsResponse> getRevenueAnalytics() {
        return ResponseEntity.ok(paymentService.getRevenueAnalytics());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/{paymentId}/verify")
    public ResponseEntity<PaymentResponse> verifyPaymentAdmin(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.verifyPaymentAdmin(paymentId));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/{paymentId}/refund")
    public ResponseEntity<PaymentResponse> refundPaymentAdmin(
            @PathVariable Long paymentId,
            @RequestParam(defaultValue = "false") boolean revokeEnrollment
    ) {
        return ResponseEntity.ok(paymentService.refundPaymentAdmin(paymentId, revokeEnrollment));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/record")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse recordManualPaymentAdmin(@RequestBody AdminRecordPaymentRequest request) {
        return paymentService.recordManualPaymentAdmin(request);
    }
}
