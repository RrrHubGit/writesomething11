package com.edtech.platform.user.dto;

import com.edtech.platform.enrollment.dto.EnrollmentResponse;
import com.edtech.platform.user.entity.AccountApprovalStatus;
import com.edtech.platform.user.entity.UserRole;

import java.time.LocalDateTime;
import java.util.List;

public class AdminUserDetailResponse {

    private Long id;
    private String fullName;
    private String email;
    private UserRole role;
    private AccountApprovalStatus approvalStatus;
    private boolean enabled;
    private boolean hasProfilePhoto;
    private LocalDateTime createdAt;

    // Student details
    private String school;
    private String className;
    private String phoneNumber;
    private String alternatePhoneNumber;

    // Teacher details
    private String specialization;
    private Integer experience;

    // Enrollment details
    private long totalEnrollments;
    private long activeEnrollments;
    private long completedEnrollments;
    private List<EnrollmentResponse> enrollments;

    public AdminUserDetailResponse() {
    }

    public AdminUserDetailResponse(
            Long id,
            String fullName,
            String email,
            UserRole role,
            AccountApprovalStatus approvalStatus,
            boolean enabled,
            boolean hasProfilePhoto,
            LocalDateTime createdAt,
            String school,
            String className,
            String phoneNumber,
            String alternatePhoneNumber,
            String specialization,
            Integer experience,
            long totalEnrollments,
            long activeEnrollments,
            long completedEnrollments,
            List<EnrollmentResponse> enrollments
    ) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.approvalStatus = approvalStatus;
        this.enabled = enabled;
        this.hasProfilePhoto = hasProfilePhoto;
        this.createdAt = createdAt;
        this.school = school;
        this.className = className;
        this.phoneNumber = phoneNumber;
        this.alternatePhoneNumber = alternatePhoneNumber;
        this.specialization = specialization;
        this.experience = experience;
        this.totalEnrollments = totalEnrollments;
        this.activeEnrollments = activeEnrollments;
        this.completedEnrollments = completedEnrollments;
        this.enrollments = enrollments;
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

    public boolean isEnabled() {
        return enabled;
    }

    public boolean isHasProfilePhoto() {
        return hasProfilePhoto;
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

    public long getTotalEnrollments() {
        return totalEnrollments;
    }

    public long getActiveEnrollments() {
        return activeEnrollments;
    }

    public long getCompletedEnrollments() {
        return completedEnrollments;
    }

    public List<EnrollmentResponse> getEnrollments() {
        return enrollments;
    }
}
