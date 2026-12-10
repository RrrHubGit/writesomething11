
package com.edtech.platform.user.dto;

import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.entity.AccountApprovalStatus;

public class LoginResponse {

    private String token;
    private String tokenType;
    private Long id;
    private String fullName;
    private String email;
    private UserRole role;
    private AccountApprovalStatus approvalStatus;

    public LoginResponse(
            String token,
            Long id,
            String fullName,
            String email,
            UserRole role,
            AccountApprovalStatus approvalStatus) {

        this.token = token;
        this.tokenType = "Bearer";
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.approvalStatus = approvalStatus;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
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
}
