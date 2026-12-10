
package com.edtech.platform.blog.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;

@Component
public class BlogImageCleanupScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(BlogImageCleanupScheduler.class);

    private static final Duration IMAGE_RETENTION_PERIOD =
            Duration.ofDays(7);

    private final BlogImageStorageService storageService;
    private final BlogImageCleanupService cleanupService;

    public BlogImageCleanupScheduler(
            BlogImageStorageService storageService,
            BlogImageCleanupService cleanupService) {

        this.storageService = storageService;
        this.cleanupService = cleanupService;
    }

    // Run automatically using configured fixed delay.
    @Scheduled(
            fixedDelayString = "${app.blog.cleanup-interval:86400000}",
            initialDelayString = "${app.blog.cleanup-initial-delay:86400000}"
    )
    public void cleanupUnusedImages() {

        logger.info("Starting blog image cleanup.");

        try {

            List<String> oldImages =
                    storageService.findImagesOlderThan(
                            IMAGE_RETENTION_PERIOD
                    );

            int processedCount = 0;
            int failedCount = 0;

            for (String filename : oldImages) {

                String imageUrl =
                        "/api/blog-images/" + filename;

                try {

                    cleanupService.deleteIfUnused(imageUrl);
                    processedCount++;

                } catch (Exception exception) {

                    failedCount++;

                    logger.error(
                            "Failed to clean up blog image: {}",
                            filename,
                            exception
                    );
                }
            }

            logger.info(
                    "Blog image cleanup completed. "
                            + "Processed: {}, Failed: {}",
                    processedCount,
                    failedCount
            );

        } catch (Exception exception) {

            logger.error(
                    "Blog image cleanup scheduler failed.",
                    exception
            );
        }
    }
}
