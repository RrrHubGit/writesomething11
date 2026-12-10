package com.edtech.platform.payment.repository;

import com.edtech.platform.payment.entity.Payment;
import com.edtech.platform.payment.entity.PaymentStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);

    List<Payment> findAllByOrderByCreatedAtDescIdDesc();

    List<Payment> findByStatusOrderByCreatedAtDescIdDesc(PaymentStatus status);

    Optional<Payment> findFirstByUserIdAndEnrollmentIdAndStatusOrderByCreatedAtDescIdDesc(
            Long userId,
            Long enrollmentId,
            PaymentStatus status
    );

    long countByStatus(PaymentStatus status);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = :status")
    BigDecimal sumAmountByStatus(@Param("status") PaymentStatus status);
}
