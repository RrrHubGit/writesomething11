package com.edtech.platform.payment.service;

import com.edtech.platform.analytics.dto.RevenueAnalyticsResponse;
import com.edtech.platform.course.entity.Course;
import com.edtech.platform.course.repository.CourseRepository;
import com.edtech.platform.enrollment.entity.Enrollment;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;
import com.edtech.platform.payment.dto.AdminRecordPaymentRequest;
import com.edtech.platform.payment.dto.PaymentConfirmRequest;
import com.edtech.platform.payment.dto.PaymentInitiateRequest;
import com.edtech.platform.payment.dto.PaymentResponse;
import com.edtech.platform.payment.entity.Payment;
import com.edtech.platform.payment.entity.PaymentMethod;
import com.edtech.platform.payment.entity.PaymentStatus;
import com.edtech.platform.payment.repository.PaymentRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private static final DateTimeFormatter REF_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final PaymentRepository paymentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    public PaymentService(
            PaymentRepository paymentRepository,
            EnrollmentRepository enrollmentRepository,
            CourseRepository courseRepository,
            UserRepository userRepository
    ) {
        this.paymentRepository = paymentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public PaymentResponse initiatePayment(String email, PaymentInitiateRequest request) {
        if (request == null || (request.getCourseId() == null && request.getEnrollmentId() == null)) {
            throw new IllegalArgumentException("Either courseId or enrollmentId is required");
        }

        User student = findUser(email);
        if (student.getRole() != UserRole.STUDENT) {
            throw new IllegalStateException("Only student accounts can initiate course payments");
        }

        Enrollment enrollment;
        Course course;

        if (request.getEnrollmentId() != null) {
            enrollment = enrollmentRepository.findById(request.getEnrollmentId())
                    .orElseThrow(() -> new IllegalArgumentException("Enrollment not found"));

            if (!enrollment.getUser().getId().equals(student.getId())) {
                throw new IllegalStateException("You cannot pay for another student's enrollment");
            }
            course = enrollment.getCourse();
        } else {
            course = courseRepository.findById(request.getCourseId())
                    .orElseThrow(() -> new IllegalArgumentException("Course not found"));

            if (!course.isPublished()) {
                throw new IllegalStateException("Cannot checkout an unpublished course");
            }

            enrollment = enrollmentRepository.findByUserIdAndCourseId(student.getId(), course.getId())
                    .orElseGet(() -> {
                        Enrollment created = new Enrollment();
                        created.setUser(student);
                        created.setCourse(course);
                        created.setStatus(EnrollmentStatus.PENDING_PAYMENT);
                        return created;
                    });
        }

        if (enrollment.getStatus() == EnrollmentStatus.ACTIVE
                || enrollment.getStatus() == EnrollmentStatus.COMPLETED) {
            throw new IllegalStateException("Your enrollment is already active for this course");
        }

        BigDecimal originalAmount = course.getPrice() != null ? course.getPrice() : BigDecimal.ZERO;
        if (originalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("This course is free — enroll directly without payment");
        }

        if (enrollment.getStatus() == EnrollmentStatus.CANCELLED) {
            if (!course.isPublished()) {
                throw new IllegalStateException("Cannot re-enroll in an unpublished course");
            }
            enrollment.setStatus(EnrollmentStatus.PENDING_PAYMENT);
            enrollment.setEnrolledAt(LocalDateTime.now());
        }

        final Enrollment savedEnrollment = enrollmentRepository.save(enrollment);

        PromoResult promo = applyPromoCode(originalAmount, request.getCouponCode());
        PaymentMethod method = request.getPaymentMethod() != null
                ? request.getPaymentMethod()
                : PaymentMethod.CARD;

        Payment payment = paymentRepository
                .findFirstByUserIdAndEnrollmentIdAndStatusOrderByCreatedAtDescIdDesc(
                        student.getId(),
                        savedEnrollment.getId(),
                        PaymentStatus.PENDING
                )
                .orElseGet(() -> {
                    Payment created = new Payment();
                    created.setUser(student);
                    created.setCourse(course);
                    created.setEnrollment(savedEnrollment);
                    created.setCurrency("USD");
                    created.setTransactionReference(generateTransactionReference());
                    created.setStatus(PaymentStatus.PENDING);
                    return created;
                });

        payment.setOriginalAmount(originalAmount);
        payment.setDiscountAmount(promo.discountAmount);
        payment.setAmount(promo.finalAmount);
        payment.setCouponCode(promo.normalizedCode);
        payment.setPaymentMethod(method);
        payment.setBillingName(
                hasText(request.getBillingName()) ? request.getBillingName().trim() : student.getFullName()
        );
        payment.setBillingEmail(
                hasText(request.getBillingEmail()) ? request.getBillingEmail().trim() : student.getEmail()
        );
        if (hasText(request.getNotes())) {
            payment.setNotes(request.getNotes().trim());
        }

        return convertToResponse(paymentRepository.save(payment));
    }

    @Transactional
    public PaymentResponse confirmPayment(
            String email,
            Long paymentId,
            PaymentConfirmRequest request
    ) {
        User requester = findUser(email);
        Payment payment = findPayment(paymentId);

        if (requester.getRole() != UserRole.ADMIN
                && !payment.getUser().getId().equals(requester.getId())) {
            throw new IllegalStateException("You are not authorized to confirm this payment");
        }

        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            throw new IllegalStateException("Payment has already been completed");
        }
        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            throw new IllegalStateException("Refunded payment cannot be confirmed");
        }

        if (request != null) {
            if (request.getPaymentMethod() != null) {
                payment.setPaymentMethod(request.getPaymentMethod());
            }
            if (hasText(request.getPaymentDetails())) {
                payment.setPaymentDetails(request.getPaymentDetails().trim());
            }
        }

        boolean simulateFailure = request != null
                && "FAILED".equalsIgnoreCase(request.getSimulateOutcome());

        if (simulateFailure) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason(
                    hasText(request.getFailureReason())
                            ? request.getFailureReason().trim()
                            : "Payment authorization declined by gateway. You can retry with another method."
            );
            return convertToResponse(paymentRepository.save(payment));
        }

        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setFailureReason(null);
        payment.setPaidAt(LocalDateTime.now());
        payment.setReceiptNumber(generateReceiptNumber(payment.getId()));

        Enrollment enrollment = payment.getEnrollment();
        if (enrollment.getStatus() == EnrollmentStatus.PENDING_PAYMENT
                || enrollment.getStatus() == EnrollmentStatus.CANCELLED) {
            enrollment.setStatus(EnrollmentStatus.ACTIVE);
            enrollmentRepository.save(enrollment);
        }

        return convertToResponse(paymentRepository.save(payment));
    }

    @Transactional
    public PaymentResponse retryPayment(
            String email,
            Long paymentId,
            PaymentConfirmRequest request
    ) {
        Payment existing = findPayment(paymentId);
        if (existing.getStatus() == PaymentStatus.FAILED) {
            existing.setTransactionReference(generateTransactionReference());
            existing.setFailureReason(null);
            existing.setStatus(PaymentStatus.PENDING);
            paymentRepository.save(existing);
        }
        return confirmPayment(email, paymentId, request);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getMyPayments(String email) {
        User student = findUser(email);
        return paymentRepository.findByUserIdOrderByCreatedAtDescIdDesc(student.getId())
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(String email, Long paymentId) {
        User requester = findUser(email);
        Payment payment = findPayment(paymentId);

        if (requester.getRole() != UserRole.ADMIN
                && !payment.getUser().getId().equals(requester.getId())) {
            throw new IllegalStateException("You are not authorized to view this payment");
        }
        return convertToResponse(payment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getAllPaymentsAdmin(PaymentStatus status) {
        List<Payment> payments = status != null
                ? paymentRepository.findByStatusOrderByCreatedAtDescIdDesc(status)
                : paymentRepository.findAllByOrderByCreatedAtDescIdDesc();

        return payments.stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional
    public PaymentResponse verifyPaymentAdmin(Long paymentId) {
        Payment payment = findPayment(paymentId);
        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            return convertToResponse(payment);
        }
        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            throw new IllegalStateException("Refunded payment cannot be re-verified");
        }

        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setFailureReason(null);
        payment.setPaidAt(LocalDateTime.now());
        if (!hasText(payment.getReceiptNumber())) {
            payment.setReceiptNumber(generateReceiptNumber(payment.getId()));
        }

        Enrollment enrollment = payment.getEnrollment();
        if (enrollment.getStatus() == EnrollmentStatus.PENDING_PAYMENT
                || enrollment.getStatus() == EnrollmentStatus.CANCELLED) {
            enrollment.setStatus(EnrollmentStatus.ACTIVE);
            enrollmentRepository.save(enrollment);
        }

        return convertToResponse(paymentRepository.save(payment));
    }

    @Transactional
    public PaymentResponse refundPaymentAdmin(Long paymentId, boolean revokeEnrollment) {
        Payment payment = findPayment(paymentId);
        if (payment.getStatus() != PaymentStatus.SUCCESS) {
            throw new IllegalStateException("Only successful payments can be refunded");
        }

        payment.setStatus(PaymentStatus.REFUNDED);
        payment.setRefundedAt(LocalDateTime.now());

        if (revokeEnrollment) {
            Enrollment enrollment = payment.getEnrollment();
            if (enrollment.getStatus() != EnrollmentStatus.CANCELLED) {
                enrollment.setStatus(EnrollmentStatus.CANCELLED);
                enrollmentRepository.save(enrollment);
            }
        }

        return convertToResponse(paymentRepository.save(payment));
    }

    @Transactional
    public PaymentResponse recordManualPaymentAdmin(AdminRecordPaymentRequest request) {
        if (request == null || request.getStudentId() == null || request.getCourseId() == null) {
            throw new IllegalArgumentException("Student ID and Course ID are required");
        }

        User student = userRepository.findById(request.getStudentId())
                .orElseThrow(() -> new IllegalArgumentException("Student account not found"));

        if (student.getRole() != UserRole.STUDENT) {
            throw new IllegalArgumentException("Manual payments can only be recorded for student accounts");
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new IllegalArgumentException("Course not found"));

        BigDecimal baseAmount = course.getPrice() != null ? course.getPrice() : BigDecimal.ZERO;
        BigDecimal paidAmount = request.getAmount() != null ? request.getAmount() : baseAmount;
        if (paidAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero");
        }

        PaymentStatus targetStatus = request.getStatus() != null
                ? request.getStatus()
                : PaymentStatus.SUCCESS;

        Enrollment enrollment = enrollmentRepository
                .findByUserIdAndCourseId(student.getId(), course.getId())
                .orElseGet(() -> {
                    Enrollment created = new Enrollment();
                    created.setUser(student);
                    created.setCourse(course);
                    created.setStatus(
                            targetStatus == PaymentStatus.SUCCESS
                                    ? EnrollmentStatus.ACTIVE
                                    : EnrollmentStatus.PENDING_PAYMENT
                    );
                    return created;
                });

        if (targetStatus == PaymentStatus.SUCCESS
                && (enrollment.getStatus() == EnrollmentStatus.PENDING_PAYMENT
                || enrollment.getStatus() == EnrollmentStatus.CANCELLED)) {
            enrollment.setStatus(EnrollmentStatus.ACTIVE);
        }
        enrollment = enrollmentRepository.save(enrollment);

        Payment payment = new Payment();
        payment.setUser(student);
        payment.setCourse(course);
        payment.setEnrollment(enrollment);
        payment.setOriginalAmount(baseAmount.compareTo(paidAmount) > 0 ? baseAmount : paidAmount);
        payment.setDiscountAmount(
                baseAmount.compareTo(paidAmount) > 0 ? baseAmount.subtract(paidAmount) : BigDecimal.ZERO
        );
        payment.setAmount(paidAmount);
        payment.setCurrency("USD");
        payment.setStatus(targetStatus);
        payment.setPaymentMethod(
                request.getPaymentMethod() != null ? request.getPaymentMethod() : PaymentMethod.ADMIN_MANUAL
        );
        payment.setTransactionReference(generateTransactionReference());
        payment.setBillingName(student.getFullName());
        payment.setBillingEmail(student.getEmail());
        payment.setPaymentDetails(
                hasText(request.getPaymentDetails()) ? request.getPaymentDetails().trim() : "Admin Desk Verified"
        );
        payment.setNotes(hasText(request.getNotes()) ? request.getNotes().trim() : "Recorded by administrator");

        Payment saved = paymentRepository.save(payment);
        if (targetStatus == PaymentStatus.SUCCESS) {
            saved.setPaidAt(LocalDateTime.now());
            saved.setReceiptNumber(generateReceiptNumber(saved.getId()));
            saved = paymentRepository.save(saved);
        }

        return convertToResponse(saved);
    }

    @Transactional(readOnly = true)
    public RevenueAnalyticsResponse getRevenueAnalytics() {
        BigDecimal totalRevenue = paymentRepository.sumAmountByStatus(PaymentStatus.SUCCESS);
        long successful = paymentRepository.countByStatus(PaymentStatus.SUCCESS);
        long pending = paymentRepository.countByStatus(PaymentStatus.PENDING);
        long failed = paymentRepository.countByStatus(PaymentStatus.FAILED);

        return new RevenueAnalyticsResponse(
                totalRevenue != null ? totalRevenue : BigDecimal.ZERO,
                successful,
                pending,
                failed
        );
    }

    private PromoResult applyPromoCode(BigDecimal originalAmount, String rawCoupon) {
        if (!hasText(rawCoupon)) {
            return new PromoResult(null, BigDecimal.ZERO, originalAmount);
        }
        String code = rawCoupon.trim().toUpperCase();
        BigDecimal pct;
        switch (code) {
            case "WRITE10", "PROSCORE10" -> pct = BigDecimal.valueOf(10);
            case "WELCOME20" -> pct = BigDecimal.valueOf(20);
            case "SCHOLAR50" -> pct = BigDecimal.valueOf(50);
            default -> throw new IllegalArgumentException(
                    "Invalid promo code. Try WRITE10, WELCOME20, or SCHOLAR50."
            );
        }

        BigDecimal discount = originalAmount
                .multiply(pct)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal finalAmount = originalAmount.subtract(discount).max(BigDecimal.ZERO);
        return new PromoResult(code, discount, finalAmount);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private Payment findPayment(Long paymentId) {
        return paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment record not found"));
    }

    private String generateTransactionReference() {
        String datePart = LocalDateTime.now().format(REF_DATE_FMT);
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        return "PAY-" + datePart + "-" + randomPart;
    }

    private String generateReceiptNumber(Long paymentId) {
        String datePart = LocalDateTime.now().format(REF_DATE_FMT);
        long idNum = paymentId != null ? paymentId : 0L;
        return String.format("RCPT-%s-%05d", datePart, idNum);
    }

    private boolean hasText(String val) {
        return val != null && !val.trim().isEmpty();
    }

    private PaymentResponse convertToResponse(Payment p) {
        Course c = p.getCourse();
        User u = p.getUser();
        Enrollment e = p.getEnrollment();
        return new PaymentResponse(
                p.getId(),
                e != null ? e.getId() : null,
                c != null ? c.getId() : null,
                c != null ? c.getTitle() : null,
                c != null ? c.getCategory() : null,
                c != null ? c.getLevel() : null,
                u != null ? u.getId() : null,
                u != null ? u.getFullName() : null,
                u != null ? u.getEmail() : null,
                p.getOriginalAmount(),
                p.getDiscountAmount(),
                p.getAmount(),
                p.getCurrency(),
                p.getCouponCode(),
                p.getStatus(),
                p.getPaymentMethod(),
                p.getTransactionReference(),
                p.getReceiptNumber(),
                p.getBillingName(),
                p.getBillingEmail(),
                p.getPaymentDetails(),
                p.getFailureReason(),
                p.getNotes(),
                e != null ? e.getStatus() : null,
                p.getCreatedAt(),
                p.getPaidAt(),
                p.getRefundedAt()
        );
    }

    private static class PromoResult {
        final String normalizedCode;
        final BigDecimal discountAmount;
        final BigDecimal finalAmount;

        PromoResult(String normalizedCode, BigDecimal discountAmount, BigDecimal finalAmount) {
            this.normalizedCode = normalizedCode;
            this.discountAmount = discountAmount;
            this.finalAmount = finalAmount;
        }
    }
}
