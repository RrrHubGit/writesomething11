
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.exception.BlogAccessDeniedException;
import com.edtech.platform.blog.repository.BlogImageRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class BlogImageValidator {

    private static final long MAX_IMAGE_SIZE =
            5L * 1024 * 1024;

    private static final Pattern IMAGE_URL_PATTERN =
            Pattern.compile(
                    "^/api/blog-images/([a-fA-F0-9-]{36}\\.(jpg|png|webp))$"
            );

    private static final Map<String, String> ALLOWED_CONTENT_TYPES =
            Map.of(
                    "jpg", "image/jpeg",
                    "png", "image/png",
                    "webp", "image/webp"
            );

    private final BlogImageRepository imageRepository;
    private final UserRepository userRepository;

    public BlogImageValidator(
            BlogImageRepository imageRepository,
            UserRepository userRepository) {

        this.imageRepository = imageRepository;
        this.userRepository = userRepository;
    }

    public void validateImageUrl(String imageUrl) {

        // Image is optional.
        if (imageUrl == null || imageUrl.isBlank()) {
            return;
        }

        // Validate image URL and filename.
        Matcher matcher = IMAGE_URL_PATTERN.matcher(imageUrl);

        if (!matcher.matches()) {
            throw new IllegalArgumentException(
                    "Invalid blog image URL."
            );
        }

        String filename = matcher.group(1);
        String extension = matcher.group(2).toLowerCase(Locale.ROOT);

        // Get authenticated user.
        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || "anonymousUser".equals(authentication.getName())) {

            throw new BlogAccessDeniedException(
                    "Authentication is required to use this image."
            );
        }

        // Fetch current user.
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

        // Verify uploaded image exists.
        BlogImage image = imageRepository
                .findByFilename(filename)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Uploaded image does not exist."
                        )
                );

        // Ensure image belongs to current user.
        if (image.getOwner() == null
                || !image.getOwner().getId()
                        .equals(currentUser.getId())) {

            throw new BlogAccessDeniedException(
                    "You cannot use an image uploaded by another user."
            );
        }

        // Validate extension and content type.
        String expectedContentType =
                ALLOWED_CONTENT_TYPES.get(extension);

        String actualContentType = image.getContentType();

        if (expectedContentType == null
                || actualContentType == null
                || !expectedContentType.equalsIgnoreCase(
                        actualContentType.trim()
                )) {

            throw new IllegalArgumentException(
                    "Image file extension and content type do not match."
            );
        }

        // Validate file size.
        if (image.getFileSize() <= 0
                || image.getFileSize() > MAX_IMAGE_SIZE) {

            throw new IllegalArgumentException(
                    "Invalid image file size. Maximum allowed size is 5 MB."
            );
        }
    }
}
