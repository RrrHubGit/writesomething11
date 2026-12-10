package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogBookmark;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BlogBookmarkRepository extends JpaRepository<BlogBookmark, Long> {

    Optional<BlogBookmark> findByBlogIdAndUserId(Long blogId, Long userId);

    boolean existsByBlogIdAndUserId(Long blogId, Long userId);

    long countByBlogId(Long blogId);

    List<BlogBookmark> findByUserIdOrderByCreatedAtDesc(Long userId);

    void deleteByBlogId(Long blogId);
}
