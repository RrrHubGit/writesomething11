package com.edtech.platform.blog.repository;

import com.edtech.platform.blog.entity.BlogCategory;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BlogCategoryRepository
        extends JpaRepository<BlogCategory, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsBySlug(String slug);

    Optional<BlogCategory> findBySlug(String slug);

    List<BlogCategory> findByActiveTrueOrderByNameAsc();

    Optional<BlogCategory> findByIdAndActiveTrue(Long id);
}