package com.edtech.platform.article.dto;

import java.util.List;
import java.util.Map;

public class ArticlePublicOverviewResponse {

    private long totalPublished;
    private List<ArticleResponse> featuredArticles;
    private List<ArticleResponse> trendingArticles;
    private Map<String, Long> audienceCounts;
    private Map<String, Long> topicCounts;

    public ArticlePublicOverviewResponse() {
    }

    public long getTotalPublished() { return totalPublished; }
    public void setTotalPublished(long totalPublished) { this.totalPublished = totalPublished; }

    public List<ArticleResponse> getFeaturedArticles() { return featuredArticles; }
    public void setFeaturedArticles(List<ArticleResponse> featuredArticles) { this.featuredArticles = featuredArticles; }

    public List<ArticleResponse> getTrendingArticles() { return trendingArticles; }
    public void setTrendingArticles(List<ArticleResponse> trendingArticles) { this.trendingArticles = trendingArticles; }

    public Map<String, Long> getAudienceCounts() { return audienceCounts; }
    public void setAudienceCounts(Map<String, Long> audienceCounts) { this.audienceCounts = audienceCounts; }

    public Map<String, Long> getTopicCounts() { return topicCounts; }
    public void setTopicCounts(Map<String, Long> topicCounts) { this.topicCounts = topicCounts; }
}
