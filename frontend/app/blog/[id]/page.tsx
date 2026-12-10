'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import BlogMarkdownRenderer, { extractMarkdownHeadings } from '@/components/BlogMarkdownRenderer';
import {
  BlogCommentResponse,
  BlogEngagementSummaryResponse,
  BlogLikerResponse,
  BlogResponse,
} from '@/types/blog';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Edit3,
  Eye,
  Heart,
  List,
  Loader2,
  Lock,
  MessageSquare,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Type,
  X,
} from 'lucide-react';

function ArticleReaderContent() {
  const params = useParams();
  const rawSlugOrId = params?.id as string | undefined;
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [blog, setBlog] = useState<BlogResponse | null>(null);
  const [engagement, setEngagement] = useState<BlogEngagementSummaryResponse | null>(null);
  const [comments, setComments] = useState<BlogCommentResponse[]>([]);
  const [likers, setLikers] = useState<BlogLikerResponse[]>([]);
  const [likersLoading, setLikersLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [copied, setCopied] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [isAdminAuditOpen, setIsAdminAuditOpen] = useState(false);

  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [focusMode, setFocusMode] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  const viewRecordedForRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!rawSlugOrId || authLoading) return;
    let active = true;

    const loadArticle = async () => {
      setLoading(true);
      setError(null);
      try {
        const isNumeric = /^\d+$/.test(rawSlugOrId);
        let article: BlogResponse;

        if (isNumeric) {
          article = await api.getBlogById(Number(rawSlugOrId));
        } else {
          article = await api.getPublishedBlogBySlug(decodeURIComponent(rawSlugOrId));
        }

        if (!active) return;
        setBlog(article);

        const [engRes, commentRes] = await Promise.all([
          api.getBlogEngagement(article.id).catch(() => null),
          api.getBlogComments(article.id).catch(() => [] as BlogCommentResponse[]),
        ]);

        if (!active) return;
        setEngagement(engRes);
        setComments(commentRes || []);

        if (
          article.status === 'APPROVED' &&
          article.publishedAt &&
          viewRecordedForRef.current !== article.id
        ) {
          viewRecordedForRef.current = article.id;
          api
            .recordBlogView(article.id)
            .then((updated) => {
              if (active) setEngagement(updated);
            })
            .catch(() => {});
        }
      } catch (err: unknown) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Article could not be loaded or awaits moderation approval.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadArticle();
    return () => {
      active = false;
    };
  }, [rawSlugOrId, user, authLoading]);

  const headings = useMemo(() => extractMarkdownHeadings(blog?.content || ''), [blog?.content]);

  const handleToggleLike = async () => {
    if (!blog) return;
    if (!user) {
      setActionError('Please sign in to like articles.');
      return;
    }
    setLikeBusy(true);
    setActionError(null);
    try {
      const updated = await api.likeBlog(blog.id);
      setEngagement(updated);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to update like.');
    } finally {
      setLikeBusy(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!blog) return;
    if (!user) {
      setActionError('Please sign in to save bookmarks.');
      return;
    }
    setBookmarkBusy(true);
    setActionError(null);
    try {
      const updated = await api.toggleBlogBookmark(blog.id);
      setEngagement(updated);
      setFeedback(
        updated.bookmarkedByCurrentUser
          ? 'Article saved to your Reading Bookmarks.'
          : 'Removed from Reading Bookmarks.'
      );
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to toggle bookmark.');
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blog || !newComment.trim()) return;
    setPostingComment(true);
    setActionError(null);
    try {
      const created = await api.addBlogComment(blog.id, newComment.trim());
      setComments((prev) => [created, ...prev]);
      setNewComment('');
      setEngagement((prev) =>
        prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : prev
      );
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to post comment.');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    setActionError(null);
    try {
      await api.deleteBlogComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setEngagement((prev) =>
        prev ? { ...prev, commentsCount: Math.max(0, prev.commentsCount - 1) } : prev
      );
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete comment.');
    }
  };

  const handleOpenAdminLikers = async () => {
    if (!blog) return;
    setIsAdminAuditOpen(true);
    setLikersLoading(true);
    try {
      const rows = await api.getBlogLikersAdmin(blog.id);
      setLikers(rows || []);
    } catch {
      setLikers([]);
    } finally {
      setLikersLoading(false);
    }
  };

  const handleSubmitForApproval = async () => {
    if (!blog) return;
    setSubmitBusy(true);
    setActionError(null);
    try {
      const updated = await api.submitBlog(blog.id);
      setBlog(updated);
      setFeedback('Submitted for administrator review!');
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to submit for approval.');
    } finally {
      setSubmitBusy(false);
    }
  };

  const handleShare = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8FF]/60 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
        <p className="text-xs font-semibold">Loading article...</p>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="min-h-screen bg-[#FAF8FF]/60 flex items-center justify-center px-4">
        <div className="glass-card rounded-3xl p-8 max-w-md w-full text-center space-y-4">
          <AlertCircle className="w-11 h-11 text-rose-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-slate-950">Article Unavailable</h2>
          <p className="text-xs text-slate-600">{error || 'This article could not be found.'}</p>
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Community Blog</span>
          </Link>
        </div>
      </div>
    );
  }

  const coverUrl = api.resolveAssetUrl(blog.coverImageUrl);
  const isOwner = user && user.id === blog.authorId;
  const isPublished = blog.status === 'APPROVED' && Boolean(blog.publishedAt);
  const viewsCount = engagement?.viewsCount ?? blog.viewsCount;
  const likesCount = engagement?.likesCount ?? blog.likesCount;
  const commentsCount = engagement?.commentsCount ?? comments.length;
  const liked = Boolean(engagement?.likedByCurrentUser);
  const bookmarked = Boolean(engagement?.bookmarkedByCurrentUser);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/40 pb-24">
      {/* Scroll Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-[#7C3AED] via-indigo-500 to-emerald-400 transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Sticky Reader Action Toolbar */}
      <div className="sticky top-[72px] z-30 bg-white/90 backdrop-blur-xl border-b border-slate-100 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#7C3AED]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Articles</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {/* Font size toggle */}
            <div className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 text-[11px] font-bold">
              <Type className="w-3 h-3 text-slate-500 ml-1" />
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2 py-0.5 rounded-full uppercase cursor-pointer ${
                    fontSize === sz ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            {headings.length > 0 && (
              <button
                type="button"
                onClick={() => setFocusMode((prev) => !prev)}
                className="hidden md:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <span>{focusMode ? 'Show Outline' : 'Focus Mode'}</span>
              </button>
            )}

            {isPublished && (
              <>
                <button
                  type="button"
                  disabled={likeBusy}
                  onClick={handleToggleLike}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    liked
                      ? 'bg-rose-50 text-rose-600 border-rose-300'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span>{likesCount}</span>
                </button>

                <button
                  type="button"
                  disabled={bookmarkBusy}
                  onClick={handleToggleBookmark}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    bookmarked
                      ? 'bg-violet-50 text-[#7C3AED] border-[#7C3AED]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#7C3AED]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-[#7C3AED]' : ''}`} />
                  <span>{bookmarked ? 'Saved' : 'Save'}</span>
                </button>
              </>
            )}

            {isAdmin && isPublished && (
              <button
                type="button"
                onClick={handleOpenAdminLikers}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>Liker Audit ({likesCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-[#7C3AED] text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {actionError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {feedback && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2">
            <span className="font-semibold">{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Author / Admin Unpublished Status Banner */}
        {!isPublished && (
          <div className="mb-6 rounded-3xl bg-amber-50 border border-amber-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-amber-900 font-bold uppercase text-[10px]">
                  {blog.status} Preview
                </span>
                <span className="font-bold text-slate-900">
                  Only visible to you and administrators until approved.
                </span>
              </div>
              {blog.status === 'REJECTED' && blog.rejectionReason && (
                <p className="text-rose-700 flex items-center gap-1.5 pt-1">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Rejection reason: {blog.rejectionReason}</span>
                </p>
              )}
            </div>

            {isOwner && (
              <div className="flex items-center gap-2 shrink-0">
                {blog.status !== 'PENDING_APPROVAL' && (
                  <Link
                    href={`/blog/create?edit=${blog.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 text-slate-800 text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Link>
                )}
                {(blog.status === 'DRAFT' || blog.status === 'REJECTED') && (
                  <button
                    type="button"
                    disabled={submitBusy}
                    onClick={handleSubmitForApproval}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitBusy ? 'Submitting...' : 'Submit for Approval'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Article Column */}
          <article
            className={
              focusMode || headings.length === 0
                ? 'lg:col-span-10 lg:col-start-2 space-y-8'
                : 'lg:col-span-8 space-y-8'
            }
          >
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="px-3 py-1 rounded-full font-bold uppercase tracking-wider bg-violet-50 text-[#7C3AED] border border-violet-200">
                  {blog.categoryName || 'Architecture'}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                  <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                  {blog.readTimeMinutes} min read
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  {viewsCount} views
                </span>
                <span className="text-slate-400">
                  {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString()}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight leading-tight">
                {blog.title}
              </h1>

              {blog.excerpt && (
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed">{blog.excerpt}</p>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white font-bold inline-flex items-center justify-center uppercase shadow-md shadow-violet-600/20">
                    {blog.authorName ? blog.authorName[0] : 'A'}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-slate-950">{blog.authorName}</p>
                    <p className="text-xs text-slate-500">WRITE SOMETHING Contributor</p>
                  </div>
                </div>

                {isOwner && isPublished && !blog.hasPendingRevision && (
                  <Link
                    href={`/blog/create?edit=${blog.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Propose Revision</span>
                  </Link>
                )}
              </div>
            </header>

            {coverUrl && (
              <div className="rounded-3xl overflow-hidden border border-violet-100 shadow-lg bg-violet-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverUrl}
                  alt={blog.title}
                  className="w-full max-h-[460px] object-cover"
                />
              </div>
            )}

            <div className="glass-card rounded-3xl p-6 sm:p-10">
              <BlogMarkdownRenderer content={blog.content} fontSize={fontSize} />
            </div>

            {/* Tags */}
            {blog.tags && blog.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-xs font-bold text-slate-500 inline-flex items-center gap-1 mr-1">
                  <Tag className="w-3.5 h-3.5 text-[#7C3AED]" /> Tags:
                </span>
                {blog.tags.map((t) => (
                  <span
                    key={t}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-[#6D28D9] border border-violet-200"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            {/* Like & Bookmark Callout */}
            {isPublished && (
              <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-950">
                      Found this briefing helpful?
                    </p>
                    <p className="text-xs text-slate-500">
                      {likesCount} likes · {engagement?.bookmarksCount ?? 0} bookmarks
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={likeBusy}
                    onClick={handleToggleLike}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer ${
                      liked
                        ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                        : 'bg-white border border-slate-200 text-slate-800 hover:border-rose-400'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-white' : ''}`} />
                    <span>{liked ? 'Liked' : 'Like Article'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={bookmarkBusy}
                    onClick={handleToggleBookmark}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold cursor-pointer"
                  >
                    <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-[#7C3AED]' : ''}`} />
                    <span>{bookmarked ? 'Saved' : 'Save'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Comments Discussion Section */}
            {isPublished && (
              <section className="space-y-5 pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-extrabold text-slate-950 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-[#7C3AED]" />
                    <span>Community Discussion ({commentsCount})</span>
                  </h2>
                </div>

                <form onSubmit={handlePostComment} className="glass-card rounded-3xl p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Commenting as:{' '}
                      <strong className="text-[#7C3AED]">
                        {user?.fullName || user?.email || 'Guest'}
                      </strong>
                    </span>
                    {!user && (
                      <Link href="/login" className="font-bold text-[#7C3AED] hover:underline">
                        Sign in to participate
                      </Link>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    required
                    disabled={!user || postingComment}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={
                      user
                        ? 'Share technical feedback, questions, or takeaways...'
                        : 'Sign in to post a comment on this briefing.'
                    }
                    className="w-full p-3.5 rounded-2xl glass-input bg-white text-xs sm:text-sm text-slate-900 focus:outline-none disabled:opacity-60"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!user || !newComment.trim() || postingComment}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {postingComment ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Post Comment</span>
                    </button>
                  </div>
                </form>

                {comments.length === 0 ? (
                  <div className="glass-card rounded-3xl py-10 text-center text-xs text-slate-500">
                    No comments yet. Start the technical conversation above!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {comments.map((c) => {
                      const canDelete = isAdmin || (user && user.id === c.authorId);
                      return (
                        <div key={c.id} className="glass-card rounded-2xl p-5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-7 h-7 rounded-full bg-violet-100 text-[#7C3AED] font-bold text-xs inline-flex items-center justify-center uppercase">
                                {c.authorName ? c.authorName[0] : 'U'}
                              </span>
                              <span className="text-xs font-bold text-slate-900">
                                {c.authorName}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                                {c.authorRole}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-slate-400">
                                {new Date(c.createdAt).toLocaleDateString()}
                              </span>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(c.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                  title="Delete comment"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pl-9">
                            {c.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </article>

          {/* Table of Contents Sidebar */}
          {!focusMode && headings.length > 0 && (
            <aside className="lg:col-span-4 lg:sticky lg:top-36 space-y-4">
              <div className="glass-card rounded-3xl p-6 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7C3AED] flex items-center gap-1.5">
                  <List className="w-4 h-4" />
                  <span>On This Page</span>
                </h3>
                <nav className="space-y-1.5 text-xs">
                  {headings.map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className={`block py-1 text-slate-600 hover:text-[#7C3AED] transition-colors truncate ${
                        h.level === 3 ? 'pl-4 text-[11px]' : 'font-semibold'
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Admin Liker Audit Modal */}
      {isAdmin && isAdminAuditOpen && (
        <div
          onClick={() => setIsAdminAuditOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-6 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-950">Admin Liker Audit</h3>
                <p className="text-[11px] text-slate-500">Users who liked this briefing</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAdminAuditOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {likersLoading ? (
              <div className="py-10 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED]" />
              </div>
            ) : likers.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No likes recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {likers.map((l) => (
                  <div
                    key={l.userId}
                    className="p-3 rounded-2xl bg-[#FAF8FF] border border-violet-100 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{l.fullName}</p>
                      <p className="text-[11px] text-slate-500">{l.email}</p>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded-full bg-white border border-violet-200 text-[#7C3AED] text-[10px] font-bold">
                        {l.role}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(l.likedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
              <span>Visible strictly to administrators.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ArticleReaderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8FF]/60 flex items-center justify-center text-slate-500 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED] mr-2" />
          Retrieving article...
        </div>
      }
    >
      <ArticleReaderContent />
    </Suspense>
  );
}
