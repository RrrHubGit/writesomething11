'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  BlogCategoryResponse,
  BlogImageResponse,
  BlogImageStorageSummaryResponse,
  BlogModerationAuditResponse,
  BlogResponse,
  BlogRevisionResponse,
  BlogStatus,
  BlogTagResponse,
} from '@/types/blog';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Edit3,
  Eye,
  FileText,
  GitBranch,
  Heart,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquare,
  PenTool,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

type HubTab = 'EXPLORE' | 'BOOKMARKS' | 'MINE' | 'MEDIA';

function Floating3DCard({
  blog,
  onBookmarkToggle,
  isAuthenticated,
}: {
  blog: BlogResponse;
  onBookmarkToggle?: (blogId: number) => void;
  isAuthenticated: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotX = ((y - rect.height / 2) / (rect.height / 2)) * -10;
    const rotY = ((x - rect.width / 2) / (rect.width / 2)) * 10;
    setCoords({ x: rotY, y: rotX });
  };

  const coverUrl = api.resolveAssetUrl(blog.coverImageUrl);
  const articleHref = blog.slug ? `/blog/${encodeURIComponent(blog.slug)}` : `/blog/${blog.id}`;

  return (
    <div style={{ perspective: 1200 }} className="h-full">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setCoords({ x: 0, y: 0 });
        }}
        style={{
          transform: isHovered
            ? `rotateX(${coords.y}deg) rotateY(${coords.x}deg) scale3d(1.02, 1.02, 1.02)`
            : 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
          transformStyle: 'preserve-3d',
          transition: isHovered
            ? 'transform 0.12s ease-out'
            : 'transform 0.55s cubic-bezier(0.23, 1, 0.32, 1)',
        }}
        className="group relative flex flex-col justify-between h-full rounded-3xl bg-white border border-violet-200/80 hover:border-[#7C3AED] transition-colors shadow-lg shadow-violet-950/5 hover:shadow-2xl hover:shadow-violet-600/15 overflow-hidden"
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#7C3AED] via-indigo-500 to-violet-400" />

        {coverUrl && (
          <Link href={articleHref} className="block relative h-44 w-full overflow-hidden bg-violet-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverUrl}
              alt={blog.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </Link>
        )}

        <div className="p-6 flex flex-col flex-1 justify-between space-y-4">
          <div style={{ transform: 'translateZ(20px)' }} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-50 text-[#7C3AED] border border-violet-200 truncate max-w-[170px]">
                {blog.categoryName || 'General Insight'}
              </span>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold">
                <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>{blog.readTimeMinutes || 1} min read</span>
              </div>
            </div>

            <Link href={articleHref} className="block">
              <h3 className="text-lg font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2 leading-snug">
                {blog.title}
              </h3>
            </Link>

            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
              {blog.excerpt || blog.content.slice(0, 150)}
            </p>

            {blog.tags && blog.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {blog.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div
            style={{ transform: 'translateZ(28px)' }}
            className="pt-4 border-t border-slate-100 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white font-bold text-xs inline-flex items-center justify-center uppercase">
                  {blog.authorName ? blog.authorName[0] : 'A'}
                </span>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 block truncate max-w-[125px]">
                    {blog.authorName}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {blog.publishedAt
                      ? new Date(blog.publishedAt).toLocaleDateString()
                      : new Date(blog.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1" title="Views">
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  {blog.viewsCount}
                </span>
                <span className="inline-flex items-center gap-1 text-rose-600" title="Likes">
                  <Heart className="w-3.5 h-3.5 fill-rose-500/20" />
                  {blog.likesCount}
                </span>
                <span className="inline-flex items-center gap-1 text-[#7C3AED]" title="Comments">
                  <MessageSquare className="w-3.5 h-3.5" />
                  {blog.commentsCount}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={articleHref}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full font-bold text-xs bg-slate-950 group-hover:bg-[#7C3AED] text-white transition-all shadow-sm"
              >
                <span>Read Article</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>

              {isAuthenticated && onBookmarkToggle && (
                <button
                  type="button"
                  onClick={() => onBookmarkToggle(blog.id)}
                  title="Save to Bookmarks"
                  className="p-2.5 rounded-full bg-violet-50 hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white border border-violet-200 transition-colors cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BlogHubPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<HubTab>('EXPLORE');

  // Public Feed & Filters
  const [blogs, setBlogs] = useState<BlogResponse[]>([]);
  const [categories, setCategories] = useState<BlogCategoryResponse[]>([]);
  const [tags, setTags] = useState<BlogTagResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedTagId, setSelectedTagId] = useState<number | null>(null);

  // Saved Bookmarks & My Submissions
  const [bookmarks, setBookmarks] = useState<BlogResponse[]>([]);
  const [myBlogs, setMyBlogs] = useState<BlogResponse[]>([]);
  const [myBlogsStatusFilter, setMyBlogsStatusFilter] = useState<'ALL' | BlogStatus>('ALL');

  // Personal Image Library & Storage Summary
  const [myImages, setMyImages] = useState<BlogImageResponse[]>([]);
  const [storageSummary, setStorageSummary] = useState<BlogImageStorageSummaryResponse | null>(
    null
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [copiedImageId, setCopiedImageId] = useState<number | null>(null);

  // Inspection Modals (Revisions & Audit)
  const [inspectorBlog, setInspectorBlog] = useState<BlogResponse | null>(null);
  const [inspectorRevisions, setInspectorRevisions] = useState<BlogRevisionResponse[]>([]);
  const [inspectorAudits, setInspectorAudits] = useState<BlogModerationAuditResponse[]>([]);
  const [inspectorLoading, setInspectorLoading] = useState(false);

  // Action feedback & busy state
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  // Load Categories & Tags once
  useEffect(() => {
    let active = true;
    Promise.all([
      api.getBlogCategories().catch(() => [] as BlogCategoryResponse[]),
      api.getBlogTags().catch(() => [] as BlogTagResponse[]),
    ]).then(([catRes, tagRes]) => {
      if (!active) return;
      setCategories(catRes || []);
      setTags(tagRes || []);
    });
    return () => {
      active = false;
    };
  }, []);

  const fetchExploreBlogs = useCallback(
    async (q: string, catId: number | null, tId: number | null, pageIdx: number) => {
      setLoading(true);
      setError(null);
      try {
        let res;
        if (q.trim()) {
          res = await api.searchPublishedBlogs(q.trim(), pageIdx, 9);
        } else if (catId !== null) {
          res = await api.getPublishedBlogsByCategory(catId, pageIdx, 9);
        } else if (tId !== null) {
          res = await api.getPublishedBlogsByTag(tId, pageIdx, 9);
        } else {
          res = await api.getPublishedBlogsPaginated(pageIdx, 9);
        }
        setBlogs(res.content || []);
        setTotalPages(Math.max(1, res.totalPages || 1));
        setTotalElements(res.totalElements || 0);
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Unable to load published articles from server.'));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Fetch public catalog whenever Explore tab / filters change
  useEffect(() => {
    if (activeTab !== 'EXPLORE') return;
    const timer = setTimeout(() => {
      fetchExploreBlogs(searchQuery, selectedCategoryId, selectedTagId, page);
    }, 200);
    return () => clearTimeout(timer);
  }, [activeTab, searchQuery, selectedCategoryId, selectedTagId, page, fetchExploreBlogs]);

  const loadPersonalTabs = useCallback(
    async (tab: HubTab) => {
      if (!user) return;
      setLoading(true);
      setError(null);
      try {
        if (tab === 'BOOKMARKS') {
          const list = await api.getMyBookmarkedBlogs();
          setBookmarks(list || []);
        } else if (tab === 'MINE') {
          const res = await api.getMyBlogs(0, 50);
          setMyBlogs(res.content || []);
        } else if (tab === 'MEDIA') {
          const [imgPage, summaryRes] = await Promise.all([
            api.getMyBlogImages(0, 50),
            api.getBlogImageStorageSummary(),
          ]);
          setMyImages(imgPage.content || []);
          setStorageSummary(summaryRes);
        }
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load workspace data.'));
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  const handleSelectTab = (tab: HubTab) => {
    setActiveTab(tab);
    if (tab !== 'EXPLORE') {
      void loadPersonalTabs(tab);
    }
  };

  const handleBookmarkToggle = async (blogId: number) => {
    setError(null);
    setFeedback(null);
    try {
      const sum = await api.toggleBlogBookmark(blogId);
      setFeedback(
        sum.bookmarkedByCurrentUser
          ? 'Saved article to your Reading Bookmarks.'
          : 'Removed article from your Reading Bookmarks.'
      );
      if (activeTab === 'BOOKMARKS') {
        const list = await api.getMyBookmarkedBlogs();
        setBookmarks(list || []);
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Sign in to bookmark articles.'));
    }
  };

  const handleSubmitDraft = async (blog: BlogResponse) => {
    setBusyId(blog.id);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.submitBlog(blog.id);
      setMyBlogs((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setFeedback(`Submitted "${blog.title}" for Administrator review.`);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to submit article for review.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBlog = async (blog: BlogResponse) => {
    setBusyId(blog.id);
    setError(null);
    setFeedback(null);
    try {
      await api.deleteBlog(blog.id);
      setMyBlogs((prev) => prev.filter((b) => b.id !== blog.id));
      setFeedback(`Deleted "${blog.title}".`);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to delete this blog.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await api.uploadBlogImage(file);
      setFeedback(`Uploaded ${res.filename} (${Math.round(res.fileSize / 1024)} KB).`);
      await loadPersonalTabs('MEDIA');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to upload image. Only JPG, PNG, WEBP under 5 MB.'));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleDeleteImage = async (img: BlogImageResponse) => {
    setBusyId(img.id);
    setError(null);
    setFeedback(null);
    try {
      await api.deleteBlogImage(img.id);
      setFeedback(`Deleted image ${img.filename}.`);
      await loadPersonalTabs('MEDIA');
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, 'Cannot delete an image referenced by a blog or pending revision.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const openInspector = async (blog: BlogResponse) => {
    setInspectorBlog(blog);
    setInspectorLoading(true);
    try {
      const [revPage, auditPage] = await Promise.all([
        api.getBlogRevisions(blog.id, 0, 20).catch(() => null),
        api.getMyBlogAuditHistory(blog.id, 0, 20).catch(() => null),
      ]);
      setInspectorRevisions(revPage?.content || []);
      setInspectorAudits(auditPage?.content || []);
    } finally {
      setInspectorLoading(false);
    }
  };

  const spotlightBlog =
    activeTab === 'EXPLORE' &&
    page === 0 &&
    !searchQuery.trim() &&
    selectedCategoryId === null &&
    selectedTagId === null
      ? blogs[0]
      : null;

  const filteredMyBlogs = myBlogs.filter(
    (b) => myBlogsStatusFilter === 'ALL' || b.status === myBlogsStatusFilter
  );

  const getStatusBadge = (status: BlogStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PENDING_APPROVAL':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'REJECTED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'DRAFT':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 flex flex-col">
      {/* Light Royal-Violet Hero */}
      <section className="relative overflow-hidden border-b border-violet-100 bg-gradient-to-b from-[#FAF8FF] to-white py-14 sm:py-16">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[680px] h-[260px] bg-violet-400/15 blur-[120px] rounded-full" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              WRITE SOMETHING Community Editorial &amp; Knowledge Hub
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-semibold">
              {totalElements} Published Briefs · {categories.length} Categories · {tags.length} Tags
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-950 tracking-tight leading-tight">
            Insights, Research &amp;{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#9333EA]">
              Technical Essays
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed">
            Explore peer-reviewed methodologies, submit original articles with versioned revisions,
            upload media covers, bookmark favorites, and collaborate via discussions.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {user ? (
              <Link
                href="/blog/create"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-lg shadow-violet-600/25 transition-all"
              >
                <PenTool className="w-4 h-4" />
                <span>Write &amp; Publish Article</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-lg shadow-violet-600/25"
              >
                <PenTool className="w-4 h-4" />
                <span>Sign In to Author Blogs</span>
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin/blogs"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors shadow-sm"
              >
                <ShieldCheck className="w-4 h-4 text-violet-300" />
                <span>Admin Moderation &amp; Taxonomy</span>
              </Link>
            )}
          </div>

          {/* Hub Navigation Tabs */}
          {user && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {(
                [
                  { key: 'EXPLORE', label: 'Explore Feed', icon: Compass },
                  { key: 'BOOKMARKS', label: 'Saved Bookmarks', icon: Bookmark },
                  { key: 'MINE', label: 'My Submissions & Drafts', icon: Layers },
                  { key: 'MEDIA', label: 'My Image Library', icon: ImageIcon },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleSelectTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      activeTab === tab.key
                        ? 'bg-[#7C3AED] text-white shadow-md shadow-violet-600/20'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-[#7C3AED] hover:text-[#7C3AED]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Search & Taxonomy Filters (Explore Tab) */}
          {activeTab === 'EXPLORE' && (
            <div className="space-y-4 pt-2">
              <div className="max-w-xl mx-auto relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSelectedCategoryId(null);
                    setSelectedTagId(null);
                    setPage(0);
                  }}
                  placeholder="Search published articles by title, excerpt, content, or tag..."
                  className="w-full pl-11 pr-10 py-3 text-xs sm:text-sm rounded-full glass-input bg-white focus:outline-none text-slate-900 shadow-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Category Filter Strip */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(null);
                    setSelectedTagId(null);
                    setPage(0);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedCategoryId === null && selectedTagId === null
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setSelectedTagId(null);
                      setSearchQuery('');
                      setPage(0);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#7C3AED] text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300 hover:text-[#7C3AED]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Tag Chips */}
              {tags.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-400 inline-flex items-center gap-1 mr-1">
                    <Tag className="w-3 h-3 text-[#7C3AED]" /> Tags:
                  </span>
                  {tags.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedTagId(selectedTagId === t.id ? null : t.id);
                        setSelectedCategoryId(null);
                        setSearchQuery('');
                        setPage(0);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selectedTagId === t.id
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-violet-50/70 text-[#6D28D9] border-violet-200 hover:border-[#7C3AED]'
                      }`}
                    >
                      #{t.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-8">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="glass-card rounded-3xl py-24 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
            <span className="text-xs font-semibold">Synchronizing blog workspace...</span>
          </div>
        ) : activeTab === 'EXPLORE' ? (
          <>
            {/* Featured Spotlight Card */}
            {spotlightBlog && (
              <section className="rounded-[2rem] bg-white border border-violet-200/90 shadow-xl shadow-violet-950/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                {api.resolveAssetUrl(spotlightBlog.coverImageUrl) && (
                  <div className="lg:col-span-5 relative min-h-[240px] bg-violet-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={api.resolveAssetUrl(spotlightBlog.coverImageUrl) || ''}
                      alt={spotlightBlog.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div
                  className={`${
                    api.resolveAssetUrl(spotlightBlog.coverImageUrl)
                      ? 'lg:col-span-7'
                      : 'lg:col-span-12'
                  } p-7 sm:p-10 flex flex-col justify-between space-y-5`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#7C3AED] text-white">
                        Featured Essay
                      </span>
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-violet-50 text-[#7C3AED] border border-violet-200">
                        {spotlightBlog.categoryName || 'Architecture'}
                      </span>
                      <span className="text-xs text-slate-500 font-semibold">
                        {spotlightBlog.readTimeMinutes} min read
                      </span>
                    </div>

                    <Link
                      href={`/blog/${encodeURIComponent(spotlightBlog.slug || String(spotlightBlog.id))}`}
                      className="block"
                    >
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 hover:text-[#7C3AED] transition-colors leading-tight">
                        {spotlightBlog.title}
                      </h2>
                    </Link>

                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {spotlightBlog.excerpt || spotlightBlog.content.slice(0, 220)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="font-bold text-slate-900">
                        By {spotlightBlog.authorName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-slate-400" /> {spotlightBlog.viewsCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-rose-600">
                        <Heart className="w-3.5 h-3.5 fill-rose-500/20" /> {spotlightBlog.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#7C3AED]">
                        <MessageSquare className="w-3.5 h-3.5" /> {spotlightBlog.commentsCount}
                      </span>
                    </div>

                    <Link
                      href={`/blog/${encodeURIComponent(spotlightBlog.slug || String(spotlightBlog.id))}`}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
                    >
                      <span>Read Full Briefing</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {/* Published Grid */}
            {blogs.length === 0 ? (
              <div className="glass-card rounded-3xl py-20 px-6 text-center max-w-lg mx-auto space-y-4">
                <BookOpen className="w-12 h-12 text-violet-300 mx-auto" />
                <h3 className="text-lg font-extrabold text-slate-950">No Published Articles Found</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Try clearing active category/tag filters, or draft the first peer-reviewed article
                  in our Authoring Studio!
                </p>
                {user && (
                  <Link
                    href="/blog/create"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>Write First Article</span>
                  </Link>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {blogs.map((blog) => (
                    <Floating3DCard
                      key={blog.id}
                      blog={blog}
                      isAuthenticated={Boolean(user)}
                      onBookmarkToggle={handleBookmarkToggle}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-6 border-t border-slate-200/80">
                    <span className="text-xs text-slate-500 font-medium">
                      Page <strong className="text-slate-900">{page + 1}</strong> of{' '}
                      <strong className="text-slate-900">{totalPages}</strong> ({totalElements}{' '}
                      articles)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={page === 0}
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#7C3AED] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={page + 1 >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#7C3AED] disabled:opacity-40 cursor-pointer"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        ) : activeTab === 'BOOKMARKS' ? (
          /* ================= BOOKMARKS TAB ================= */
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-950">
                Saved Reading List ({bookmarks.length})
              </h2>
              <button
                type="button"
                onClick={() => loadPersonalTabs('BOOKMARKS')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {bookmarks.length === 0 ? (
              <div className="glass-card rounded-3xl py-16 text-center space-y-2">
                <Bookmark className="w-10 h-10 text-violet-300 mx-auto" />
                <h3 className="text-base font-extrabold text-slate-950">No Saved Bookmarks Yet</h3>
                <p className="text-xs text-slate-500">
                  Bookmark any published article to keep quick reference briefs here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {bookmarks.map((b) => (
                  <Floating3DCard
                    key={b.id}
                    blog={b}
                    isAuthenticated
                    onBookmarkToggle={handleBookmarkToggle}
                  />
                ))}
              </div>
            )}
          </section>
        ) : activeTab === 'MINE' ? (
          /* ================= MY BLOGS, DRAFTS & REVISIONS TAB ================= */
          <section className="space-y-5">
            <div className="glass-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {(['ALL', 'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setMyBlogsStatusFilter(st)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        myBlogsStatusFilter === st
                          ? 'bg-[#7C3AED] text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <Link
                href="/blog/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-bold self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Draft</span>
              </Link>
            </div>

            {filteredMyBlogs.length === 0 ? (
              <div className="glass-card rounded-3xl py-16 text-center space-y-3">
                <FileText className="w-10 h-10 text-violet-300 mx-auto" />
                <h3 className="text-base font-extrabold text-slate-950">No Submissions Found</h3>
                <p className="text-xs text-slate-500">
                  Create a draft and submit it for editorial approval to publish on WRITE SOMETHING.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMyBlogs.map((b) => {
                  const rowBusy = busyId === b.id;
                  const canSubmit = b.status === 'DRAFT' || b.status === 'REJECTED';
                  const canEdit = b.status !== 'PENDING_APPROVAL' && !b.hasPendingRevision;
                  const canDelete = isAdmin || b.status === 'DRAFT' || b.status === 'REJECTED';

                  return (
                    <div
                      key={b.id}
                      className="glass-card rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getStatusBadge(
                              b.status
                            )}`}
                          >
                            {b.status}
                          </span>
                          {b.hasPendingRevision && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Revision Pending Review
                            </span>
                          )}
                          {b.categoryName && (
                            <span className="text-[11px] font-bold text-[#7C3AED]">
                              {b.categoryName}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-slate-400">#{b.id}</span>
                        </div>

                        <Link
                          href={`/blog/${b.id}`}
                          className="text-lg font-extrabold text-slate-950 hover:text-[#7C3AED] block"
                        >
                          {b.title}
                        </Link>

                        {b.excerpt && <p className="text-xs text-slate-600 line-clamp-2">{b.excerpt}</p>}

                        {b.status === 'REJECTED' && b.rejectionReason && (
                          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <span>
                              <strong>Rejection Feedback:</strong> {b.rejectionReason}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                          href={`/blog/${b.id}`}
                          className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                        >
                          Preview
                        </Link>

                        <button
                          type="button"
                          onClick={() => openInspector(b)}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>Revisions &amp; Audit</span>
                        </button>

                        {canEdit && (
                          <Link
                            href={`/blog/create?edit=${b.id}`}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-800 text-xs font-bold"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{b.status === 'APPROVED' ? 'Propose Revision' : 'Edit'}</span>
                          </Link>
                        )}

                        {canSubmit && (
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={() => handleSubmitDraft(b)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                          >
                            {rowBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>Submit for Review</span>
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={() => handleDeleteBlog(b)}
                            title="Delete Draft"
                            className="p-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* ================= MY BLOG IMAGE LIBRARY TAB ================= */
          <section className="space-y-6">
            <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-950">Personal Blog Media Vault</h2>
                <p className="text-xs text-slate-500">
                  {storageSummary
                    ? `${storageSummary.totalImages} / ${storageSummary.maximumImages} images used · ${(
                        storageSummary.totalStorageBytes /
                        (1024 * 1024)
                      ).toFixed(2)} MB total (Max 5 MB per JPG, PNG, WEBP)`
                    : 'Upload reusable cover images and illustrations for your articles.'}
                </p>
              </div>

              <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold cursor-pointer shadow-md shadow-violet-600/20">
                {uploadingImage ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadImage}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
            </div>

            {myImages.length === 0 ? (
              <div className="glass-card rounded-3xl py-16 text-center space-y-2">
                <ImageIcon className="w-10 h-10 text-violet-300 mx-auto" />
                <p className="text-sm font-extrabold text-slate-950">No Uploaded Images Yet</p>
                <p className="text-xs text-slate-500">
                  Upload JPG, PNG, or WEBP visuals here or inside the Authoring Studio.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {myImages.map((img) => {
                  const fullSrc = api.resolveAssetUrl(img.imageUrl) || img.imageUrl;
                  return (
                    <div
                      key={img.id}
                      className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between"
                    >
                      <div className="h-40 bg-violet-50 relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={fullSrc}
                          alt={img.filename}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <p className="text-[11px] font-mono text-slate-700 truncate">
                            {img.filename}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {Math.round(img.fileSize / 1024)} KB ·{' '}
                            {new Date(img.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(img.imageUrl);
                              setCopiedImageId(img.id);
                              setTimeout(() => setCopiedImageId(null), 1500);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedImageId === img.id ? 'Copied!' : 'Copy Path'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === img.id}
                            onClick={() => handleDeleteImage(img)}
                            className="p-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Revisions & Moderation Audit Modal */}
      {inspectorBlog && (
        <div
          onClick={() => setInspectorBlog(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 max-w-2xl w-full p-7 space-y-5 shadow-2xl my-auto max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Version Revisions &amp; Audit History
                </span>
                <h3 className="text-lg font-extrabold text-slate-950 mt-0.5">
                  {inspectorBlog.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectorBlog(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inspectorLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                <span>Loading revision and audit trails...</span>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-[#7C3AED]" />
                    <span>Submitted Revisions ({inspectorRevisions.length})</span>
                  </h4>
                  {inspectorRevisions.length === 0 ? (
                    <p className="text-xs text-slate-500">No post-publish revisions created yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {inspectorRevisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              Revision #{rev.id}: {rev.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(
                                rev.status
                              )}`}
                            >
                              {rev.status}
                            </span>
                          </div>
                          {rev.rejectionReason && (
                            <p className="text-rose-700">Reason: {rev.rejectionReason}</p>
                          )}
                          <p className="text-[11px] text-slate-500">
                            Created {new Date(rev.createdAt).toLocaleString()}
                            {rev.reviewedByName ? ` · Reviewed by ${rev.reviewedByName}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#7C3AED]" />
                    <span>Moderation Audit Log ({inspectorAudits.length})</span>
                  </h4>
                  {inspectorAudits.length === 0 ? (
                    <p className="text-xs text-slate-500">No moderation decisions logged yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {inspectorAudits.map((aud) => (
                        <div
                          key={aud.id}
                          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-3"
                        >
                          <div>
                            <span
                              className={`font-bold ${
                                aud.action === 'APPROVED' ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {aud.action}
                            </span>{' '}
                            by <strong>{aud.adminName}</strong>
                            {aud.revisionId ? ` (Revision #${aud.revisionId})` : ''}
                            {aud.reason && <p className="text-slate-600 mt-0.5">{aud.reason}</p>}
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {new Date(aud.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
