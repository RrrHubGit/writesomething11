'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import BlogMarkdownRenderer from '@/components/BlogMarkdownRenderer';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  BlogCategoryResponse,
  BlogImageResponse,
  BlogImageStorageSummaryResponse,
  BlogRequest,
  BlogResponse,
  BlogTagResponse,
} from '@/types/blog';
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  CheckCircle2,
  Clock,
  Code,
  Eye,
  FileText,
  Heading2,
  Image as ImageIcon,
  Italic,
  List,
  Loader2,
  Quote,
  Save,
  Send,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';

function BlogAuthorStudioContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editBlogIdParam = searchParams.get('edit');

  const [editingBlog, setEditingBlog] = useState<BlogResponse | null>(null);
  const [categories, setCategories] = useState<BlogCategoryResponse[]>([]);
  const [tags, setTags] = useState<BlogTagResponse[]>([]);
  const [myImages, setMyImages] = useState<BlogImageResponse[]>([]);
  const [storageSummary, setStorageSummary] = useState<BlogImageStorageSummaryResponse | null>(
    null
  );

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('');
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  const [previewMode, setPreviewMode] = useState<'PROSE' | 'CARD'>('PROSE');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    try {
      const [imgs, summary] = await Promise.all([
        api.getMyBlogImages(0, 50),
        api.getBlogImageStorageSummary(),
      ]);
      setMyImages(imgs.content || []);
      setStorageSummary(summary);
    } catch {
      // Optional media panel
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const init = async () => {
      setLoading(true);
      try {
        const [cats, tagList, imgs, summary] = await Promise.all([
          api.getBlogCategories().catch(() => [] as BlogCategoryResponse[]),
          api.getBlogTags().catch(() => [] as BlogTagResponse[]),
          api.getMyBlogImages(0, 50).catch(() => null),
          api.getBlogImageStorageSummary().catch(() => null),
        ]);

        if (!active) return;
        setCategories(cats || []);
        setTags(tagList || []);
        setMyImages(imgs?.content || []);
        setStorageSummary(summary);

        if (editBlogIdParam && /^\d+$/.test(editBlogIdParam)) {
          const existing = await api.getBlogById(Number(editBlogIdParam));
          if (!active) return;
          setEditingBlog(existing);
          setTitle(existing.title || '');
          setExcerpt(existing.excerpt || '');
          setContent(existing.content || '');
          setCoverImageUrl(existing.coverImageUrl || '');
          setSelectedCategoryId(existing.categoryId ?? '');
          const matchedTagIds = (tagList || [])
            .filter((t) => existing.tags?.includes(t.name))
            .map((t) => t.id);
          setSelectedTagIds(matchedTagIds);
        } else if (cats && cats.length > 0) {
          setSelectedCategoryId(cats[0].id);
        }
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to initialize authoring studio.');
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [user, editBlogIdParam]);

  const wordStats = useMemo(() => {
    const clean = content.trim();
    const words = clean ? clean.split(/\s+/).length : 0;
    const readMinutes = Math.max(1, Math.ceil(words / 200));
    return { words, readMinutes };
  }, [content]);

  const insertSnippet = (snippet: string) => {
    setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setFeedback(null);
    try {
      const uploaded = await api.uploadBlogImage(file);
      setCoverImageUrl(uploaded.imageUrl);
      setFeedback(`Uploaded cover image: ${uploaded.filename}`);
      await loadMedia();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Image upload failed (JPG, PNG, WEBP under 5 MB).'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (submitForReview: boolean) => {
    setError(null);
    setFeedback(null);

    if (!title.trim() || !content.trim()) {
      setError('Article title and markdown content are required.');
      return;
    }

    setSaving(true);
    try {
      const payload: BlogRequest = {
        title: title.trim(),
        content,
        excerpt: excerpt.trim() || undefined,
        coverImageUrl: coverImageUrl.trim() || undefined,
        categoryId: selectedCategoryId ? Number(selectedCategoryId) : undefined,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
      };

      let saved: BlogResponse;
      if (editingBlog) {
        saved = await api.updateBlog(editingBlog.id, payload);
        if (editingBlog.status === 'APPROVED') {
          setFeedback(
            'Submitted a new revision for Administrator review! Your live article remains unchanged until approved.'
          );
          setTimeout(() => router.push(`/blog/${saved.id}`), 1100);
          return;
        }
      } else {
        saved = await api.createBlog(payload);
        setEditingBlog(saved);
      }

      if (submitForReview) {
        const submitted = await api.submitBlog(saved.id);
        setFeedback(`Article "${submitted.title}" submitted for Administrator approval!`);
        setTimeout(() => router.push(`/blog/${submitted.id}`), 1100);
      } else {
        setFeedback(`Draft "${saved.title}" saved successfully.`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save blog article.');
    } finally {
      setSaving(false);
    }
  };

  const selectedCategoryName =
    categories.find((c) => c.id === Number(selectedCategoryId))?.name || 'Architecture';

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'PROFESSIONAL', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 pb-20">
        {/* Studio Header */}
        <div className="border-b border-violet-100 bg-white/90 backdrop-blur-md py-4 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#7C3AED]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Blog Hub</span>
            </Link>

            <div className="flex items-center gap-2.5 text-xs">
              <span className="text-slate-500">
                Authoring as <strong className="text-slate-900">{user?.fullName}</strong>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] font-bold text-[10px] uppercase">
                {user?.role}
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" /> Editorial Authoring Studio
              </span>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
                {editingBlog ? `Edit Article #${editingBlog.id}` : 'Draft & Publish New Article'}
              </h1>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
              <FileText className="w-4 h-4 text-[#7C3AED]" />
              <span>{wordStats.words} words</span>
              <span>·</span>
              <Clock className="w-4 h-4 text-[#7C3AED]" />
              <span>~{wordStats.readMinutes} min read</span>
            </div>
          </div>

          {editingBlog?.status === 'APPROVED' && (
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                This blog is currently live. Updating it creates a pending{' '}
                <strong>Blog Revision</strong> for editorial review while keeping the published
                version live.
              </span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{feedback}</span>
            </div>
          )}

          {loading ? (
            <div className="glass-card rounded-3xl py-24 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED]" />
              <span>Loading taxonomy and media vault...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Editor Column */}
              <div className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Article Title *
                  </label>
                  <input
                    type="text"
                    maxLength={150}
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Mastering Motor-Neuron Handwriting Speed Without Fatigue"
                    className="w-full px-4 py-2.5 rounded-xl glass-input bg-white text-sm text-slate-950 font-semibold focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Category
                    </label>
                    <select
                      value={selectedCategoryId}
                      onChange={(e) =>
                        setSelectedCategoryId(e.target.value ? Number(e.target.value) : '')
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input bg-white text-xs text-slate-900 font-semibold"
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Cover Image Upload ({storageSummary?.totalImages ?? myImages.length}/
                      {storageSummary?.maximumImages ?? 50})
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-[#7C3AED] text-xs font-bold cursor-pointer">
                        {uploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{uploading ? 'Uploading...' : 'Upload Cover JPG/PNG'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleUploadCover}
                          disabled={uploading}
                          className="hidden"
                        />
                      </label>
                      {coverImageUrl && (
                        <button
                          type="button"
                          onClick={() => setCoverImageUrl('')}
                          title="Clear cover image"
                          className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Personal Uploaded Image Picker */}
                {myImages.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-[#7C3AED]" /> Pick from Your Uploaded
                        Images
                      </span>
                      <span>Click to set cover</span>
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {myImages.map((img) => {
                        const selected = coverImageUrl === img.imageUrl;
                        return (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => setCoverImageUrl(img.imageUrl)}
                            className={`relative w-16 h-12 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                              selected ? 'border-[#7C3AED] shadow-md' : 'border-slate-200'
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={api.resolveAssetUrl(img.imageUrl) || ''}
                              alt={img.filename}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tag Selector */}
                {tags.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-[#7C3AED]" /> Topic Tags
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((t) => {
                        const active = selectedTagIds.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTag(t.id)}
                            className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
                            }`}
                          >
                            #{t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Excerpt / Abstract Summary (max 500 chars)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Concise summary displayed on feed cards and spotlight banners..."
                    className="w-full px-4 py-2.5 rounded-xl glass-input bg-white text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                {/* Markdown Editor + Toolbar */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-bold text-slate-800">
                      Article Body (Markdown Supported) *
                    </label>
                    <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => insertSnippet('## Section Heading')}
                        title="Heading"
                        className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                      >
                        <Heading2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('**bold point**')}
                        title="Bold"
                        className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('*emphasis*')}
                        title="Italic"
                        className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('```java\n// Example snippet\n```')}
                        title="Code block"
                        className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                      >
                        <Code className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('> Key takeaway or architectural insight')}
                        title="Blockquote"
                        className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                      >
                        <Quote className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('- First point\n- Second point')}
                        title="Bullet List"
                        className="p-1.5 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                      {coverImageUrl && (
                        <button
                          type="button"
                          onClick={() => insertSnippet(`![Illustration](${coverImageUrl})`)}
                          title="Insert cover image inline"
                          className="px-2 py-1 rounded-lg hover:bg-white text-[#7C3AED] text-[10px] font-bold cursor-pointer"
                        >
                          + Inline Image
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    required
                    rows={12}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write structured markdown insights using headings (##), code fences, quotes, and lists..."
                    className="w-full p-4 rounded-2xl glass-input bg-white text-xs sm:text-sm font-mono text-slate-900 focus:outline-none"
                  />
                </div>

                {/* Submit Workflow Buttons */}
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  {editingBlog?.status === 'APPROVED' ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSave(false)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md cursor-pointer disabled:opacity-60"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>Submit Revision for Approval</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(false)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-800 text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Draft</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(true)}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 cursor-pointer disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        <span>Save &amp; Submit for Approval</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Right Column: Live Interactive Preview */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#7C3AED] flex items-center gap-1.5">
                    <Eye className="w-4 h-4" /> Live Preview
                  </span>
                  <div className="inline-flex p-1 rounded-full bg-slate-100 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('PROSE')}
                      className={`px-3 py-1 rounded-full cursor-pointer ${
                        previewMode === 'PROSE' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      Reader View
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('CARD')}
                      className={`px-3 py-1 rounded-full cursor-pointer ${
                        previewMode === 'CARD' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      Feed Card
                    </button>
                  </div>
                </div>

                {previewMode === 'CARD' ? (
                  <div className="glass-card rounded-3xl overflow-hidden border border-violet-200 space-y-4">
                    {coverImageUrl && (
                      <div className="h-44 w-full bg-violet-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={api.resolveAssetUrl(coverImageUrl) || ''}
                          alt="Cover preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="px-3 py-0.5 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200 font-bold uppercase">
                          {selectedCategoryName}
                        </span>
                        <span className="text-slate-500 font-semibold">
                          {wordStats.readMinutes} min read
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-950">
                        {title || 'Your Article Title Previews Here...'}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-3">
                        {excerpt || content.slice(0, 140) || 'Your abstract summary will appear here.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="glass-card rounded-3xl p-6 max-h-[75vh] overflow-y-auto space-y-4">
                    {coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={api.resolveAssetUrl(coverImageUrl) || ''}
                        alt="Cover"
                        className="w-full h-44 object-cover rounded-2xl border border-slate-200"
                      />
                    )}
                    <h2 className="text-xl font-extrabold text-slate-950">
                      {title || 'Untitled Draft'}
                    </h2>
                    {excerpt && <p className="text-xs text-slate-500">{excerpt}</p>}
                    <div className="border-t border-slate-100 pt-3">
                      <BlogMarkdownRenderer
                        content={content || '*Start typing markdown to preview formatted blocks...*'}
                        fontSize="sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function CreateBlogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF]/60 text-xs text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED] mr-2" />
          Opening Authoring Studio...
        </div>
      }
    >
      <BlogAuthorStudioContent />
    </Suspense>
  );
}
