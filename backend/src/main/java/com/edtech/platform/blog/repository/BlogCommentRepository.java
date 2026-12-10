package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogComment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BlogCommentRepository extends JpaRepository<BlogComment, Long> {

    List<BlogComment> findByBlogIdOrderByCreatedAtDesc(Long blogId);

    long countByBlogId(Long blogId);

    void deleteByBlogId(Long blogId);
}
