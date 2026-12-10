
package com.edtech.platform.user.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class ProfilePhotoService {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    @Value("${app.profile.upload-dir:uploads/profile-photos}")
    private String uploadDirectory;

    public String storeProfilePhoto(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            return null;
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Profile photo must not exceed 5 MB."
            );
        }

        try {
            byte[] bytes = file.getBytes();

            String extension = detectImageType(bytes);

            if (extension == null) {
                throw new IllegalArgumentException(
                        "Only valid JPG, JPEG, PNG and WEBP images are allowed."
                );
            }

            Path directory = Paths.get(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(directory);

            String fileName = UUID.randomUUID() + "." + extension;

            Path destination = directory.resolve(fileName).normalize();

            if (!destination.startsWith(directory)) {
                throw new IllegalArgumentException(
                        "Invalid profile photo destination."
                );
            }

            Files.write(destination, bytes);

            return destination.toString();

        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Unable to store profile photo.",
                    exception
            );
        }
    }

    private String detectImageType(byte[] bytes) {

        if (bytes == null || bytes.length < 12) {
            return null;
        }

        // JPEG signature
        if ((bytes[0] & 0xFF) == 0xFF &&
                (bytes[1] & 0xFF) == 0xD8 &&
                (bytes[2] & 0xFF) == 0xFF) {
            return "jpg";
        }

        // PNG signature
        if ((bytes[0] & 0xFF) == 0x89 &&
                bytes[1] == 0x50 &&
                bytes[2] == 0x4E &&
                bytes[3] == 0x47 &&
                bytes[4] == 0x0D &&
                bytes[5] == 0x0A &&
                bytes[6] == 0x1A &&
                bytes[7] == 0x0A) {
            return "png";
        }

        // WEBP signature: RIFF....WEBP
        if (bytes[0] == 'R' &&
                bytes[1] == 'I' &&
                bytes[2] == 'F' &&
                bytes[3] == 'F' &&
                bytes[8] == 'W' &&
                bytes[9] == 'E' &&
                bytes[10] == 'B' &&
                bytes[11] == 'P') {
            return "webp";
        }

        return null;
    }

    public void deleteProfilePhoto(String photoPath) {

        if (photoPath == null || photoPath.isBlank()) {
            return;
        }

        try {
            Path directory = Paths.get(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();

            Path file = Paths.get(photoPath)
                    .toAbsolutePath()
                    .normalize();

            if (!file.startsWith(directory)) {
                throw new IllegalArgumentException(
                        "Invalid profile photo path."
                );
            }

            Files.deleteIfExists(file);

        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Unable to delete profile photo.",
                    exception
            );
        }
    }


    // ================= READ PROFILE PHOTO =================

    public byte[] readProfilePhoto(String photoPath) {

        if (photoPath == null || photoPath.isBlank()) {
            throw new IllegalArgumentException(
                    "Profile photo not found."
            );
        }

        try {
            Path directory = Paths.get(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();

            Path file = Paths.get(photoPath)
                    .toAbsolutePath()
                    .normalize();

            if (!file.startsWith(directory)) {
                throw new IllegalArgumentException(
                        "Invalid profile photo path."
                );
            }

            Path realDirectory = directory.toRealPath();
            Path realFile = file.toRealPath();

            if (!realFile.startsWith(realDirectory) ||
                    !Files.isRegularFile(realFile)) {
                throw new IllegalArgumentException(
                        "Profile photo not found."
                );
            }

            return Files.readAllBytes(realFile);

        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Unable to read profile photo.",
                    exception
            );
        }
    }

    // ================= PROFILE PHOTO CONTENT TYPE =================

    public MediaType getProfilePhotoMediaType(String photoPath) {

        String fileName = Paths.get(photoPath)
                .getFileName()
                .toString()
                .toLowerCase();

        if (fileName.endsWith(".jpg") ||
                fileName.endsWith(".jpeg")) {
            return MediaType.IMAGE_JPEG;
        }

        if (fileName.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }

        if (fileName.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }

        throw new IllegalArgumentException(
                "Unsupported profile photo format."
        );
    }

}
