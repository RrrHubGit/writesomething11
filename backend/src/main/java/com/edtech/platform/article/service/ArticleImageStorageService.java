package com.edtech.platform.article.service;

import jakarta.annotation.PostConstruct;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.util.Locale;
import java.util.UUID;

@Service
public class ArticleImageStorageService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;
    private static final String FILENAME_PATTERN = "^[a-fA-F0-9-]{36}\\.(jpg|jpeg|png|webp)$";
    private static final String PUBLIC_IMAGE_PREFIX = "/api/articles/images/";

    private final Path storageLocation;

    public ArticleImageStorageService(
            @Value("${app.article.upload-dir:uploads/articles}")
            String uploadDirectory) {
        this.storageLocation = Paths.get(uploadDirectory).toAbsolutePath().normalize();
    }

    @PostConstruct
    public void initializeStorage() {
        try {
            Files.createDirectories(storageLocation);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize article image storage.", ex);
        }
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a cover image to upload.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("Cover image size must not exceed 5 MB.");
        }

        try {
            byte[] bytes = file.getBytes();
            if (bytes.length == 0 || bytes.length > MAX_FILE_SIZE) {
                throw new IllegalArgumentException("Invalid cover image size.");
            }

            String extension = detectImageExtension(bytes);
            String filename = UUID.randomUUID() + extension;
            Path target = resolveSafePath(filename);

            Files.write(
                    target,
                    bytes,
                    StandardOpenOption.CREATE_NEW,
                    StandardOpenOption.WRITE
            );

            return filename;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store article cover image.", ex);
        }
    }

    public Resource loadImage(String filename) {
        Path imagePath = resolveSafePath(filename);
        try {
            Resource resource = new UrlResource(imagePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new IllegalArgumentException("Article cover image not found.");
            }
            return resource;
        } catch (IOException ex) {
            throw new IllegalStateException("Could not load article cover image.", ex);
        }
    }

    public void deleteByImageUrlIfLocal(String imageUrl) {
        if (imageUrl == null || !imageUrl.startsWith(PUBLIC_IMAGE_PREFIX)) {
            return;
        }
        String filename = imageUrl.substring(PUBLIC_IMAGE_PREFIX.length());
        if (!isValidFilename(filename)) {
            return;
        }
        try {
            Files.deleteIfExists(resolveSafePath(filename));
        } catch (IOException ignored) {
            // Non-fatal cleanup miss
        }
    }

    public MediaType resolveMediaType(String filename) {
        if (!isValidFilename(filename)) {
            throw new IllegalArgumentException("Invalid image filename.");
        }
        String lower = filename.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (lower.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        return MediaType.IMAGE_JPEG;
    }

    private String detectImageExtension(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }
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
        throw new IllegalArgumentException("Only valid JPEG, PNG, and WebP images are allowed.");
    }

    private boolean isValidFilename(String filename) {
        return filename != null && filename.matches(FILENAME_PATTERN);
    }

    private Path resolveSafePath(String filename) {
        if (!isValidFilename(filename)) {
            throw new IllegalArgumentException("Invalid image filename.");
        }
        Path resolved = storageLocation.resolve(filename).normalize();
        if (!resolved.startsWith(storageLocation)) {
            throw new IllegalArgumentException("Invalid image path.");
        }
        return resolved;
    }
}
