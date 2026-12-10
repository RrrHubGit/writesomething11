
package com.edtech.platform.handwriting.service;

import com.edtech.platform.handwriting.entity.HandwritingPracticeAttempt;
import com.edtech.platform.handwriting.entity.HandwritingSubmissionFile;
import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;
import com.edtech.platform.handwriting.repository.HandwritingPracticeAttemptRepository;
import com.edtech.platform.handwriting.repository.HandwritingSubmissionFileRepository;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class HandwritingSubmissionFileService {

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;

    private static final int MAX_FILES_PER_ATTEMPT = 5;

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "jpg",
            "jpeg",
            "png",
            "webp",
            "pdf"
    );

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf"
    );

    private final HandwritingSubmissionFileRepository fileRepository;
    private final HandwritingPracticeAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final Path storageDirectory;

    public HandwritingSubmissionFileService(
            HandwritingSubmissionFileRepository fileRepository,
            HandwritingPracticeAttemptRepository attemptRepository,
            UserRepository userRepository,
            @Value("${app.handwriting.upload-dir:uploads/handwriting}")
            String uploadDirectory
    ) {
        this.fileRepository = fileRepository;
        this.attemptRepository = attemptRepository;
        this.userRepository = userRepository;

        this.storageDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    // Upload files for a student's practice attempt

    @Transactional
    public List<HandwritingSubmissionFile> uploadFiles(
            String email,
            Long attemptId,
            List<MultipartFile> files
    ) {

        User student = findUser(email);

        validateStudent(student);

        HandwritingPracticeAttempt attempt =
                attemptRepository.findByIdAndStudentId(
                        attemptId,
                        student.getId()
                ).orElseThrow(() ->
                        new IllegalArgumentException("Attempt not found")
                );

        if (files == null || files.isEmpty()) {
            throw new IllegalArgumentException(
                    "At least one file is required"
            );
        }

        if (attempt.getStatus() != HandwritingAttemptStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "Files can only be uploaded while the attempt is in progress"
            );
        }

        long existingFiles = fileRepository.countByAttemptId(attemptId);

        if (existingFiles + files.size() > MAX_FILES_PER_ATTEMPT) {
            throw new IllegalArgumentException(
                    "Maximum 5 files are allowed per attempt"
            );
        }

        try {
            Files.createDirectories(storageDirectory);

            Path realStorageDirectory = storageDirectory.toRealPath();

            List<HandwritingSubmissionFile> uploadedFiles =
                    new ArrayList<>();

            List<Path> storedPaths = new ArrayList<>();

            try {

                for (MultipartFile file : files) {

                    validateFile(file);

                    String originalFilename =
                            sanitizeOriginalFilename(
                                    file.getOriginalFilename()
                            );

                    String extension =
                            getExtension(originalFilename);

                    String contentType =
                            validateFileSignature(file, extension);

                    String storedFilename =
                            UUID.randomUUID() + "." + extension;

                    Path destination = realStorageDirectory
                            .resolve(storedFilename)
                            .normalize();

                    if (!destination.startsWith(realStorageDirectory)) {
                        throw new IllegalArgumentException(
                                "Invalid file storage path"
                        );
                    }

                    try (InputStream inputStream = file.getInputStream()) {

                        Files.copy(
                                inputStream,
                                destination,
                                StandardCopyOption.REPLACE_EXISTING
                        );

                    }

                    storedPaths.add(destination);

                    HandwritingSubmissionFile submissionFile =
                            new HandwritingSubmissionFile();

                    submissionFile.setAttempt(attempt);
                    submissionFile.setOriginalFilename(originalFilename);
                    submissionFile.setStoredFilename(storedFilename);
                    submissionFile.setContentType(contentType);
                    submissionFile.setFileSize(file.getSize());
                    submissionFile.setStoragePath(
                            destination.toString()
                    );

                    uploadedFiles.add(submissionFile);
                }

                return fileRepository.saveAll(uploadedFiles);

            } catch (Exception exception) {

                // Remove files if any upload or database operation fails.

                for (Path storedPath : storedPaths) {
                    try {
                        Files.deleteIfExists(storedPath);
                    } catch (IOException cleanupException) {
                        exception.addSuppressed(cleanupException);
                    }
                }

                throw exception;
            }

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Unable to store handwriting submission files",
                    exception
            );
        }
    }

    // Retrieve files belonging to a student's attempt

    @Transactional(readOnly = true)
    public List<HandwritingSubmissionFile> getMyFiles(
            String email,
            Long attemptId
    ) {

        User student = findUser(email);

        validateStudent(student);

        attemptRepository.findByIdAndStudentId(
                attemptId,
                student.getId()
        ).orElseThrow(() ->
                new IllegalArgumentException("Attempt not found")
        );

        return fileRepository
                .findByAttemptIdOrderByUploadedAtAsc(attemptId);
    }

    // Validate uploaded file properties

    private void validateFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Uploaded file cannot be empty"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Maximum file size is 10 MB"
            );
        }

        String extension = getExtension(file.getOriginalFilename());

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "Only JPG, JPEG, PNG, WebP and PDF files are allowed"
            );
        }

        if (file.getContentType() == null ||
                !ALLOWED_CONTENT_TYPES.contains(
                        file.getContentType().toLowerCase(Locale.ROOT)
                )) {

            throw new IllegalArgumentException(
                    "Unsupported file content type"
            );
        }
    }

    // Validate actual file contents using magic bytes

    private String validateFileSignature(
            MultipartFile file,
            String extension
    ) throws IOException {

        byte[] header = new byte[12];

        int bytesRead;

        try (InputStream inputStream = file.getInputStream()) {
            bytesRead = inputStream.read(header);
        }

        if (bytesRead < 4) {
            throw new IllegalArgumentException(
                    "Invalid or corrupted file"
            );
        }

        String detectedType;

        // JPEG signature: FF D8 FF

        if (isJpeg(header)) {
            detectedType = "image/jpeg";
        }

        // PNG signature

        else if (isPng(header)) {
            detectedType = "image/png";
        }

        // WebP signature: RIFF....WEBP

        else if (isWebp(header, bytesRead)) {
            detectedType = "image/webp";
        }

        // PDF signature: %PDF

        else if (isPdf(header)) {
            detectedType = "application/pdf";
        }

        else {
            throw new IllegalArgumentException(
                    "File contents do not match an allowed file format"
            );
        }

        String expectedType = getExpectedContentType(extension);

        if (!detectedType.equals(expectedType)) {
            throw new IllegalArgumentException(
                    "File extension does not match its actual content"
            );
        }

        String declaredType =
                file.getContentType().toLowerCase(Locale.ROOT);

        if (!detectedType.equals(declaredType)) {
            throw new IllegalArgumentException(
                    "Declared content type does not match file contents"
            );
        }

        return detectedType;
    }

    private boolean isJpeg(byte[] header) {
        return (header[0] & 0xFF) == 0xFF
                && (header[1] & 0xFF) == 0xD8
                && (header[2] & 0xFF) == 0xFF;
    }

    private boolean isPng(byte[] header) {
        return (header[0] & 0xFF) == 0x89
                && header[1] == 0x50
                && header[2] == 0x4E
                && header[3] == 0x47;
    }

    private boolean isWebp(byte[] header, int bytesRead) {

        if (bytesRead < 12) {
            return false;
        }

        return header[0] == 'R'
                && header[1] == 'I'
                && header[2] == 'F'
                && header[3] == 'F'
                && header[8] == 'W'
                && header[9] == 'E'
                && header[10] == 'B'
                && header[11] == 'P';
    }

    private boolean isPdf(byte[] header) {
        return header[0] == '%'
                && header[1] == 'P'
                && header[2] == 'D'
                && header[3] == 'F';
    }

    private String getExpectedContentType(String extension) {

        return switch (extension) {
            case "jpg", "jpeg" -> "image/jpeg";
            case "png" -> "image/png";
            case "webp" -> "image/webp";
            case "pdf" -> "application/pdf";

            default -> throw new IllegalArgumentException(
                    "Unsupported file extension"
            );
        };
    }

    // Extract and validate the file extension

    private String getExtension(String filename) {

        if (filename == null || filename.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid filename"
            );
        }

        String normalizedFilename = filename.trim();

        int lastDot = normalizedFilename.lastIndexOf('.');

        if (lastDot <= 0 ||
                lastDot == normalizedFilename.length() - 1) {

            throw new IllegalArgumentException(
                    "Invalid filename"
            );
        }

        return normalizedFilename
                .substring(lastDot + 1)
                .toLowerCase(Locale.ROOT);
    }

    // Sanitize the original filename

    private String sanitizeOriginalFilename(String filename) {

        if (filename == null || filename.isBlank()) {
            throw new IllegalArgumentException(
                    "Filename is required"
            );
        }

        String sanitized = filename
                .replace("\\", "_")
                .replace("/", "_")
                .replace("\r", "")
                .replace("\n", "")
                .trim();

        if (sanitized.length() > 255) {
            throw new IllegalArgumentException(
                    "Filename cannot exceed 255 characters"
            );
        }

        return sanitized;
    }

    // Find user by email

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found")
                );
    }

    // Only students can upload and retrieve their own files

    private void validateStudent(User user) {

        if (user.getRole() != UserRole.STUDENT) {
            throw new IllegalStateException(
                    "Only students can upload or access their submission files"
            );
        }
    }

    // Retrieve a file after checking user authorization

    @Transactional(readOnly = true)
    public HandwritingSubmissionFile getAuthorizedFile(
            String email,
            Long fileId
    ) {

        User user = findUser(email);

        HandwritingSubmissionFile file =
                fileRepository.findById(fileId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Submission file not found"
                                )
                        );

        HandwritingPracticeAttempt attempt = file.getAttempt();

        // Students can access only their own submission files.

        if (user.getRole() == UserRole.STUDENT) {

            if (!attempt.getStudent().getId().equals(user.getId())) {
                throw new IllegalStateException(
                        "You are not authorized to access this file"
                );
            }

            return file;
        }

        // Admins can access all handwriting submission files.

        if (user.getRole() == UserRole.ADMIN) {
            return file;
        }

        // Teachers can access files submitted to their own exercises.

        if (user.getRole() == UserRole.TEACHER) {

            Long exerciseCreatorId =
                    attempt.getExercise().getCreatedBy().getId();

            if (!exerciseCreatorId.equals(user.getId())) {
                throw new IllegalStateException(
                        "You are not authorized to access this file"
                );
            }

            return file;
        }

        throw new IllegalStateException(
                "You are not authorized to access handwriting files"
        );
    }
}
