
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.dto.BlogCategoryRequest;
import com.edtech.platform.blog.dto.BlogCategoryResponse;
import com.edtech.platform.blog.dto.BlogTagRequest;
import com.edtech.platform.blog.dto.BlogTagResponse;

import com.edtech.platform.blog.entity.BlogCategory;
import com.edtech.platform.blog.entity.BlogTag;

import com.edtech.platform.blog.exception.BlogAccessDeniedException;

import com.edtech.platform.blog.repository.BlogCategoryRepository;
import com.edtech.platform.blog.repository.BlogTagRepository;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class BlogTaxonomyService {

    private final BlogCategoryRepository categoryRepository;
    private final BlogTagRepository tagRepository;
    private final UserRepository userRepository;

    public BlogTaxonomyService(
            BlogCategoryRepository categoryRepository,
            BlogTagRepository tagRepository,
            UserRepository userRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
        this.userRepository = userRepository;
    }

    // ---------------- CATEGORY MANAGEMENT ----------------

    public BlogCategoryResponse createCategory(BlogCategoryRequest request) {

        validateAdmin();

        String name = request.getName().trim();

        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException(
                    "A category with this name already exists."
            );
        }

        BlogCategory category = new BlogCategory();

        category.setName(name);
        category.setSlug(generateCategorySlug(name));
        category.setDescription(request.getDescription());
        category.setActive(true);

        return toCategoryResponse(categoryRepository.save(category));
    }

    public void deactivateCategory(Long categoryId) {

        validateAdmin();

        BlogCategory category = categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Blog category not found.")
                );

        category.setActive(false);

        categoryRepository.save(category);
    }

    @Transactional(readOnly = true)
    public List<BlogCategoryResponse> getActiveCategories() {

        return categoryRepository.findByActiveTrueOrderByNameAsc()
                .stream()
                .map(this::toCategoryResponse)
                .toList();
    }

    // ---------------- TAG MANAGEMENT ----------------

    public BlogTagResponse createTag(BlogTagRequest request) {

        validateAdmin();

        String name = request.getName().trim();

        if (tagRepository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException(
                    "A tag with this name already exists."
            );
        }

        BlogTag tag = new BlogTag();

        tag.setName(name);
        tag.setSlug(generateTagSlug(name));

        return toTagResponse(tagRepository.save(tag));
    }

    @Transactional(readOnly = true)
    public List<BlogTagResponse> getAllTags() {

        return tagRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::toTagResponse)
                .toList();
    }

    // ---------------- SLUG GENERATION ----------------

    private String generateCategorySlug(String name) {

        String baseSlug = generateSlug(name);
        String slug = baseSlug;
        int counter = 1;

        while (categoryRepository.existsBySlug(slug)) {
            slug = baseSlug + "-" + counter++;
        }

        return slug;
    }

    private String generateTagSlug(String name) {

        String baseSlug = generateSlug(name);
        String slug = baseSlug;
        int counter = 1;

        while (tagRepository.existsBySlug(slug)) {
            slug = baseSlug + "-" + counter++;
        }

        return slug;
    }

    private String generateSlug(String value) {

        String slug = value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");

        return slug.isBlank() ? "blog-item" : slug;
    }

    // ---------------- AUTHORIZATION ----------------

    private User validateAdmin() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null) {

            throw new BlogAccessDeniedException(
                    "Authentication is required."
            );
        }

        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new BlogAccessDeniedException("User not found.")
                );

        if (!user.isEnabled() || user.getRole() != UserRole.ADMIN) {
            throw new BlogAccessDeniedException(
                    "Only administrators can manage blog categories and tags."
            );
        }

        return user;
    }

    // ---------------- DTO MAPPING ----------------

    private BlogCategoryResponse toCategoryResponse(
            BlogCategory category
    ) {

        return new BlogCategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.isActive(),
                category.getCreatedAt()
        );
    }

    private BlogTagResponse toTagResponse(BlogTag tag) {

        return new BlogTagResponse(
                tag.getId(),
                tag.getName(),
                tag.getSlug(),
                tag.getCreatedAt()
        );
    }
}
