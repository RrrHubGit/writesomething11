'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import BlogMarkdownRenderer from '@/components/BlogMarkdownRenderer';
import { api } from '@/lib/api';
import {
  ARTICLE_AUDIENCES,
  ARTICLE_TOPICS,
  ArticleAdminStatsResponse,
  ArticleAudience,
  ArticleRequest,
  ArticleResponse,
  ArticleStatus,
  ArticleTopic,
  AUDIENCE_META,
  TOPIC_META,
} from '@/types/article';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Bold,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck2,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  List,
  Loader2,
  Newspaper,
  Plus,
  PlusCircle,
  Quote,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

type StatusFilter = 'ALL' | ArticleStatus;

const STARTER_TEMPLATE = `## Why This Shift Matters Now

Modern learners, teachers, and parents face an accelerating gap between traditional rote memorization and practical examination & workplace fluency.

## Key Signals Shaping This Trend

- **Written Clarity Under Timed Pressure:** Examiners reward structured arguments paired with readable penmanship endurance.
- **Metacognitive Self-Checks:** Short feedback loops help students identify weak areas before final assessments.
- **Guided Home & Classroom Alignment:** Consistent 20-minute daily routines outperform weekend cramming.

> "Durable learning comes from pairing foundational motor and analytical habits with modern feedback tools."

## How WRITE SOMETHING Turns This Into Action

1. Practice deliberate handwriting & speed drills in **Handwriting Studio**.
2. Reinforce core concepts through structured lessons and timed assessments.
3. Track consistent growth from student & educator dashboards.`;

const CTA_PRESETS = [
  { label: 'Explore Courses', href: '/courses' },
  { label: 'Try Handwriting Studio', href: '/handwriting' },
  { label: 'Take Timed Quizzes', href: '/quizzes' },
  { label: 'Join Free Today', href: '/register' },
  { label: 'About WRITE SOMETHING', href: '/about' },
];

function AdminArticlesContent() {
  const searchParams = useSearchParams();
  const initialEditId = searchParams.get('edit');

  const [articles, setArticles] = useState<ArticleResponse[]>([]);
  const [stats, setStats] = useState<ArticleAdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [audienceFilter, setAudienceFilter] = useState<ArticleAudience | 'ALL_FILTER'>('ALL_FILTER');
  const [topicFilter, setTopicFilter] = useState<ArticleTopic | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<ArticleResponse | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<ArticleAudience>('STUDENTS');
  const [topic, setTopic] = useState<ArticleTopic>('EDUCATION_TRENDS');
  const [tagsInput, setTagsInput] = useState('');
  const [takeaways, setTakeaways] = useState<string[]>([]);
  const [takeawayDraft, setTakeawayDraft] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaHref, setCtaHref] = useState('');
  const [sourceReference, setSourceReference] = useState('WRITE SOMETHING Academic Research Desk');
  const [featured, setFeatured] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(true);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Quick row actions / delete modal
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArticleResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadData = useCallback(async () => {
    const [listRes, statsRes] = await Promise.all([
      api.getAdminArticles({ page: 0, size: 100 }),
      api.getAdminArticleStats(),
    ]);
    setArticles(listRes.content || []);
    setStats(statsRes);
    return listRes.content || [];
  }, []);

  const populateEditor = useCallback((item: ArticleResponse | null) => {
    setFormError(null);
    if (!item) {
      setEditingArticle(null);
      setTitle('');
      setSubtitle('');
      setExcerpt('');
      setContent('');
      setAudience('STUDENTS');
      setTopic('EDUCATION_TRENDS');
      setTagsInput('');
      setTakeaways([]);
      setTakeawayDraft('');
      setCoverImageUrl('');
      setCtaLabel('');
      setCtaHref('');
      setSourceReference('WRITE SOMETHING Academic Research Desk');
      setFeatured(false);
    } else {
      setEditingArticle(item);
      setTitle(item.title);
      setSubtitle(item.subtitle || '');
      setExcerpt(item.excerpt || '');
      setContent(item.content || '');
      setAudience(item.audience);
      setTopic(item.topic);
      setTagsInput((item.tags || []).join(', '));
      setTakeaways(item.keyTakeaways || []);
      setTakeawayDraft('');
      setCoverImageUrl(item.coverImageUrl || '');
      setCtaLabel(item.ctaLabel || '');
      setCtaHref(item.ctaHref || '');
      setSourceReference(item.sourceReference || 'WRITE SOMETHING Academic Research Desk');
      setFeatured(item.featured);
    }
    setEditorOpen(true);
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [listRes, statsRes] = await Promise.all([
          api.getAdminArticles({ page: 0, size: 100 }),
          api.getAdminArticleStats(),
        ]);
        if (!active) return;
        const loaded = listRes.content || [];
        setArticles(loaded);
        setStats(statsRes);
        setError(null);

        if (initialEditId && /^\d+$/.test(initialEditId)) {
          const match = loaded.find((a) => a.id === Number(initialEditId));
          if (match) {
            populateEditor(match);
          }
        }
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load admin editorial articles.');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [initialEditId, populateEditor]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to refresh articles.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddTakeaway = () => {
    const clean = takeawayDraft.trim();
    if (!clean) return;
    if (takeaways.length >= 8) {
      setFormError('Up to 8 key takeaways are supported per article.');
      return;
    }
    setTakeaways((prev) => [...prev, clean]);
    setTakeawayDraft('');
  };

  const insertMarkdownSnippet = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}\n${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    }, 0);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setFormError(null);
    try {
      const uploaded = await api.uploadArticleCoverImage(file);
      setCoverImageUrl(uploaded.imageUrl);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Cover image upload failed.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSaveArticle = async (targetStatus: ArticleStatus) => {
    setFormError(null);
    if (!title.trim()) {
      setFormError('Article title is required.');
      return;
    }
    if (!content.trim()) {
      setFormError('Article body content is required.');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    const payload: ArticleRequest = {
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      excerpt: excerpt.trim() || undefined,
      content: content.trim(),
      keyTakeaways: takeaways,
      coverImageUrl: coverImageUrl.trim() || undefined,
      audience,
      topic,
      tags: parsedTags,
      ctaLabel: ctaLabel.trim() || undefined,
      ctaHref: ctaHref.trim() || undefined,
      sourceReference: sourceReference.trim() || undefined,
      featured,
      status: targetStatus,
    };

    setSaving(true);
    try {
      const saved = editingArticle
        ? await api.updateArticleAdmin(editingArticle.id, payload)
        : await api.createArticleAdmin(payload);

      await loadData();
      setEditorOpen(false);
      setFeedback(
        targetStatus === 'PUBLISHED'
          ? `"${saved.title}" is now published live on /articles.`
          : targetStatus === 'ARCHIVED'
            ? `"${saved.title}" moved to archive.`
            : `"${saved.title}" saved as draft.`
      );
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (item: ArticleResponse, nextStatus: ArticleStatus) => {
    setBusyId(item.id);
    setError(null);
    try {
      await api.updateArticleStatusAdmin(item.id, nextStatus);
      await loadData();
      setFeedback(`Updated "${item.title}" to ${nextStatus}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (item: ArticleResponse) => {
    setBusyId(item.id);
    setError(null);
    try {
      await api.updateArticleFeaturedAdmin(item.id, !item.featured);
      await loadData();
      setFeedback(
        !item.featured
          ? `"${item.title}" promoted to Featured Spotlight.`
          : `"${item.title}" removed from Featured Spotlight.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to toggle featured flag.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteArticleAdmin(deleteTarget.id);
      await loadData();
      setFeedback(`Deleted article "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete article.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (audienceFilter !== 'ALL_FILTER' && item.audience !== audienceFilter) return false;
      if (topicFilter !== 'ALL' && item.topic !== topicFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        (item.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [articles, statusFilter, audienceFilter, topicFilter, searchQuery]);

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#7C3AED] mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Admin Dashboard</span>
              </Link>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
                  Editorial Articles Studio
                </h1>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[10px] font-extrabold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" /> Admin-Only Authoring
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Publish curated briefings on education and skills trends tailored for students, teachers, parents, and institutions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/articles"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Public Page</span>
              </Link>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 text-xs font-bold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => populateEditor(null)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-lg shadow-violet-600/20 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create New Article</span>
              </button>
            </div>
          </div>

          {/* Alerts */}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              <button type="button" onClick={() => setError(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {feedback && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-3 font-semibold">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                {feedback}
              </span>
              <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Briefs', value: stats?.totalArticles ?? articles.length, accent: 'text-slate-950' },
              { label: 'Published Live', value: stats?.publishedArticles ?? 0, accent: 'text-emerald-700' },
              { label: 'Drafts', value: stats?.draftArticles ?? 0, accent: 'text-amber-700' },
              { label: 'Featured', value: stats?.featuredArticles ?? 0, accent: 'text-[#7C3AED]' },
              { label: 'Total Reads', value: stats?.totalViews ?? 0, accent: 'text-indigo-700' },
              { label: 'Helpful Votes', value: stats?.totalHelpful ?? 0, accent: 'text-emerald-700' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1"
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </div>
                <div className={`text-2xl font-extrabold font-mono ${kpi.accent}`}>
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          {/* Filter Toolbar */}
          <div className="rounded-3xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      statusFilter === st
                        ? 'bg-slate-950 text-white border-slate-950'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#7C3AED]'
                    }`}
                  >
                    {st === 'ALL' ? 'All Statuses' : st}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter title or tags..."
                    className="pl-9 pr-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>

                <select
                  value={audienceFilter}
                  onChange={(e) =>
                    setAudienceFilter(e.target.value as ArticleAudience | 'ALL_FILTER')
                  }
                  aria-label="Filter by audience"
                  className="px-3 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value="ALL_FILTER">All Audiences</option>
                  {ARTICLE_AUDIENCES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>

                <select
                  value={topicFilter}
                  onChange={(e) => setTopicFilter(e.target.value as ArticleTopic | 'ALL')}
                  aria-label="Filter by topic"
                  className="px-3 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value="ALL">All Topics</option>
                  {ARTICLE_TOPICS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Articles Table */}
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
                <span className="text-xs font-semibold">Loading editorial registry...</span>
              </div>
            ) : filteredArticles.length === 0 ? (
              <div className="p-14 text-center space-y-3">
                <Newspaper className="w-10 h-10 text-violet-300 mx-auto" />
                <h3 className="text-base font-extrabold text-slate-900">No Articles Found</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Publish insightful trends on learning habits, penmanship, AI literacy, and exam strategies to attract students, teachers, and parents.
                </p>
                <button
                  type="button"
                  onClick={() => populateEditor(null)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" /> Create First Article
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Article</th>
                      <th className="px-5 py-3.5">Audience</th>
                      <th className="px-5 py-3.5">Topic</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Spotlight</th>
                      <th className="px-5 py-3.5">Metrics</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredArticles.map((item) => {
                      const audienceMeta = AUDIENCE_META[item.audience] || AUDIENCE_META.ALL;
                      const topicMeta = TOPIC_META[item.topic] || TOPIC_META.EDUCATION_TRENDS;
                      const isBusy = busyId === item.id;

                      return (
                        <tr key={item.id} className="hover:bg-violet-50/30 transition-colors">
                          <td className="px-5 py-4 max-w-xs">
                            <div className="font-extrabold text-slate-950 line-clamp-1">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {item.subtitle || item.excerpt}
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {item.readTimeMinutes}m read
                              </span>
                              <span>•</span>
                              <span className="font-mono">/{item.slug}</span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${audienceMeta.badgeClass}`}
                            >
                              {audienceMeta.shortLabel}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${topicMeta.pillClass}`}
                            >
                              {topicMeta.label}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${
                                item.status === 'PUBLISHED'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : item.status === 'ARCHIVED'
                                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleFeatured(item)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                                item.featured
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-white text-slate-400 border-slate-200 hover:text-amber-700'
                              }`}
                              title="Toggle Featured Spotlight"
                            >
                              <Star className={`w-3 h-3 ${item.featured ? 'fill-amber-500 text-amber-500' : ''}`} />
                              <span>{item.featured ? 'Featured' : 'Standard'}</span>
                            </button>
                          </td>

                          <td className="px-5 py-4 text-[11px] text-slate-600 font-semibold">
                            <div className="flex items-center gap-3">
                              <span className="inline-flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5 text-slate-400" />
                                {item.viewsCount}
                              </span>
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <ThumbsUp className="w-3.5 h-3.5" />
                                {item.helpfulCount}
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1.5">
                              {item.status !== 'PUBLISHED' ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleQuickStatus(item, 'PUBLISHED')}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                  title="Publish Live"
                                >
                                  Publish
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleQuickStatus(item, 'ARCHIVED')}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                  title="Archive"
                                >
                                  <Archive className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <Link
                                href={`/articles/${item.status === 'PUBLISHED' ? encodeURIComponent(item.slug || String(item.id)) : item.id}`}
                                className="p-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-[#7C3AED]"
                                title="Preview Article"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Link>

                              <button
                                type="button"
                                onClick={() => populateEditor(item)}
                                className="p-1.5 rounded-lg bg-slate-900 hover:bg-[#7C3AED] text-white cursor-pointer"
                                title="Edit Article"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                title="Delete Article"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Full-Height Admin Composer Modal */}
        {editorOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="w-full max-w-6xl bg-white rounded-[2rem] shadow-2xl border border-violet-200 overflow-hidden flex flex-col max-h-[92vh]">
              {/* Modal Header */}
              <div className="px-6 py-4 bg-[#FAF8FF] border-b border-violet-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-950">
                      {editingArticle ? `Edit Article #${editingArticle.id}` : 'Compose New Editorial Article'}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Published articles appear immediately on /articles with SEO slugs &amp; trend filters.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLivePreview((p) => !p)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                      showLivePreview
                        ? 'bg-violet-50 text-[#7C3AED] border-violet-200'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {showLivePreview ? 'Hide Preview' : 'Show Live Preview'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-6">
                {formError && (
                  <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className={`grid grid-cols-1 gap-6 ${showLivePreview ? 'lg:grid-cols-12' : ''}`}>
                  {/* Form Fields */}
                  <div className={`${showLivePreview ? 'lg:col-span-7' : ''} space-y-5`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Article Headline *</label>
                        <input
                          type="text"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="e.g., Why Handwriting Fluency Drives Exam Speed & Retention in 2026"
                          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-950 focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Editorial Subtitle / Hook</label>
                        <input
                          type="text"
                          value={subtitle}
                          onChange={(e) => setSubtitle(e.target.value)}
                          placeholder="Compelling 1-sentence summary for students, teachers & parents"
                          className="w-full px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Primary Target Audience *</label>
                        <select
                          value={audience}
                          onChange={(e) => setAudience(e.target.value as ArticleAudience)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        >
                          {ARTICLE_AUDIENCES.map((a) => (
                            <option key={a.value} value={a.value}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Education / Skill Topic *</label>
                        <select
                          value={topic}
                          onChange={(e) => setTopic(e.target.value as ArticleTopic)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        >
                          {ARTICLE_TOPICS.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Cover Image Upload & URL */}
                    <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-200/80 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-[#7C3AED]" /> Cover Visual (Optional)
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-violet-200 hover:border-[#7C3AED] text-xs font-bold text-[#7C3AED] cursor-pointer">
                          {uploadingCover ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{uploadingCover ? 'Uploading...' : 'Upload PNG/JPG/WebP'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleCoverUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={coverImageUrl}
                        onChange={(e) => setCoverImageUrl(e.target.value)}
                        placeholder="/api/articles/images/... or https://..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>

                    {/* Key Takeaways Builder */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700">
                        Key Takeaways (Highlighted bullets for quick reading)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={takeawayDraft}
                          onChange={(e) => setTakeawayDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddTakeaway();
                            }
                          }}
                          placeholder="Add an actionable takeaway and press Enter..."
                          className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        />
                        <button
                          type="button"
                          onClick={handleAddTakeaway}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                      {takeaways.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {takeaways.map((tk, idx) => (
                            <div
                              key={`${tk}-${idx}`}
                              className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-800"
                            >
                              <span>• {tk}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setTakeaways((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-rose-600 hover:text-rose-800 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Markdown Editor */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-700">
                          Article Content (Markdown) *
                        </label>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => insertMarkdownSnippet('## ', '', 'Section Heading')}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-violet-50 text-slate-700 cursor-pointer"
                            title="Heading 2"
                          >
                            <Heading2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertMarkdownSnippet('### ', '', 'Subheading')}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-violet-50 text-slate-700 cursor-pointer"
                            title="Heading 3"
                          >
                            <Heading3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertMarkdownSnippet('**', '**', 'bold insight')}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-violet-50 text-slate-700 cursor-pointer"
                            title="Bold"
                          >
                            <Bold className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertMarkdownSnippet('*', '*', 'italic emphasis')}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-violet-50 text-slate-700 cursor-pointer"
                            title="Italic"
                          >
                            <Italic className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertMarkdownSnippet('- ', '', 'List item')}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-violet-50 text-slate-700 cursor-pointer"
                            title="Bullet List"
                          >
                            <List className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => insertMarkdownSnippet('> ', '', 'Highlighted quote')}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-violet-50 text-slate-700 cursor-pointer"
                            title="Blockquote"
                          >
                            <Quote className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!content.trim()) {
                                setContent(STARTER_TEMPLATE);
                              } else {
                                setContent((prev) => `${prev}\n\n${STARTER_TEMPLATE}`);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-violet-50 text-[#7C3AED] border border-violet-200 text-[11px] font-bold cursor-pointer ml-1"
                          >
                            Insert Trend Template
                          </button>
                        </div>
                      </div>

                      <textarea
                        ref={textareaRef}
                        rows={11}
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Write well-structured insights using Markdown headings (##), bullet points (-), and actionable examples..."
                        className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>

                    {/* Metadata: Excerpt, Tags, CTA, Source & Featured */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Card Excerpt (Optional — auto-generated if empty)
                        </label>
                        <input
                          type="text"
                          value={excerpt}
                          onChange={(e) => setExcerpt(e.target.value)}
                          placeholder="Short preview teaser shown on article grid cards"
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Tags (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={tagsInput}
                          onChange={(e) => setTagsInput(e.target.value)}
                          placeholder="study-skills, handwriting, ai-literacy"
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Source / Desk Attribution
                        </label>
                        <input
                          type="text"
                          value={sourceReference}
                          onChange={(e) => setSourceReference(e.target.value)}
                          placeholder="WRITE SOMETHING Academic Research Desk"
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="sm:col-span-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            Platform Conversion Call-To-Action (Optional)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {CTA_PRESETS.map((preset) => (
                              <button
                                key={preset.href}
                                type="button"
                                onClick={() => {
                                  setCtaLabel(preset.label);
                                  setCtaHref(preset.href);
                                }}
                                className="px-2 py-0.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-[10px] font-bold text-slate-700 cursor-pointer"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={ctaLabel}
                            onChange={(e) => setCtaLabel(e.target.value)}
                            placeholder="CTA Button Label (e.g. Try Handwriting Studio)"
                            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                          />
                          <input
                            type="text"
                            value={ctaHref}
                            onChange={(e) => setCtaHref(e.target.value)}
                            placeholder="Target Path (e.g. /handwriting or /courses)"
                            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                          />
                        </div>
                      </div>

                      <label className="sm:col-span-2 flex items-center gap-3 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={featured}
                          onChange={(e) => setFeatured(e.target.checked)}
                          className="w-4 h-4 accent-[#7C3AED]"
                        />
                        <div>
                          <span className="text-xs font-extrabold text-amber-900 block">
                            Promote as Featured Spotlight Brief
                          </span>
                          <span className="text-[11px] text-amber-800">
                            Highlights this article at the top of the public /articles hero showcase.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Live Editorial Preview */}
                  {showLivePreview && (
                    <div className="lg:col-span-5 rounded-3xl border border-violet-200 bg-[#FAF8FF]/60 p-5 space-y-4 max-h-[68vh] overflow-y-auto">
                      <div className="flex items-center justify-between pb-2 border-b border-violet-200/70">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#7C3AED]">
                          <Sparkles className="w-3.5 h-3.5" /> Reader Preview
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {AUDIENCE_META[audience].shortLabel} • {TOPIC_META[topic].label}
                        </span>
                      </div>

                      {coverImageUrl && (
                        <div className="rounded-2xl overflow-hidden border border-violet-200 h-36 bg-white">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={api.resolveAssetUrl(coverImageUrl) || coverImageUrl}
                            alt="Cover preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <h3 className="text-lg font-extrabold text-slate-950 leading-snug">
                          {title || 'Your Article Headline Appears Here'}
                        </h3>
                        {subtitle && <p className="text-xs text-slate-600">{subtitle}</p>}
                      </div>

                      {takeaways.length > 0 && (
                        <div className="p-4 rounded-2xl bg-white border border-violet-200 space-y-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7C3AED] block">
                            Key Takeaways
                          </span>
                          <ul className="space-y-1 text-xs text-slate-700">
                            {takeaways.map((tk, i) => (
                              <li key={`${tk}-${i}`}>• {tk}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="rounded-2xl bg-white border border-slate-200 p-4 text-xs">
                        {content.trim() ? (
                          <BlogMarkdownRenderer content={content} />
                        ) : (
                          <p className="text-slate-400 italic">
                            Start writing Markdown content on the left to inspect formatted typography...
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveArticle('DRAFT')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-slate-300 hover:border-[#7C3AED] text-slate-800 text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Draft</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveArticle('PUBLISHED')}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-extrabold shadow-md shadow-violet-600/25 cursor-pointer disabled:opacity-60"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Publish Article Live</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
              <h3 className="text-lg font-extrabold text-slate-950">Delete Article?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently remove <strong>&quot;{deleteTarget.title}&quot;</strong>? Any uploaded cover image stored for this article will also be cleaned up.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>Delete Permanently</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}

export default function AdminArticlesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF] text-slate-500 text-xs">
          <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED] mr-2" />
          Loading Admin Editorial Studio...
        </div>
      }
    >
      <AdminArticlesContent />
    </Suspense>
  );
}
