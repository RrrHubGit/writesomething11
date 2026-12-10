
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.repository.BlogImageRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class BlogImageUploadService {

    private static final long MAX_IMAGES_PER_USER = 50;

    private final BlogImageStorageService storageService;
    private final BlogImageRepository imageRepository;
    private final UserRepository userRepository;

    public BlogImageUploadService(
            BlogImageStorageService storageService,
            BlogImageRepository imageRepository,
            UserRepository userRepository) {

        this.storageService = storageService;
        this.imageRepository = imageRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BlogImage uploadImage(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select an image to upload."
            );
        }

        User authenticatedUser = getCurrentUser();

        // Lock the user's row before checking the upload limit.
        User uploader = userRepository
                .findByIdForUpdate(authenticatedUser.getId())
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user not found."
                        )
                );

        if (!uploader.isEnabled()) {
            throw new IllegalStateException(
                    "Your account is disabled."
            );
        }

        long uploadedImageCount =
                imageRepository.countByOwnerId(uploader.getId());

        if (uploadedImageCount >= MAX_IMAGES_PER_USER) {
            throw new IllegalStateException(
                    "Upload limit reached. Each user can upload a maximum of 50 images."
            );
        }

        // Store the physical image.
        String filename = storageService.storeImage(file);

        // Clean up the physical file if the transaction rolls back.
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status == STATUS_ROLLED_BACK) {
                            try {
                                storageService.deleteImage(filename);
                            } catch (Exception exception) {
                                System.err.println(
                                        "Failed to clean up image after rollback: "
                                                + filename
                                );
                            }
                        }
                    }
                }
        );

        // Save image metadata.
        BlogImage image = new BlogImage();

        image.setFilename(filename);
        image.setOwner(uploader);
        image.setContentType(getContentType(filename));
        image.setFileSize(file.getSize());

        return imageRepository.save(image);
    }

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {

            throw new IllegalStateException(
                    "Authentication is required to upload images."
            );
        }

        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user not found."
                        )
                );

        if (!user.isEnabled()) {
            throw new IllegalStateException(
                    "Your account is disabled."
            );
        }

        return user;
    }

    private String getContentType(String filename) {

        if (filename.endsWith(".jpg")
                || filename.endsWith(".jpeg")) {
            return "image/jpeg";
        }

        if (filename.endsWith(".png")) {
            return "image/png";
        }

        if (filename.endsWith(".webp")) {
            return "image/webp";
        }

        throw new IllegalArgumentException(
                "Unsupported image format."
        );
    }
}
