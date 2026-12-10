'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { BlogResponse } from '@/types/blog';
import { ArticleResponse } from '@/types/article';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Edit3,
  Eye,
  FileText,
  Loader2,
  Newspaper,
  PenTool,
  PlusCircle,
  Sparkles,
} from 'lucide-react';

export default function ContributorWorkspaceDashboard() {
  const { user } = useAuth();

  const [myBlogs, setMyBlogs] = useState<BlogResponse[]>([]);
  const [bookmarks, setBookmarks] = useState<BlogResponse[]>([]);
  const [articles, setArticles] = useState<ArticleResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadWorkspace = async () => {
      const [blogsRes, bookmarkRes, articlesRes] = await Promise.allSettled([
        api.getMyBlogs(0, 6),
        api.getMyBookmarkedBlogs(),
        api.getPublishedArticles({ sort: 'latest', page: 0, size: 3 }),
      ]);

      if (!active) return;

      if (blogsRes.status === 'fulfilled') {
        setMyBlogs(blogsRes.value.content || []);
      }
      if (bookmarkRes.status === 'fulfilled') {
        setBookmarks(bookmarkRes.value || []);
      }
      if (articlesRes.status === 'fulfilled') {
        setArticles(articlesRes.value.content || []);
      }
      setLoading(false);
    };

    loadWorkspace();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <ProtectedRoute allowedRoles={['PROFESSIONAL', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider mb-2">
                <Sparkles className="h-3.5 w-3.5" /> Contributor &amp; Skill Workspace
              </div>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
                Welcome, {user?.fullName}!
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Publish peer-reviewed educational insights, explore handwriting &amp; literacy curricula, and follow council articles.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/blog/create"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Write Community Blog</span>
              </Link>
              <Link
                href="/articles"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold"
              >
                <Newspaper className="h-4 w-4" />
                <span>Trend Articles</span>
              </Link>
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">My Blog Drafts &amp; Posts</div>
                <div className="text-2xl font-extrabold text-slate-950">{myBlogs.length}</div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Bookmark className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">Saved Bookmarks</div>
                <div className="text-2xl font-extrabold text-slate-950">{bookmarks.length}</div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">Core Skill Curricula</div>
                <div className="text-sm font-extrabold text-slate-950 mt-0.5">
                  <Link href="/courses" className="text-[#7C3AED] hover:underline inline-flex items-center gap-1">
                    Browse Catalog <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Live Blogs & Bookmarks Grid */}
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED]" />
              <span className="text-xs font-semibold">Loading your knowledge workspace...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* My Contributed Posts */}
              <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200/90 p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h2 className="text-base font-extrabold text-slate-950">My Community Blogs</h2>
                  <Link href="/blog" className="text-xs font-bold text-[#7C3AED] hover:underline">
                    Open Blog Studio
                  </Link>
                </div>

                {myBlogs.length === 0 ? (
                  <div className="py-10 text-center space-y-3 text-xs text-slate-500">
                    <PenTool className="w-9 h-9 text-violet-300 mx-auto" />
                    <p className="font-bold text-slate-800">No blog drafts yet</p>
                    <p>Draft and submit insights on study methods, communication poise, or tech literacy for admin review.</p>
                    <Link
                      href="/blog/create"
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#7C3AED] text-white font-bold"
                    >
                      <PlusCircle className="w-3.5 h-3.5" /> Start Writing
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myBlogs.map((blog) => (
                      <div key={blog.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <Link
                            href={`/blog/${blog.id}`}
                            className="text-sm font-extrabold text-slate-950 hover:text-[#7C3AED] truncate block"
                          >
                            {blog.title}
                          </Link>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="px-2 py-0.5 rounded-full bg-violet-50 text-[#7C3AED] font-bold text-[10px]">
                              {blog.status}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Eye className="w-3 h-3" /> {blog.viewsCount}
                            </span>
                          </div>
                        </div>

                        <Link
                          href={`/blog/create?edit=${blog.id}`}
                          className="p-2 rounded-full bg-slate-100 hover:bg-violet-50 text-slate-600 hover:text-[#7C3AED] shrink-0"
                          title="Edit Draft"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Curated Council Articles + Quick Modules */}
              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-3xl bg-white border border-slate-200/90 p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-extrabold text-slate-950">Latest Council Articles</h2>
                    <Link href="/articles" className="text-xs font-bold text-[#7C3AED] hover:underline">
                      All Articles
                    </Link>
                  </div>

                  {articles.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      No published trend articles yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {articles.map((art) => (
                        <Link
                          key={art.id}
                          href={`/articles/${encodeURIComponent(art.slug || String(art.id))}`}
                          className="block p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 hover:border-[#7C3AED] transition-colors space-y-1"
                        >
                          <div className="text-xs font-extrabold text-slate-950 line-clamp-1">
                            {art.title}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">
                            {art.excerpt || art.subtitle}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl bg-[#FAF8FF] border border-violet-200/80 p-6 space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-950">Explore Core Skill Studios</h3>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/handwriting"
                      className="px-4 py-2 rounded-full bg-white border border-violet-200 hover:border-[#7C3AED] text-xs font-bold text-slate-800 hover:text-[#7C3AED]"
                    >
                      Handwriting Studio
                    </Link>
                    <Link
                      href="/courses"
                      className="px-4 py-2 rounded-full bg-white border border-violet-200 hover:border-[#7C3AED] text-xs font-bold text-slate-800 hover:text-[#7C3AED]"
                    >
                      Courses Catalog
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
