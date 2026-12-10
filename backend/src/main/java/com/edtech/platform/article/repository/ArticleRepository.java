package com.edtech.platform.article.repository;

import com.edtech.platform.article.entity.Article;
import com.edtech.platform.article.enums.ArticleAudience;
import com.edtech.platform.article.enums.ArticleStatus;
import com.edtech.platform.article.enums.ArticleTopic;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ArticleRepository extends JpaRepository<Article, Long> {

    Article findBySlug(String slug);

    @EntityGraph(attributePaths = "author")
    Optional<Article> findWithAuthorById(Long id);

    @EntityGraph(attributePaths = "author")
    Optional<Article> findWithAuthorBySlugAndStatusAndPublishedAtIsNotNull(
            String slug,
            ArticleStatus status
    );

    @EntityGraph(attributePaths = "author")
    Optional<Article> findWithAuthorByIdAndStatusAndPublishedAtIsNotNull(
            Long id,
            ArticleStatus status
    );

    @EntityGraph(attributePaths = "author")
    @Query(
            value = """
                    SELECT a FROM Article a
                    WHERE a.status = :status
                      AND a.publishedAt IS NOT NULL
                      AND (:audience IS NULL OR a.audience = :audience OR a.audience = com.edtech.platform.article.enums.ArticleAudience.ALL)
                      AND (:topic IS NULL OR a.topic = :topic)
                      AND (:searchPattern IS NULL
                           OR LOWER(a.title) LIKE :searchPattern
                           OR LOWER(COALESCE(a.subtitle, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.excerpt, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.tagsCsv, '')) LIKE :searchPattern)
                    """,
            countQuery = """
                    SELECT COUNT(a) FROM Article a
                    WHERE a.status = :status
                      AND a.publishedAt IS NOT NULL
                      AND (:audience IS NULL OR a.audience = :audience OR a.audience = com.edtech.platform.article.enums.ArticleAudience.ALL)
                      AND (:topic IS NULL OR a.topic = :topic)
                      AND (:searchPattern IS NULL
                           OR LOWER(a.title) LIKE :searchPattern
                           OR LOWER(COALESCE(a.subtitle, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.excerpt, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.tagsCsv, '')) LIKE :searchPattern)
                    """
    )
    Page<Article> searchPublishedArticles(
            @Param("status") ArticleStatus status,
            @Param("audience") ArticleAudience audience,
            @Param("topic") ArticleTopic topic,
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );

    @EntityGraph(attributePaths = "author")
    @Query(
            value = """
                    SELECT a FROM Article a
                    WHERE (:status IS NULL OR a.status = :status)
                      AND (:audience IS NULL OR a.audience = :audience)
                      AND (:topic IS NULL OR a.topic = :topic)
                      AND (:searchPattern IS NULL
                           OR LOWER(a.title) LIKE :searchPattern
                           OR LOWER(COALESCE(a.subtitle, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.excerpt, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.tagsCsv, '')) LIKE :searchPattern)
                    """,
            countQuery = """
                    SELECT COUNT(a) FROM Article a
                    WHERE (:status IS NULL OR a.status = :status)
                      AND (:audience IS NULL OR a.audience = :audience)
                      AND (:topic IS NULL OR a.topic = :topic)
                      AND (:searchPattern IS NULL
                           OR LOWER(a.title) LIKE :searchPattern
                           OR LOWER(COALESCE(a.subtitle, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.excerpt, '')) LIKE :searchPattern
                           OR LOWER(COALESCE(a.tagsCsv, '')) LIKE :searchPattern)
                    """
    )
    Page<Article> searchAdminArticles(
            @Param("status") ArticleStatus status,
            @Param("audience") ArticleAudience audience,
            @Param("topic") ArticleTopic topic,
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );

    @EntityGraph(attributePaths = "author")
    List<Article> findTop4ByStatusAndFeaturedTrueAndPublishedAtIsNotNullOrderByPublishedAtDesc(
            ArticleStatus status
    );

    @EntityGraph(attributePaths = "author")
    List<Article> findTop5ByStatusAndPublishedAtIsNotNullOrderByViewsCountDescPublishedAtDesc(
            ArticleStatus status
    );

    @EntityGraph(attributePaths = "author")
    List<Article> findTop3ByStatusAndPublishedAtIsNotNullAndIdNotOrderByFeaturedDescPublishedAtDesc(
            ArticleStatus status,
            Long excludeId
    );

    long countByStatus(ArticleStatus status);

    long countByStatusAndPublishedAtIsNotNull(ArticleStatus status);

    long countByFeaturedTrue();

    @Query("SELECT COALESCE(SUM(a.viewsCount), 0) FROM Article a")
    long sumTotalViews();

    @Query("SELECT COALESCE(SUM(a.helpfulCount), 0) FROM Article a")
    long sumTotalHelpful();

    @Query("""
            SELECT a.audience, COUNT(a)
            FROM Article a
            WHERE a.status = :status AND a.publishedAt IS NOT NULL
            GROUP BY a.audience
            """)
    List<Object[]> countPublishedByAudience(@Param("status") ArticleStatus status);

    @Query("""
            SELECT a.topic, COUNT(a)
            FROM Article a
            WHERE a.status = :status AND a.publishedAt IS NOT NULL
            GROUP BY a.topic
            """)
    List<Object[]> countPublishedByTopic(@Param("status") ArticleStatus status);

    @Modifying
    @Query("UPDATE Article a SET a.viewsCount = a.viewsCount + 1 WHERE a.id = :articleId AND a.status = com.edtech.platform.article.enums.ArticleStatus.PUBLISHED")
    int incrementViewsIfPublished(@Param("articleId") Long articleId);

    @Modifying
    @Query("UPDATE Article a SET a.helpfulCount = a.helpfulCount + 1 WHERE a.id = :articleId AND a.status = com.edtech.platform.article.enums.ArticleStatus.PUBLISHED")
    int incrementHelpfulIfPublished(@Param("articleId") Long articleId);
}
