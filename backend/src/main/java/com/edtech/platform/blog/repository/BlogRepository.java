
package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.Blog;
import com.edtech.platform.blog.enums.BlogStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface BlogRepository extends JpaRepository<Blog, Long> {

    boolean existsBySlug(String slug);

    Optional<Blog> findBySlug(String slug);

    Optional<Blog> findBySlugAndStatusAndPublishedAtIsNotNull(
            String slug,
            BlogStatus status
    );

    // All publicly visible blogs
    Page<Blog> findByStatusAndPublishedAtIsNotNull(
            BlogStatus status,
            Pageable pageable
    );

    // Blogs created by a particular author
    Page<Blog> findByAuthorId(
            Long authorId,
            Pageable pageable
    );

    java.util.List<Blog> findByAuthorId(Long authorId);

    java.util.List<Blog> findByReviewedById(Long reviewedById);

    // Blogs filtered by moderation status
    Page<Blog> findByStatus(
            BlogStatus status,
            Pageable pageable
    );

    // Published blogs filtered by category
    Page<Blog> findByCategoryIdAndStatusAndPublishedAtIsNotNull(
            Long categoryId,
            BlogStatus status,
            Pageable pageable
    );

    // Search published blogs by title, excerpt, content or tag
    @Query("""
            SELECT DISTINCT b
            FROM Blog b
            LEFT JOIN b.tags t
            WHERE b.status = :status
              AND b.publishedAt IS NOT NULL
              AND (
                    LOWER(b.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(COALESCE(b.excerpt, ''))
                       LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(b.content)
                       LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(t.name)
                       LIKE LOWER(CONCAT('%', :keyword, '%'))
              )
            """)
    Page<Blog> searchPublishedBlogs(
            @Param("keyword") String keyword,
            @Param("status") BlogStatus status,
            Pageable pageable
    );

    // Moderation statistics
    long countByStatus(BlogStatus status);

    long countByStatusAndPublishedAtIsNotNull(
            BlogStatus status
    );


@Query("""
        SELECT DISTINCT b
        FROM Blog b
        JOIN b.tags t
        WHERE t.id = :tagId
          AND b.status = :status
          AND b.publishedAt IS NOT NULL
        """)
Page<Blog> findPublishedBlogsByTag(
        @Param("tagId") Long tagId,
        @Param("status") BlogStatus status,
        Pageable pageable
);

boolean existsByCoverImageUrlAndStatusAndPublishedAtIsNotNull(
        String coverImageUrl,
        BlogStatus status
);

boolean existsByContentContainingAndStatusAndPublishedAtIsNotNull(
        String imageUrl,
        BlogStatus status
);

boolean existsByContentContaining(String imageUrl);
    // Cover image reference checks
    boolean existsByCoverImageUrl(String coverImageUrl);
}
