package com.edtech.platform.article.controller;

import com.edtech.platform.article.dto.ArticlePublicOverviewResponse;
import com.edtech.platform.article.dto.ArticleResponse;
import com.edtech.platform.article.enums.ArticleAudience;
import com.edtech.platform.article.enums.ArticleTopic;
import com.edtech.platform.article.service.ArticleImageStorageService;
import com.edtech.platform.article.service.ArticleService;

import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/articles")
public class ArticleController {

    private final ArticleService articleService;
    private final ArticleImageStorageService imageStorageService;

    public ArticleController(
            ArticleService articleService,
            ArticleImageStorageService imageStorageService) {
        this.articleService = articleService;
        this.imageStorageService = imageStorageService;
    }

    @GetMapping("/public")
    public ResponseEntity<Page<ArticleResponse>> getPublishedArticles(
            @RequestParam(required = false) ArticleAudience audience,
            @RequestParam(required = false) ArticleTopic topic,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "latest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size) {

        return ResponseEntity.ok(
                articleService.getPublishedArticles(audience, topic, q, sort, page, size)
        );
    }

    @GetMapping("/public/overview")
    public ResponseEntity<ArticlePublicOverviewResponse> getPublicOverview() {
        return ResponseEntity.ok(articleService.getPublicOverview());
    }

    @GetMapping("/public/{articleId:[0-9]+}")
    public ResponseEntity<ArticleResponse> getPublishedById(@PathVariable Long articleId) {
        return ResponseEntity.ok(articleService.getPublishedById(articleId));
    }

    @GetMapping("/public/slug/{slug}")
    public ResponseEntity<ArticleResponse> getPublishedBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(articleService.getPublishedBySlug(slug));
    }

    @GetMapping("/public/{articleId:[0-9]+}/related")
    public ResponseEntity<List<ArticleResponse>> getRelatedArticles(@PathVariable Long articleId) {
        return ResponseEntity.ok(articleService.getRelatedPublishedArticles(articleId));
    }

    @PostMapping("/public/{articleId:[0-9]+}/view")
    public ResponseEntity<Map<String, Long>> recordView(@PathVariable Long articleId) {
        return ResponseEntity.ok(articleService.recordView(articleId));
    }

    @PostMapping("/public/{articleId:[0-9]+}/helpful")
    public ResponseEntity<Map<String, Long>> recordHelpful(@PathVariable Long articleId) {
        return ResponseEntity.ok(articleService.recordHelpful(articleId));
    }

    @GetMapping("/images/{filename}")
    public ResponseEntity<Resource> getArticleImage(@PathVariable String filename) {
        Resource resource = imageStorageService.loadImage(filename);
        MediaType mediaType = imageStorageService.resolveMediaType(filename);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                .contentType(mediaType)
                .body(resource);
    }
}
