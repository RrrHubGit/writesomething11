package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.dto.BlogCommentRequest;
import com.edtech.platform.blog.dto.BlogCommentResponse;
import com.edtech.platform.blog.dto.BlogEngagementSummaryResponse;
import com.edtech.platform.blog.dto.BlogLikerResponse;
import com.edtech.platform.blog.dto.BlogResponse;
import com.edtech.platform.blog.service.BlogEngagementService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/blogs")
public class BlogEngagementController {

    private final BlogEngagementService engagementService;

    public BlogEngagementController(BlogEngagementService engagementService) {
        this.engagementService = engagementService;
    }

    @GetMapping("/public/{blogId}/engagement")
    public ResponseEntity<BlogEngagementSummaryResponse> getEngagement(@PathVariable Long blogId) {
        return ResponseEntity.ok(engagementService.getEngagement(blogId));
    }

    @PostMapping("/public/{blogId}/view")
    public ResponseEntity<BlogEngagementSummaryResponse> recordView(@PathVariable Long blogId) {
        return ResponseEntity.ok(engagementService.recordView(blogId));
    }

    @GetMapping("/public/{blogId}/comments")
    public ResponseEntity<List<BlogCommentResponse>> getComments(@PathVariable Long blogId) {
        return ResponseEntity.ok(engagementService.getComments(blogId));
    }

    @PostMapping("/{blogId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public BlogCommentResponse addComment(
            @PathVariable Long blogId,
            @Valid @RequestBody BlogCommentRequest request
    ) {
        return engagementService.addComment(blogId, request);
    }

    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<Map<String, String>> deleteComment(@PathVariable Long commentId) {
        engagementService.deleteComment(commentId);
        return ResponseEntity.ok(Map.of("message", "Comment deleted successfully."));
    }

    @PostMapping("/{blogId}/like")
    public ResponseEntity<BlogEngagementSummaryResponse> toggleLike(@PathVariable Long blogId) {
        return ResponseEntity.ok(engagementService.toggleLike(blogId));
    }

    @PostMapping("/{blogId}/bookmark")
    public ResponseEntity<BlogEngagementSummaryResponse> toggleBookmark(@PathVariable Long blogId) {
        return ResponseEntity.ok(engagementService.toggleBookmark(blogId));
    }

    @GetMapping("/bookmarks/my")
    public ResponseEntity<List<BlogResponse>> getMyBookmarks() {
        return ResponseEntity.ok(engagementService.getMyBookmarks());
    }

    @GetMapping("/admin/{blogId}/likes")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<BlogLikerResponse>> getBlogLikersAdmin(@PathVariable Long blogId) {
        return ResponseEntity.ok(engagementService.getBlogLikersAdmin(blogId));
    }
}
