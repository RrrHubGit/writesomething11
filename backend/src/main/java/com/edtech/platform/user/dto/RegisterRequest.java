
package com.edtech.platform.user.dto;

import com.edtech.platform.user.entity.UserRole;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class RegisterRequest {

    @NotBlank(message = "Full name is required")
    @Size(max = 100, message = "Full name cannot exceed 100 characters")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 150, message = "Email cannot exceed 150 characters")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must contain at least 8 characters")
    private String password;

    @NotNull(message = "Please select an account type")
    private UserRole role;

    // Student-specific fields

    @Size(max = 150, message = "School name cannot exceed 150 characters")
    private String school;

    @Size(max = 50, message = "Class cannot exceed 50 characters")
    private String className;

    @Size(max = 20, message = "Phone number cannot exceed 20 characters")
    @Pattern(
        regexp = "^$|\\+[1-9]\\d{0,3}[ -]\\d{10}",
        message = "Phone number must include country code and a 10-digit number (e.g. +91 9876543210)"
    )
    private String phoneNumber;

    @Size(max = 20, message = "Alternate phone number cannot exceed 20 characters")
    @Pattern(
        regexp = "^$|\\+[1-9]\\d{0,3}[ -]\\d{10}",
        message = "Alternate phone number must include country code and a 10-digit number (e.g. +91 9876543210)"
    )
    private String alternatePhoneNumber;

    // Teacher-specific fields

    @Size(max = 150, message = "Specialization cannot exceed 150 characters")
    private String specialization;

    @Min(value = 0, message = "Experience cannot be negative")
    @Max(value = 80, message = "Experience cannot exceed 80 years")
    private Integer experience;

    public RegisterRequest() {
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public String getSchool() {
        return school;
    }

    public void setSchool(String school) {
        this.school = school;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getAlternatePhoneNumber() {
        return alternatePhoneNumber;
    }

    public void setAlternatePhoneNumber(String alternatePhoneNumber) {
        this.alternatePhoneNumber = alternatePhoneNumber;
    }

    public String getSpecialization() {
        return specialization;
    }

    public void setSpecialization(String specialization) {
        this.specialization = specialization;
    }

    public Integer getExperience() {
        return experience;
    }

    public void setExperience(Integer experience) {
        this.experience = experience;
    }
}
