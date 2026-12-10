package com.edtech.platform.blog.service;

import com.edtech.platform.blog.dto.BlogCommentRequest;
import com.edtech.platform.blog.dto.BlogCommentResponse;
import com.edtech.platform.blog.dto.BlogEngagementSummaryResponse;
import com.edtech.platform.blog.dto.BlogLikerResponse;
import com.edtech.platform.blog.dto.BlogResponse;
import com.edtech.platform.blog.entity.Blog;
import com.edtech.platform.blog.entity.BlogBookmark;
import com.edtech.platform.blog.entity.BlogComment;
import com.edtech.platform.blog.entity.BlogLike;
import com.edtech.platform.blog.enums.BlogStatus;
import com.edtech.platform.blog.exception.BlogAccessDeniedException;
import com.edtech.platform.blog.exception.BlogNotFoundException;
import com.edtech.platform.blog.repository.BlogBookmarkRepository;
import com.edtech.platform.blog.repository.BlogCommentRepository;
import com.edtech.platform.blog.repository.BlogLikeRepository;
import com.edtech.platform.blog.repository.BlogRepository;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.entity.UserRole;
import com.edtech.platform.user.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class BlogEngagementService {

    private final BlogRepository blogRepository;
    private final BlogCommentRepository commentRepository;
    private final BlogLikeRepository likeRepository;
    private final BlogBookmarkRepository bookmarkRepository;
    private final UserRepository userRepository;
    private final BlogService blogService;

    public BlogEngagementService(
            BlogRepository blogRepository,
            BlogCommentRepository commentRepository,
            BlogLikeRepository likeRepository,
            BlogBookmarkRepository bookmarkRepository,
            UserRepository userRepository,
            BlogService blogService
    ) {
        this.blogRepository = blogRepository;
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.userRepository = userRepository;
        this.blogService = blogService;
    }

    public BlogEngagementSummaryResponse recordView(Long blogId) {
        Blog blog = findBlog(blogId);
        if (blog.getStatus() == BlogStatus.APPROVED && blog.getPublishedAt() != null) {
            blog.setViewsCount(blog.getViewsCount() + 1);
            blogRepository.save(blog);
        }
        return buildSummary(blog, findCurrentUserOptional().orElse(null));
    }

    @Transactional(readOnly = true)
    public BlogEngagementSummaryResponse getEngagement(Long blogId) {
        Blog blog = findBlog(blogId);
        return buildSummary(blog, findCurrentUserOptional().orElse(null));
    }

    public BlogEngagementSummaryResponse toggleLike(Long blogId) {
        User currentUser = requireCurrentUser();
        Blog blog = findPublishedBlog(blogId);

        Optional<BlogLike> existing = likeRepository.findByBlogIdAndUserId(blogId, currentUser.getId());
        if (existing.isPresent()) {
            likeRepository.delete(existing.get());
        } else {
            BlogLike like = new BlogLike();
            like.setBlog(blog);
            like.setUser(currentUser);
            likeRepository.save(like);
        }

        return buildSummary(blog, currentUser);
    }

    public BlogEngagementSummaryResponse toggleBookmark(Long blogId) {
        User currentUser = requireCurrentUser();
        Blog blog = findPublishedBlog(blogId);

        Optional<BlogBookmark> existing = bookmarkRepository.findByBlogIdAndUserId(blogId, currentUser.getId());
        if (existing.isPresent()) {
            bookmarkRepository.delete(existing.get());
        } else {
            BlogBookmark bookmark = new BlogBookmark();
            bookmark.setBlog(blog);
            bookmark.setUser(currentUser);
            bookmarkRepository.save(bookmark);
        }

        return buildSummary(blog, currentUser);
    }

    @Transactional(readOnly = true)
    public List<BlogResponse> getMyBookmarks() {
        User currentUser = requireCurrentUser();
        return bookmarkRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .map(BlogBookmark::getBlog)
                .filter(b -> b.getStatus() == BlogStatus.APPROVED && b.getPublishedAt() != null)
                .map(blogService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BlogCommentResponse> getComments(Long blogId) {
        findBlog(blogId);
        return commentRepository.findByBlogIdOrderByCreatedAtDesc(blogId)
                .stream()
                .map(this::toCommentResponse)
                .toList();
    }

    public BlogCommentResponse addComment(Long blogId, BlogCommentRequest request) {
        User currentUser = requireCurrentUser();
        Blog blog = findPublishedBlog(blogId);

        BlogComment comment = new BlogComment();
        comment.setBlog(blog);
        comment.setAuthor(currentUser);
        comment.setContent(request.getContent().trim());

        return toCommentResponse(commentRepository.save(comment));
    }

    public void deleteComment(Long commentId) {
        User currentUser = requireCurrentUser();
        BlogComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new IllegalArgumentException("Comment not found: " + commentId));

        if (currentUser.getRole() != UserRole.ADMIN
                && !comment.getAuthor().getId().equals(currentUser.getId())) {
            throw new BlogAccessDeniedException("You can only delete your own comments.");
        }

        commentRepository.delete(comment);
    }

    @Transactional(readOnly = true)
    public List<BlogLikerResponse> getBlogLikersAdmin(Long blogId) {
        User currentUser = requireCurrentUser();
        if (currentUser.getRole() != UserRole.ADMIN) {
            throw new BlogAccessDeniedException("Only administrators can inspect article likers.");
        }
        findBlog(blogId);

        return likeRepository.findByBlogIdOrderByCreatedAtDesc(blogId)
                .stream()
                .map(l -> new BlogLikerResponse(
                        l.getUser().getId(),
                        l.getUser().getFullName(),
                        l.getUser().getEmail(),
                        l.getUser().getRole().name(),
                        l.getCreatedAt()
                ))
                .toList();
    }

    private BlogEngagementSummaryResponse buildSummary(Blog blog, User currentUser) {
        Long blogId = blog.getId();
        long likesCount = likeRepository.countByBlogId(blogId);
        long commentsCount = commentRepository.countByBlogId(blogId);
        long bookmarksCount = bookmarkRepository.countByBlogId(blogId);
        boolean liked = currentUser != null
                && likeRepository.existsByBlogIdAndUserId(blogId, currentUser.getId());
        boolean bookmarked = currentUser != null
                && bookmarkRepository.existsByBlogIdAndUserId(blogId, currentUser.getId());

        return new BlogEngagementSummaryResponse(
                blogId,
                blog.getViewsCount(),
                likesCount,
                commentsCount,
                bookmarksCount,
                liked,
                bookmarked
        );
    }

    private Blog findBlog(Long blogId) {
        return blogRepository.findById(blogId)
                .orElseThrow(() -> new BlogNotFoundException("Blog not found: " + blogId));
    }

    private Blog findPublishedBlog(Long blogId) {
        Blog blog = findBlog(blogId);
        if (blog.getStatus() != BlogStatus.APPROVED || blog.getPublishedAt() == null) {
            throw new IllegalStateException("Only published articles support engagement actions.");
        }
        return blog;
    }

    private Optional<User> findCurrentUserOptional() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return Optional.empty();
        }
        return userRepository.findByEmail(auth.getName());
    }

    private User requireCurrentUser() {
        return findCurrentUserOptional()
                .filter(User::isEnabled)
                .orElseThrow(() -> new BlogAccessDeniedException("Authentication is required."));
    }

    private BlogCommentResponse toCommentResponse(BlogComment c) {
        User a = c.getAuthor();
        return new BlogCommentResponse(
                c.getId(),
                c.getBlog().getId(),
                a.getId(),
                a.getFullName(),
                a.getRole().name(),
                c.getContent(),
                c.getCreatedAt()
        );
    }
}
