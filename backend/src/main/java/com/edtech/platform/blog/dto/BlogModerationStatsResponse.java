
package com.edtech.platform.blog.dto;

public class BlogModerationStatsResponse {

    private long pendingBlogs;
    private long pendingRevisions;
    private long approvedBlogs;
    private long rejectedBlogs;
    private long publishedBlogs;

    public BlogModerationStatsResponse() {
    }

    public BlogModerationStatsResponse(
            long pendingBlogs,
            long pendingRevisions,
            long approvedBlogs,
            long rejectedBlogs,
            long publishedBlogs
    ) {
        this.pendingBlogs = pendingBlogs;
        this.pendingRevisions = pendingRevisions;
        this.approvedBlogs = approvedBlogs;
        this.rejectedBlogs = rejectedBlogs;
        this.publishedBlogs = publishedBlogs;
    }

    public long getPendingBlogs() {
        return pendingBlogs;
    }

    public void setPendingBlogs(long pendingBlogs) {
        this.pendingBlogs = pendingBlogs;
    }

    public long getPendingRevisions() {
        return pendingRevisions;
    }

    public void setPendingRevisions(long pendingRevisions) {
        this.pendingRevisions = pendingRevisions;
    }

    public long getApprovedBlogs() {
        return approvedBlogs;
    }

    public void setApprovedBlogs(long approvedBlogs) {
        this.approvedBlogs = approvedBlogs;
    }

    public long getRejectedBlogs() {
        return rejectedBlogs;
    }

    public void setRejectedBlogs(long rejectedBlogs) {
        this.rejectedBlogs = rejectedBlogs;
    }

    public long getPublishedBlogs() {
        return publishedBlogs;
    }

    public void setPublishedBlogs(long publishedBlogs) {
        this.publishedBlogs = publishedBlogs;
    }
}
