
package com.edtech.platform.blog.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "blog_tags",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_blog_tag_name",
            columnNames = "name"
        ),
        @UniqueConstraint(
            name = "uk_blog_tag_slug",
            columnNames = "slug"
        )
    }
)
public class BlogTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(nullable = false, length = 80)
    private String slug;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public BlogTag() {
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
