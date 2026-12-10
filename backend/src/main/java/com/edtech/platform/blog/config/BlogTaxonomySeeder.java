package com.edtech.platform.blog.config;

import com.edtech.platform.blog.entity.BlogCategory;
import com.edtech.platform.blog.entity.BlogTag;
import com.edtech.platform.blog.repository.BlogCategoryRepository;
import com.edtech.platform.blog.repository.BlogTagRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class BlogTaxonomySeeder implements CommandLineRunner {

    private final BlogCategoryRepository categoryRepository;
    private final BlogTagRepository tagRepository;

    public BlogTaxonomySeeder(
            BlogCategoryRepository categoryRepository,
            BlogTagRepository tagRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (categoryRepository.count() == 0) {
            seedCategory("Architecture & Systems", "architecture-systems", "Distributed systems, scalable backend design, and clean architecture.");
            seedCategory("Handwriting & Penmanship", "handwriting-penmanship", "Motor-neuron calligraphy drills, posture, grip, and speed mastery.");
            seedCategory("Exam Strategy & Prep", "exam-strategy-prep", "Competitive exam psychology, time allocation, and score maximization.");
            seedCategory("Java & Spring Boot", "java-spring-boot", "JVM internals, Spring Security, JPA tuning, and production engineering.");
            seedCategory("Frontend & UI Engineering", "frontend-ui-engineering", "Next.js, React, accessibility, and interactive web architecture.");
            seedCategory("Career & Mentorship", "career-mentorship", "Study habits, interview prep, and continuous professional growth.");
        }

        if (tagRepository.count() == 0) {
            List<String[]> tags = List.of(
                    new String[]{"Spring Boot", "spring-boot"},
                    new String[]{"System Design", "system-design"},
                    new String[]{"Handwriting", "handwriting"},
                    new String[]{"Exam Prep", "exam-prep"},
                    new String[]{"Java", "java"},
                    new String[]{"Next.js", "nextjs"},
                    new String[]{"Productivity", "productivity"},
                    new String[]{"Security", "security"}
            );
            for (String[] pair : tags) {
                if (!tagRepository.existsBySlug(pair[1])) {
                    BlogTag tag = new BlogTag();
                    tag.setName(pair[0]);
                    tag.setSlug(pair[1]);
                    tagRepository.save(tag);
                }
            }
        }
    }

    private void seedCategory(String name, String slug, String description) {
        if (categoryRepository.existsBySlug(slug)) {
            return;
        }
        BlogCategory cat = new BlogCategory();
        cat.setName(name);
        cat.setSlug(slug);
        cat.setDescription(description);
        cat.setActive(true);
        categoryRepository.save(cat);
    }
}
