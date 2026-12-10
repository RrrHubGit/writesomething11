package com.edtech.platform.blog.dto;

public class BlogEngagementSummaryResponse {

    private Long blogId;
    private long viewsCount;
    private long likesCount;
    private long commentsCount;
    private long bookmarksCount;
    private boolean likedByCurrentUser;
    private boolean bookmarkedByCurrentUser;

    public BlogEngagementSummaryResponse(
            Long blogId,
            long viewsCount,
            long likesCount,
            long commentsCount,
            long bookmarksCount,
            boolean likedByCurrentUser,
            boolean bookmarkedByCurrentUser
    ) {
        this.blogId = blogId;
        this.viewsCount = viewsCount;
        this.likesCount = likesCount;
        this.commentsCount = commentsCount;
        this.bookmarksCount = bookmarksCount;
        this.likedByCurrentUser = likedByCurrentUser;
        this.bookmarkedByCurrentUser = bookmarkedByCurrentUser;
    }

    public Long getBlogId() { return blogId; }
    public long getViewsCount() { return viewsCount; }
    public long getLikesCount() { return likesCount; }
    public long getCommentsCount() { return commentsCount; }
    public long getBookmarksCount() { return bookmarksCount; }
    public boolean isLikedByCurrentUser() { return likedByCurrentUser; }
    public boolean isBookmarkedByCurrentUser() { return bookmarkedByCurrentUser; }
}
