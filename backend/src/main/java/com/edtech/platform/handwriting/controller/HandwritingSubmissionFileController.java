
package com.edtech.platform.handwriting.controller;

import com.edtech.platform.handwriting.dto.HandwritingSubmissionFileResponse;
import com.edtech.platform.handwriting.entity.HandwritingSubmissionFile;
import com.edtech.platform.handwriting.mapper.HandwritingMapper;
import com.edtech.platform.handwriting.service.HandwritingSubmissionFileService;

import jakarta.validation.constraints.NotEmpty;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/handwriting/files")
@Validated
public class HandwritingSubmissionFileController {

    private final HandwritingSubmissionFileService fileService;

    private final Path uploadDirectory;

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf"
    );

    public HandwritingSubmissionFileController(
            HandwritingSubmissionFileService fileService,
            @Value("${app.handwriting.upload-dir:uploads/handwriting}")
            String uploadDirectory
    ) {
        this.fileService = fileService;

        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    // Upload handwriting files for a practice attempt

    @PostMapping(
            value = "/attempt/{attemptId}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<List<HandwritingSubmissionFileResponse>>
    uploadFiles(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long attemptId,
            @RequestPart("files") @NotEmpty
            List<MultipartFile> files
    ) {

        List<HandwritingSubmissionFile> uploadedFiles =
                fileService.uploadFiles(
                        userDetails.getUsername(),
                        attemptId,
                        files
                );

        List<HandwritingSubmissionFileResponse> responses =
                uploadedFiles.stream()
                        .map(HandwritingMapper::toFileResponse)
                        .toList();

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(responses);
    }

    // Get uploaded file metadata belonging to the student's attempt

    @GetMapping("/attempt/{attemptId}")
    public ResponseEntity<List<HandwritingSubmissionFileResponse>>
    getMyFiles(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long attemptId
    ) {

        List<HandwritingSubmissionFileResponse> responses =
                fileService.getMyFiles(
                        userDetails.getUsername(),
                        attemptId
                )
                .stream()
                .map(HandwritingMapper::toFileResponse)
                .toList();

        return ResponseEntity.ok(responses);
    }

    // View an uploaded handwriting submission

    @GetMapping("/{fileId}/view")
    public ResponseEntity<Resource> viewSubmissionFile(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long fileId
    ) throws IOException {

        HandwritingSubmissionFile file =
                fileService.getAuthorizedFile(
                        userDetails.getUsername(),
                        fileId
                );

        // Validate the stored content type

        String contentType = file.getContentType();

        if (contentType == null ||
                !ALLOWED_CONTENT_TYPES.contains(
                        contentType.toLowerCase()
                )) {

            throw new IllegalStateException(
                    "Unsupported submission file type"
            );
        }

        // Resolve the configured upload directory

        Path realUploadDirectory = uploadDirectory.toRealPath();

        // Resolve the requested file path

        Path requestedPath = Paths.get(file.getStoragePath())
                .toAbsolutePath()
                .normalize();

        // Resolve the actual filesystem path

        Path realFilePath = requestedPath.toRealPath();

        // Prevent access outside the handwriting upload directory

        if (!realFilePath.startsWith(realUploadDirectory)) {
            throw new SecurityException(
                    "Access to the requested file is not permitted"
            );
        }

        // Verify that the requested path is a regular file

        if (!java.nio.file.Files.isRegularFile(realFilePath) ||
                !java.nio.file.Files.isReadable(realFilePath)) {

            throw new IOException(
                    "Submission file not found or not readable"
            );
        }

        Resource resource = new UrlResource(
                realFilePath.toUri()
        );

        if (!resource.exists() || !resource.isReadable()) {
            throw new IOException(
                    "Unable to read submission file"
            );
        }

        // Sanitize the original filename

        String safeFilename = sanitizeFilename(
                file.getOriginalFilename()
        );

        MediaType mediaType = MediaType.parseMediaType(
                contentType.toLowerCase()
        );

        ContentDisposition contentDisposition =
                ContentDisposition.inline()
                        .filename(
                                safeFilename,
                                StandardCharsets.UTF_8
                        )
                        .build();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .contentLength(
                        java.nio.file.Files.size(realFilePath)
                )
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        contentDisposition.toString()
                )
                .header("X-Content-Type-Options", "nosniff")
                .header(
                        HttpHeaders.CACHE_CONTROL,
                        "private, no-store"
                )
                .body(resource);
    }

    // Sanitize filenames before placing them in HTTP headers

    private String sanitizeFilename(String filename) {

        if (filename == null || filename.isBlank()) {
            return "handwriting-submission";
        }

        String sanitized = filename
                .replace("\\", "_")
                .replace("/", "_")
                .replace("\r", "")
                .replace("\n", "")
                .replace("\"", "")
                .trim();

        if (sanitized.isBlank()) {
            return "handwriting-submission";
        }

        return sanitized;
    }
}
