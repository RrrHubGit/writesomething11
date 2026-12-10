package com.edtech.platform.article.service;

import com.edtech.platform.article.dto.ArticleAdminStatsResponse;
import com.edtech.platform.article.dto.ArticlePublicOverviewResponse;
import com.edtech.platform.article.dto.ArticleRequest;
import com.edtech.platform.article.dto.ArticleResponse;
import com.edtech.platform.article.entity.Article;
import com.edtech.platform.article.enums.ArticleAudience;
import com.edtech.platform.article.enums.ArticleStatus;
import com.edtech.platform.article.enums.ArticleTopic;
import com.edtech.platform.article.exception.ArticleAccessDeniedException;
import com.edtech.platform.article.exception.ArticleNotFoundException;
import com.edtech.platform.article.repository.ArticleRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional
public class ArticleService {

    private static final String TAKEAWAY_DELIMITER = "\n";

    private final ArticleRepository articleRepository;
    private final UserRepository userRepository;
    private final ArticleImageStorageService imageStorageService;

    public ArticleService(
            ArticleRepository articleRepository,
            UserRepository userRepository,
            ArticleImageStorageService imageStorageService) {
        this.articleRepository = articleRepository;
        this.userRepository = userRepository;
        this.imageStorageService = imageStorageService;
    }

    // ==================================================
    // PUBLIC QUERIES & ENGAGEMENT
    // ==================================================

    @Transactional(readOnly = true)
    public Page<ArticleResponse> getPublishedArticles(
            ArticleAudience audience,
            ArticleTopic topic,
            String search,
            String sortBy,
            int page,
            int size) {

        ArticleAudience normalizedAudience = (audience == null || audience == ArticleAudience.ALL)
                ? null
                : audience;

        Sort sort = resolvePublicSort(sortBy);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 50);
        Pageable pageable = PageRequest.of(safePage, safeSize, sort);

        return articleRepository
                .searchPublishedArticles(
                        ArticleStatus.PUBLISHED,
                        normalizedAudience,
                        topic,
                        toSearchPattern(search),
                        pageable
                )
                .map(this::toSummaryResponse);
    }

    @Transactional(readOnly = true)
    public ArticlePublicOverviewResponse getPublicOverview() {
        ArticlePublicOverviewResponse overview = new ArticlePublicOverviewResponse();
        overview.setTotalPublished(
                articleRepository.countByStatusAndPublishedAtIsNotNull(ArticleStatus.PUBLISHED)
        );
        overview.setFeaturedArticles(
                articleRepository
                        .findTop4ByStatusAndFeaturedTrueAndPublishedAtIsNotNullOrderByPublishedAtDesc(
                                ArticleStatus.PUBLISHED
                        )
                        .stream()
                        .map(this::toSummaryResponse)
                        .toList()
        );
        overview.setTrendingArticles(
                articleRepository
                        .findTop5ByStatusAndPublishedAtIsNotNullOrderByViewsCountDescPublishedAtDesc(
                                ArticleStatus.PUBLISHED
                        )
                        .stream()
                        .map(this::toSummaryResponse)
                        .toList()
        );

        Map<String, Long> audienceCounts = new LinkedHashMap<>();
        for (Object[] row : articleRepository.countPublishedByAudience(ArticleStatus.PUBLISHED)) {
            if (row[0] != null) {
                audienceCounts.put(row[0].toString(), ((Number) row[1]).longValue());
            }
        }
        overview.setAudienceCounts(audienceCounts);

        Map<String, Long> topicCounts = new LinkedHashMap<>();
        for (Object[] row : articleRepository.countPublishedByTopic(ArticleStatus.PUBLISHED)) {
            if (row[0] != null) {
                topicCounts.put(row[0].toString(), ((Number) row[1]).longValue());
            }
        }
        overview.setTopicCounts(topicCounts);

        return overview;
    }

    @Transactional(readOnly = true)
    public ArticleResponse getPublishedById(Long id) {
        Article article = articleRepository
                .findWithAuthorByIdAndStatusAndPublishedAtIsNotNull(id, ArticleStatus.PUBLISHED)
                .orElseThrow(() -> new ArticleNotFoundException("Published article not found."));
        return toFullResponse(article);
    }

    @Transactional(readOnly = true)
    public ArticleResponse getPublishedBySlug(String slug) {
        Article article = articleRepository
                .findWithAuthorBySlugAndStatusAndPublishedAtIsNotNull(slug, ArticleStatus.PUBLISHED)
                .orElseThrow(() -> new ArticleNotFoundException("Published article not found."));
        return toFullResponse(article);
    }

    @Transactional(readOnly = true)
    public List<ArticleResponse> getRelatedPublishedArticles(Long articleId) {
        return articleRepository
                .findTop3ByStatusAndPublishedAtIsNotNullAndIdNotOrderByFeaturedDescPublishedAtDesc(
                        ArticleStatus.PUBLISHED,
                        articleId
                )
                .stream()
                .map(this::toSummaryResponse)
                .toList();
    }

    public Map<String, Long> recordView(Long articleId) {
        int updated = articleRepository.incrementViewsIfPublished(articleId);
        if (updated == 0) {
            throw new ArticleNotFoundException("Published article not found.");
        }
        Article article = articleRepository
                .findById(articleId)
                .orElseThrow(() -> new ArticleNotFoundException("Published article not found."));
        return Map.of(
                "viewsCount", article.getViewsCount(),
                "helpfulCount", article.getHelpfulCount()
        );
    }

    public Map<String, Long> recordHelpful(Long articleId) {
        int updated = articleRepository.incrementHelpfulIfPublished(articleId);
        if (updated == 0) {
            throw new ArticleNotFoundException("Published article not found.");
        }
        Article article = articleRepository
                .findById(articleId)
                .orElseThrow(() -> new ArticleNotFoundException("Published article not found."));
        return Map.of(
                "viewsCount", article.getViewsCount(),
                "helpfulCount", article.getHelpfulCount()
        );
    }

    // ==================================================
    // ADMIN-ONLY OPERATIONS
    // ==================================================

    @Transactional(readOnly = true)
    public Page<ArticleResponse> getAdminArticles(
            ArticleStatus status,
            ArticleAudience audience,
            ArticleTopic topic,
            String search,
            int page,
            int size) {
        validateAdmin();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "updatedAt"));

        return articleRepository
                .searchAdminArticles(status, audience, topic, toSearchPattern(search), pageable)
                .map(this::toFullResponse);
    }

    @Transactional(readOnly = true)
    public ArticleResponse getAdminArticleById(Long id) {
        validateAdmin();
        Article article = articleRepository
                .findWithAuthorById(id)
                .orElseThrow(() -> new ArticleNotFoundException("Article not found."));
        return toFullResponse(article);
    }

    @Transactional(readOnly = true)
    public ArticleAdminStatsResponse getAdminStats() {
        validateAdmin();
        ArticleAdminStatsResponse stats = new ArticleAdminStatsResponse();
        stats.setTotalArticles(articleRepository.count());
        stats.setPublishedArticles(articleRepository.countByStatus(ArticleStatus.PUBLISHED));
        stats.setDraftArticles(articleRepository.countByStatus(ArticleStatus.DRAFT));
        stats.setArchivedArticles(articleRepository.countByStatus(ArticleStatus.ARCHIVED));
        stats.setFeaturedArticles(articleRepository.countByFeaturedTrue());
        stats.setTotalViews(articleRepository.sumTotalViews());
        stats.setTotalHelpful(articleRepository.sumTotalHelpful());
        return stats;
    }

    public ArticleResponse createArticle(ArticleRequest request) {
        User admin = validateAdmin();

        Article article = new Article();
        article.setAuthor(admin);
        applyRequest(article, request, null);

        Article saved = articleRepository.save(article);
        return toFullResponse(saved);
    }

    public ArticleResponse updateArticle(Long id, ArticleRequest request) {
        validateAdmin();

        Article article = articleRepository
                .findWithAuthorById(id)
                .orElseThrow(() -> new ArticleNotFoundException("Article not found."));

        String previousCoverUrl = article.getCoverImageUrl();
        applyRequest(article, request, id);

        Article saved = articleRepository.save(article);
        if (previousCoverUrl != null
                && !previousCoverUrl.equals(saved.getCoverImageUrl())) {
            imageStorageService.deleteByImageUrlIfLocal(previousCoverUrl);
        }
        return toFullResponse(saved);
    }

    public ArticleResponse updateArticleStatus(Long id, ArticleStatus status) {
        validateAdmin();
        if (status == null) {
            throw new IllegalArgumentException("Article status is required.");
        }

        Article article = articleRepository
                .findWithAuthorById(id)
                .orElseThrow(() -> new ArticleNotFoundException("Article not found."));

        applyStatus(article, status);
        return toFullResponse(articleRepository.save(article));
    }

    public ArticleResponse updateFeatured(Long id, boolean featured) {
        validateAdmin();

        Article article = articleRepository
                .findWithAuthorById(id)
                .orElseThrow(() -> new ArticleNotFoundException("Article not found."));

        article.setFeatured(featured);
        return toFullResponse(articleRepository.save(article));
    }

    public void deleteArticle(Long id) {
        validateAdmin();

        Article article = articleRepository
                .findById(id)
                .orElseThrow(() -> new ArticleNotFoundException("Article not found."));

        String coverUrl = article.getCoverImageUrl();
        articleRepository.delete(article);
        imageStorageService.deleteByImageUrlIfLocal(coverUrl);
    }

    public User validateAdminAccess() {
        return validateAdmin();
    }

    // ==================================================
    // INTERNAL HELPERS
    // ==================================================

    private void applyRequest(Article article, ArticleRequest request, Long existingId) {
        String cleanTitle = request.getTitle().trim();
        article.setTitle(cleanTitle);
        article.setSlug(generateUniqueSlug(cleanTitle, existingId));
        article.setSubtitle(trimToNull(request.getSubtitle()));
        article.setContent(request.getContent().trim());
        article.setExcerpt(resolveExcerpt(request.getExcerpt(), request.getSubtitle(), article.getContent()));
        article.setKeyTakeaways(serializeTakeaways(request.getKeyTakeaways()));
        article.setCoverImageUrl(validateSafeUrl(request.getCoverImageUrl(), "Cover image URL"));
        article.setAudience(request.getAudience() != null ? request.getAudience() : ArticleAudience.ALL);
        article.setTopic(request.getTopic() != null ? request.getTopic() : ArticleTopic.EDUCATION_TRENDS);
        article.setTagsCsv(serializeTags(request.getTags()));
        article.setCtaLabel(trimToNull(request.getCtaLabel()));
        article.setCtaHref(validateSafeUrl(request.getCtaHref(), "Call-to-action link"));
        article.setSourceReference(trimToNull(request.getSourceReference()));
        article.setFeatured(request.isFeatured());
        article.setReadTimeMinutes(computeReadTime(article.getContent()));

        ArticleStatus requestedStatus = request.getStatus() != null
                ? request.getStatus()
                : ArticleStatus.DRAFT;
        applyStatus(article, requestedStatus);
    }

    private void applyStatus(Article article, ArticleStatus status) {
        article.setStatus(status);
        if (status == ArticleStatus.PUBLISHED) {
            if (article.getPublishedAt() == null) {
                article.setPublishedAt(LocalDateTime.now());
            }
        } else {
            article.setPublishedAt(null);
        }
    }

    private Sort resolvePublicSort(String sortBy) {
        if ("views".equalsIgnoreCase(sortBy)) {
            return Sort.by(Sort.Order.desc("viewsCount"), Sort.Order.desc("publishedAt"));
        }
        if ("helpful".equalsIgnoreCase(sortBy)) {
            return Sort.by(Sort.Order.desc("helpfulCount"), Sort.Order.desc("publishedAt"));
        }
        return Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("publishedAt"));
    }

    private String toSearchPattern(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
    }

    private String resolveExcerpt(String excerpt, String subtitle, String content) {
        String cleanExcerpt = trimToNull(excerpt);
        if (cleanExcerpt != null) {
            return cleanExcerpt;
        }
        String fallback = trimToNull(subtitle);
        if (fallback == null) {
            fallback = content
                    .replaceAll("[#>*_`\\[\\]]", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
        }
        if (fallback.length() <= 240) {
            return fallback;
        }
        return fallback.substring(0, 237).trim() + "...";
    }

    private int computeReadTime(String content) {
        if (content == null || content.isBlank()) {
            return 1;
        }
        int words = content.trim().split("\\s+").length;
        return Math.max(1, (int) Math.ceil(words / 200.0));
    }

    private String validateSafeUrl(String rawUrl, String fieldName) {
        String trimmed = trimToNull(rawUrl);
        if (trimmed == null) {
            return null;
        }
        if (trimmed.startsWith("/")
                || trimmed.startsWith("https://")
                || trimmed.startsWith("http://")) {
            return trimmed;
        }
        throw new IllegalArgumentException(
                fieldName + " must be a relative route starting with '/' or an HTTP/HTTPS URL."
        );
    }

    private String serializeTakeaways(List<String> items) {
        if (items == null || items.isEmpty()) {
            return null;
        }
        String joined = items.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .limit(8)
                .collect(Collectors.joining(TAKEAWAY_DELIMITER));
        return joined.isEmpty() ? null : joined;
    }

    private List<String> parseTakeaways(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split("\\R"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private String serializeTags(List<String> tags) {
        if (tags == null || tags.isEmpty()) {
            return null;
        }
        String joined = tags.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .limit(10)
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? null : (joined.length() > 500 ? joined.substring(0, 500) : joined);
    }

    private List<String> parseTags(String rawCsv) {
        if (rawCsv == null || rawCsv.isBlank()) {
            return List.of();
        }
        return Arrays.stream(rawCsv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private String generateUniqueSlug(String title, Long excludedId) {
        String baseSlug = title.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (baseSlug.isEmpty()) {
            baseSlug = "article";
        }
        if (baseSlug.length() > 160) {
            baseSlug = baseSlug.substring(0, 160).replaceAll("-+$", "");
        }

        String candidate = baseSlug;
        int counter = 2;
        while (true) {
            Article existing = articleRepository.findBySlug(candidate);
            if (existing == null || (excludedId != null && existing.getId().equals(excludedId))) {
                return candidate;
            }
            candidate = baseSlug + "-" + counter++;
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private User validateAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null
                || !auth.isAuthenticated()
                || auth.getName() == null
                || "anonymousUser".equals(auth.getName())) {
            throw new ArticleAccessDeniedException("Authentication is required.");
        }

        User user = userRepository
                .findByEmail(auth.getName())
                .orElseThrow(() -> new ArticleAccessDeniedException("Authenticated user was not found."));

        if (!user.isEnabled() || user.getRole() != UserRole.ADMIN) {
            throw new ArticleAccessDeniedException("Only administrators can manage editorial articles.");
        }
        return user;
    }

    private ArticleResponse toSummaryResponse(Article article) {
        ArticleResponse response = buildBaseResponse(article);
        response.setContent(null);
        return response;
    }

    private ArticleResponse toFullResponse(Article article) {
        ArticleResponse response = buildBaseResponse(article);
        response.setContent(article.getContent());
        return response;
    }

    private ArticleResponse buildBaseResponse(Article article) {
        ArticleResponse response = new ArticleResponse();
        response.setId(article.getId());
        response.setTitle(article.getTitle());
        response.setSlug(article.getSlug());
        response.setSubtitle(article.getSubtitle());
        response.setExcerpt(article.getExcerpt());
        response.setKeyTakeaways(parseTakeaways(article.getKeyTakeaways()));
        response.setCoverImageUrl(article.getCoverImageUrl());
        response.setAudience(article.getAudience());
        response.setTopic(article.getTopic());
        response.setTags(parseTags(article.getTagsCsv()));
        response.setCtaLabel(article.getCtaLabel());
        response.setCtaHref(article.getCtaHref());
        response.setSourceReference(article.getSourceReference());
        response.setFeatured(article.isFeatured());
        response.setStatus(article.getStatus());
        response.setReadTimeMinutes(article.getReadTimeMinutes());
        response.setViewsCount(article.getViewsCount());
        response.setHelpfulCount(article.getHelpfulCount());
        if (article.getAuthor() != null) {
            response.setAuthorId(article.getAuthor().getId());
            response.setAuthorName(article.getAuthor().getFullName());
        }
        response.setCreatedAt(article.getCreatedAt());
        response.setUpdatedAt(article.getUpdatedAt());
        response.setPublishedAt(article.getPublishedAt());
        return response;
    }
}
