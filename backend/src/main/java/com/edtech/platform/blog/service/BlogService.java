
package com.edtech.platform.blog.service;

import com.edtech.platform.blog.dto.BlogRequest;
import com.edtech.platform.blog.dto.BlogResponse;
import com.edtech.platform.blog.dto.BlogRevisionResponse;
import com.edtech.platform.blog.dto.BlogModerationStatsResponse;

import com.edtech.platform.blog.entity.Blog;
import com.edtech.platform.blog.entity.BlogCategory;
import com.edtech.platform.blog.entity.BlogRevision;
import com.edtech.platform.blog.entity.BlogTag;
import com.edtech.platform.blog.entity.BlogModerationAudit;

import com.edtech.platform.blog.enums.BlogStatus;
import com.edtech.platform.blog.enums.BlogModerationAction;

import com.edtech.platform.blog.exception.BlogAccessDeniedException;
import com.edtech.platform.blog.exception.BlogCategoryNotFoundException;
import com.edtech.platform.blog.exception.BlogNotFoundException;
import com.edtech.platform.blog.exception.BlogRevisionNotFoundException;
import com.edtech.platform.blog.exception.BlogTagNotFoundException;

import com.edtech.platform.blog.repository.BlogBookmarkRepository;
import com.edtech.platform.blog.repository.BlogCommentRepository;
import com.edtech.platform.blog.repository.BlogLikeRepository;
import com.edtech.platform.blog.repository.BlogRepository;
import com.edtech.platform.blog.repository.BlogCategoryRepository;
import com.edtech.platform.blog.repository.BlogRevisionRepository;
import com.edtech.platform.blog.repository.BlogTagRepository;
import com.edtech.platform.blog.repository.BlogModerationAuditRepository;

import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class BlogService {

    private final BlogRepository blogRepository;
    private final BlogCategoryRepository categoryRepository;
    private final BlogTagRepository tagRepository;
    private final BlogRevisionRepository revisionRepository;
    private final UserRepository userRepository;
    private final BlogModerationAuditRepository auditRepository;
    private final BlogImageValidator blogImageValidator;
    private final BlogImageCleanupService blogImageCleanupService;
    private final BlogCommentRepository commentRepository;
    private final BlogLikeRepository likeRepository;
    private final BlogBookmarkRepository bookmarkRepository;

    public BlogService(
            BlogRepository blogRepository,
            BlogCategoryRepository categoryRepository,
            BlogTagRepository tagRepository,
            BlogRevisionRepository revisionRepository,
            UserRepository userRepository,
            BlogModerationAuditRepository auditRepository,
            BlogImageValidator blogImageValidator,
            BlogImageCleanupService blogImageCleanupService,
            BlogCommentRepository commentRepository,
            BlogLikeRepository likeRepository,
            BlogBookmarkRepository bookmarkRepository) {

        this.blogRepository = blogRepository;
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
        this.revisionRepository = revisionRepository;
        this.userRepository = userRepository;
        this.auditRepository = auditRepository;
        this.blogImageValidator = blogImageValidator;
        this.blogImageCleanupService = blogImageCleanupService;
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.bookmarkRepository = bookmarkRepository;
    }

    // ==================================================
    // CREATE DRAFT
    // ==================================================

    public BlogResponse createDraft(BlogRequest request) {

        User author = getCurrentUser();
        validateAuthor(author);

        Blog blog = new Blog();

        blog.setAuthor(author);
        blog.setTitle(request.getTitle().trim());
        blog.setSlug(generateUniqueSlug(request.getTitle()));
        blog.setContent(request.getContent());
        blog.setExcerpt(request.getExcerpt());

        // Validate image ownership and availability.
        blogImageValidator.validateImageUrl(
                request.getCoverImageUrl()
        );

        blog.setCoverImageUrl(request.getCoverImageUrl());

        blog.setCategory(resolveCategory(request.getCategoryId()));
        blog.setTags(resolveTags(request.getTagIds()));
        blog.setStatus(BlogStatus.DRAFT);

        return toResponse(blogRepository.save(blog));
    }

    // ==================================================
    // SUBMIT BLOG FOR APPROVAL
    // ==================================================

    public BlogResponse submitBlog(Long blogId) {

        User author = getCurrentUser();
        validateAuthor(author);

        Blog blog = getBlog(blogId);

        validateOwnership(blog, author);

        if (blog.getStatus() != BlogStatus.DRAFT
                && blog.getStatus() != BlogStatus.REJECTED) {

            throw new IllegalStateException(
                    "Only draft or rejected blogs can be submitted."
            );
        }

        blog.setStatus(BlogStatus.PENDING_APPROVAL);
        blog.setSubmittedAt(LocalDateTime.now());
        blog.setReviewedBy(null);
        blog.setReviewedAt(null);
        blog.setRejectionReason(null);

        return toResponse(blogRepository.save(blog));
    }

    // ==================================================
    // UPDATE BLOG
    // ==================================================

    public BlogResponse updateBlog(
            Long blogId,
            BlogRequest request) {

        User author = getCurrentUser();
        validateAuthor(author);

        Blog blog = getBlog(blogId);

        validateOwnership(blog, author);

        if (blog.getStatus() == BlogStatus.PENDING_APPROVAL) {
            throw new IllegalStateException(
                    "This blog is awaiting admin approval."
            );
        }

        if (blog.getStatus() == BlogStatus.APPROVED) {
            return createRevision(blog, request);
        }

        if (blog.getStatus() != BlogStatus.DRAFT
                && blog.getStatus() != BlogStatus.REJECTED) {

            throw new IllegalStateException(
                    "This blog cannot be edited in its current state."
            );
        }

        String oldImageUrl = blog.getCoverImageUrl();

        applyRequest(blog, request);

        blog.setStatus(BlogStatus.DRAFT);
        blog.setRejectionReason(null);
        blog.setReviewedBy(null);
        blog.setReviewedAt(null);

        Blog savedBlog = blogRepository.save(blog);

        String newImageUrl = savedBlog.getCoverImageUrl();

        if (oldImageUrl != null
                && !oldImageUrl.equals(newImageUrl)) {

            blogImageCleanupService.scheduleCleanupAfterCommit(
                    oldImageUrl
            );
        }

        return toResponse(savedBlog);
    }

    // ==================================================
    // CREATE REVISION FOR APPROVED BLOG
    // ==================================================

    private BlogResponse createRevision(
            Blog blog,
            BlogRequest request) {

        boolean pendingExists =
                revisionRepository.existsByBlogIdAndStatus(
                        blog.getId(),
                        BlogStatus.PENDING_APPROVAL
                );

        if (pendingExists) {
            throw new IllegalStateException(
                    "A revision is already awaiting admin approval."
            );
        }

        BlogRevision revision = new BlogRevision();

        revision.setBlog(blog);
        revision.setTitle(request.getTitle().trim());

        // Preserve the existing public URL.
        revision.setSlug(blog.getSlug());

        revision.setExcerpt(request.getExcerpt());
        revision.setContent(request.getContent());

        // Validate image ownership and availability.
        blogImageValidator.validateImageUrl(
                request.getCoverImageUrl()
        );

        revision.setCoverImageUrl(request.getCoverImageUrl());

        revision.setCategory(resolveCategory(request.getCategoryId()));
        revision.setTags(resolveTags(request.getTagIds()));
        revision.setStatus(BlogStatus.PENDING_APPROVAL);

        revisionRepository.save(revision);

        // Published blog and its cover image remain unchanged.
        return toResponse(blog);
    }

    // ==================================================
    // AUDIT LOGGING
    // ==================================================

    private void recordModerationAudit(
            Blog blog,
            BlogRevision revision,
            User admin,
            BlogModerationAction action,
            String reason) {

        BlogModerationAudit audit = new BlogModerationAudit();

        audit.setBlog(blog);
        audit.setRevision(revision);
        audit.setAdmin(admin);
        audit.setAction(action);
        audit.setReason(reason);

        auditRepository.save(audit);
    }

    // ==================================================
    // ADMIN: APPROVE INITIAL BLOG
    // ==================================================

    public BlogResponse approveBlog(Long blogId) {

        User admin = getCurrentUser();
        validateAdmin(admin);

        Blog blog = getBlog(blogId);

        if (blog.getAuthor().getId().equals(admin.getId())) {
            throw new BlogAccessDeniedException(
                    "An author cannot approve their own blog."
            );
        }

        if (blog.getStatus() != BlogStatus.PENDING_APPROVAL) {
            throw new IllegalStateException(
                    "This blog is not awaiting approval."
            );
        }

        LocalDateTime now = LocalDateTime.now();

        blog.setStatus(BlogStatus.APPROVED);
        blog.setReviewedBy(admin);
        blog.setReviewedAt(now);
        blog.setPublishedAt(now);
        blog.setRejectionReason(null);

        Blog savedBlog = blogRepository.save(blog);

        recordModerationAudit(
                savedBlog,
                null,
                admin,
                BlogModerationAction.APPROVED,
                null
        );

        return toResponse(savedBlog);
    }

    // ==================================================
    // ADMIN: REJECT INITIAL BLOG
    // ==================================================

    public BlogResponse rejectBlog(
            Long blogId,
            String reason) {

        User admin = getCurrentUser();
        validateAdmin(admin);

        Blog blog = getBlog(blogId);

        if (blog.getAuthor().getId().equals(admin.getId())) {
            throw new BlogAccessDeniedException(
                    "An author cannot review their own blog."
            );
        }

        if (blog.getStatus() != BlogStatus.PENDING_APPROVAL) {
            throw new IllegalStateException(
                    "This blog is not awaiting approval."
            );
        }

        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException(
                    "Rejection reason is required."
            );
        }

        String rejectionReason = reason.trim();

        blog.setStatus(BlogStatus.REJECTED);
        blog.setReviewedBy(admin);
        blog.setReviewedAt(LocalDateTime.now());
        blog.setRejectionReason(rejectionReason);

        Blog savedBlog = blogRepository.save(blog);

        recordModerationAudit(
                savedBlog,
                null,
                admin,
                BlogModerationAction.REJECTED,
                rejectionReason
        );

        return toResponse(savedBlog);
    }

    // ==================================================
    // ADMIN: APPROVE REVISION
    // ==================================================

    public BlogResponse approveRevision(
            Long blogId,
            Long revisionId) {

        User admin = getCurrentUser();
        validateAdmin(admin);

        BlogRevision revision = getRevision(blogId, revisionId);
        Blog blog = revision.getBlog();

        if (blog.getAuthor().getId().equals(admin.getId())) {
            throw new BlogAccessDeniedException(
                    "An author cannot approve their own revision."
            );
        }

        if (revision.getStatus() != BlogStatus.PENDING_APPROVAL) {
            throw new IllegalStateException(
                    "This revision is not awaiting approval."
            );
        }

        LocalDateTime now = LocalDateTime.now();

        // Preserve the previously published image for cleanup checking.
        String oldImageUrl = blog.getCoverImageUrl();

        // Apply approved revision to published blog.
        blog.setTitle(revision.getTitle());
        blog.setSlug(revision.getSlug());
        blog.setExcerpt(revision.getExcerpt());
        blog.setContent(revision.getContent());
        blog.setCoverImageUrl(revision.getCoverImageUrl());
        blog.setCategory(revision.getCategory());
        blog.setTags(new HashSet<>(revision.getTags()));

        blog.setStatus(BlogStatus.APPROVED);
        blog.setReviewedBy(admin);
        blog.setReviewedAt(now);
        blog.setPublishedAt(now);
        blog.setRejectionReason(null);

        revision.setStatus(BlogStatus.APPROVED);
        revision.setReviewedBy(admin);
        revision.setReviewedAt(now);
        revision.setRejectionReason(null);

        blogRepository.save(blog);
        revisionRepository.save(revision);

        recordModerationAudit(
                blog,
                revision,
                admin,
                BlogModerationAction.APPROVED,
                null
        );

        // Schedule cleanup only after successful transaction commit.
        String newImageUrl = blog.getCoverImageUrl();

        if (oldImageUrl != null
                && !oldImageUrl.equals(newImageUrl)) {

            blogImageCleanupService.scheduleCleanupAfterCommit(
                    oldImageUrl
            );
        }

        return toResponse(blog);
    }

    // ==================================================
    // ADMIN: REJECT REVISION
    // ==================================================

    public void rejectRevision(
            Long blogId,
            Long revisionId,
            String reason) {

        User admin = getCurrentUser();
        validateAdmin(admin);

        BlogRevision revision = getRevision(blogId, revisionId);
        Blog blog = revision.getBlog();

        if (blog.getAuthor().getId().equals(admin.getId())) {
            throw new BlogAccessDeniedException(
                    "An author cannot reject their own revision."
            );
        }

        if (revision.getStatus() != BlogStatus.PENDING_APPROVAL) {
            throw new IllegalStateException(
                    "This revision is not awaiting approval."
            );
        }

        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException(
                    "Rejection reason is required."
            );
        }

        String rejectionReason = reason.trim();

        // Capture the rejected revision's image before saving.
        String rejectedImageUrl = revision.getCoverImageUrl();

        revision.setStatus(BlogStatus.REJECTED);
        revision.setReviewedBy(admin);
        revision.setReviewedAt(LocalDateTime.now());
        revision.setRejectionReason(rejectionReason);

        revisionRepository.save(revision);

        recordModerationAudit(
                blog,
                revision,
                admin,
                BlogModerationAction.REJECTED,
                rejectionReason
        );

        // Published blog remains completely unchanged.
        // Cleanup only after successful transaction commit.
        if (rejectedImageUrl != null) {

            blogImageCleanupService.scheduleCleanupAfterCommit(
                    rejectedImageUrl
            );
        }
    }

    // ==================================================
    // PUBLIC: GET APPROVED BLOGS
    // ==================================================

    @Transactional(readOnly = true)
    public Page<BlogResponse> getPublishedBlogs(Pageable pageable) {

        return blogRepository
                .findByStatusAndPublishedAtIsNotNull(
                        BlogStatus.APPROVED,
                        pageable
                )
                .map(this::toResponse);
    }

    // ==================================================
    // PUBLIC: GET BLOG BY SLUG
    // ==================================================

    @Transactional(readOnly = true)
    public BlogResponse getPublishedBlogBySlug(String slug) {

        Blog blog = blogRepository
                .findBySlugAndStatusAndPublishedAtIsNotNull(
                        slug,
                        BlogStatus.APPROVED
                )
                .orElseThrow(() ->
                        new BlogNotFoundException(
                                "Published blog not found."
                        )
                );

        return toResponse(blog);
    }

    // ==================================================
    // PUBLIC: SEARCH APPROVED BLOGS
    // ==================================================

    
@Transactional(readOnly = true)
public Page<BlogResponse> searchPublishedBlogs(
        String keyword,
        Pageable pageable) {

    if (keyword == null || keyword.isBlank()) {
        return blogRepository
                .findByStatusAndPublishedAtIsNotNull(
                        BlogStatus.APPROVED,
                        pageable
                )
                .map(this::toResponse);
    }

    return blogRepository.searchPublishedBlogs(
                    keyword.trim(),
                    BlogStatus.APPROVED,
                    pageable
            )
            .map(this::toResponse);
}


    // ==================================================
    // PUBLIC: FILTER BY CATEGORY
    // ==================================================

    @Transactional(readOnly = true)
    public Page<BlogResponse> getPublishedBlogsByCategory(
            Long categoryId,
            Pageable pageable) {

        return blogRepository
                .findByCategoryIdAndStatusAndPublishedAtIsNotNull(
                        categoryId,
                        BlogStatus.APPROVED,
                        pageable
                )
                .map(this::toResponse);
    }

    // ==================================================
    // AUTHOR: GET OWN BLOGS
    // ==================================================

    @Transactional(readOnly = true)
    public Page<BlogResponse> getMyBlogs(Pageable pageable) {

        User author = getCurrentUser();
        validateAuthor(author);

        return blogRepository
                .findByAuthorId(author.getId(), pageable)
                .map(this::toResponse);
    }

    // ==================================================
    // ADMIN: GET PENDING BLOGS
    // ==================================================

    @Transactional(readOnly = true)
    public Page<BlogResponse> getPendingBlogs(Pageable pageable) {

        User admin = getCurrentUser();
        validateAdmin(admin);

        return blogRepository
                .findByStatus(
                        BlogStatus.PENDING_APPROVAL,
                        pageable
                )
                .map(this::toResponse);
    }

    // ==================================================
    // ADMIN: GET PENDING REVISIONS
    // ==================================================

    @Transactional(readOnly = true)
    public List<BlogRevisionResponse> getPendingRevisions() {

        validateAdmin();

        return revisionRepository
                .findByStatusOrderByCreatedAtAsc(
                        BlogStatus.PENDING_APPROVAL
                )
                .stream()
                .map(this::toRevisionResponse)
                .toList();
    }

    // ==================================================
    // ADMIN: MODERATION STATISTICS
    // ==================================================

    @Transactional(readOnly = true)
    public BlogModerationStatsResponse getModerationStats() {

        validateAdmin();

        long pendingBlogs =
                blogRepository.countByStatus(
                        BlogStatus.PENDING_APPROVAL
                );

        long pendingRevisions =
                revisionRepository.countByStatus(
                        BlogStatus.PENDING_APPROVAL
                );

        long approvedBlogs =
                blogRepository.countByStatus(
                        BlogStatus.APPROVED
                );

        long rejectedBlogs =
                blogRepository.countByStatus(
                        BlogStatus.REJECTED
                );

        long publishedBlogs =
                blogRepository.countByStatusAndPublishedAtIsNotNull(
                        BlogStatus.APPROVED
                );

        return new BlogModerationStatsResponse(
                pendingBlogs,
                pendingRevisions,
                approvedBlogs,
                rejectedBlogs,
                publishedBlogs
        );
    }

    // ==================================================
    // AUTHOR: GET REVISION HISTORY
    // ==================================================

    @Transactional(readOnly = true)
public Page<BlogRevisionResponse> getRevisionHistory(
        Long blogId,
        Pageable pageable) {

    User currentUser = getCurrentUser();
    Blog blog = getBlog(blogId);

    if (currentUser.getRole() != UserRole.ADMIN) {
        validateOwnership(blog, currentUser);
    } else {
        validateAdmin(currentUser);
    }

    return revisionRepository
            .findByBlogIdOrderByCreatedAtDesc(blogId, pageable)
            .map(this::toRevisionResponse);
}


        //Publish Blogs By Tags

        @Transactional(readOnly = true)
public Page<BlogResponse> getPublishedBlogsByTag(
        Long tagId,
        Pageable pageable) {

    if (!tagRepository.existsById(tagId)) {
        throw new BlogTagNotFoundException(
                "Tag not found: " + tagId
        );
    }

    return blogRepository.findPublishedBlogsByTag(
                    tagId,
                    BlogStatus.APPROVED,
                    pageable
            )
            .map(this::toResponse);
}


    // ==================================================
    // DTO: REVISION RESPONSE
    // ==================================================

    private BlogRevisionResponse toRevisionResponse(
            BlogRevision revision) {

        BlogRevisionResponse response = new BlogRevisionResponse();

        response.setId(revision.getId());
        response.setBlogId(revision.getBlog().getId());

        response.setTitle(revision.getTitle());
        response.setSlug(revision.getSlug());
        response.setExcerpt(revision.getExcerpt());
        response.setContent(revision.getContent());
        response.setCoverImageUrl(revision.getCoverImageUrl());

        if (revision.getCategory() != null) {
            response.setCategoryId(revision.getCategory().getId());
            response.setCategoryName(
                    revision.getCategory().getName()
            );
        }

        response.setTags(
                revision.getTags()
                        .stream()
                        .map(BlogTag::getName)
                        .collect(Collectors.toList())
        );

        response.setStatus(revision.getStatus());
        response.setRejectionReason(revision.getRejectionReason());
        response.setCreatedAt(revision.getCreatedAt());
        response.setReviewedAt(revision.getReviewedAt());

        if (revision.getReviewedBy() != null) {
            response.setReviewedById(
                    revision.getReviewedBy().getId()
            );

            response.setReviewedByName(
                    revision.getReviewedBy().getFullName()
            );
        }

        return response;
    }

    // ==================================================
    // HELPER: APPLY REQUEST TO BLOG
    // ==================================================

    private void applyRequest(
            Blog blog,
            BlogRequest request) {

        blog.setTitle(request.getTitle().trim());

        blog.setSlug(
                generateUniqueSlug(
                        request.getTitle(),
                        blog.getId()
                )
        );

        blog.setContent(request.getContent());
        blog.setExcerpt(request.getExcerpt());

        blogImageValidator.validateImageUrl(
                request.getCoverImageUrl()
        );

        blog.setCoverImageUrl(request.getCoverImageUrl());

        blog.setCategory(resolveCategory(request.getCategoryId()));
        blog.setTags(resolveTags(request.getTagIds()));
    }

    // ==================================================
    // HELPER: RESOLVE CATEGORY
    // ==================================================

    private BlogCategory resolveCategory(Long categoryId) {

        if (categoryId == null) {
            return null;
        }

        BlogCategory category = categoryRepository
                .findById(categoryId)
                .orElseThrow(() ->
                        new BlogCategoryNotFoundException(
                                "Category not found: " + categoryId
                        )
                );

        if (!category.isActive()) {
            throw new BlogCategoryNotFoundException(
                    "This category is inactive."
            );
        }

        return category;
    }

    // ==================================================
    // HELPER: RESOLVE TAGS
    // ==================================================

    private Set<BlogTag> resolveTags(List<Long> tagIds) {

        if (tagIds == null || tagIds.isEmpty()) {
            return new HashSet<>();
        }

        Set<Long> uniqueIds = new HashSet<>(tagIds);

        List<BlogTag> tags =
                tagRepository.findAllById(uniqueIds);

        if (tags.size() != uniqueIds.size()) {
            throw new BlogTagNotFoundException(
                    "One or more selected tags do not exist."
            );
        }

        return new HashSet<>(tags);
    }

    // ==================================================
    // HELPER: GENERATE UNIQUE SLUG
    // ==================================================

    private String generateUniqueSlug(String title) {
        return generateUniqueSlug(title, null);
    }

    private String generateUniqueSlug(
            String title,
            Long excludedBlogId) {

        String baseSlug = title.toLowerCase(Locale.ROOT)
                .trim()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");

        if (baseSlug.isBlank()) {
            baseSlug = "blog";
        }

        String slug = baseSlug;
        int counter = 1;

        while (true) {

            Blog existing = blogRepository
                    .findBySlug(slug)
                    .orElse(null);

            if (existing == null
                    || (excludedBlogId != null
                    && existing.getId().equals(excludedBlogId))) {

                return slug;
            }

            slug = baseSlug + "-" + counter++;
        }
    }

    // ==================================================
    // HELPER: GET CURRENT USER
    // ==================================================

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().equals("anonymousUser")) {

            throw new BlogAccessDeniedException(
                    "Authentication is required."
            );
        }

        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new BlogAccessDeniedException(
                                "Authenticated user was not found."
                        )
                );

        if (!user.isEnabled()) {
            throw new BlogAccessDeniedException(
                    "Your account is disabled."
            );
        }

        return user;
    }

    // ==================================================
    // HELPER: VALIDATE AUTHOR
    // ==================================================

    private void validateAuthor(User user) {

        UserRole role = user.getRole();

        if (role != UserRole.STUDENT
                && role != UserRole.TEACHER
                && role != UserRole.PROFESSIONAL
                && role != UserRole.ADMIN) {

            throw new BlogAccessDeniedException(
                    "You do not have permission to create blogs."
            );
        }

        if (!user.isEnabled()) {
            throw new BlogAccessDeniedException(
                    "Your account is disabled."
            );
        }
    }

    // ==================================================
    // HELPER: VALIDATE ADMIN FROM SECURITY CONTEXT
    // ==================================================

    private User validateAdmin() {

        User admin = getCurrentUser();

        validateAdmin(admin);

        return admin;
    }

    // ==================================================
    // HELPER: VALIDATE ADMIN USER
    // ==================================================

    private void validateAdmin(User user) {

        if (!user.isEnabled()
                || user.getRole() != UserRole.ADMIN) {

            throw new BlogAccessDeniedException(
                    "Only administrators can perform this operation."
            );
        }
    }

    // ==================================================
    // HELPER: VALIDATE OWNERSHIP
    // ==================================================

    private void validateOwnership(Blog blog, User user) {

        if (!blog.getAuthor().getId().equals(user.getId())) {
            throw new BlogAccessDeniedException(
                    "You can only manage your own blogs."
            );
        }
    }

    // ==================================================
    // HELPER: FIND BLOG
    // ==================================================

    private Blog getBlog(Long blogId) {

        return blogRepository.findById(blogId)
                .orElseThrow(() ->
                        new BlogNotFoundException(
                                "Blog not found: " + blogId
                        )
                );
    }

    // ==================================================
    // HELPER: FIND REVISION
    // ==================================================

    private BlogRevision getRevision(
            Long blogId,
            Long revisionId) {

        return revisionRepository
                .findByIdAndBlogId(revisionId, blogId)
                .orElseThrow(() ->
                        new BlogRevisionNotFoundException(
                                "Revision not found: " + revisionId
                        )
                );
    }

    @Transactional(readOnly = true)
    public BlogResponse getPublishedBlogById(Long blogId) {
        Blog blog = getBlog(blogId);
        if (blog.getStatus() != BlogStatus.APPROVED || blog.getPublishedAt() == null) {
            throw new BlogNotFoundException("Published blog not found.");
        }
        return toResponse(blog);
    }

    @Transactional(readOnly = true)
    public BlogResponse getBlogByIdForViewer(Long blogId) {
        Blog blog = getBlog(blogId);
        if (blog.getStatus() == BlogStatus.APPROVED && blog.getPublishedAt() != null) {
            return toResponse(blog);
        }
        User currentUser = getCurrentUser();
        if (currentUser.getRole() != UserRole.ADMIN
                && !blog.getAuthor().getId().equals(currentUser.getId())) {
            throw new BlogAccessDeniedException("You do not have permission to view this blog.");
        }
        return toResponse(blog);
    }

    public void deleteBlog(Long blogId) {
        User currentUser = getCurrentUser();
        Blog blog = getBlog(blogId);

        boolean isAdmin = currentUser.getRole() == UserRole.ADMIN;
        if (!isAdmin) {
            validateOwnership(blog, currentUser);
            if (blog.getStatus() != BlogStatus.DRAFT && blog.getStatus() != BlogStatus.REJECTED) {
                throw new IllegalStateException(
                        "Only draft or rejected blogs can be deleted by their author."
                );
            }
        }

        String coverImageUrl = blog.getCoverImageUrl();

        commentRepository.deleteByBlogId(blogId);
        likeRepository.deleteByBlogId(blogId);
        bookmarkRepository.deleteByBlogId(blogId);
        auditRepository.deleteByBlogId(blogId);
        revisionRepository.deleteByBlogId(blogId);
        blogRepository.delete(blog);

        if (coverImageUrl != null && !coverImageUrl.isBlank()) {
            blogImageCleanupService.scheduleCleanupAfterCommit(coverImageUrl);
        }
    }

    // ==================================================
    // HELPER: CONVERT BLOG ENTITY TO RESPONSE
    // ==================================================

    public BlogResponse toResponse(Blog blog) {

        BlogResponse response = new BlogResponse();

        response.setId(blog.getId());
        response.setTitle(blog.getTitle());
        response.setSlug(blog.getSlug());
        response.setExcerpt(blog.getExcerpt());
        response.setContent(blog.getContent());
        response.setCoverImageUrl(blog.getCoverImageUrl());

        response.setAuthorId(blog.getAuthor().getId());
        response.setAuthorName(
                blog.getAuthor().getFullName()
        );

        if (blog.getCategory() != null) {
            response.setCategoryId(blog.getCategory().getId());
            response.setCategoryName(
                    blog.getCategory().getName()
            );
        }

        response.setTags(
                blog.getTags()
                        .stream()
                        .map(BlogTag::getName)
                        .collect(Collectors.toList())
        );

        response.setStatus(blog.getStatus());
        response.setRejectionReason(blog.getRejectionReason());
        if (blog.getReviewedBy() != null) {
            response.setReviewedByName(blog.getReviewedBy().getFullName());
        }
        response.setHasPendingRevision(
                revisionRepository.existsByBlogIdAndStatus(
                        blog.getId(),
                        BlogStatus.PENDING_APPROVAL
                )
        );

        response.setViewsCount(blog.getViewsCount());
        response.setLikesCount(likeRepository.countByBlogId(blog.getId()));
        response.setCommentsCount(commentRepository.countByBlogId(blog.getId()));

        String rawContent = blog.getContent() != null ? blog.getContent().trim() : "";
        int words = rawContent.isEmpty() ? 0 : rawContent.split("\\s+").length;
        response.setReadTimeMinutes(Math.max(1, (int) Math.ceil(words / 200.0)));

        response.setCreatedAt(blog.getCreatedAt());
        response.setUpdatedAt(blog.getUpdatedAt());
        response.setSubmittedAt(blog.getSubmittedAt());
        response.setReviewedAt(blog.getReviewedAt());
        response.setPublishedAt(blog.getPublishedAt());

        return response;
    }
}
