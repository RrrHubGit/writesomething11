package com.edtech.platform.blog.dto;

import java.time.LocalDateTime;

public class BlogLikerResponse {

    private Long userId;
    private String fullName;
    private String email;
    private String role;
    private LocalDateTime likedAt;

    public BlogLikerResponse(
            Long userId,
            String fullName,
            String email,
            String role,
            LocalDateTime likedAt
    ) {
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.likedAt = likedAt;
    }

    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public LocalDateTime getLikedAt() { return likedAt; }
}
