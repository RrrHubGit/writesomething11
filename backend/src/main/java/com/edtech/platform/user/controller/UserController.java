
package com.edtech.platform.user.controller;

import com.edtech.platform.user.dto.RegisterRequest;
import com.edtech.platform.user.dto.LoginRequest;
import com.edtech.platform.user.dto.LoginResponse;
import com.edtech.platform.user.dto.UserResponse;
import com.edtech.platform.user.dto.UpdateProfileRequest;
import com.edtech.platform.user.dto.ChangePasswordRequest;

import com.edtech.platform.user.service.UserService;
import com.edtech.platform.user.service.ProfilePhotoService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final ProfilePhotoService profilePhotoService;

    public UserController(
            UserService userService,
            ProfilePhotoService profilePhotoService
    ) {
        this.userService = userService;
        this.profilePhotoService = profilePhotoService;
    }

    // ================= REGISTER USER =================

    @PostMapping(
            value = "/register",
            consumes = {"multipart/form-data"}
    )
    public ResponseEntity<?> registerUser(
            @Valid @RequestPart("request") RegisterRequest request,
            @RequestPart(value = "photo", required = false)
            MultipartFile photo
    ) {

        String photoPath = null;

        try {

            // Store optional student/teacher profile photo.
            if (photo != null && !photo.isEmpty()) {
                photoPath = profilePhotoService.storeProfilePhoto(photo);
            }

            UserResponse response = userService.registerUser(
                    request,
                    photoPath
            );

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);

        } catch (IllegalArgumentException exception) {

            if (photoPath != null) {
                profilePhotoService.deleteProfilePhoto(photoPath);
            }

            return ResponseEntity
                    .badRequest()
                    .body(exception.getMessage());

        } catch (RuntimeException exception) {

            if (photoPath != null) {
                try {
                    profilePhotoService.deleteProfilePhoto(photoPath);
                } catch (RuntimeException cleanupException) {
                    exception.addSuppressed(cleanupException);
                }
            }

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Registration could not be completed.");
        }
    }

    // ================= LOGIN USER =================

    @PostMapping("/login")
    public ResponseEntity<?> loginUser(
            @Valid @RequestBody LoginRequest request
    ) {

        try {

            LoginResponse response = userService.loginUser(request);

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(exception.getMessage());
        }
    }


    // ================= LOGOUT USER =================

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser(
            Authentication authentication
    ) {

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Unauthorized");
        }

        userService.logoutUser(authentication.getName());

        return ResponseEntity.ok(
                "Logged out successfully"
        );
    }


    // ================= GET CURRENT USER =================

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            Authentication authentication
    ) {

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Unauthorized");
        }

        try {

            UserResponse response =
                    userService.findByEmail(authentication.getName());

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(exception.getMessage());
        }
    }

    // ================= UPDATE PROFILE =================

    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request
    ) {

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Unauthorized");
        }

        try {

            UserResponse response = userService.updateProfile(
                    authentication.getName(),
                    request
            );

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity
                    .badRequest()
                    .body(exception.getMessage());
        }
    }

    // ================= CHANGE PASSWORD =================

    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request
    ) {

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Unauthorized");
        }

        try {

            userService.changePassword(
                    authentication.getName(),
                    request
            );

            return ResponseEntity.ok(
                    "Password changed successfully"
            );

        } catch (IllegalArgumentException exception) {

            return ResponseEntity
                    .badRequest()
                    .body(exception.getMessage());
        }
    }
}
