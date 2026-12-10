package com.edtech.platform.user.repository;

import com.edtech.platform.user.entity.AccountApprovalStatus;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    long countByRole(UserRole role);

    long countByRoleAndEnabledTrue(UserRole role);

    List<User> findByRole(UserRole role);

    List<User> findAllByOrderByCreatedAtDescIdDesc();

    List<User> findByRoleOrderByCreatedAtDescIdDesc(UserRole role);

    List<User> findByApprovalStatusOrderByCreatedAtDescIdDesc(
            AccountApprovalStatus approvalStatus
    );

    List<User> findByRoleAndApprovalStatusOrderByCreatedAtDescIdDesc(
            UserRole role,
            AccountApprovalStatus approvalStatus
    );

    List<User> findByApprovalStatusOrderByCreatedAtAsc(
            AccountApprovalStatus approvalStatus
    );

    List<User> findByRoleAndApprovalStatusOrderByCreatedAtAsc(
            UserRole role,
            AccountApprovalStatus approvalStatus
    );

    long countByApprovalStatus(AccountApprovalStatus approvalStatus);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.id = :userId")
    Optional<User> findByIdForUpdate(@Param("userId") Long userId);
}