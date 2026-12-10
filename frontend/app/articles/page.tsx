'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  ARTICLE_AUDIENCES,
  ARTICLE_TOPICS,
  ArticleAudience,
  ArticlePublicOverviewResponse,
  ArticleResponse,
  ArticleTopic,
  AUDIENCE_META,
  TOPIC_META,
} from '@/types/article';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  Flame,
  GraduationCap,
  HeartHandshake,
  Loader2,
  Newspaper,
  PenTool,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';

type SortOption = 'latest' | 'views' | 'helpful';

function getAudienceIcon(audience: ArticleAudience) {
  switch (audience) {
    case 'STUDENTS':
      return GraduationCap;
    case 'TEACHERS':
      return PenTool;
    case 'PARENTS':
      return HeartHandshake;
    case 'PROFESSIONALS':
      return TrendingUp;
    case 'INSTITUTIONS':
      return Building2;
    case 'ALL':
    default:
      return Compass;
  }
}

function ArticleCoverVisual({
  article,
  heightClass = 'h-48',
}: {
  article: ArticleResponse;
  heightClass?: string;
}) {
  const coverUrl = api.resolveAssetUrl(article.coverImageUrl);
  const topicMeta = TOPIC_META[article.topic] || TOPIC_META.EDUCATION_TRENDS;
  const audienceMeta = AUDIENCE_META[article.audience] || AUDIENCE_META.ALL;

  if (coverUrl) {
    return (
      <div className={`relative w-full ${heightClass} overflow-hidden bg-violet-100`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverUrl}
          alt={article.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/10 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-full bg-white/95 text-slate-900 text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
            {topicMeta.label}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-[10px] font-bold backdrop-blur-xs">
            {audienceMeta.shortLabel}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden bg-gradient-to-br ${topicMeta.gradientClass} p-5 flex flex-col justify-between text-white`}
    >
      <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-xl pointer-events-none" />
      <div className="absolute -left-6 -bottom-10 w-32 h-32 rounded-full bg-violet-300/20 blur-xl pointer-events-none" />

      <div className="relative flex items-center justify-between gap-2">
        <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/25 backdrop-blur-xs text-[10px] font-extrabold uppercase tracking-wider">
          {topicMeta.label}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-black/25 text-white text-[10px] font-bold">
          {audienceMeta.shortLabel}
        </span>
      </div>

      <div className="relative space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-violet-200">
          <Sparkles className="w-3 h-3" /> WRITE SOMETHING Research Brief
        </div>
        <p className="text-sm font-extrabold leading-snug line-clamp-2 text-white/95">
          {article.subtitle || article.title}
        </p>
      </div>
    </div>
  );
}

function ArticlesCatalogContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const isAdmin = user?.role === 'ADMIN';

  const initialAudienceParam = (searchParams.get('audience') as ArticleAudience | null) || 'ALL';
  const validInitialAudience = AUDIENCE_META[initialAudienceParam] ? initialAudienceParam : 'ALL';

  const [selectedAudience, setSelectedAudience] = useState<ArticleAudience>(validInitialAudience);
  const [selectedTopic, setSelectedTopic] = useState<ArticleTopic | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(0);

  const [overview, setOverview] = useState<ArticlePublicOverviewResponse | null>(null);
  const [articles, setArticles] = useState<ArticleResponse[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchArticles = useCallback(
    async (opts: {
      audience: ArticleAudience;
      topic: ArticleTopic | 'ALL';
      q: string;
      sort: SortOption;
      pageNum: number;
    }) => {
      setListLoading(true);
      setError(null);
      try {
        const res = await api.getPublishedArticles({
          audience: opts.audience,
          topic: opts.topic === 'ALL' ? undefined : opts.topic,
          q: opts.q,
          sort: opts.sort,
          page: opts.pageNum,
          size: 9,
        });
        setArticles(res.content || []);
        setTotalPages(res.totalPages ?? 0);
        setTotalElements(res.totalElements ?? 0);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to load articles.');
      } finally {
        setListLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [ovRes, listRes] = await Promise.all([
          api.getPublicArticlesOverview().catch(() => null),
          api.getPublishedArticles({
            audience: validInitialAudience,
            sort: 'latest',
            page: 0,
            size: 9,
          }),
        ]);
        if (!active) return;
        setOverview(ovRes);
        setArticles(listRes.content || []);
        setTotalPages(listRes.totalPages ?? 0);
        setTotalElements(listRes.totalElements ?? 0);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load articles.');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [validInitialAudience]);

  const handleAudienceChange = (nextAudience: ArticleAudience) => {
    setSelectedAudience(nextAudience);
    setPage(0);
    fetchArticles({
      audience: nextAudience,
      topic: selectedTopic,
      q: appliedSearch,
      sort: sortBy,
      pageNum: 0,
    });
  };

  const handleTopicChange = (nextTopic: ArticleTopic | 'ALL') => {
    setSelectedTopic(nextTopic);
    setPage(0);
    fetchArticles({
      audience: selectedAudience,
      topic: nextTopic,
      q: appliedSearch,
      sort: sortBy,
      pageNum: 0,
    });
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort);
    setPage(0);
    fetchArticles({
      audience: selectedAudience,
      topic: selectedTopic,
      q: appliedSearch,
      sort: nextSort,
      pageNum: 0,
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    setAppliedSearch(cleaned);
    setPage(0);
    fetchArticles({
      audience: selectedAudience,
      topic: selectedTopic,
      q: cleaned,
      sort: sortBy,
      pageNum: 0,
    });
  };

  const handleResetFilters = () => {
    setSelectedAudience('ALL');
    setSelectedTopic('ALL');
    setSortBy('latest');
    setSearchInput('');
    setAppliedSearch('');
    setPage(0);
    fetchArticles({
      audience: 'ALL',
      topic: 'ALL',
      q: '',
      sort: 'latest',
      pageNum: 0,
    });
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    fetchArticles({
      audience: selectedAudience,
      topic: selectedTopic,
      q: appliedSearch,
      sort: sortBy,
      pageNum: nextPage,
    });
  };

  const leadFeatured =
    overview?.featuredArticles && overview.featuredArticles.length > 0
      ? overview.featuredArticles[0]
      : articles.length > 0
        ? articles[0]
        : null;

  const activeAudienceMeta = AUDIENCE_META[selectedAudience];
  const hasFilters =
    selectedAudience !== 'ALL' ||
    selectedTopic !== 'ALL' ||
    sortBy !== 'latest' ||
    appliedSearch.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60">
      {/* Editorial Hero Header */}
      <section className="relative overflow-hidden border-b border-violet-100 bg-white">
        <div className="absolute -top-24 right-0 w-96 h-96 rounded-full bg-violet-100/60 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-0 w-80 h-80 rounded-full bg-indigo-100/50 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                <Newspaper className="w-3.5 h-3.5" />
                WRITE SOMETHING Education &amp; Skills Dispatch
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight leading-[1.12]">
                Insights Shaping Modern{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7C3AED] to-indigo-600">
                  Education &amp; Future Skills
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Curated briefings by our academic council on study psychology, AI literacy, penmanship science,
                and career readiness — crafted to empower students, teachers, parents, and schools.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isAdmin && (
                <Link
                  href="/admin/articles"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-lg shadow-violet-600/25 transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Admin Editorial Studio</span>
                </Link>
              )}
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold shadow-sm transition-colors"
              >
                <BookOpen className="w-4 h-4 text-violet-300" />
                <span>Explore Courses</span>
              </Link>
            </div>
          </div>

          {/* Interactive Reader Persona Switcher */}
          <div className="rounded-3xl bg-[#FAF8FF] border border-violet-200/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {ARTICLE_AUDIENCES.map((aud) => {
                const Icon = getAudienceIcon(aud.value);
                const isSelected = selectedAudience === aud.value;
                const count =
                  aud.value === 'ALL'
                    ? overview?.totalPublished
                    : overview?.audienceCounts?.[aud.value];

                return (
                  <button
                    key={aud.value}
                    type="button"
                    onClick={() => handleAudienceChange(aud.value)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED] shadow-md shadow-violet-600/20'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#7C3AED] hover:text-[#7C3AED]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{aud.label}</span>
                    {typeof count === 'number' && count > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-violet-50 text-[#7C3AED]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-violet-200/60">
              <p className="text-xs sm:text-sm text-slate-700 font-medium">
                <strong className="text-[#7C3AED]">{activeAudienceMeta.label}:</strong>{' '}
                {activeAudienceMeta.tagline}
              </p>
              <Link
                href={activeAudienceMeta.defaultCtaHref}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7C3AED] hover:underline shrink-0"
              >
                <span>{activeAudienceMeta.defaultCtaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-9 h-9 animate-spin text-[#7C3AED]" />
            <p className="text-xs font-semibold">Loading curated education &amp; skill briefs...</p>
          </div>
        ) : (
          <>
            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Spotlight Featured + Trending Rail (when unfiltered on page 0) */}
            {!hasFilters && page === 0 && leadFeatured && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Main Featured Story */}
                <Link
                  href={`/articles/${encodeURIComponent(leadFeatured.slug || String(leadFeatured.id))}`}
                  className="lg:col-span-8 group rounded-[2rem] bg-white border border-violet-200/90 hover:border-[#7C3AED] shadow-xl shadow-violet-950/5 overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-all"
                >
                  <div className="md:col-span-5 h-full">
                    <ArticleCoverVisual article={leadFeatured} heightClass="h-64 md:h-full min-h-[260px]" />
                  </div>

                  <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold uppercase tracking-wider">
                          <Sparkles className="w-3 h-3" /> Spotlight Trend
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-full border text-[10px] font-bold ${
                            AUDIENCE_META[leadFeatured.audience]?.badgeClass || ''
                          }`}
                        >
                          {AUDIENCE_META[leadFeatured.audience]?.shortLabel || 'Everyone'}
                        </span>
                      </div>

                      <h2 className="text-2xl font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors leading-snug">
                        {leadFeatured.title}
                      </h2>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {leadFeatured.subtitle || leadFeatured.excerpt}
                      </p>

                      {leadFeatured.keyTakeaways && leadFeatured.keyTakeaways.length > 0 && (
                        <ul className="space-y-1.5 pt-2">
                          {leadFeatured.keyTakeaways.slice(0, 3).map((point) => (
                            <li
                              key={point}
                              className="flex items-start gap-2 text-xs text-slate-700 font-medium"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED] mt-1.5 shrink-0" />
                              <span className="line-clamp-1">{point}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                      <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                          {leadFeatured.readTimeMinutes} min read
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          {leadFeatured.viewsCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
                          {leadFeatured.helpfulCount}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1.5 font-extrabold text-[#7C3AED]">
                        Read Full Brief <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </div>
                </Link>

                {/* Trending Trends Rail */}
                <div className="lg:col-span-4 rounded-[2rem] bg-white border border-slate-200/90 p-6 flex flex-col justify-between space-y-5 shadow-sm">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                        <Flame className="w-4 h-4 text-[#7C3AED]" /> Most Read Trends
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {overview?.totalPublished ?? articles.length} Live
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {(overview?.trendingArticles || articles).slice(0, 4).map((item, idx) => (
                        <Link
                          key={item.id}
                          href={`/articles/${encodeURIComponent(item.slug || String(item.id))}`}
                          className="group flex items-start gap-3 py-3 first:pt-1 last:pb-1"
                        >
                          <span className="text-lg font-black text-violet-300 group-hover:text-[#7C3AED] transition-colors leading-none pt-0.5 font-mono">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED] block">
                              {TOPIC_META[item.topic]?.label || 'Trend'}
                            </span>
                            <h3 className="text-xs font-extrabold text-slate-900 group-hover:text-[#7C3AED] transition-colors line-clamp-2 leading-snug">
                              {item.title}
                            </h3>
                            <div className="flex items-center gap-3 text-[10px] text-slate-500">
                              <span>{item.readTimeMinutes}m read</span>
                              <span>•</span>
                              <span>{item.viewsCount} views</span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FAF8FF] to-violet-50 border border-violet-200/80 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                      <ShieldCheck className="w-4 h-4 text-[#7C3AED]" />
                      Official Council Editorial
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Every brief here is authored exclusively by WRITE SOMETHING administrators to share vetted learning science.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Search, Topic Filter Pills & Sort Toolbar */}
            <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-xl">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search skill trends, AI in schools, exam composure, parent guides..."
                    className="w-full pl-11 pr-24 py-2.5 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#7C3AED]"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Search
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                    Sort:
                  </span>
                  {(
                    [
                      { id: 'latest', label: 'Latest & Featured' },
                      { id: 'views', label: 'Most Read' },
                      { id: 'helpful', label: 'Most Helpful' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSortChange(opt.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        sortBy === opt.id
                          ? 'bg-slate-950 text-white border-slate-950'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-[#7C3AED]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleTopicChange('ALL')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    selectedTopic === 'ALL'
                      ? 'bg-violet-100 text-[#7C3AED] border-violet-300'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-violet-300'
                  }`}
                >
                  All Topics
                </button>
                {ARTICLE_TOPICS.map((t) => {
                  const isActive = selectedTopic === t.value;
                  const count = overview?.topicCounts?.[t.value];
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => handleTopicChange(t.value)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-violet-300'
                      }`}
                    >
                      <span>{t.label}</span>
                      {typeof count === 'number' && count > 0 && (
                        <span className="text-[10px] opacity-80">({count})</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Article Cards Grid */}
            {listLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED]" />
                <p className="text-xs font-semibold">Updating article feed...</p>
              </div>
            ) : articles.length === 0 ? (
              <div className="rounded-3xl bg-white border border-violet-200/80 p-12 text-center max-w-xl mx-auto space-y-4 shadow-sm">
                <Newspaper className="w-12 h-12 text-violet-300 mx-auto" />
                <div className="space-y-1.5">
                  <h3 className="text-lg font-extrabold text-slate-950">
                    {hasFilters
                      ? 'No Articles Match Current Filters'
                      : 'No Editorial Articles Published Yet'}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {hasFilters
                      ? 'Try clearing filters or selecting another audience persona.'
                      : 'Platform administrators can curate and publish education & skills trend articles from the Admin Editorial Studio.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-5 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold cursor-pointer"
                    >
                      Show All Articles
                    </button>
                  )}
                  {isAdmin && (
                    <Link
                      href="/admin/articles"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold shadow-md shadow-violet-600/20"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Write First Article</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Showing <strong className="text-slate-900">{articles.length}</strong> of{' '}
                    <strong className="text-slate-900">{totalElements}</strong> published articles
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {articles.map((article) => {
                    const topicMeta = TOPIC_META[article.topic] || TOPIC_META.EDUCATION_TRENDS;
                    const audienceMeta = AUDIENCE_META[article.audience] || AUDIENCE_META.ALL;
                    const href = `/articles/${encodeURIComponent(article.slug || String(article.id))}`;

                    return (
                      <Link
                        key={article.id}
                        href={href}
                        className="group flex flex-col justify-between rounded-3xl bg-white border border-violet-100 hover:border-[#7C3AED] shadow-md shadow-violet-950/5 hover:shadow-xl hover:shadow-violet-600/15 hover:-translate-y-1 transition-all overflow-hidden"
                      >
                        <div>
                          <ArticleCoverVisual article={article} heightClass="h-44" />

                          <div className="p-6 space-y-3">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${topicMeta.pillClass}`}
                              >
                                {topicMeta.label}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${audienceMeta.badgeClass}`}
                              >
                                {audienceMeta.shortLabel}
                              </span>
                            </div>

                            <h3 className="text-lg font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2 leading-snug">
                              {article.title}
                            </h3>

                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                              {article.excerpt || article.subtitle}
                            </p>

                            {article.tags && article.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {article.tags.slice(0, 3).map((tag) => (
                                  <span
                                    key={tag}
                                    className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 bg-[#FAF8FF]/40 flex items-center justify-between text-[11px] text-slate-500">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                              <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                              {article.readTimeMinutes}m
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" />
                              {article.viewsCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
                              {article.helpfulCount}
                            </span>
                          </div>

                          <span className="inline-flex items-center gap-1 font-extrabold text-[#7C3AED]">
                            Read <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    <button
                      type="button"
                      disabled={page === 0}
                      onClick={() => handlePageChange(page - 1)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#7C3AED] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>
                    <span className="px-4 py-2 text-xs font-bold text-slate-600">
                      Page {page + 1} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page + 1 >= totalPages}
                      onClick={() => handlePageChange(page + 1)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-[#7C3AED] disabled:opacity-40 cursor-pointer"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Platform Conversion Banner */}
            <section className="rounded-[2.25rem] bg-gradient-to-br from-slate-950 via-[#1E113A] to-[#4C1D95] text-white p-8 sm:p-12 shadow-2xl shadow-violet-950/20 overflow-hidden relative">
              <div className="absolute -right-12 -top-12 w-72 h-72 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />
              <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-violet-200 text-[11px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" /> Put Trends Into Action
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Turn Modern Educational Insights Into Daily Measurable Results
                  </h2>
                  <p className="text-xs sm:text-sm text-violet-100/85 leading-relaxed max-w-2xl">
                    Whether you are a student mastering legible speed, a teacher evaluating handwriting with structured rubrics,
                    or a parent guiding calm academic habits — WRITE SOMETHING brings every trend to life.
                  </p>
                </div>

                <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
                  <Link
                    href="/courses"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-slate-950 hover:bg-violet-100 text-xs font-extrabold transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-[#7C3AED]" />
                    <span>Browse Courses</span>
                  </Link>
                  <Link
                    href="/handwriting"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-extrabold border border-violet-400/40 transition-colors"
                  >
                    <PenTool className="w-4 h-4" />
                    <span>Handwriting Studio</span>
                  </Link>
                  {!user && (
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
                    >
                      <Users className="w-4 h-4" />
                      <span>Join Free</span>
                    </Link>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default function ArticlesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF] text-slate-500 text-xs">
          <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED] mr-2" />
          Loading articles...
        </div>
      }
    >
      <ArticlesCatalogContent />
    </Suspense>
  );
}
