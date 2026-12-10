
package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogRevision;
import com.edtech.platform.blog.enums.BlogStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

public interface BlogRevisionRepository
        extends JpaRepository<BlogRevision, Long> {

    Optional<BlogRevision> findByIdAndBlogId(
        Long revisionId,
        Long blogId
    );

    List<BlogRevision> findByBlogIdOrderByCreatedAtDesc(
        Long blogId
    );

    List<BlogRevision> findByReviewedById(Long reviewedById);

    List<BlogRevision> findByStatusOrderByCreatedAtAsc(
        BlogStatus status
    );

    Optional<BlogRevision> findFirstByBlogIdAndStatusOrderByCreatedAtDesc(
        Long blogId,
        BlogStatus status
    );

    boolean existsByBlogIdAndStatus(
        Long blogId,
        BlogStatus status
    );

    Page<BlogRevision> findByBlogIdOrderByCreatedAtDesc(
        Long blogId,
        Pageable pageable
);

    long countByStatus(BlogStatus status);
    boolean existsByContentContaining(String imageUrl);
    boolean existsByCoverImageUrl(String coverImageUrl);
    void deleteByBlogId(Long blogId);
}
