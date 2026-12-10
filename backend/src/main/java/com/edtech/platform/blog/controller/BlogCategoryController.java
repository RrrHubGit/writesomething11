
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.dto.BlogCategoryRequest;
import com.edtech.platform.blog.dto.BlogCategoryResponse;
import com.edtech.platform.blog.service.BlogTaxonomyService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/blog-categories")
public class BlogCategoryController {

    private final BlogTaxonomyService taxonomyService;

    public BlogCategoryController(BlogTaxonomyService taxonomyService) {
        this.taxonomyService = taxonomyService;
    }

    // Public: Get all active categories
    @GetMapping
    public ResponseEntity<List<BlogCategoryResponse>> getActiveCategories() {

        return ResponseEntity.ok(
                taxonomyService.getActiveCategories()
        );
    }

    // Admin: Create category
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<BlogCategoryResponse> createCategory(
            @Valid @RequestBody BlogCategoryRequest request
    ) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taxonomyService.createCategory(request));
    }

    // Admin: Deactivate category
    @PatchMapping("/{categoryId}/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deactivateCategory(
            @PathVariable Long categoryId
    ) {

        taxonomyService.deactivateCategory(categoryId);

        return ResponseEntity.noContent().build();
    }
}
