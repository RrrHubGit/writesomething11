
package com.edtech.platform.user.dto;

import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.entity.AccountApprovalStatus;

import java.time.LocalDateTime;

public class AdminPendingUserResponse {

    private Long id;
    private String fullName;
    private String email;
    private UserRole role;
    private AccountApprovalStatus approvalStatus;
    private LocalDateTime createdAt;

    // Student details
    private String school;
    private String className;
    private String phoneNumber;
    private String alternatePhoneNumber;

    // Teacher details
    private String specialization;
    private Integer experience;

    public AdminPendingUserResponse() {
    }

    public AdminPendingUserResponse(
            Long id,
            String fullName,
            String email,
            UserRole role,
            AccountApprovalStatus approvalStatus,
            LocalDateTime createdAt,
            String school,
            String className,
            String phoneNumber,
            String alternatePhoneNumber,
            String specialization,
            Integer experience
    ) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.approvalStatus = approvalStatus;
        this.createdAt = createdAt;
        this.school = school;
        this.className = className;
        this.phoneNumber = phoneNumber;
        this.alternatePhoneNumber = alternatePhoneNumber;
        this.specialization = specialization;
        this.experience = experience;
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

    public String getSchool() {
        return school;
    }

    public String getClassName() {
        return className;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public String getAlternatePhoneNumber() {
        return alternatePhoneNumber;
    }

    public String getSpecialization() {
        return specialization;
    }

    public Integer getExperience() {
        return experience;
    }
}
