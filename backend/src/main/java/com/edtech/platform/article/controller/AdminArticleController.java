package com.edtech.platform.article.controller;

import com.edtech.platform.article.dto.ArticleAdminStatsResponse;
import com.edtech.platform.article.dto.ArticleRequest;
import com.edtech.platform.article.dto.ArticleResponse;
import com.edtech.platform.article.enums.ArticleAudience;
import com.edtech.platform.article.enums.ArticleStatus;
import com.edtech.platform.article.enums.ArticleTopic;
import com.edtech.platform.article.service.ArticleImageStorageService;
import com.edtech.platform.article.service.ArticleService;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/articles")
@PreAuthorize("hasRole('ADMIN')")
public class AdminArticleController {

    private final ArticleService articleService;
    private final ArticleImageStorageService imageStorageService;

    public AdminArticleController(
            ArticleService articleService,
            ArticleImageStorageService imageStorageService) {
        this.articleService = articleService;
        this.imageStorageService = imageStorageService;
    }

    @GetMapping
    public ResponseEntity<Page<ArticleResponse>> getAllArticlesAdmin(
            @RequestParam(required = false) ArticleStatus status,
            @RequestParam(required = false) ArticleAudience audience,
            @RequestParam(required = false) ArticleTopic topic,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                articleService.getAdminArticles(status, audience, topic, q, page, size)
        );
    }

    @GetMapping("/stats")
    public ResponseEntity<ArticleAdminStatsResponse> getAdminStats() {
        return ResponseEntity.ok(articleService.getAdminStats());
    }

    @GetMapping("/{articleId:[0-9]+}")
    public ResponseEntity<ArticleResponse> getAdminArticleById(@PathVariable Long articleId) {
        return ResponseEntity.ok(articleService.getAdminArticleById(articleId));
    }

    @PostMapping
    public ResponseEntity<ArticleResponse> createArticle(@Valid @RequestBody ArticleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(articleService.createArticle(request));
    }

    @PutMapping("/{articleId:[0-9]+}")
    public ResponseEntity<ArticleResponse> updateArticle(
            @PathVariable Long articleId,
            @Valid @RequestBody ArticleRequest request) {
        return ResponseEntity.ok(articleService.updateArticle(articleId, request));
    }

    @PatchMapping("/{articleId:[0-9]+}/status")
    public ResponseEntity<ArticleResponse> updateStatus(
            @PathVariable Long articleId,
            @RequestParam ArticleStatus status) {
        return ResponseEntity.ok(articleService.updateArticleStatus(articleId, status));
    }

    @PatchMapping("/{articleId:[0-9]+}/featured")
    public ResponseEntity<ArticleResponse> updateFeatured(
            @PathVariable Long articleId,
            @RequestParam boolean featured) {
        return ResponseEntity.ok(articleService.updateFeatured(articleId, featured));
    }

    @DeleteMapping("/{articleId:[0-9]+}")
    public ResponseEntity<Void> deleteArticle(@PathVariable Long articleId) {
        articleService.deleteArticle(articleId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/images/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> uploadCoverImage(
            @RequestParam("file") MultipartFile file) {
        articleService.validateAdminAccess();
        String filename = imageStorageService.storeImage(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                Map.of(
                        "filename", filename,
                        "imageUrl", "/api/articles/images/" + filename,
                        "message", "Article cover image uploaded successfully."
                )
        );
    }
}
