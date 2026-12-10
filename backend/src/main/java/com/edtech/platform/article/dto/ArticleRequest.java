package com.edtech.platform.article.dto;

import com.edtech.platform.article.enums.ArticleAudience;
import com.edtech.platform.article.enums.ArticleStatus;
import com.edtech.platform.article.enums.ArticleTopic;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class ArticleRequest {

    @NotBlank(message = "Article title is required")
    @Size(max = 160, message = "Title cannot exceed 160 characters")
    private String title;

    @Size(max = 300, message = "Subtitle cannot exceed 300 characters")
    private String subtitle;

    @Size(max = 600, message = "Excerpt cannot exceed 600 characters")
    private String excerpt;

    @NotBlank(message = "Article content is required")
    @Size(max = 100000, message = "Content cannot exceed 100000 characters")
    private String content;

    private List<@Size(max = 220, message = "Each takeaway cannot exceed 220 characters") String> keyTakeaways;

    @Size(max = 500, message = "Cover image URL cannot exceed 500 characters")
    private String coverImageUrl;

    @NotNull(message = "Target audience is required")
    private ArticleAudience audience;

    @NotNull(message = "Article topic is required")
    private ArticleTopic topic;

    private List<@Size(max = 40, message = "Each tag cannot exceed 40 characters") String> tags;

    @Size(max = 120, message = "CTA label cannot exceed 120 characters")
    private String ctaLabel;

    @Size(max = 250, message = "CTA link cannot exceed 250 characters")
    private String ctaHref;

    @Size(max = 200, message = "Source reference cannot exceed 200 characters")
    private String sourceReference;

    private boolean featured = false;

    private ArticleStatus status = ArticleStatus.DRAFT;

    public ArticleRequest() {
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }

    public String getExcerpt() { return excerpt; }
    public void setExcerpt(String excerpt) { this.excerpt = excerpt; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public List<String> getKeyTakeaways() { return keyTakeaways; }
    public void setKeyTakeaways(List<String> keyTakeaways) { this.keyTakeaways = keyTakeaways; }

    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; }

    public ArticleAudience getAudience() { return audience; }
    public void setAudience(ArticleAudience audience) { this.audience = audience; }

    public ArticleTopic getTopic() { return topic; }
    public void setTopic(ArticleTopic topic) { this.topic = topic; }

    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }

    public String getCtaLabel() { return ctaLabel; }
    public void setCtaLabel(String ctaLabel) { this.ctaLabel = ctaLabel; }

    public String getCtaHref() { return ctaHref; }
    public void setCtaHref(String ctaHref) { this.ctaHref = ctaHref; }

    public String getSourceReference() { return sourceReference; }
    public void setSourceReference(String sourceReference) { this.sourceReference = sourceReference; }

    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }

    public ArticleStatus getStatus() { return status; }
    public void setStatus(ArticleStatus status) { this.status = status; }
}
