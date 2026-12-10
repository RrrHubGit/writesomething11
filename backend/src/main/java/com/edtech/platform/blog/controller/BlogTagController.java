
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.dto.BlogTagRequest;
import com.edtech.platform.blog.dto.BlogTagResponse;
import com.edtech.platform.blog.service.BlogTaxonomyService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/blog-tags")
public class BlogTagController {

    private final BlogTaxonomyService taxonomyService;

    public BlogTagController(BlogTaxonomyService taxonomyService) {
        this.taxonomyService = taxonomyService;
    }

    // Public: Get all available tags
    @GetMapping
    public ResponseEntity<List<BlogTagResponse>> getAllTags() {

        return ResponseEntity.ok(
                taxonomyService.getAllTags()
        );
    }

    // Admin: Create tag
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<BlogTagResponse> createTag(
            @Valid @RequestBody BlogTagRequest request
    ) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taxonomyService.createTag(request));
    }
}
