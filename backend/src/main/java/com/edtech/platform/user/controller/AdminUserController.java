
package com.edtech.platform.user.controller;

import com.edtech.platform.user.entity.AccountApprovalStatus;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.service.AdminUserService;
import com.edtech.platform.user.dto.AdminCreateRequest;
import com.edtech.platform.user.dto.AdminUserDetailResponse;
import com.edtech.platform.user.dto.UserResponse;
import com.edtech.platform.user.service.ProfilePhotoService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final AdminUserService adminUserService;
    private final ProfilePhotoService profilePhotoService;

    public AdminUserController(
        AdminUserService adminUserService,
        ProfilePhotoService profilePhotoService
) {
    this.adminUserService = adminUserService;
    this.profilePhotoService = profilePhotoService;
}

    // Get all registered users with complete profile & enrollment details
    @GetMapping
    public ResponseEntity<List<AdminUserDetailResponse>> getAllUserDetails(
            @RequestParam(required = false) UserRole role,
            @RequestParam(required = false) AccountApprovalStatus approvalStatus
    ) {
        return ResponseEntity.ok(
                adminUserService.getAllUserDetails(role, approvalStatus)
        );
    }

    // Get a single user's complete details by ID
    @GetMapping("/{userId}")
    public ResponseEntity<AdminUserDetailResponse> getUserDetailById(
            @PathVariable Long userId
    ) {
        return ResponseEntity.ok(
                adminUserService.getUserDetailById(userId)
        );
    }

    // Get all pending registrations
    @GetMapping("/pending")
    public ResponseEntity<?> getPendingRegistrations() {

        return ResponseEntity.ok(
                adminUserService.getPendingRegistrations()
        );
    }

    // Filter pending registrations by role
    @GetMapping("/pending/role/{role}")
    public ResponseEntity<?> getPendingRegistrationsByRole(
            @PathVariable UserRole role
    ) {

        return ResponseEntity.ok(
                adminUserService.getPendingRegistrationsByRole(role)
        );
    }

    // Get pending registration count
    @GetMapping("/pending/count")
    public ResponseEntity<?> getPendingRegistrationCount() {

        return ResponseEntity.ok(
                Map.of(
                        "pendingCount",
                        adminUserService.getPendingRegistrationCount()
                )
        );
    }

    // Approve a registration
    @PatchMapping("/{userId}/approve")
    public ResponseEntity<?> approveRegistration(
            @PathVariable Long userId
    ) {

        adminUserService.approveRegistration(userId);

        return ResponseEntity.ok(
                Map.of("message", "Registration approved successfully.")
        );
    }

    // Reject a registration
    @PatchMapping("/{userId}/reject")
    public ResponseEntity<?> rejectRegistration(
            @PathVariable Long userId
    ) {

        adminUserService.rejectRegistration(userId);

        return ResponseEntity.ok(
                Map.of("message", "Registration rejected successfully.")
        );
    }


    // ================= CREATE ANOTHER ADMIN =================

    @PostMapping("/create-admin")
    public ResponseEntity<UserResponse> createAdmin(
            @Valid @RequestBody AdminCreateRequest request
    ) {

        UserResponse response = adminUserService.createAdmin(request);

        return ResponseEntity.status(201).body(response);
    }


    // ================= VIEW USER PROFILE PHOTO =================

    @GetMapping("/{userId}/photo")
    public ResponseEntity<byte[]> getApplicantPhoto(
            @PathVariable Long userId
    ) {

        String photoPath =
                adminUserService.getUserProfilePhotoPath(userId);

        byte[] photo =
                profilePhotoService.readProfilePhoto(photoPath);

        MediaType mediaType =
                profilePhotoService.getProfilePhotoMediaType(photoPath);

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .header("X-Content-Type-Options", "nosniff")
                .body(photo);
    }

    // ================= DEACTIVATE / ACTIVATE / REMOVE USER =================

    @PatchMapping("/{userId}/deactivate")
    public ResponseEntity<AdminUserDetailResponse> deactivateUser(
            @PathVariable Long userId,
            Authentication authentication
    ) {
        String actingEmail = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(
                adminUserService.deactivateUser(userId, actingEmail)
        );
    }

    @PatchMapping("/{userId}/activate")
    public ResponseEntity<AdminUserDetailResponse> activateUser(
            @PathVariable Long userId
    ) {
        return ResponseEntity.ok(
                adminUserService.activateUser(userId)
        );
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Map<String, String>> removeUser(
            @PathVariable Long userId,
            Authentication authentication
    ) {
        String actingEmail = authentication != null ? authentication.getName() : null;
        adminUserService.removeUser(userId, actingEmail);
        return ResponseEntity.ok(
                Map.of("message", "User removed permanently.")
        );
    }

}
