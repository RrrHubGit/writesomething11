
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.dto.BlogRequest;
import com.edtech.platform.blog.dto.BlogResponse;
import com.edtech.platform.blog.dto.BlogReviewRequest;
import com.edtech.platform.blog.dto.BlogRevisionResponse;
import com.edtech.platform.blog.dto.BlogModerationStatsResponse;
import com.edtech.platform.blog.service.BlogService;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.domain.Sort;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/blogs")
public class BlogController {

    private final BlogService blogService;

    public BlogController(BlogService blogService) {
        this.blogService = blogService;
    }

    // --------------------------------------------------
    // AUTHOR: CREATE DRAFT
    // --------------------------------------------------

    @PostMapping
    public ResponseEntity<BlogResponse> createDraft(
            @Valid @RequestBody BlogRequest request) {

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(blogService.createDraft(request));
    }
    

    // --------------------------------------------------
    // AUTHOR: UPDATE BLOG
    // --------------------------------------------------

    @PutMapping("/{blogId}")
    public ResponseEntity<BlogResponse> updateBlog(
            @PathVariable Long blogId,
            @Valid @RequestBody BlogRequest request) {

        return ResponseEntity.ok(
            blogService.updateBlog(blogId, request)
        );
    }

    // --------------------------------------------------
    // AUTHOR: SUBMIT FOR APPROVAL
    // --------------------------------------------------

    @PostMapping("/{blogId}/submit")
    public ResponseEntity<BlogResponse> submitBlog(
            @PathVariable Long blogId) {

        return ResponseEntity.ok(
            blogService.submitBlog(blogId)
        );
    }

    // --------------------------------------------------
    // AUTHOR: GET MY BLOGS
    // --------------------------------------------------

    @GetMapping("/mine")
    public ResponseEntity<Page<BlogResponse>> getMyBlogs(
            Pageable pageable) {

        return ResponseEntity.ok(
            blogService.getMyBlogs(pageable)
        );
    }

    // --------------------------------------------------
    // PUBLIC: GET PUBLISHED BLOGS
    // --------------------------------------------------

    @GetMapping("/public")
public ResponseEntity<Page<BlogResponse>> getPublishedBlogs(
        @PageableDefault(
                size = 10,
                sort = "publishedAt",
                direction = Sort.Direction.DESC
        ) Pageable pageable) {
    return ResponseEntity.ok(blogService.getPublishedBlogs(pageable));
}

    @GetMapping("/admin/moderation-stats")
@PreAuthorize("hasRole('ADMIN')")
public ResponseEntity<BlogModerationStatsResponse> getModerationStats() {

    return ResponseEntity.ok(
            blogService.getModerationStats()
    );
}
    // --------------------------------------------------
    // PUBLIC: GET PUBLISHED BLOG BY SLUG OR ID
    // --------------------------------------------------

    @GetMapping("/public/slug/{slug}")
    public ResponseEntity<BlogResponse> getPublishedBlogBySlug(
            @PathVariable String slug) {

        return ResponseEntity.ok(
            blogService.getPublishedBlogBySlug(slug)
        );
    }

    @GetMapping("/public/{blogId:[0-9]+}")
    public ResponseEntity<BlogResponse> getPublishedBlogById(
            @PathVariable Long blogId) {

        return ResponseEntity.ok(
            blogService.getPublishedBlogById(blogId)
        );
    }

    // --------------------------------------------------
    // AUTHOR / ADMIN / READER: GET BLOG BY ID
    // --------------------------------------------------

    @GetMapping("/{blogId:[0-9]+}")
    public ResponseEntity<BlogResponse> getBlogById(
            @PathVariable Long blogId) {

        return ResponseEntity.ok(
            blogService.getBlogByIdForViewer(blogId)
        );
    }

    // --------------------------------------------------
    // AUTHOR / ADMIN: DELETE BLOG
    // --------------------------------------------------

    @DeleteMapping("/{blogId:[0-9]+}")
    public ResponseEntity<Void> deleteBlog(@PathVariable Long blogId) {
        blogService.deleteBlog(blogId);
        return ResponseEntity.noContent().build();
    }

    // --------------------------------------------------
    // PUBLIC: SEARCH PUBLISHED BLOGS
    // --------------------------------------------------

    @GetMapping("/public/search")
    public ResponseEntity<Page<BlogResponse>> searchPublishedBlogs(
            @RequestParam String keyword,
            Pageable pageable) {

        return ResponseEntity.ok(
            blogService.searchPublishedBlogs(keyword, pageable)
        );
    }

    // --------------------------------------------------
    // PUBLIC: FILTER BY CATEGORY
    // --------------------------------------------------

    @GetMapping("/public/category/{categoryId}")
    public ResponseEntity<Page<BlogResponse>> getPublishedBlogsByCategory(
            @PathVariable Long categoryId,
            Pageable pageable) {

        return ResponseEntity.ok(
            blogService.getPublishedBlogsByCategory(
                categoryId,
                pageable
            )
        );
    }

    // --------------------------------------------------
    // ADMIN: GET PENDING BLOGS
    // --------------------------------------------------

    @GetMapping("/admin/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<BlogResponse>> getPendingBlogs(
            Pageable pageable) {

        return ResponseEntity.ok(
            blogService.getPendingBlogs(pageable)
        );
    }

    // --------------------------------------------------
    // ADMIN: APPROVE BLOG
    // --------------------------------------------------

    @PostMapping("/admin/{blogId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<BlogResponse> approveBlog(
            @PathVariable Long blogId) {

        return ResponseEntity.ok(
            blogService.approveBlog(blogId)
        );
    }

    // --------------------------------------------------
    // ADMIN: REJECT BLOG
    // --------------------------------------------------

    @PostMapping("/admin/{blogId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<BlogResponse> rejectBlog(
            @PathVariable Long blogId,
            @Valid @RequestBody BlogReviewRequest request) {

        return ResponseEntity.ok(
            blogService.rejectBlog(
                blogId,
                request.getReason()
            )
        );
    }

    // --------------------------------------------------
    // AUTHOR / ADMIN: GET REVISION HISTORY
    // --------------------------------------------------

    // AUTHOR / ADMIN: GET PAGINATED REVISION HISTORY

@GetMapping("/{blogId}/revisions")
public ResponseEntity<Page<BlogRevisionResponse>> getRevisionHistory(
        @PathVariable Long blogId,
        Pageable pageable) {

    return ResponseEntity.ok(
            blogService.getRevisionHistory(blogId, pageable)
    );
}

    // --------------------------------------------------
    // ADMIN: APPROVE REVISION
    // --------------------------------------------------

    @PostMapping("/admin/{blogId}/revisions/{revisionId}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<BlogResponse> approveRevision(
            @PathVariable Long blogId,
            @PathVariable Long revisionId) {

        return ResponseEntity.ok(
            blogService.approveRevision(blogId, revisionId)
        );
    }

    // --------------------------------------------------
    // ADMIN: REJECT REVISION
    // --------------------------------------------------

    @PostMapping("/admin/{blogId}/revisions/{revisionId}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> rejectRevision(
            @PathVariable Long blogId,
            @PathVariable Long revisionId,
            @Valid @RequestBody BlogReviewRequest request) {

        blogService.rejectRevision(
            blogId,
            revisionId,
            request.getReason()
        );

        return ResponseEntity.noContent().build();
    }

    // Admin: Get all pending blog revisions
@GetMapping("/admin/pending-revisions")
@PreAuthorize("hasRole('ADMIN')")
public ResponseEntity<List<BlogRevisionResponse>> getPendingRevisions() {

    return ResponseEntity.ok(
            blogService.getPendingRevisions()
    );
}

// PUBLIC: FILTER PUBLISHED BLOGS BY TAG

@GetMapping("/public/tag/{tagId}")
public ResponseEntity<Page<BlogResponse>> getPublishedBlogsByTag(
        @PathVariable Long tagId,
        Pageable pageable) {

    return ResponseEntity.ok(
            blogService.getPublishedBlogsByTag(tagId, pageable)
    );
}
}
