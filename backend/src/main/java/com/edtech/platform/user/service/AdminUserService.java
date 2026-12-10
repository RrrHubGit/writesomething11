
package com.edtech.platform.user.service;

import com.edtech.platform.blog.entity.Blog;
import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.entity.BlogModerationAudit;
import com.edtech.platform.blog.entity.BlogRevision;
import com.edtech.platform.blog.repository.BlogImageRepository;
import com.edtech.platform.blog.repository.BlogModerationAuditRepository;
import com.edtech.platform.blog.repository.BlogRepository;
import com.edtech.platform.blog.repository.BlogRevisionRepository;
import com.edtech.platform.blog.service.BlogImageStorageService;
import com.edtech.platform.enrollment.dto.EnrollmentResponse;
import com.edtech.platform.enrollment.entity.Enrollment;
import com.edtech.platform.enrollment.entity.EnrollmentStatus;
import com.edtech.platform.enrollment.repository.EnrollmentRepository;
import com.edtech.platform.handwriting.entity.HandwritingExercise;
import com.edtech.platform.handwriting.entity.HandwritingFeedback;
import com.edtech.platform.handwriting.entity.HandwritingPracticeAttempt;
import com.edtech.platform.handwriting.entity.HandwritingSubmissionFile;
import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;
import com.edtech.platform.handwriting.repository.HandwritingExerciseRepository;
import com.edtech.platform.handwriting.repository.HandwritingFeedbackRepository;
import com.edtech.platform.handwriting.repository.HandwritingPracticeAttemptRepository;
import com.edtech.platform.handwriting.repository.HandwritingSubmissionFileRepository;
import com.edtech.platform.progress.repository.LessonProgressRepository;
import com.edtech.platform.quiz.entity.QuizAttempt;
import com.edtech.platform.quiz.repository.QuizAnswerRepository;
import com.edtech.platform.quiz.repository.QuizAttemptRepository;
import com.edtech.platform.user.dto.AdminCreateRequest;
import com.edtech.platform.user.dto.AdminPendingUserResponse;
import com.edtech.platform.user.dto.AdminUserDetailResponse;
import com.edtech.platform.user.dto.UserResponse;

import com.edtech.platform.user.entity.AccountApprovalStatus;
import com.edtech.platform.user.entity.StudentProfile;
import com.edtech.platform.user.entity.TeacherProfile;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;

import com.edtech.platform.user.repository.StudentProfileRepository;
import com.edtech.platform.user.repository.TeacherProfileRepository;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminUserService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final TeacherProfileRepository teacherProfileRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final QuizAnswerRepository quizAnswerRepository;
    private final HandwritingExerciseRepository handwritingExerciseRepository;
    private final HandwritingPracticeAttemptRepository handwritingAttemptRepository;
    private final HandwritingFeedbackRepository handwritingFeedbackRepository;
    private final HandwritingSubmissionFileRepository handwritingFileRepository;
    private final BlogRepository blogRepository;
    private final BlogRevisionRepository blogRevisionRepository;
    private final BlogModerationAuditRepository blogModerationAuditRepository;
    private final BlogImageRepository blogImageRepository;
    private final BlogImageStorageService blogImageStorageService;
    private final ProfilePhotoService profilePhotoService;
    private final PasswordEncoder passwordEncoder;

    public AdminUserService(
            UserRepository userRepository,
            StudentProfileRepository studentProfileRepository,
            TeacherProfileRepository teacherProfileRepository,
            EnrollmentRepository enrollmentRepository,
            LessonProgressRepository lessonProgressRepository,
            QuizAttemptRepository quizAttemptRepository,
            QuizAnswerRepository quizAnswerRepository,
            HandwritingExerciseRepository handwritingExerciseRepository,
            HandwritingPracticeAttemptRepository handwritingAttemptRepository,
            HandwritingFeedbackRepository handwritingFeedbackRepository,
            HandwritingSubmissionFileRepository handwritingFileRepository,
            BlogRepository blogRepository,
            BlogRevisionRepository blogRevisionRepository,
            BlogModerationAuditRepository blogModerationAuditRepository,
            BlogImageRepository blogImageRepository,
            BlogImageStorageService blogImageStorageService,
            ProfilePhotoService profilePhotoService,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.teacherProfileRepository = teacherProfileRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.lessonProgressRepository = lessonProgressRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.quizAnswerRepository = quizAnswerRepository;
        this.handwritingExerciseRepository = handwritingExerciseRepository;
        this.handwritingAttemptRepository = handwritingAttemptRepository;
        this.handwritingFeedbackRepository = handwritingFeedbackRepository;
        this.handwritingFileRepository = handwritingFileRepository;
        this.blogRepository = blogRepository;
        this.blogRevisionRepository = blogRevisionRepository;
        this.blogModerationAuditRepository = blogModerationAuditRepository;
        this.blogImageRepository = blogImageRepository;
        this.blogImageStorageService = blogImageStorageService;
        this.profilePhotoService = profilePhotoService;
        this.passwordEncoder = passwordEncoder;
    }

    // ================= PENDING REGISTRATIONS =================

    @Transactional(readOnly = true)
    public List<AdminPendingUserResponse> getPendingRegistrations() {

        return userRepository
                .findByApprovalStatusOrderByCreatedAtAsc(
                        AccountApprovalStatus.PENDING
                )
                .stream()
                .map(this::toPendingUserResponse)
                .toList();
    }

    // ================= FILTER BY ROLE =================

    @Transactional(readOnly = true)
    public List<AdminPendingUserResponse> getPendingRegistrationsByRole(
            UserRole role
    ) {

        if (role == null || role == UserRole.ADMIN) {
            throw new IllegalArgumentException(
                    "A valid registration role is required."
            );
        }

        return userRepository
                .findByRoleAndApprovalStatusOrderByCreatedAtAsc(
                        role,
                        AccountApprovalStatus.PENDING
                )
                .stream()
                .map(this::toPendingUserResponse)
                .toList();
    }

    // ================= PENDING COUNT =================

    @Transactional(readOnly = true)
    public long getPendingRegistrationCount() {

        return userRepository.countByApprovalStatus(
                AccountApprovalStatus.PENDING
        );
    }

    // ================= APPROVE REGISTRATION =================

    @Transactional
    public void approveRegistration(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User registration not found."
                        )
                );

        if (user.getRole() == UserRole.ADMIN) {
            throw new IllegalArgumentException(
                    "Public admin registration cannot be approved."
            );
        }

        if (user.getApprovalStatus() != AccountApprovalStatus.PENDING) {
            throw new IllegalArgumentException(
                    "This registration has already been reviewed."
            );
        }

        user.setApprovalStatus(AccountApprovalStatus.APPROVED);
        user.setEnabled(true);

        userRepository.save(user);
    }

    // ================= REJECT REGISTRATION =================

    @Transactional
    public void rejectRegistration(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User registration not found."
                        )
                );

        if (user.getRole() == UserRole.ADMIN) {
            throw new IllegalArgumentException(
                    "This operation cannot reject an admin account."
            );
        }

        if (user.getApprovalStatus() != AccountApprovalStatus.PENDING) {
            throw new IllegalArgumentException(
                    "This registration has already been reviewed."
            );
        }

        user.setApprovalStatus(AccountApprovalStatus.REJECTED);
        user.setEnabled(false);

        userRepository.save(user);
    }

    // ================= RESPONSE MAPPER =================

    private AdminPendingUserResponse toPendingUserResponse(User user) {

        String school = null;
        String className = null;
        String phoneNumber = null;
        String alternatePhoneNumber = null;

        String specialization = null;
        Integer experience = null;

        // Retrieve student details.
        if (user.getRole() == UserRole.STUDENT) {

            StudentProfile profile = studentProfileRepository
                    .findByUserId(user.getId())
                    .orElse(null);

            if (profile != null) {
                school = profile.getSchool();
                className = profile.getClassName();
                phoneNumber = profile.getPhoneNumber();
                alternatePhoneNumber = profile.getAlternatePhoneNumber();
            }
        }

        // Retrieve teacher details.
        if (user.getRole() == UserRole.TEACHER) {

            TeacherProfile profile = teacherProfileRepository
                    .findByUserId(user.getId())
                    .orElse(null);

            if (profile != null) {
                specialization = profile.getSpecialization();
                experience = profile.getExperience();
            }
        }

        return new AdminPendingUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getApprovalStatus(),
                user.getCreatedAt(),
                school,
                className,
                phoneNumber,
                alternatePhoneNumber,
                specialization,
                experience
        );
    }

    // ================= CREATE ANOTHER ADMIN =================

    @Transactional
    public UserResponse createAdmin(AdminCreateRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Admin details are required."
            );
        }

        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "An account with this email already exists."
            );
        }

        User admin = new User();

        admin.setFullName(request.getFullName().trim());
        admin.setEmail(email);
        admin.setPassword(
                passwordEncoder.encode(request.getPassword())
        );

        admin.setRole(UserRole.ADMIN);

        // Admin created by an existing admin is already approved.
        admin.setApprovalStatus(AccountApprovalStatus.APPROVED);
        admin.setEnabled(true);

        User savedAdmin = userRepository.save(admin);

        return new UserResponse(
                savedAdmin.getId(),
                savedAdmin.getFullName(),
                savedAdmin.getEmail(),
                savedAdmin.getRole(),
                savedAdmin.getApprovalStatus(),
                savedAdmin.getCreatedAt()
        );
    }

    // ================= GET PENDING APPLICANT PHOTO =================

    @Transactional(readOnly = true)
    public String getPendingProfilePhotoPath(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User registration not found."
                        )
                );

        if (user.getApprovalStatus() != AccountApprovalStatus.PENDING) {
            throw new IllegalArgumentException(
                    "Profile photos are available here only for pending registrations."
            );
        }

        if (user.getRole() != UserRole.STUDENT &&
                user.getRole() != UserRole.TEACHER) {
            throw new IllegalArgumentException(
                    "This account does not support profile photos."
            );
        }

        if (user.getProfilePhotoPath() == null ||
                user.getProfilePhotoPath().isBlank()) {
            throw new IllegalArgumentException(
                    "This applicant has not uploaded a profile photo."
            );
        }

        return user.getProfilePhotoPath();
    }

    // ================= ALL USERS WITH FULL DETAILS =================

    @Transactional(readOnly = true)
    public List<AdminUserDetailResponse> getAllUserDetails(
            UserRole role,
            AccountApprovalStatus approvalStatus
    ) {
        List<User> users;

        if (role != null && approvalStatus != null) {
            users = userRepository.findByRoleAndApprovalStatusOrderByCreatedAtDescIdDesc(
                    role,
                    approvalStatus
            );
        } else if (role != null) {
            users = userRepository.findByRoleOrderByCreatedAtDescIdDesc(role);
        } else if (approvalStatus != null) {
            users = userRepository.findByApprovalStatusOrderByCreatedAtDescIdDesc(approvalStatus);
        } else {
            users = userRepository.findAllByOrderByCreatedAtDescIdDesc();
        }

        Map<Long, StudentProfile> studentProfiles = studentProfileRepository.findAll()
                .stream()
                .collect(Collectors.toMap(
                        profile -> profile.getUser().getId(),
                        profile -> profile,
                        (first, second) -> first
                ));

        Map<Long, TeacherProfile> teacherProfiles = teacherProfileRepository.findAll()
                .stream()
                .collect(Collectors.toMap(
                        profile -> profile.getUser().getId(),
                        profile -> profile,
                        (first, second) -> first
                ));

        Map<Long, List<Enrollment>> enrollmentsByUser = enrollmentRepository
                .findAllByOrderByEnrolledAtDescIdDesc()
                .stream()
                .collect(Collectors.groupingBy(e -> e.getUser().getId()));

        return users.stream()
                .map(user -> toUserDetailResponse(
                        user,
                        studentProfiles.get(user.getId()),
                        teacherProfiles.get(user.getId()),
                        enrollmentsByUser.getOrDefault(user.getId(), Collections.emptyList())
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminUserDetailResponse getUserDetailById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        StudentProfile studentProfile = user.getRole() == UserRole.STUDENT
                ? studentProfileRepository.findByUserId(user.getId()).orElse(null)
                : null;

        TeacherProfile teacherProfile = user.getRole() == UserRole.TEACHER
                ? teacherProfileRepository.findByUserId(user.getId()).orElse(null)
                : null;

        List<Enrollment> enrollments = enrollmentRepository.findByUserIdOrderByEnrolledAtDescIdDesc(user.getId());

        return toUserDetailResponse(user, studentProfile, teacherProfile, enrollments);
    }

    @Transactional(readOnly = true)
    public String getUserProfilePhotoPath(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        if (user.getRole() != UserRole.STUDENT &&
                user.getRole() != UserRole.TEACHER) {
            throw new IllegalArgumentException(
                    "This account does not support profile photos."
            );
        }

        if (user.getProfilePhotoPath() == null ||
                user.getProfilePhotoPath().isBlank()) {
            throw new IllegalArgumentException(
                    "This user has not uploaded a profile photo."
            );
        }

        return user.getProfilePhotoPath();
    }

    private AdminUserDetailResponse toUserDetailResponse(
            User user,
            StudentProfile studentProfile,
            TeacherProfile teacherProfile,
            List<Enrollment> userEnrollments
    ) {
        List<EnrollmentResponse> enrollmentResponses = userEnrollments.stream()
                .map(e -> new EnrollmentResponse(
                        e.getId(),
                        e.getCourse().getId(),
                        e.getCourse().getTitle(),
                        e.getCourse().getCategory(),
                        e.getCourse().getLevel(),
                        e.getStatus(),
                        e.getEnrolledAt(),
                        user.getId(),
                        user.getFullName(),
                        user.getEmail()
                ))
                .toList();

        long activeCount = userEnrollments.stream()
                .filter(e -> e.getStatus() == EnrollmentStatus.ACTIVE)
                .count();

        long completedCount = userEnrollments.stream()
                .filter(e -> e.getStatus() == EnrollmentStatus.COMPLETED)
                .count();

        return new AdminUserDetailResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getApprovalStatus(),
                user.isEnabled(),
                user.getProfilePhotoPath() != null && !user.getProfilePhotoPath().isBlank(),
                user.getCreatedAt(),
                studentProfile != null ? studentProfile.getSchool() : null,
                studentProfile != null ? studentProfile.getClassName() : null,
                studentProfile != null ? studentProfile.getPhoneNumber() : null,
                studentProfile != null ? studentProfile.getAlternatePhoneNumber() : null,
                teacherProfile != null ? teacherProfile.getSpecialization() : null,
                teacherProfile != null ? teacherProfile.getExperience() : null,
                enrollmentResponses.size(),
                activeCount,
                completedCount,
                enrollmentResponses
        );
    }

    // ================= DEACTIVATE / ACTIVATE / REMOVE USER =================

    @Transactional
    public AdminUserDetailResponse deactivateUser(Long userId, String actingAdminEmail) {
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        if (actingAdminEmail != null &&
                user.getEmail().equalsIgnoreCase(actingAdminEmail.trim())) {
            throw new IllegalArgumentException(
                    "You cannot deactivate your own administrator account."
            );
        }

        if (user.getRole() == UserRole.ADMIN &&
                user.isEnabled() &&
                userRepository.countByRoleAndEnabledTrue(UserRole.ADMIN) <= 1) {
            throw new IllegalArgumentException(
                    "Cannot deactivate the only active administrator account."
            );
        }

        user.setEnabled(false);
        user.setActiveSessionId(null);
        userRepository.save(user);

        return getUserDetailById(userId);
    }

    @Transactional
    public AdminUserDetailResponse activateUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        user.setEnabled(true);
        if (user.getApprovalStatus() != AccountApprovalStatus.APPROVED) {
            user.setApprovalStatus(AccountApprovalStatus.APPROVED);
        }
        userRepository.save(user);

        return getUserDetailById(userId);
    }

    @Transactional
    public void removeUser(Long userId, String actingAdminEmail) {
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        if (actingAdminEmail != null &&
                user.getEmail().equalsIgnoreCase(actingAdminEmail.trim())) {
            throw new IllegalArgumentException(
                    "You cannot remove your own administrator account."
            );
        }

        if (user.getRole() == UserRole.ADMIN &&
                userRepository.countByRole(UserRole.ADMIN) <= 1) {
            throw new IllegalArgumentException(
                    "Cannot remove the only administrator account."
            );
        }

        User actingAdmin = actingAdminEmail != null
                ? userRepository.findByEmail(actingAdminEmail.trim().toLowerCase()).orElse(null)
                : null;

        // 1. Delete quiz answers and attempts
        List<QuizAttempt> quizAttempts = quizAttemptRepository.findByUserId(userId);
        for (QuizAttempt attempt : quizAttempts) {
            quizAnswerRepository.deleteByAttemptId(attempt.getId());
        }
        if (!quizAttempts.isEmpty()) {
            quizAttemptRepository.deleteAll(quizAttempts);
        }

        // 2. Delete handwriting feedback authored by this user (and reset attempt status)
        List<HandwritingFeedback> authoredFeedbacks =
                handwritingFeedbackRepository.findByReviewedById(userId);
        for (HandwritingFeedback feedback : authoredFeedbacks) {
            HandwritingPracticeAttempt attempt = feedback.getAttempt();
            handwritingFeedbackRepository.delete(feedback);
            if (attempt != null && !attempt.getStudent().getId().equals(userId)) {
                attempt.setStatus(HandwritingAttemptStatus.SUBMITTED);
                handwritingAttemptRepository.save(attempt);
            }
        }

        // 3. Delete handwriting attempts submitted by this user
        deleteHandwritingAttempts(handwritingAttemptRepository.findByStudentId(userId));

        // 4. Delete handwriting exercises created by this user (plus their attempts)
        List<HandwritingExercise> createdExercises =
                handwritingExerciseRepository.findByCreatedById(userId);
        for (HandwritingExercise exercise : createdExercises) {
            deleteHandwritingAttempts(
                    handwritingAttemptRepository.findByExerciseId(exercise.getId())
            );
            handwritingExerciseRepository.delete(exercise);
        }

        // 5. Delete lesson progress & course enrollments
        lessonProgressRepository.deleteAll(lessonProgressRepository.findByUserId(userId));
        enrollmentRepository.deleteAll(enrollmentRepository.findByUserId(userId));

        // 6. Clean blog moderation references & authored blogs/images
        List<Blog> reviewedBlogs = blogRepository.findByReviewedById(userId);
        for (Blog blog : reviewedBlogs) {
            blog.setReviewedBy(null);
        }
        if (!reviewedBlogs.isEmpty()) {
            blogRepository.saveAll(reviewedBlogs);
        }

        List<BlogRevision> reviewedRevisions = blogRevisionRepository.findByReviewedById(userId);
        for (BlogRevision rev : reviewedRevisions) {
            rev.setReviewedBy(null);
        }
        if (!reviewedRevisions.isEmpty()) {
            blogRevisionRepository.saveAll(reviewedRevisions);
        }

        List<BlogModerationAudit> adminAudits = blogModerationAuditRepository.findByAdminId(userId);
        if (!adminAudits.isEmpty()) {
            if (actingAdmin != null && !actingAdmin.getId().equals(userId)) {
                for (BlogModerationAudit audit : adminAudits) {
                    audit.setAdmin(actingAdmin);
                }
                blogModerationAuditRepository.saveAll(adminAudits);
            } else {
                blogModerationAuditRepository.deleteAll(adminAudits);
            }
        }

        List<Blog> authoredBlogs = blogRepository.findByAuthorId(userId);
        for (Blog blog : authoredBlogs) {
            blogModerationAuditRepository.deleteAll(
                    blogModerationAuditRepository.findByBlogIdOrderByCreatedAtDesc(blog.getId())
            );
            blogRevisionRepository.deleteAll(
                    blogRevisionRepository.findByBlogIdOrderByCreatedAtDesc(blog.getId())
            );
            blog.getTags().clear();
            blogRepository.delete(blog);
        }

        List<BlogImage> uploadedImages =
                blogImageRepository.findByOwnerIdOrderByCreatedAtDesc(userId);
        for (BlogImage img : uploadedImages) {
            try {
                blogImageStorageService.deleteImage(img.getFilename());
            } catch (RuntimeException ignored) {
                // Ignore missing disk file during user cleanup
            }
        }
        if (!uploadedImages.isEmpty()) {
            blogImageRepository.deleteAll(uploadedImages);
        }

        // 7. Delete student/teacher profiles
        studentProfileRepository.findByUserId(userId)
                .ifPresent(studentProfileRepository::delete);
        teacherProfileRepository.findByUserId(userId)
                .ifPresent(teacherProfileRepository::delete);

        // 8. Delete user and profile photo
        String photoPath = user.getProfilePhotoPath();
        userRepository.delete(user);
        userRepository.flush();

        if (photoPath != null && !photoPath.isBlank()) {
            try {
                profilePhotoService.deleteProfilePhoto(photoPath);
            } catch (RuntimeException ignored) {
                // Ignore missing disk file after DB delete
            }
        }
    }

    private void deleteHandwritingAttempts(List<HandwritingPracticeAttempt> attempts) {
        for (HandwritingPracticeAttempt attempt : attempts) {
            handwritingFeedbackRepository.findByAttemptId(attempt.getId())
                    .ifPresent(handwritingFeedbackRepository::delete);

            List<HandwritingSubmissionFile> files =
                    handwritingFileRepository.findByAttemptIdOrderByUploadedAtAsc(attempt.getId());
            for (HandwritingSubmissionFile file : files) {
                if (file.getStoragePath() != null && !file.getStoragePath().isBlank()) {
                    try {
                        Files.deleteIfExists(Paths.get(file.getStoragePath()));
                    } catch (Exception ignored) {
                        // Ignore missing file on disk during cleanup
                    }
                }
            }
            if (!files.isEmpty()) {
                handwritingFileRepository.deleteAll(files);
            }
            handwritingAttemptRepository.delete(attempt);
        }
    }
}
