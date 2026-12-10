package com.edtech.platform.payment.dto;

import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.payment.entity.PaymentMethod;
import com.edtech.platform.payment.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PaymentResponse {

    private Long paymentId;
    private Long enrollmentId;
    private Long courseId;
    private String courseTitle;
    private String courseCategory;
    private String courseLevel;
    private Long studentId;
    private String studentName;
    private String studentEmail;
    private BigDecimal originalAmount;
    private BigDecimal discountAmount;
    private BigDecimal amount;
    private String currency;
    private String couponCode;
    private PaymentStatus status;
    private PaymentMethod paymentMethod;
    private String transactionReference;
    private String receiptNumber;
    private String billingName;
    private String billingEmail;
    private String paymentDetails;
    private String failureReason;
    private String notes;
    private EnrollmentStatus enrollmentStatus;
    private LocalDateTime createdAt;
    private LocalDateTime paidAt;
    private LocalDateTime refundedAt;

    public PaymentResponse(
            Long paymentId,
            Long enrollmentId,
            Long courseId,
            String courseTitle,
            String courseCategory,
            String courseLevel,
            Long studentId,
            String studentName,
            String studentEmail,
            BigDecimal originalAmount,
            BigDecimal discountAmount,
            BigDecimal amount,
            String currency,
            String couponCode,
            PaymentStatus status,
            PaymentMethod paymentMethod,
            String transactionReference,
            String receiptNumber,
            String billingName,
            String billingEmail,
            String paymentDetails,
            String failureReason,
            String notes,
            EnrollmentStatus enrollmentStatus,
            LocalDateTime createdAt,
            LocalDateTime paidAt,
            LocalDateTime refundedAt
    ) {
        this.paymentId = paymentId;
        this.enrollmentId = enrollmentId;
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        this.courseCategory = courseCategory;
        this.courseLevel = courseLevel;
        this.studentId = studentId;
        this.studentName = studentName;
        this.studentEmail = studentEmail;
        this.originalAmount = originalAmount;
        this.discountAmount = discountAmount;
        this.amount = amount;
        this.currency = currency;
        this.couponCode = couponCode;
        this.status = status;
        this.paymentMethod = paymentMethod;
        this.transactionReference = transactionReference;
        this.receiptNumber = receiptNumber;
        this.billingName = billingName;
        this.billingEmail = billingEmail;
        this.paymentDetails = paymentDetails;
        this.failureReason = failureReason;
        this.notes = notes;
        this.enrollmentStatus = enrollmentStatus;
        this.createdAt = createdAt;
        this.paidAt = paidAt;
        this.refundedAt = refundedAt;
    }

    public Long getPaymentId() {
        return paymentId;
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

    public String getCourseCategory() {
        return courseCategory;
    }

    public String getCourseLevel() {
        return courseLevel;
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

    public BigDecimal getOriginalAmount() {
        return originalAmount;
    }

    public BigDecimal getDiscountAmount() {
        return discountAmount;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getCurrency() {
        return currency;
    }

    public String getCouponCode() {
        return couponCode;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public String getTransactionReference() {
        return transactionReference;
    }

    public String getReceiptNumber() {
        return receiptNumber;
    }

    public String getBillingName() {
        return billingName;
    }

    public String getBillingEmail() {
        return billingEmail;
    }

    public String getPaymentDetails() {
        return paymentDetails;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public String getNotes() {
        return notes;
    }

    public EnrollmentStatus getEnrollmentStatus() {
        return enrollmentStatus;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getPaidAt() {
        return paidAt;
    }

    public LocalDateTime getRefundedAt() {
        return refundedAt;
    }
}
