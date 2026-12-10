package com.edtech.platform.payment.dto;

import com.edtech.platform.payment.entity.PaymentMethod;

public class PaymentConfirmRequest {

    private PaymentMethod paymentMethod;
    private String paymentDetails;
    private String simulateOutcome;
    private String failureReason;

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(PaymentMethod paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getPaymentDetails() {
        return paymentDetails;
    }

    public void setPaymentDetails(String paymentDetails) {
        this.paymentDetails = paymentDetails;
    }

    public String getSimulateOutcome() {
        return simulateOutcome;
    }

    public void setSimulateOutcome(String simulateOutcome) {
        this.simulateOutcome = simulateOutcome;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public void setFailureReason(String failureReason) {
        this.failureReason = failureReason;
    }
}
