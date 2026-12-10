
package com.edtech.platform.user.dto;

import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.entity.AccountApprovalStatus;

import java.time.LocalDateTime;

public class UserResponse {

    private Long id;
    private String fullName;
    private String email;
    private UserRole role;
    private AccountApprovalStatus approvalStatus;
    private LocalDateTime createdAt;

    public UserResponse() {
    }

    public UserResponse(
            Long id,
            String fullName,
            String email,
            UserRole role,
            AccountApprovalStatus approvalStatus,
            LocalDateTime createdAt) {

        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.approvalStatus = approvalStatus;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public UserRole getRole() {
        return role;
    }

    public AccountApprovalStatus getApprovalStatus() {
        return approvalStatus;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
