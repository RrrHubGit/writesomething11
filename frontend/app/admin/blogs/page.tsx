'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import BlogMarkdownRenderer from '@/components/BlogMarkdownRenderer';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  BlogCategoryResponse,
  BlogModerationAuditResponse,
  BlogModerationStatsResponse,
  BlogResponse,
  BlogRevisionResponse,
  BlogTagResponse,
} from '@/types/blog';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  FolderPlus,
  GitBranch,
  History,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Tag,
  X,
  XCircle,
} from 'lucide-react';

type AdminBlogTab = 'PENDING_BLOGS' | 'PENDING_REVISIONS' | 'TAXONOMY' | 'AUDIT';

export default function AdminBlogsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminBlogTab>('PENDING_BLOGS');

  const [stats, setStats] = useState<BlogModerationStatsResponse | null>(null);
  const [pendingBlogs, setPendingBlogs] = useState<BlogResponse[]>([]);
  const [pendingRevisions, setPendingRevisions] = useState<BlogRevisionResponse[]>([]);
  const [categories, setCategories] = useState<BlogCategoryResponse[]>([]);
  const [tags, setTags] = useState<BlogTagResponse[]>([]);
  const [audits, setAudits] = useState<BlogModerationAuditResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Category & Tag Forms
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newTagName, setNewTagName] = useState('');

  // Preview Modal
  const [previewItem, setPreviewItem] = useState<{
    title: string;
    content: string;
    excerpt?: string | null;
    coverImageUrl?: string | null;
    subtitle?: string;
  } | null>(null);

  // Reject Reason Modal
  const [rejectTarget, setRejectTarget] = useState<
    | { type: 'BLOG'; blogId: number; title: string }
    | { type: 'REVISION'; blogId: number; revisionId: number; title: string }
    | null
  >(null);
  const [rejectReason, setRejectReason] = useState('');

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, pendingPage, revList, catList, tagList, auditPage] = await Promise.all([
        api.getBlogModerationStats(),
        api.getPendingBlogs(0, 50),
        api.getPendingBlogRevisions(),
        api.getBlogCategories(),
        api.getBlogTags(),
        api.getAllBlogModerationAudits(0, 50),
      ]);
      setStats(statsRes);
      setPendingBlogs(pendingPage.content || []);
      setPendingRevisions(revList || []);
      setCategories(catList || []);
      setTags(tagList || []);
      setAudits(auditPage.content || []);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load blog moderation suite.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [statsRes, pendingPage, revList, catList, tagList, auditPage] = await Promise.all([
          api.getBlogModerationStats(),
          api.getPendingBlogs(0, 50),
          api.getPendingBlogRevisions(),
          api.getBlogCategories(),
          api.getBlogTags(),
          api.getAllBlogModerationAudits(0, 50),
        ]);
        if (!active) return;
        setStats(statsRes);
        setPendingBlogs(pendingPage.content || []);
        setPendingRevisions(revList || []);
        setCategories(catList || []);
        setTags(tagList || []);
        setAudits(auditPage.content || []);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load blog moderation suite.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleApproveBlog = async (blog: BlogResponse) => {
    setBusyKey(`blog-${blog.id}`);
    setError(null);
    setFeedback(null);
    try {
      const res = await api.approveBlog(blog.id);
      setFeedback(`Approved and published "${res.title}"!`);
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to approve blog.'));
    } finally {
      setBusyKey(null);
    }
  };

  const handleApproveRevision = async (rev: BlogRevisionResponse) => {
    setBusyKey(`rev-${rev.id}`);
    setError(null);
    setFeedback(null);
    try {
      const res = await api.approveBlogRevision(rev.blogId, rev.id);
      setFeedback(`Approved revision #${rev.id} for "${res.title}"!`);
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to approve revision.'));
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    setBusyKey('reject-modal');
    setError(null);
    setFeedback(null);
    try {
      if (rejectTarget.type === 'BLOG') {
        await api.rejectBlog(rejectTarget.blogId, rejectReason.trim());
        setFeedback(`Rejected blog "${rejectTarget.title}".`);
      } else {
        await api.rejectBlogRevision(
          rejectTarget.blogId,
          rejectTarget.revisionId,
          rejectReason.trim()
        );
        setFeedback(`Rejected revision #${rejectTarget.revisionId}.`);
      }
      setRejectTarget(null);
      setRejectReason('');
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to reject item.'));
      setRejectTarget(null);
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setBusyKey('create-cat');
    setError(null);
    setFeedback(null);
    try {
      const created = await api.createBlogCategory({
        name: newCatName.trim(),
        description: newCatDesc.trim() || undefined,
      });
      setNewCatName('');
      setNewCatDesc('');
      setFeedback(`Created category "${created.name}".`);
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to create category.'));
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeactivateCategory = async (cat: BlogCategoryResponse) => {
    setBusyKey(`cat-${cat.id}`);
    setError(null);
    setFeedback(null);
    try {
      await api.deactivateBlogCategory(cat.id);
      setFeedback(`Deactivated category "${cat.name}".`);
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to deactivate category.'));
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    setBusyKey('create-tag');
    setError(null);
    setFeedback(null);
    try {
      const created = await api.createBlogTag({ name: newTagName.trim() });
      setNewTagName('');
      setFeedback(`Created tag "#${created.name}".`);
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to create tag.'));
    } finally {
      setBusyKey(null);
    }
  };

  const exportAuditCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Audit ID', 'Blog ID', 'Blog Title', 'Revision ID', 'Action', 'Admin', 'Reason', 'Date'];
    const rows = audits.map((a) =>
      [a.id, a.blogId, a.blogTitle, a.revisionId || '', a.action, a.adminEmail, a.reason || '', a.createdAt]
        .map(esc)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'blog-moderation-audit.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7C3AED] mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Overview
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-[#7C3AED]" />
              <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                Editorial Moderation &amp; Taxonomy Console
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Review pending articles and revisions, curate blog categories/tags, and audit editorial decisions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Public Blog Hub</span>
            </Link>
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#7C3AED]' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[
            { label: 'Pending Blogs', value: stats?.pendingBlogs ?? 0, icon: Clock, color: 'text-amber-700 bg-amber-50' },
            { label: 'Pending Revisions', value: stats?.pendingRevisions ?? 0, icon: GitBranch, color: 'text-indigo-700 bg-indigo-50' },
            { label: 'Approved', value: stats?.approvedBlogs ?? 0, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
            { label: 'Published Live', value: stats?.publishedBlogs ?? 0, icon: FileText, color: 'text-[#7C3AED] bg-violet-50' },
            { label: 'Rejected', value: stats?.rejectedBlogs ?? 0, icon: XCircle, color: 'text-rose-700 bg-rose-50' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="glass-card p-4 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500">{stat.label}</span>
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${stat.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-slate-950">{stat.value}</div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2.5">
            <span className="font-semibold">{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { key: 'PENDING_BLOGS', label: `Pending Blogs (${pendingBlogs.length})`, icon: Clock },
              { key: 'PENDING_REVISIONS', label: `Pending Revisions (${pendingRevisions.length})`, icon: GitBranch },
              { key: 'TAXONOMY', label: `Categories & Tags`, icon: Tag },
              { key: 'AUDIT', label: `Audit Trail (${audits.length})`, icon: History },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-[#7C3AED] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="glass-card rounded-3xl py-20 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED]" />
            <span>Loading moderation workspace...</span>
          </div>
        ) : activeTab === 'PENDING_BLOGS' ? (
          pendingBlogs.length === 0 ? (
            <div className="glass-card rounded-3xl py-16 text-center space-y-2 text-slate-500">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500" />
              <p className="text-sm font-bold text-slate-900">All Caught Up</p>
              <p className="text-xs">No new blog submissions awaiting review.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingBlogs.map((b) => {
                const isSelfAuthored = user && b.authorId === user.id;
                const rowBusy = busyKey === `blog-${b.id}`;
                return (
                  <div
                    key={b.id}
                    className="glass-card rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          PENDING_APPROVAL
                        </span>
                        {b.categoryName && (
                          <span className="text-xs font-bold text-[#7C3AED]">{b.categoryName}</span>
                        )}
                        {isSelfAuthored && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <ShieldAlert className="w-3 h-3" /> Authored by you (needs another admin)
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-950">{b.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {b.excerpt || b.content.slice(0, 160)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Author: <strong>{b.authorName}</strong> · Submitted{' '}
                        {new Date(b.submittedAt || b.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewItem({
                            title: b.title,
                            excerpt: b.excerpt,
                            content: b.content,
                            coverImageUrl: b.coverImageUrl,
                            subtitle: `By ${b.authorName} · ${b.categoryName || 'Uncategorized'}`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>

                      <button
                        type="button"
                        disabled={rowBusy || Boolean(isSelfAuthored)}
                        onClick={() => handleApproveBlog(b)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>

                      <button
                        type="button"
                        disabled={rowBusy || Boolean(isSelfAuthored)}
                        onClick={() => {
                          setRejectReason('');
                          setRejectTarget({ type: 'BLOG', blogId: b.id, title: b.title });
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'PENDING_REVISIONS' ? (
          pendingRevisions.length === 0 ? (
            <div className="glass-card rounded-3xl py-16 text-center space-y-2 text-slate-500">
              <GitBranch className="w-10 h-10 mx-auto text-violet-300" />
              <p className="text-sm font-bold text-slate-900">No Pending Revisions</p>
              <p className="text-xs">Edited live articles awaiting review will appear here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingRevisions.map((rev) => {
                const rowBusy = busyKey === `rev-${rev.id}`;
                return (
                  <div
                    key={rev.id}
                    className="glass-card rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Revision #{rev.id} (Blog #{rev.blogId})
                        </span>
                        {rev.categoryName && (
                          <span className="text-xs font-bold text-[#7C3AED]">{rev.categoryName}</span>
                        )}
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-950">{rev.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {rev.excerpt || rev.content.slice(0, 160)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Submitted {new Date(rev.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewItem({
                            title: rev.title,
                            excerpt: rev.excerpt,
                            content: rev.content,
                            coverImageUrl: rev.coverImageUrl,
                            subtitle: `Revision #${rev.id} for Blog #${rev.blogId}`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>

                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => handleApproveRevision(rev)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve Revision</span>
                      </button>

                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => {
                          setRejectReason('');
                          setRejectTarget({
                            type: 'REVISION',
                            blogId: rev.blogId,
                            revisionId: rev.id,
                            title: rev.title,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'TAXONOMY' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Categories Panel */}
            <div className="glass-card rounded-3xl p-6 space-y-5">
              <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-[#7C3AED]" />
                <span>Blog Categories ({categories.length})</span>
              </h2>

              <form onSubmit={handleCreateCategory} className="space-y-3 bg-[#FAF8FF] p-4 rounded-2xl border border-violet-100">
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category name..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl glass-input bg-white text-slate-900"
                />
                <input
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Optional category description..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl glass-input bg-white text-slate-900"
                />
                <button
                  type="submit"
                  disabled={busyKey === 'create-cat'}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </form>

              <div className="space-y-2.5">
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-950">{c.name}</p>
                      {c.description && <p className="text-slate-500 text-[11px]">{c.description}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={busyKey === `cat-${c.id}`}
                      onClick={() => handleDeactivateCategory(c)}
                      className="px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Deactivate
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Tags Panel */}
            <div className="glass-card rounded-3xl p-6 space-y-5">
              <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#7C3AED]" />
                <span>Topic Tags ({tags.length})</span>
              </h2>

              <form onSubmit={handleCreateTag} className="flex gap-2 bg-[#FAF8FF] p-4 rounded-2xl border border-violet-100">
                <input
                  type="text"
                  required
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="New tag name (e.g. Kubernetes)..."
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl glass-input bg-white text-slate-900"
                />
                <button
                  type="submit"
                  disabled={busyKey === 'create-tag'}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tag</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <span
                    key={t.id}
                    className="px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-[#6D28D9] text-xs font-bold"
                  >
                    #{t.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* ================= AUDIT TRAIL TAB ================= */
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                disabled={audits.length === 0}
                onClick={exportAuditCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-[#7C3AED] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Audit CSV</span>
              </button>
            </div>

            <div className="glass-card rounded-3xl overflow-hidden">
              {audits.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-500">
                  No moderation decisions recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold">
                      <tr>
                        <th className="px-6 py-3.5">Action</th>
                        <th className="px-6 py-3.5">Article / Revision</th>
                        <th className="px-6 py-3.5">Moderator</th>
                        <th className="px-6 py-3.5">Reason / Notes</th>
                        <th className="px-6 py-3.5">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {audits.map((a) => (
                        <tr key={a.id} className="hover:bg-violet-50/30">
                          <td className="px-6 py-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                a.action === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {a.action}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{a.blogTitle}</div>
                            <div className="text-[11px] text-slate-400">
                              Blog #{a.blogId}
                              {a.revisionId ? ` · Revision #${a.revisionId}` : ''}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-800">{a.adminName}</div>
                            <div className="text-[11px] text-slate-500">{a.adminEmail}</div>
                          </td>
                          <td className="px-6 py-4 text-slate-600">{a.reason || '—'}</td>
                          <td className="px-6 py-4 text-slate-500">
                            {new Date(a.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Article Inspection Modal */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 max-w-3xl w-full p-7 space-y-5 shadow-2xl my-auto max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  {previewItem.subtitle || 'Editorial Content Review'}
                </p>
                <h3 className="text-xl font-extrabold text-slate-950 mt-0.5">
                  {previewItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewItem.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={api.resolveAssetUrl(previewItem.coverImageUrl) || ''}
                alt={previewItem.title}
                className="w-full max-h-64 object-cover rounded-2xl border border-slate-200"
              />
            )}

            {previewItem.excerpt && (
              <p className="text-xs text-slate-600 italic bg-[#FAF8FF] p-3.5 rounded-2xl border border-violet-100">
                {previewItem.excerpt}
              </p>
            )}

            <BlogMarkdownRenderer content={previewItem.content} fontSize="sm" />
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          onClick={() => setRejectTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-rose-200 max-w-md w-full p-7 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-950">
                Reject {rejectTarget.type === 'BLOG' ? 'Submission' : 'Revision'}
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Feedback / Rejection Reason *
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Provide actionable editorial feedback so the author can revise and resubmit..."
                  className="w-full p-3 text-xs rounded-xl glass-input text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyKey === 'reject-modal' || !rejectReason.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <span>Confirm Reject</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
