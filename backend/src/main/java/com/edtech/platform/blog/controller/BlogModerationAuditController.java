
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.dto.BlogModerationAuditResponse;
import com.edtech.platform.blog.service.BlogModerationAuditService;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/blogs")
public class BlogModerationAuditController {

    private final BlogModerationAuditService auditService;

    public BlogModerationAuditController(
            BlogModerationAuditService auditService) {

        this.auditService = auditService;
    }

    // ==========================================
    // ADMIN: ALL MODERATION AUDIT HISTORY
    // ==========================================

    @GetMapping("/admin/audit")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<BlogModerationAuditResponse> getAllAuditHistory(
            Pageable pageable) {

        return auditService.getAllAuditHistory(pageable);
    }

    // ==========================================
    // ADMIN: AUDIT HISTORY OF A PARTICULAR BLOG
    // ==========================================

    @GetMapping("/admin/{blogId}/audit")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<BlogModerationAuditResponse> getBlogAuditHistory(
            @PathVariable Long blogId,
            Pageable pageable) {

        return auditService.getBlogAuditHistory(
                blogId,
                pageable
        );
    }

    // ==========================================
    // ADMIN: AUDIT HISTORY BY ADMINISTRATOR
    // ==========================================

    @GetMapping("/admin/audit/admin/{adminId}")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<BlogModerationAuditResponse> getAdminAuditHistory(
            @PathVariable Long adminId,
            Pageable pageable) {

        return auditService.getAdminAuditHistory(
                adminId,
                pageable
        );
    }

    // ==========================================
    // AUTHOR / ADMIN: OWN BLOG AUDIT HISTORY
    // ==========================================

    @GetMapping("/{blogId}/audit")
    public Page<BlogModerationAuditResponse> getMyBlogAuditHistory(
            @PathVariable Long blogId,
            Pageable pageable) {

        return auditService.getMyBlogAuditHistory(
                blogId,
                pageable
        );
    }
}
