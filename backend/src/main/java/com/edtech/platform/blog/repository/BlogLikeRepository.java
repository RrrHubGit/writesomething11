package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BlogLikeRepository extends JpaRepository<BlogLike, Long> {

    Optional<BlogLike> findByBlogIdAndUserId(Long blogId, Long userId);

    boolean existsByBlogIdAndUserId(Long blogId, Long userId);

    long countByBlogId(Long blogId);

    List<BlogLike> findByBlogIdOrderByCreatedAtDesc(Long blogId);

    void deleteByBlogId(Long blogId);
}
