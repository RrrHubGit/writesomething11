
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.repository.BlogRepository;
import com.edtech.platform.blog.repository.BlogRevisionRepository;
import com.edtech.platform.blog.repository.BlogImageRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class BlogImageCleanupService {

    private static final Pattern IMAGE_URL_PATTERN =
            Pattern.compile(
                    "^/api/blog-images/([a-fA-F0-9-]{36}\\.(jpg|png|webp))$"
            );

    private final BlogRepository blogRepository;
    private final BlogRevisionRepository revisionRepository;
    private final BlogImageRepository imageRepository;
    private final BlogImageStorageService imageStorageService;

    public BlogImageCleanupService(
            BlogRepository blogRepository,
            BlogRevisionRepository revisionRepository,
            BlogImageRepository imageRepository,
            BlogImageStorageService imageStorageService) {

        this.blogRepository = blogRepository;
        this.revisionRepository = revisionRepository;
        this.imageRepository = imageRepository;
        this.imageStorageService = imageStorageService;
    }

    // Schedule cleanup only after a successful database commit.
    public void scheduleCleanupAfterCommit(String imageUrl) {

        if (imageUrl == null || imageUrl.isBlank()) {
            return;
        }

        if (!TransactionSynchronizationManager
                .isSynchronizationActive()) {

            throw new IllegalStateException(
                    "Image cleanup must be scheduled inside "
                            + "an active transaction."
            );
        }

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {
                        deleteIfUnused(imageUrl);
                    }
                }
        );
    }

    // Delete the image only when no blog or revision references it.
    public void deleteIfUnused(String imageUrl) {

        if (imageUrl == null || imageUrl.isBlank()) {
            return;
        }

        Matcher matcher =
                IMAGE_URL_PATTERN.matcher(imageUrl);

        if (!matcher.matches()) {
            return;
        }

        String filename = matcher.group(1);

        // Check blog cover image references.
        boolean usedAsBlogCover =
                blogRepository.existsByCoverImageUrl(imageUrl);

        // Check embedded images inside blog content.
        boolean usedInBlogContent =
                blogRepository.existsByContentContaining(imageUrl);

        // Check revision cover image references.
        boolean usedAsRevisionCover =
                revisionRepository.existsByCoverImageUrl(imageUrl);

        // Check embedded images inside revision content.
        boolean usedInRevisionContent =
                revisionRepository.existsByContentContaining(imageUrl);

        // Preserve image if referenced anywhere.
        if (usedAsBlogCover
                || usedInBlogContent
                || usedAsRevisionCover
                || usedInRevisionContent) {

            return;
        }

        // Find image metadata.
        BlogImage image = imageRepository
                .findByFilename(filename)
                .orElse(null);

        // Delete physical image.
        imageStorageService.deleteImage(filename);

        // Delete database metadata.
        if (image != null) {
            imageRepository.delete(image);
        }
    }
}
