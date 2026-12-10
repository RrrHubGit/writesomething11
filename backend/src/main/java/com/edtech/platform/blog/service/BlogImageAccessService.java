
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.enums.BlogStatus;
import com.edtech.platform.blog.exception.BlogAccessDeniedException;
import com.edtech.platform.blog.repository.BlogImageRepository;
import com.edtech.platform.blog.repository.BlogRepository;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BlogImageAccessService {

    private final BlogImageRepository imageRepository;
    private final BlogRepository blogRepository;
    private final UserRepository userRepository;

    public BlogImageAccessService(
            BlogImageRepository imageRepository,
            BlogRepository blogRepository,
            UserRepository userRepository) {

        this.imageRepository = imageRepository;
        this.blogRepository = blogRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public void validateImageAccess(String filename) {

        if (filename == null
                || !filename.matches(
                        "^[a-fA-F0-9-]{36}\\.(jpg|png|webp)$")) {

            throw new IllegalArgumentException(
                    "Invalid image filename."
            );
        }

        BlogImage image = imageRepository
                .findByFilename(filename)
                .orElseThrow(() ->
                        new BlogAccessDeniedException(
                                "Image not found or access denied."
                        )
                );

        String imageUrl = "/api/blog-images/" + filename;

        // Public access for images used by published blogs.
        boolean publiclyAvailable =
        blogRepository
                .existsByCoverImageUrlAndStatusAndPublishedAtIsNotNull(
                        imageUrl,
                        BlogStatus.APPROVED
                )
                ||
        blogRepository
                .existsByContentContainingAndStatusAndPublishedAtIsNotNull(
                        imageUrl,
                        BlogStatus.APPROVED
                );

        if (publiclyAvailable) {
            return;
        }

        // Private images require authentication.
        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {

            throw new BlogAccessDeniedException(
                    "Authentication is required to access this image."
            );
        }

        User currentUser = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new BlogAccessDeniedException(
                                "Authenticated user not found."
                        )
                );

        if (!currentUser.isEnabled()) {
            throw new BlogAccessDeniedException(
                    "Your account is disabled."
            );
        }

        // Admins can access all registered images.
        if (currentUser.getRole() == UserRole.ADMIN) {
            return;
        }

        // Owners can access their own uploaded images.
        if (image.getOwner().getId().equals(currentUser.getId())) {
            return;
        }

        throw new BlogAccessDeniedException(
                "You do not have permission to access this image."
        );
    }
}
