
package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogTag;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BlogTagRepository
        extends JpaRepository<BlogTag, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsBySlug(String slug);

    Optional<BlogTag> findBySlug(String slug);

    List<BlogTag> findBySlugIn(List<String> slugs);

    List<BlogTag> findAllByOrderByNameAsc();
}
