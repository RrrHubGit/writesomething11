
package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogModerationAudit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BlogModerationAuditRepository
        extends JpaRepository<BlogModerationAudit, Long> {

    // Get all audit records for a particular blog.
    List<BlogModerationAudit> findByBlogIdOrderByCreatedAtDesc(
            Long blogId
    );

    List<BlogModerationAudit> findByAdminId(Long adminId);

    // Get paginated audit history for a particular blog.
    Page<BlogModerationAudit> findByBlogIdOrderByCreatedAtDesc(
            Long blogId,
            Pageable pageable
    );

    // Get all actions performed by a particular administrator.
    Page<BlogModerationAudit> findByAdminIdOrderByCreatedAtDesc(
            Long adminId,
            Pageable pageable
    );

    // Get complete moderation history.
    Page<BlogModerationAudit> findAllByOrderByCreatedAtDesc(
            Pageable pageable
    );

    void deleteByBlogId(Long blogId);
}
