
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.dto.BlogImageStorageSummaryResponse;
import com.edtech.platform.blog.repository.BlogImageRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BlogImageStorageSummaryService {

    private static final long MAX_IMAGES_PER_USER = 50;

    private static final long MAX_IMAGE_SIZE_BYTES =
            5L * 1024 * 1024;

    private final BlogImageRepository imageRepository;
    private final UserRepository userRepository;

    public BlogImageStorageSummaryService(
            BlogImageRepository imageRepository,
            UserRepository userRepository) {

        this.imageRepository = imageRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public BlogImageStorageSummaryResponse getStorageSummary() {

        User currentUser = getCurrentUser();

        long totalImages =
                imageRepository.countByOwnerId(
                        currentUser.getId()
                );

        Long storageResult =
                imageRepository.calculateTotalStorageByOwnerId(
                        currentUser.getId()
                );

        long totalStorageBytes =
                storageResult == null ? 0L : storageResult;

        long remainingImages =
                Math.max(0L, MAX_IMAGES_PER_USER - totalImages);

        return new BlogImageStorageSummaryResponse(
                totalImages,
                totalStorageBytes,
                MAX_IMAGES_PER_USER,
                remainingImages,
                MAX_IMAGE_SIZE_BYTES
        );
    }

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {

            throw new IllegalStateException(
                    "Authentication is required."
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
}
