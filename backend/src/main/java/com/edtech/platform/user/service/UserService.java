
package com.edtech.platform.user.service;

import com.edtech.platform.user.dto.RegisterRequest;
import com.edtech.platform.user.dto.LoginRequest;
import com.edtech.platform.user.dto.LoginResponse;
import com.edtech.platform.user.dto.UserResponse;
import com.edtech.platform.user.dto.UpdateProfileRequest;
import com.edtech.platform.user.dto.ChangePasswordRequest;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.entity.AccountApprovalStatus;
import com.edtech.platform.user.entity.StudentProfile;
import com.edtech.platform.user.entity.TeacherProfile;

import com.edtech.platform.user.repository.UserRepository;
import com.edtech.platform.user.repository.StudentProfileRepository;
import com.edtech.platform.user.repository.TeacherProfileRepository;

import com.edtech.platform.security.JwtService;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final TeacherProfileRepository teacherProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(
            UserRepository userRepository,
            StudentProfileRepository studentProfileRepository,
            TeacherProfileRepository teacherProfileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.teacherProfileRepository = teacherProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // ================= REGISTER USER =================

    @Transactional
    public UserResponse registerUser(RegisterRequest request) {
        return registerUser(request, null);
    }

    @Transactional
    public UserResponse registerUser(
            RegisterRequest request,
            String profilePhotoPath
    ) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Registration details are required."
            );
        }

        if (request.getRole() == null) {
            throw new IllegalArgumentException(
                    "User role is required."
            );
        }

        if (request.getRole() == UserRole.ADMIN) {
            throw new IllegalArgumentException(
                    "Admin accounts cannot be created through public registration."
            );
        }

        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "An account with this email already exists."
            );
        }

        // Student validation
        if (request.getRole() == UserRole.STUDENT) {

            if (request.getSchool() == null ||
                    request.getSchool().trim().isEmpty()) {
                throw new IllegalArgumentException(
                        "School name is required for students."
                );
            }

            if (request.getClassName() == null ||
                    request.getClassName().trim().isEmpty()) {
                throw new IllegalArgumentException(
                        "Class is required for students."
                );
            }
        }

        // Teacher validation
        if (request.getRole() == UserRole.TEACHER) {

            if (request.getSpecialization() == null ||
                    request.getSpecialization().trim().isEmpty()) {
                throw new IllegalArgumentException(
                        "Specialization is required for teachers."
                );
            }

            if (request.getExperience() != null &&
                    request.getExperience() < 0) {
                throw new IllegalArgumentException(
                        "Experience cannot be negative."
                );
            }
        }

        // Profile photo validation
        if (profilePhotoPath != null &&
                !profilePhotoPath.isBlank() &&
                request.getRole() != UserRole.STUDENT &&
                request.getRole() != UserRole.TEACHER) {
            throw new IllegalArgumentException(
                    "Profile photos are currently supported only for students and teachers."
            );
        }

        User user = new User();

        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(
                passwordEncoder.encode(request.getPassword())
        );
        user.setRole(request.getRole());

        // Every public registration requires admin approval.
        user.setApprovalStatus(AccountApprovalStatus.PENDING);
        user.setEnabled(false);

        user.setProfilePhotoPath(profilePhotoPath);

        User savedUser = userRepository.save(user);

        // Save student-specific details.
        if (savedUser.getRole() == UserRole.STUDENT) {

            StudentProfile profile = new StudentProfile();

            profile.setUser(savedUser);
            profile.setSchool(request.getSchool().trim());
            profile.setClassName(request.getClassName().trim());

            // Save student contact numbers (country code + 10 digits when provided).
            profile.setPhoneNumber(
                    normalizeStudentPhone(request.getPhoneNumber(), "Phone number")
            );
            profile.setAlternatePhoneNumber(
                    normalizeStudentPhone(
                            request.getAlternatePhoneNumber(),
                            "Alternate phone number"
                    )
            );

            studentProfileRepository.save(profile);
        }

        // Save teacher-specific details.
        if (savedUser.getRole() == UserRole.TEACHER) {

            TeacherProfile profile = new TeacherProfile();

            profile.setUser(savedUser);
            profile.setSpecialization(
                    request.getSpecialization().trim()
            );
            profile.setExperience(request.getExperience());

            teacherProfileRepository.save(profile);
        }

        return toUserResponse(savedUser);
    }

    // ================= LOGIN USER =================

    @Transactional
    public LoginResponse loginUser(LoginRequest request) {

        if (request == null ||
                request.getEmail() == null ||
                request.getPassword() == null) {
            throw new IllegalArgumentException(
                    "Email and password are required."
            );
        }

        User user = userRepository.findByEmail(
                request.getEmail().trim().toLowerCase()
        ).orElseThrow(() ->
                new IllegalArgumentException(
                        "Invalid email or password"
                )
        );

        if (user.getApprovalStatus() != AccountApprovalStatus.APPROVED
                || !user.isEnabled()) {
            throw new IllegalArgumentException(
                    "Your account is not approved or is disabled."
            );
        }

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword()
        )) {
            throw new IllegalArgumentException(
                    "Invalid email or password"
            );
        }

        // Generate a new unique session for this login.
        String sessionId = UUID.randomUUID().toString();

        // Replace the previous active session.
        user.setActiveSessionId(sessionId);
        user = userRepository.save(user);

        // Generate JWT containing the session ID.
        String token = jwtService.generateToken(
                user.getEmail(),
                sessionId
        );

        return new LoginResponse(
                token,
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getApprovalStatus()
        );
    }

    // ================= LOGOUT USER =================

    @Transactional
    public void logoutUser(String email) {

        User user = userRepository.findByEmail(
                email.trim().toLowerCase()
        ).orElseThrow(() ->
                new IllegalArgumentException("User not found.")
        );

        user.setActiveSessionId(null);

        userRepository.save(user);
    }

    // ================= FIND USER BY EMAIL =================

    public UserResponse findByEmail(String email) {

        User user = userRepository.findByEmail(
                email.trim().toLowerCase()
        ).orElseThrow(() ->
                new IllegalArgumentException("User not found.")
        );

        return toUserResponse(user);
    }

    // ================= UPDATE PROFILE =================

    @Transactional
    public UserResponse updateProfile(
            String email,
            UpdateProfileRequest request
    ) {

        User user = userRepository.findByEmail(
                email.trim().toLowerCase()
        ).orElseThrow(() ->
                new IllegalArgumentException("User not found.")
        );

        if (request.getFullName() != null &&
                !request.getFullName().trim().isEmpty()) {
            user.setFullName(request.getFullName().trim());
        }

        if (request.getEmail() != null &&
                !request.getEmail().trim().isEmpty()) {

            String newEmail = request.getEmail()
                    .trim()
                    .toLowerCase();

            if (!user.getEmail().equals(newEmail) &&
                    userRepository.existsByEmail(newEmail)) {
                throw new IllegalArgumentException(
                        "This email is already registered."
                );
            }

            user.setEmail(newEmail);
        }

        User updatedUser = userRepository.save(user);

        return toUserResponse(updatedUser);
    }

    // ================= CHANGE PASSWORD =================

    @Transactional
    public void changePassword(
            String email,
            ChangePasswordRequest request
    ) {

        User user = userRepository.findByEmail(
                email.trim().toLowerCase()
        ).orElseThrow(() ->
                new IllegalArgumentException("User not found.")
        );

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPassword()
        )) {
            throw new IllegalArgumentException(
                    "Current password is incorrect."
            );
        }

        if (request.getNewPassword() == null ||
                request.getNewPassword().length() < 8) {
            throw new IllegalArgumentException(
                    "New password must contain at least 8 characters."
            );
        }

        user.setPassword(
                passwordEncoder.encode(request.getNewPassword())
        );

        // Invalidate all previously issued tokens.
        user.setActiveSessionId(null);

        userRepository.save(user);
    }

    // ================= CHECK EMAIL =================

    public boolean emailExists(String email) {

        return userRepository.existsByEmail(
                email.trim().toLowerCase()
        );
    }

    // ================= GET ALL USERS =================

    public List<UserResponse> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(this::toUserResponse)
                .toList();
    }

    // ================= STUDENT PHONE NORMALIZER =================

    private String normalizeStudentPhone(String rawPhone, String fieldLabel) {
        if (rawPhone == null || rawPhone.trim().isEmpty()) {
            return null;
        }
        String normalized = rawPhone.trim().replaceAll("\\s+", " ");
        if (!normalized.matches("^\\+[1-9]\\d{0,3}[ -]\\d{10}$")) {
            throw new IllegalArgumentException(
                    fieldLabel
                            + " must include a country code followed by a 10-digit number (e.g. +91 9876543210)."
            );
        }
        return normalized.replace('-', ' ');
    }

    // ================= USER RESPONSE MAPPER =================

    private UserResponse toUserResponse(User user) {

        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getApprovalStatus(),
                user.getCreatedAt()
        );
    }
}
