
package com.edtech.platform.blog.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;

@Component
public class BlogOrphanImageCleanupScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    BlogOrphanImageCleanupScheduler.class
            );

    private final BlogImageStorageService imageStorageService;
    private final BlogImageCleanupService imageCleanupService;

    public BlogOrphanImageCleanupScheduler(
            BlogImageStorageService imageStorageService,
            BlogImageCleanupService imageCleanupService) {

        this.imageStorageService = imageStorageService;
        this.imageCleanupService = imageCleanupService;
    }

    // Run once every 24 hours.
    // Ignore images uploaded within the previous seven days.
    @Scheduled(
            fixedDelayString = "${app.blog.cleanup-interval:86400000}",
            initialDelayString = "${app.blog.cleanup-initial-delay:86400000}"
    )
    public void cleanupOrphanImages() {

        logger.info("Starting blog orphan-image cleanup");

        try {

            List<String> oldImages =
                    imageStorageService.findImagesOlderThan(
                            Duration.ofDays(7)
                    );

            int checked = 0;

            for (String filename : oldImages) {

                String imageUrl =
                        "/api/blog-images/" + filename;

                try {
                    imageCleanupService.deleteIfUnused(imageUrl);
                    checked++;

                } catch (Exception exception) {

                    logger.error(
                            "Could not clean up blog image: {}",
                            filename,
                            exception
                    );
                }
            }

            logger.info(
                    "Blog image cleanup completed. Checked {} images",
                    checked
            );

        } catch (Exception exception) {

            logger.error(
                    "Blog orphan-image cleanup failed",
                    exception
            );
        }
    }
}
