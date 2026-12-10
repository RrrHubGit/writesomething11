
package com.edtech.platform.blog.entity;

import com.edtech.platform.blog.enums.BlogModerationAction;
import com.edtech.platform.user.entity.User;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "blog_moderation_audits",
    indexes = {
        @Index(name = "idx_blog_audit_blog", columnList = "blog_id"),
        @Index(name = "idx_blog_audit_admin", columnList = "admin_id"),
        @Index(name = "idx_blog_audit_created", columnList = "created_at")
    }
)
public class BlogModerationAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "blog_id", nullable = false)
    private Blog blog;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "revision_id")
    private BlogRevision revision;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "admin_id", nullable = false)
    private User admin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BlogModerationAction action;

    @Column(length = 1000)
    private String reason;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Blog getBlog() {
        return blog;
    }

    public void setBlog(Blog blog) {
        this.blog = blog;
    }

    public BlogRevision getRevision() {
        return revision;
    }

    public void setRevision(BlogRevision revision) {
        this.revision = revision;
    }

    public User getAdmin() {
        return admin;
    }

    public void setAdmin(User admin) {
        this.admin = admin;
    }

    public BlogModerationAction getAction() {
        return action;
    }

    public void setAction(BlogModerationAction action) {
        this.action = action;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
