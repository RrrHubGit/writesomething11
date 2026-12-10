package com.edtech.platform.blog.dto;

import java.time.LocalDateTime;

public class BlogCommentResponse {

    private Long id;
    private Long blogId;
    private Long authorId;
    private String authorName;
    private String authorRole;
    private String content;
    private LocalDateTime createdAt;

    public BlogCommentResponse(
            Long id,
            Long blogId,
            Long authorId,
            String authorName,
            String authorRole,
            String content,
            LocalDateTime createdAt
    ) {
        this.id = id;
        this.blogId = blogId;
        this.authorId = authorId;
        this.authorName = authorName;
        this.authorRole = authorRole;
        this.content = content;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public Long getBlogId() { return blogId; }
    public Long getAuthorId() { return authorId; }
    public String getAuthorName() { return authorName; }
    public String getAuthorRole() { return authorRole; }
    public String getContent() { return content; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
