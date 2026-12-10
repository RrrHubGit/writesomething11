
package com.edtech.platform.blog.dto;

public class BlogImageStorageSummaryResponse {

    private long totalImages;
    private long totalStorageBytes;
    private long maximumImages;
    private long remainingImages;
    private long maximumImageSizeBytes;

    public BlogImageStorageSummaryResponse() {
    }

    public BlogImageStorageSummaryResponse(
            long totalImages,
            long totalStorageBytes,
            long maximumImages,
            long remainingImages,
            long maximumImageSizeBytes) {

        this.totalImages = totalImages;
        this.totalStorageBytes = totalStorageBytes;
        this.maximumImages = maximumImages;
        this.remainingImages = remainingImages;
        this.maximumImageSizeBytes = maximumImageSizeBytes;
    }

    public long getTotalImages() {
        return totalImages;
    }

    public void setTotalImages(long totalImages) {
        this.totalImages = totalImages;
    }

    public long getTotalStorageBytes() {
        return totalStorageBytes;
    }

    public void setTotalStorageBytes(long totalStorageBytes) {
        this.totalStorageBytes = totalStorageBytes;
    }

    public long getMaximumImages() {
        return maximumImages;
    }

    public void setMaximumImages(long maximumImages) {
        this.maximumImages = maximumImages;
    }

    public long getRemainingImages() {
        return remainingImages;
    }

    public void setRemainingImages(long remainingImages) {
        this.remainingImages = remainingImages;
    }

    public long getMaximumImageSizeBytes() {
        return maximumImageSizeBytes;
    }

    public void setMaximumImageSizeBytes(long maximumImageSizeBytes) {
        this.maximumImageSizeBytes = maximumImageSizeBytes;
    }
}
