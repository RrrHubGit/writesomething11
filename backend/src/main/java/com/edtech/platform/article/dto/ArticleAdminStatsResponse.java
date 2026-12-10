package com.edtech.platform.article.dto;

public class ArticleAdminStatsResponse {

    private long totalArticles;
    private long publishedArticles;
    private long draftArticles;
    private long archivedArticles;
    private long featuredArticles;
    private long totalViews;
    private long totalHelpful;

    public ArticleAdminStatsResponse() {
    }

    public long getTotalArticles() { return totalArticles; }
    public void setTotalArticles(long totalArticles) { this.totalArticles = totalArticles; }

    public long getPublishedArticles() { return publishedArticles; }
    public void setPublishedArticles(long publishedArticles) { this.publishedArticles = publishedArticles; }

    public long getDraftArticles() { return draftArticles; }
    public void setDraftArticles(long draftArticles) { this.draftArticles = draftArticles; }

    public long getArchivedArticles() { return archivedArticles; }
    public void setArchivedArticles(long archivedArticles) { this.archivedArticles = archivedArticles; }

    public long getFeaturedArticles() { return featuredArticles; }
    public void setFeaturedArticles(long featuredArticles) { this.featuredArticles = featuredArticles; }

    public long getTotalViews() { return totalViews; }
    public void setTotalViews(long totalViews) { this.totalViews = totalViews; }

    public long getTotalHelpful() { return totalHelpful; }
    public void setTotalHelpful(long totalHelpful) { this.totalHelpful = totalHelpful; }
}
