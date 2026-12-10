
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.repository.BlogImageRepository;
import com.edtech.platform.blog.repository.BlogRepository;
import com.edtech.platform.blog.repository.BlogRevisionRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class BlogImageDeletionService {

    private final BlogImageRepository imageRepository;
    private final BlogRepository blogRepository;
    private final BlogRevisionRepository revisionRepository;
    private final BlogImageStorageService storageService;
    private final UserRepository userRepository;

    public BlogImageDeletionService(
            BlogImageRepository imageRepository,
            BlogRepository blogRepository,
            BlogRevisionRepository revisionRepository,
            BlogImageStorageService storageService,
            UserRepository userRepository) {

        this.imageRepository = imageRepository;
        this.blogRepository = blogRepository;
        this.revisionRepository = revisionRepository;
        this.storageService = storageService;
        this.userRepository = userRepository;
    }

    @Transactional
    public void deleteImage(Long imageId) {

        User currentUser = getCurrentUser();

        // Find only an image owned by the current user.
        BlogImage image = imageRepository
                .findByIdAndOwnerId(
                        imageId,
                        currentUser.getId()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Image not found or you do not own this image."
                        )
                );

        String filename = image.getFilename();

        String imageUrl = "/api/blog-images/" + filename;

        // Protect images referenced by existing blogs.
        if (blogRepository.existsByCoverImageUrl(imageUrl)) {
            throw new IllegalStateException(
                    "This image is currently used by a blog and cannot be deleted."
            );
        }

        // Protect images referenced by blog revisions.
        if (revisionRepository.existsByCoverImageUrl(imageUrl)) {
            throw new IllegalStateException(
                    "This image is referenced by a blog revision and cannot be deleted."
            );
        }

        // Delete the database record.
        imageRepository.delete(image);

        // Delete the physical file only after database commit.
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {

                        try {
                            storageService.deleteImage(filename);

                        } catch (Exception exception) {
                            System.err.println(
                                    "Failed to delete physical blog image: "
                                            + filename
                            );
                        }
                    }
                }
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
