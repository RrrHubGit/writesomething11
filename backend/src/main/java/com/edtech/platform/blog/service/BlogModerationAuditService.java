
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.dto.BlogModerationAuditResponse;

import com.edtech.platform.blog.entity.Blog;
import com.edtech.platform.blog.entity.BlogModerationAudit;

import com.edtech.platform.blog.exception.BlogAccessDeniedException;
import com.edtech.platform.blog.exception.BlogNotFoundException;

import com.edtech.platform.blog.repository.BlogModerationAuditRepository;
import com.edtech.platform.blog.repository.BlogRepository;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class BlogModerationAuditService {

    private final BlogModerationAuditRepository auditRepository;
    private final BlogRepository blogRepository;
    private final UserRepository userRepository;

    public BlogModerationAuditService(
            BlogModerationAuditRepository auditRepository,
            BlogRepository blogRepository,
            UserRepository userRepository) {

        this.auditRepository = auditRepository;
        this.blogRepository = blogRepository;
        this.userRepository = userRepository;
    }

    // ==================================================
    // ADMIN: GET ALL MODERATION AUDIT HISTORY
    // ==================================================

    public Page<BlogModerationAuditResponse> getAllAuditHistory(
            Pageable pageable) {

        validateAdmin();

        return auditRepository
                .findAllByOrderByCreatedAtDesc(pageable)
                .map(this::toResponse);
    }

    // ==================================================
    // ADMIN: GET AUDIT HISTORY FOR A BLOG
    // ==================================================

    public Page<BlogModerationAuditResponse> getBlogAuditHistory(
            Long blogId,
            Pageable pageable) {

        validateAdmin();

        getBlog(blogId);

        return auditRepository
                .findByBlogIdOrderByCreatedAtDesc(blogId, pageable)
                .map(this::toResponse);
    }

    // ==================================================
    // ADMIN: GET ACTIONS BY ADMINISTRATOR
    // ==================================================

    public Page<BlogModerationAuditResponse> getAdminAuditHistory(
            Long adminId,
            Pageable pageable) {

        validateAdmin();

        return auditRepository
                .findByAdminIdOrderByCreatedAtDesc(adminId, pageable)
                .map(this::toResponse);
    }

    // ==================================================
    // AUTHOR: GET AUDIT HISTORY FOR OWN BLOG
    // ==================================================

    public Page<BlogModerationAuditResponse> getMyBlogAuditHistory(
            Long blogId,
            Pageable pageable) {

        User currentUser = getCurrentUser();

        Blog blog = getBlog(blogId);

        if (currentUser.getRole() != UserRole.ADMIN
                && !blog.getAuthor().getId().equals(currentUser.getId())) {

            throw new BlogAccessDeniedException(
                    "You can only view moderation history of your own blogs."
            );
        }

        return auditRepository
                .findByBlogIdOrderByCreatedAtDesc(blogId, pageable)
                .map(this::toResponse);
    }

    // ==================================================
    // HELPER: GET BLOG
    // ==================================================

    private Blog getBlog(Long blogId) {

        return blogRepository.findById(blogId)
                .orElseThrow(() ->
                        new BlogNotFoundException(
                                "Blog not found: " + blogId
                        )
                );
    }

    // ==================================================
    // HELPER: GET CURRENT USER
    // ==================================================

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().equals("anonymousUser")) {

            throw new BlogAccessDeniedException(
                    "Authentication is required."
            );
        }

        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new BlogAccessDeniedException(
                                "Authenticated user not found."
                        )
                );

        if (!user.isEnabled()) {
            throw new BlogAccessDeniedException(
                    "Your account is disabled."
            );
        }

        return user;
    }

    // ==================================================
    // HELPER: VALIDATE ADMIN
    // ==================================================

    private void validateAdmin() {

        User user = getCurrentUser();

        if (user.getRole() != UserRole.ADMIN) {
            throw new BlogAccessDeniedException(
                    "Only administrators can access this information."
            );
        }
    }

    // ==================================================
    // DTO MAPPING
    // ==================================================

    private BlogModerationAuditResponse toResponse(
            BlogModerationAudit audit) {

        BlogModerationAuditResponse response =
                new BlogModerationAuditResponse();

        response.setId(audit.getId());

        response.setBlogId(audit.getBlog().getId());
        response.setBlogTitle(audit.getBlog().getTitle());

        if (audit.getRevision() != null) {
            response.setRevisionId(
                    audit.getRevision().getId()
            );
        }

        response.setAdminId(audit.getAdmin().getId());
        response.setAdminName(
                audit.getAdmin().getFullName()
        );
        response.setAdminEmail(
                audit.getAdmin().getEmail()
        );

        response.setAction(audit.getAction());
        response.setReason(audit.getReason());
        response.setCreatedAt(audit.getCreatedAt());

        return response;
    }
}
