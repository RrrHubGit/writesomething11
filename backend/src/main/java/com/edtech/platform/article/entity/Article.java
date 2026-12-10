package com.edtech.platform.article.entity;

import com.edtech.platform.article.enums.ArticleAudience;
import com.edtech.platform.article.enums.ArticleStatus;
import com.edtech.platform.article.enums.ArticleTopic;
import com.edtech.platform.user.entity.User;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "articles",
        indexes = {
                @Index(name = "idx_article_status_pub", columnList = "status, featured, published_at"),
                @Index(name = "idx_article_audience", columnList = "status, audience"),
                @Index(name = "idx_article_topic", columnList = "status, topic"),
                @Index(name = "idx_article_author", columnList = "author_id")
        }
)
public class Article {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, unique = true, length = 200)
    private String slug;

    @Column(length = 300)
    private String subtitle;

    @Column(length = 600)
    private String excerpt;

    @Column(nullable = false, columnDefinition = "LONGTEXT")
    private String content;

    @Column(columnDefinition = "TEXT")
    private String keyTakeaways;

    @Column(length = 500)
    private String coverImageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ArticleAudience audience = ArticleAudience.ALL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ArticleTopic topic = ArticleTopic.EDUCATION_TRENDS;

    @Column(length = 500)
    private String tagsCsv;

    @Column(length = 120)
    private String ctaLabel;

    @Column(length = 250)
    private String ctaHref;

    @Column(length = 200)
    private String sourceReference;

    @Column(nullable = false)
    private boolean featured = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private ArticleStatus status = ArticleStatus.DRAFT;

    @Column(nullable = false)
    private int readTimeMinutes = 1;

    @Column(nullable = false)
    private long viewsCount = 0L;

    @Column(nullable = false)
    private long helpfulCount = 0L;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    private LocalDateTime publishedAt;

    public Article() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (audience == null) audience = ArticleAudience.ALL;
        if (topic == null) topic = ArticleTopic.EDUCATION_TRENDS;
        if (status == null) status = ArticleStatus.DRAFT;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }

    public String getExcerpt() { return excerpt; }
    public void setExcerpt(String excerpt) { this.excerpt = excerpt; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getKeyTakeaways() { return keyTakeaways; }
    public void setKeyTakeaways(String keyTakeaways) { this.keyTakeaways = keyTakeaways; }

    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; }

    public ArticleAudience getAudience() { return audience; }
    public void setAudience(ArticleAudience audience) { this.audience = audience; }

    public ArticleTopic getTopic() { return topic; }
    public void setTopic(ArticleTopic topic) { this.topic = topic; }

    public String getTagsCsv() { return tagsCsv; }
    public void setTagsCsv(String tagsCsv) { this.tagsCsv = tagsCsv; }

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

    public int getReadTimeMinutes() { return readTimeMinutes; }
    public void setReadTimeMinutes(int readTimeMinutes) { this.readTimeMinutes = readTimeMinutes; }

    public long getViewsCount() { return viewsCount; }
    public void setViewsCount(long viewsCount) { this.viewsCount = viewsCount; }

    public long getHelpfulCount() { return helpfulCount; }
    public void setHelpfulCount(long helpfulCount) { this.helpfulCount = helpfulCount; }

    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public LocalDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(LocalDateTime publishedAt) { this.publishedAt = publishedAt; }
}
