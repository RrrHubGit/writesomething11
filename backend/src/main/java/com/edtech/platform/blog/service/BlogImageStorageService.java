
package com.edtech.platform.blog.service;

import jakarta.annotation.PostConstruct;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;

import java.time.Duration;
import java.time.Instant;

import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Stream;

@Service
public class BlogImageStorageService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    private static final String FILENAME_PATTERN =
            "^[a-fA-F0-9-]{36}\\.(jpg|jpeg|png|webp)$";

    private final Path storageLocation;

    public BlogImageStorageService(
            @Value("${app.blog.upload-dir:uploads/blogs}")
            String uploadDirectory) {

        this.storageLocation = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    // ==========================================
    // INITIALIZE STORAGE
    // ==========================================

    @PostConstruct
    public void initializeStorage() {

        try {
            Files.createDirectories(storageLocation);

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Could not initialize blog image storage.",
                    exception
            );
        }
    }

    // ==========================================
    // STORE IMAGE
    // ==========================================

    public String storeImage(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select an image to upload."
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Image size must not exceed 5 MB."
            );
        }

        try {

            byte[] imageBytes = file.getBytes();

            if (imageBytes.length == 0
                    || imageBytes.length > MAX_FILE_SIZE) {

                throw new IllegalArgumentException(
                        "Invalid image size."
                );
            }

            String extension = detectImageType(imageBytes);

            String filename = UUID.randomUUID() + extension;

            Path destination = resolveSafePath(filename);

            Files.write(
                    destination,
                    imageBytes,
                    StandardOpenOption.CREATE_NEW,
                    StandardOpenOption.WRITE
            );

            return filename;

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Failed to store blog image.",
                    exception
            );
        }
    }

    // ==========================================
    // LOAD IMAGE
    // ==========================================

    public Resource loadImage(String filename) {

        Path imagePath = resolveSafePath(filename);

        try {

            Resource resource = new UrlResource(
                    imagePath.toUri()
            );

            if (!resource.exists() || !resource.isReadable()) {
                throw new IllegalArgumentException(
                        "Image not found."
                );
            }

            return resource;

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Could not retrieve blog image.",
                    exception
            );
        }
    }

    // ==========================================
    // DELETE IMAGE
    // ==========================================

    public void deleteImage(String filename) {

        Path imagePath = resolveSafePath(filename);

        try {

            Files.deleteIfExists(imagePath);

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Could not delete blog image.",
                    exception
            );
        }
    }

    // ==========================================
    // CHECK IMAGE EXISTENCE
    // ==========================================

    public boolean imageExists(String filename) {

        if (!isValidFilename(filename)) {
            return false;
        }

        Path imagePath = storageLocation
                .resolve(filename)
                .normalize();

        return imagePath.startsWith(storageLocation)
                && Files.isRegularFile(imagePath)
                && Files.isReadable(imagePath);
    }

    // ==========================================
    // GET CONTENT TYPE
    // ==========================================

    public String getContentType(String filename) {

        if (!isValidFilename(filename)) {
            throw new IllegalArgumentException(
                    "Invalid image filename."
            );
        }

        String extension = filename.substring(
                filename.lastIndexOf('.') + 1
        ).toLowerCase(Locale.ROOT);

        return switch (extension) {
            case "jpg", "jpeg" -> "image/jpeg";
            case "png" -> "image/png";
            case "webp" -> "image/webp";

            default -> throw new IllegalArgumentException(
                    "Unsupported image format."
            );
        };
    }

    // ==========================================
    // GET MAXIMUM FILE SIZE
    // ==========================================

    public long getMaximumFileSize() {
        return MAX_FILE_SIZE;
    }

    // ==========================================
    // DETECT IMAGE TYPE USING FILE SIGNATURE
    // ==========================================

    private String detectImageType(byte[] bytes) {

        // JPEG signature
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {

            return ".jpg";
        }

        // PNG signature
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {

            return ".png";
        }

        // WebP signature
        if (bytes.length >= 12
                && bytes[0] == 0x52
                && bytes[1] == 0x49
                && bytes[2] == 0x46
                && bytes[3] == 0x46
                && bytes[8] == 0x57
                && bytes[9] == 0x45
                && bytes[10] == 0x42
                && bytes[11] == 0x50) {

            return ".webp";
        }

        throw new IllegalArgumentException(
                "Only valid JPEG, PNG and WebP image signatures are allowed."
        );
    }

    // ==========================================
    // FIND OLD IMAGES
    // ==========================================

    public List<String> findImagesOlderThan(Duration age) {

        if (age == null || age.isNegative()) {
            throw new IllegalArgumentException(
                    "Image age must be a non-negative duration."
            );
        }

        Instant cutoff = Instant.now().minus(age);

        try (Stream<Path> files = Files.list(storageLocation)) {

            return files
                    .filter(Files::isRegularFile)
                    .filter(path -> isValidFilename(
                            path.getFileName().toString()
                    ))
                    .filter(path -> {

                        try {
                            return Files.getLastModifiedTime(path)
                                    .toInstant()
                                    .isBefore(cutoff);

                        } catch (IOException exception) {
                            return false;
                        }
                    })
                    .map(path -> path.getFileName().toString())
                    .toList();

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Could not scan blog image storage.",
                    exception
            );
        }
    }

    // ==========================================
    // VALIDATE FILENAME
    // ==========================================

    private boolean isValidFilename(String filename) {

        return filename != null
                && filename.matches(FILENAME_PATTERN);
    }

    // ==========================================
    // SAFE PATH RESOLUTION
    // ==========================================

    private Path resolveSafePath(String filename) {

        if (!isValidFilename(filename)) {
            throw new IllegalArgumentException(
                    "Invalid image filename."
            );
        }

        Path imagePath = storageLocation
                .resolve(filename)
                .normalize();

        if (!imagePath.startsWith(storageLocation)) {
            throw new IllegalArgumentException(
                    "Invalid image path."
            );
        }

        return imagePath;
    }
}
