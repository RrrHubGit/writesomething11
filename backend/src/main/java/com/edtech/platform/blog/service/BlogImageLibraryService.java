
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.dto.BlogImageResponse;
import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.repository.BlogImageRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BlogImageLibraryService {

    private static final int MAX_PAGE_SIZE = 50;

    private final BlogImageRepository imageRepository;
    private final UserRepository userRepository;

    public BlogImageLibraryService(
            BlogImageRepository imageRepository,
            UserRepository userRepository) {

        this.imageRepository = imageRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public Page<BlogImageResponse> getMyImages(
            int page,
            int size) {

        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page number cannot be negative."
            );
        }

        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException(
                    "Page size must be between 1 and 50."
            );
        }

        User currentUser = getCurrentUser();

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                        Sort.Direction.DESC,
                        "createdAt"
                )
        );

        Page<BlogImage> images =
                imageRepository.findByOwnerIdOrderByCreatedAtDesc(
                        currentUser.getId(),
                        pageable
                );

        return images.map(this::mapToResponse);
    }

    private BlogImageResponse mapToResponse(BlogImage image) {

        return new BlogImageResponse(
                image.getId(),
                image.getFilename(),
                "/api/blog-images/" + image.getFilename(),
                image.getContentType(),
                image.getFileSize(),
                image.getCreatedAt()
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
