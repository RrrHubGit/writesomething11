'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { attemptService } from '@/lib/handwriting/attemptService';
import { CourseResponse } from '@/types/course';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  Newspaper,
  PenTool,
  PlusCircle,
  School,
} from 'lucide-react';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [pendingHandwritingCount, setPendingHandwritingCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadWorkspace = async () => {
      try {
        const [courseData, pendingData] = await Promise.all([
          user.role === 'ADMIN' ? api.getAllCoursesAdmin() : api.getPublishedCourses(),
          attemptService.getPendingSubmissions().catch(() => []),
        ]);
        if (!active) return;
        setCourses(courseData || []);
        setPendingHandwritingCount(pendingData?.length || 0);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load workspace data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadWorkspace();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {/* Header */}
          <div className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider mb-2">
                <School className="h-3.5 w-3.5" /> Educator &amp; Mentor Workspace
              </div>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
                Welcome, {user?.fullName}!
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Evaluate handwriting submissions, author penmanship drills, share educator blogs, and inspect admin-published courses.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
              <Link
                href="/handwriting/manage/pending"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-violet-200 hover:border-[#7C3AED] text-slate-800 text-xs font-bold shadow-xs transition-colors"
              >
                <Clock className="h-4 w-4 text-[#7C3AED]" />
                <span>Pending Reviews ({pendingHandwritingCount})</span>
              </Link>

              <Link
                href="/handwriting/manage/exercises/create"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
              >
                <PenTool className="h-4 w-4" />
                <span>Create Handwriting Drill</span>
              </Link>

              {isAdmin && (
                <Link
                  href="/admin/courses"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  <PlusCircle className="h-4 w-4 text-violet-300" />
                  <span>Manage Courses (Admin)</span>
                </Link>
              )}
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">Pending Handwriting Scans</div>
                <div className="text-2xl font-extrabold text-slate-950">{pendingHandwritingCount}</div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">Published Platform Courses</div>
                <div className="text-2xl font-extrabold text-slate-950">
                  {courses.filter((c) => c.published).length}
                </div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">Educator Publishing</div>
                <div className="text-sm font-extrabold text-slate-950 mt-0.5">
                  <Link href="/blog/create" className="text-[#7C3AED] hover:underline inline-flex items-center gap-1">
                    Write Blog Insight <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Handwriting & Knowledge Action Hubs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 p-6 sm:p-8 rounded-3xl bg-white border border-violet-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED] inline-flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5" /> Handwriting Studio
                </span>
                <h2 className="text-xl font-extrabold text-slate-950">
                  Handwriting Exercises &amp; Student Sheet Review
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Inspect student-uploaded JPG/PNG/PDF sheets with zoom and rotation controls, then submit 0–100 rubric scores.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  href="/handwriting/manage/exercises"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold"
                >
                  <Layers className="w-4 h-4" />
                  <span>Manage Drills</span>
                </Link>
                <Link
                  href="/handwriting/manage/pending"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors"
                >
                  <span>Open Evaluation Queue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 p-6 rounded-3xl bg-[#FAF8FF] border border-violet-200/80 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED] inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> Educator Briefings
                </span>
                <h2 className="text-base font-extrabold text-slate-950">
                  Pedagogy Blogs &amp; Trends
                </h2>
                <p className="text-xs text-slate-600">
                  Publish study guidance via Blog Studio or read council articles tailored for teachers.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/blog/create"
                  className="px-4 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
                >
                  Write Blog
                </Link>
                <Link
                  href="/articles?audience=TEACHERS"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-violet-200 text-[#7C3AED] text-xs font-bold"
                >
                  <Newspaper className="w-3.5 h-3.5" /> Articles
                </Link>
              </div>
            </div>
          </div>

          {/* Read-Only Curriculum Directory (Courses added by Admin only) */}
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  Admin-Curated Course Catalog
                </h2>
                <p className="text-[11px] text-slate-500">
                  Courses and syllabus chapters are added and managed exclusively by platform administrators.
                </p>
              </div>
              {isAdmin && (
                <Link
                  href="/admin/courses"
                  className="text-xs font-bold text-[#7C3AED] hover:underline"
                >
                  Open Admin Course Console →
                </Link>
              )}
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-3">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
                <span className="text-xs">Loading curricula...</span>
              </div>
            ) : courses.length === 0 ? (
              <div className="py-16 text-center text-slate-500 space-y-2">
                <BookOpen className="h-8 w-8 mx-auto text-violet-300" />
                <p className="text-sm font-bold text-slate-800">No published courses yet</p>
                <p className="text-xs">
                  Published courses will appear here once added by a platform administrator.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Course</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5">Level</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Syllabus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courses.map((c) => (
                      <tr key={c.id} className="hover:bg-violet-50/30 transition-colors">
                        <td className="px-5 py-4">
                          <div className="font-bold text-slate-950">{c.title}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">
                            {c.description}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="bg-violet-50 text-[#7C3AED] border border-violet-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            {c.category}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-800">{c.level}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              c.published
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {c.published ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/courses/${c.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white font-bold transition-colors"
                          >
                            <span>View Syllabus</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
