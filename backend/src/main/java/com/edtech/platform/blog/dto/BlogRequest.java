
package com.edtech.platform.blog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public class BlogRequest {

    @NotBlank(message = "Blog title is required")
    @Size(
            max = 150,
            message = "Title cannot exceed 150 characters"
    )
    private String title;

    @NotBlank(message = "Blog content is required")
    @Size(
            max = 100000,
            message = "Blog content cannot exceed 100000 characters"
    )
    private String content;

    @Size(
            max = 500,
            message = "Excerpt cannot exceed 500 characters"
    )
    private String excerpt;

    @Size(
            max = 500,
            message = "Cover image URL cannot exceed 500 characters"
    )
    private String coverImageUrl;

    @Positive(message = "Category ID must be positive")
    private Long categoryId;

    private List<@NotNull @Positive Long> tagIds;

    public BlogRequest() {
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getExcerpt() {
        return excerpt;
    }

    public void setExcerpt(String excerpt) {
        this.excerpt = excerpt;
    }

    public String getCoverImageUrl() {
        return coverImageUrl;
    }

    public void setCoverImageUrl(String coverImageUrl) {
        this.coverImageUrl = coverImageUrl;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public List<Long> getTagIds() {
        return tagIds;
    }

    public void setTagIds(List<Long> tagIds) {
        this.tagIds = tagIds;
    }
}
