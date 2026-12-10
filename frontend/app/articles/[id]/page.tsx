'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import BlogMarkdownRenderer, { extractMarkdownHeadings } from '@/components/BlogMarkdownRenderer';
import { ArticleResponse, AUDIENCE_META, TOPIC_META } from '@/types/article';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  List,
  Loader2,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  ThumbsUp,
  Type,
} from 'lucide-react';

function ArticleReaderContent() {
  const params = useParams();
  const rawParam = params?.id as string | undefined;
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [article, setArticle] = useState<ArticleResponse | null>(null);
  const [related, setRelated] = useState<ArticleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [focusMode, setFocusMode] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [readProgress, setReadProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [helpfulBusy, setHelpfulBusy] = useState(false);
  const [votedHelpful, setVotedHelpful] = useState(false);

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
    if (!rawParam || authLoading) return;
    let active = true;

    const loadArticle = async () => {
      try {
        const isNumeric = /^\d+$/.test(rawParam);
        let fetched: ArticleResponse;

        if (isNumeric) {
          const numId = Number(rawParam);
          try {
            fetched = await api.getPublishedArticleById(numId);
          } catch (pubErr) {
            if (isAdmin) {
              fetched = await api.getAdminArticleById(numId);
            } else {
              throw pubErr;
            }
          }
        } else {
          fetched = await api.getPublishedArticleBySlug(decodeURIComponent(rawParam));
        }

        if (!active) return;
        setArticle(fetched);
        setError(null);

        if (typeof window !== 'undefined') {
          setVotedHelpful(localStorage.getItem(`proscore_article_helpful_${fetched.id}`) === '1');
        }

        const relList = await api.getRelatedArticles(fetched.id).catch(() => [] as ArticleResponse[]);
        if (!active) return;
        setRelated(relList);

        if (
          fetched.status === 'PUBLISHED' &&
          fetched.publishedAt &&
          viewRecordedForRef.current !== fetched.id
        ) {
          viewRecordedForRef.current = fetched.id;
          api
            .recordArticleView(fetched.id)
            .then((counts) => {
              if (!active) return;
              setArticle((prev) =>
                prev
                  ? { ...prev, viewsCount: counts.viewsCount, helpfulCount: counts.helpfulCount }
                  : prev
              );
            })
            .catch(() => null);
        }
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load article.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadArticle();
    return () => {
      active = false;
    };
  }, [rawParam, authLoading, isAdmin]);

  const headings = useMemo(
    () => extractMarkdownHeadings(article?.content || ''),
    [article?.content]
  );

  const handleHelpfulVote = async () => {
    if (!article || votedHelpful || helpfulBusy || article.status !== 'PUBLISHED') return;
    setHelpfulBusy(true);
    try {
      const counts = await api.markArticleHelpful(article.id);
      setArticle((prev) =>
        prev ? { ...prev, viewsCount: counts.viewsCount, helpfulCount: counts.helpfulCount } : prev
      );
      setVotedHelpful(true);
      if (typeof window !== 'undefined') {
        localStorage.setItem(`proscore_article_helpful_${article.id}`, '1');
      }
    } catch {
      // Non-fatal
    } finally {
      setHelpfulBusy(false);
    }
  };

  const handleCopyShare = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    if (navigator.share && article) {
      try {
        await navigator.share({ title: article.title, text: article.subtitle || '', url });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
        <p className="text-xs font-semibold">Loading editorial article...</p>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="p-5 rounded-3xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error || 'Editorial article not found.'}</span>
        </div>
        <Link
          href="/articles"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold hover:bg-[#7C3AED] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Articles</span>
        </Link>
      </div>
    );
  }

  const audienceMeta = AUDIENCE_META[article.audience] || AUDIENCE_META.ALL;
  const topicMeta = TOPIC_META[article.topic] || TOPIC_META.EDUCATION_TRENDS;
  const coverUrl = api.resolveAssetUrl(article.coverImageUrl);
  const ctaLabel = article.ctaLabel || audienceMeta.defaultCtaLabel;
  const ctaHref = article.ctaHref || audienceMeta.defaultCtaHref;

  const fontSizeClass =
    fontSize === 'sm' ? 'text-sm leading-relaxed' : fontSize === 'lg' ? 'text-lg leading-loose' : 'text-base leading-relaxed';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/40">
      {/* Reading Progress Indicator */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-transparent z-50 pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[#7C3AED] to-indigo-500 transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Top Reader Toolbar */}
      <div className="sticky top-[72px] z-30 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/articles"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#7C3AED] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Education &amp; Skills Articles</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setFontSize((prev) => (prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-violet-50 text-xs font-bold text-slate-700 hover:text-[#7C3AED] cursor-pointer transition-colors"
              title="Cycle font size"
            >
              <Type className="w-3.5 h-3.5" />
              <span className="uppercase">{fontSize}</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusMode((f) => !f)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                focusMode
                  ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#7C3AED]'
              }`}
            >
              {focusMode ? 'Exit Focus' : 'Focus Mode'}
            </button>

            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-xs font-bold text-slate-700 hover:text-[#7C3AED] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Link Copied' : 'Share'}</span>
            </button>

            {isAdmin && (
              <Link
                href={`/admin/articles?edit=${article.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Article</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <article className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {article.status !== 'PUBLISHED' && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-between gap-3">
            <span>
              Admin Preview Mode — Status: {article.status}. Visitors cannot view unpublished drafts or archived briefs.
            </span>
            <Link href="/admin/articles" className="underline shrink-0">
              Return to Admin Studio
            </Link>
          </div>
        )}

        {/* Header Meta & Title */}
        <header className="max-w-4xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-3 py-1 rounded-full border text-[11px] font-bold ${topicMeta.pillClass}`}>
              {topicMeta.label}
            </span>
            <span className={`px-3 py-1 rounded-full border text-[11px] font-bold ${audienceMeta.badgeClass}`}>
              {audienceMeta.label}
            </span>
            {article.featured && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold">
                <Sparkles className="w-3 h-3" /> Featured Spotlight
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight leading-[1.15]">
            {article.title}
          </h1>

          {article.subtitle && (
            <p className="text-base sm:text-xl text-slate-600 leading-relaxed font-medium">
              {article.subtitle}
            </p>
          )}

          <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white font-extrabold flex items-center justify-center uppercase">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-slate-900">
                  {article.authorName || 'WRITE SOMETHING Editorial Council'}
                </div>
                <div className="text-[11px] text-[#7C3AED] font-semibold">
                  {article.sourceReference || 'Official WRITE SOMETHING Education Research Desk'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              {article.publishedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#7C3AED]" />
                  {new Date(article.publishedAt).toLocaleDateString()}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                {article.readTimeMinutes} min read
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-slate-400" />
                {article.viewsCount} views
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <ThumbsUp className="w-3.5 h-3.5" />
                {article.helpfulCount} helpful
              </span>
            </div>
          </div>

          {coverUrl && (
            <div className="rounded-[2rem] overflow-hidden border border-violet-200/80 shadow-xl shadow-violet-950/10 bg-violet-50 max-h-[460px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverUrl}
                alt={article.title}
                className="w-full h-full max-h-[460px] object-cover"
              />
            </div>
          )}
        </header>

        {/* Body + Optional Table of Contents */}
        <div
          className={`grid grid-cols-1 gap-8 items-start ${
            !focusMode && headings.length > 1 ? 'lg:grid-cols-12' : 'max-w-4xl mx-auto'
          }`}
        >
          {!focusMode && headings.length > 1 && (
            <aside className="hidden lg:block lg:col-span-3 sticky top-36 rounded-3xl bg-white border border-slate-200/90 p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                <List className="w-4 h-4 text-[#7C3AED]" />
                <span>In This Brief</span>
              </div>
              <nav className="space-y-1.5">
                {headings.map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    className={`block text-xs hover:text-[#7C3AED] transition-colors leading-snug ${
                      h.level === 3
                        ? 'pl-3 text-slate-500'
                        : 'font-semibold text-slate-700'
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </aside>
          )}

          <div className={!focusMode && headings.length > 1 ? 'lg:col-span-9 space-y-8' : 'space-y-8'}>
            {/* Key Takeaways Callout Box */}
            {article.keyTakeaways && article.keyTakeaways.length > 0 && (
              <div className="rounded-3xl bg-gradient-to-br from-[#FAF8FF] to-violet-50/70 border border-violet-200 p-6 sm:p-7 space-y-3 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#7C3AED]">
                  <Sparkles className="w-4 h-4" />
                  <span>Key Takeaways ({audienceMeta.shortLabel})</span>
                </div>
                <ul className="space-y-2.5">
                  {article.keyTakeaways.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm text-slate-800 font-medium leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-1 shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Main Markdown Content */}
            <div className={`rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-10 shadow-xs ${fontSizeClass}`}>
              <BlogMarkdownRenderer content={article.content || ''} />
            </div>

            {/* Tags */}
            {article.tags && article.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                  <Tag className="w-3.5 h-3.5 text-[#7C3AED]" /> Topics:
                </span>
                {article.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-xs font-bold text-[#7C3AED]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Helpful Reaction + Conversion CTA */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-3xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-4 shadow-xs">
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-slate-950">
                    Was this editorial insight useful?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Let our education desk know what skills and trends help your household or classroom most.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={votedHelpful || helpfulBusy || article.status !== 'PUBLISHED'}
                    onClick={handleHelpfulVote}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold transition-all cursor-pointer disabled:cursor-default ${
                      votedHelpful
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-md shadow-violet-600/20'
                    }`}
                  >
                    {helpfulBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ThumbsUp className="w-4 h-4" />
                    )}
                    <span>{votedHelpful ? 'Thank you!' : 'Mark Helpful'}</span>
                    <span className="px-2 py-0.5 rounded-full bg-black/15 text-[11px]">
                      {article.helpfulCount}
                    </span>
                  </button>
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-slate-950 to-[#4C1D95] text-white p-6 flex flex-col justify-between space-y-4 shadow-lg">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-violet-300">
                    Next Step on WRITE SOMETHING
                  </span>
                  <h3 className="text-base font-extrabold">
                    Apply This Insight Directly
                  </h3>
                  <p className="text-xs text-violet-100/85">
                    {audienceMeta.tagline}
                  </p>
                </div>
                <Link
                  href={ctaHref}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-slate-950 hover:bg-violet-100 text-xs font-extrabold transition-colors w-fit"
                >
                  <BookOpen className="w-4 h-4 text-[#7C3AED]" />
                  <span>{ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="pt-8 border-t border-slate-200/80 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                Continue Exploring Education Trends
              </h2>
              <Link href="/articles" className="text-xs font-bold text-[#7C3AED] hover:underline">
                View All Articles
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/articles/${encodeURIComponent(item.slug || String(item.id))}`}
                  className="group p-6 rounded-3xl bg-white border border-violet-100 hover:border-[#7C3AED] shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                          TOPIC_META[item.topic]?.pillClass || ''
                        }`}
                      >
                        {TOPIC_META[item.topic]?.label || 'Trend'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {item.readTimeMinutes}m read
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {item.excerpt || item.subtitle}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#7C3AED] inline-flex items-center gap-1">
                    Read Brief <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}

export default function ArticleDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF] text-slate-500 text-xs">
          <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED] mr-2" />
          Opening editorial article...
        </div>
      }
    >
      <ArticleReaderContent />
    </Suspense>
  );
}
