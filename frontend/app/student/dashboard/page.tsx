'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { EnrollmentResponse } from '@/types/enrollment';
import { CourseProgressResponse } from '@/types/progress';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  PenTool,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [progressByCourse, setProgressByCourse] = useState<Record<number, CourseProgressResponse>>(
    {}
  );
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadEnrollments = async () => {
      if (user.role !== 'STUDENT') {
        if (active) setLoadingEnrollments(false);
        return;
      }
      try {
        const [list, progList] = await Promise.all([
          api.getMyEnrollments(),
          api.getMyProgressOverview().catch(() => [] as CourseProgressResponse[]),
        ]);
        if (!active) return;
        setEnrollments(list || []);
        const pMap: Record<number, CourseProgressResponse> = {};
        for (const p of progList || []) {
          pMap[p.courseId] = p;
        }
        setProgressByCourse(pMap);
      } catch {
        if (active) setEnrollments([]);
      } finally {
        if (active) setLoadingEnrollments(false);
      }
    };

    loadEnrollments();
    return () => {
      active = false;
    };
  }, [user]);

  const activeCount = enrollments.filter((e) => e.status === 'ACTIVE').length;
  const completedCount = enrollments.filter((e) => e.status === 'COMPLETED').length;
  const pendingCount = enrollments.filter((e) => e.status === 'PENDING_PAYMENT').length;

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header Banner */}
          <div className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider mb-2">
                <GraduationCap className="w-3.5 h-3.5" /> Student Learning Workspace
              </div>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
                Welcome back, {user?.fullName || 'Student'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Manage your enrolled curricula, practice handwriting, take timed exams, and publish
                study insights.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/enrollments"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white shadow-md shadow-violet-600/20 hover:from-[#6D28D9] hover:to-[#5B21B6] transition-all"
              >
                <Layers className="w-4 h-4" />
                <span>My Enrollments ({enrollments.length})</span>
              </Link>
              <Link
                href="/progress"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold bg-violet-50 text-[#7C3AED] border border-violet-200 hover:border-[#7C3AED] transition-colors"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Progress</span>
              </Link>
              <Link
                href="/payments"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold bg-violet-50 text-[#7C3AED] border border-violet-200 hover:border-[#7C3AED] transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Payments</span>
              </Link>
              <Link
                href="/handwriting"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold bg-slate-950 text-white hover:bg-[#7C3AED] transition-colors"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Handwriting Studio</span>
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold bg-white text-slate-800 border border-slate-200 hover:border-[#7C3AED] hover:text-[#7C3AED] transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Explore Courses</span>
              </Link>
            </div>
          </div>

          {/* Enrollment Metrics & Recent Active Courses */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Course Enrollment Progress
                </span>
                <h2 className="text-xl font-extrabold text-slate-950 mt-0.5">
                  My Active &amp; Recent Enrollments
                </h2>
              </div>

              <Link
                href="/enrollments"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C3AED] hover:underline"
              >
                <span>Open Full Enrollment Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-emerald-700">Active Courses</div>
                  <div className="text-2xl font-extrabold text-emerald-800 mt-0.5">
                    {activeCount}
                  </div>
                </div>
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>

              <div className="rounded-2xl bg-[#FAF8FF] border border-violet-200 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-[#7C3AED]">Completed</div>
                  <div className="text-2xl font-extrabold text-[#5B21B6] mt-0.5">
                    {completedCount}
                  </div>
                </div>
                <Award className="w-6 h-6 text-[#7C3AED]" />
              </div>

              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-amber-800">Pending Payment</div>
                  <div className="text-2xl font-extrabold text-amber-900 mt-0.5">
                    {pendingCount}
                  </div>
                </div>
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
            </div>

            {loadingEnrollments ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                <span>Loading your enrolled courses...</span>
              </div>
            ) : enrollments.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-8 text-center space-y-3">
                <p className="text-sm font-extrabold text-slate-900">No course enrollments yet</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Explore published courses to unlock interactive video chapters and assessments.
                </p>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
                >
                  <span>Browse Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {enrollments.slice(0, 3).map((en) => {
                  const prog = progressByCourse[en.courseId];
                  return (
                    <div
                      key={en.enrollmentId}
                      className="rounded-2xl bg-white border border-slate-200 hover:border-violet-300 p-5 flex flex-col justify-between space-y-4 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase text-[#7C3AED] truncate">
                            {en.category}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200">
                            {en.status}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-950 line-clamp-2">
                          {en.courseTitle}
                        </h3>
                        <p className="text-[11px] text-slate-500">{en.level}</p>

                        {prog && prog.totalLessons > 0 && (
                          <div className="space-y-1 pt-1">
                            <div className="flex justify-between text-[10px] font-bold text-slate-500">
                              <span>
                                {prog.completedLessons}/{prog.totalLessons} Done
                              </span>
                              <span className="text-[#7C3AED]">
                                {Math.round(prog.progressPercentage)}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-violet-100 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#7C3AED] to-emerald-500"
                                style={{ width: `${Math.min(100, prog.progressPercentage)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                        <Link
                          href={`/courses/${en.courseId}`}
                          className="text-xs font-bold text-slate-600 hover:text-[#7C3AED]"
                        >
                          Syllabus
                        </Link>
                        {en.status === 'PENDING_PAYMENT' ? (
                          <Link
                            href="/payments"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>Pay Now</span>
                          </Link>
                        ) : (
                          <Link
                            href={`/courses/${en.courseId}/learn`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Learn</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Primary Action Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              href="/handwriting/exercises"
              className="glass-card p-6 rounded-3xl flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center group-hover:bg-[#7C3AED] group-hover:text-white transition-colors">
                  <PenTool className="w-5 h-5" />
                </div>
                <h2 className="text-base font-extrabold text-slate-950">Handwriting Practice</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Open structured exercises, upload scanned handwriting pages, and receive mentor
                  feedback.
                </p>
              </div>
              <span className="text-xs font-bold text-[#7C3AED] inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Start Practicing <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              href="/quizzes"
              className="glass-card p-6 rounded-3xl flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <h2 className="text-base font-extrabold text-slate-950">Assessments &amp; Tests</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Practice strategic time-budgeted tests and monitor performance scorecards.
                </p>
              </div>
              <span className="text-xs font-bold text-sky-700 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Open Assessment Room <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              href="/blog"
              className="glass-card p-6 rounded-3xl flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2.5">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <FileText className="w-5 h-5" />
                </div>
                <h2 className="text-base font-extrabold text-slate-950">Knowledge Sharing</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Read peer insights and publish your own articles in the community hub.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Browse Community Blogs <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>

          {/* Quick Links Row */}
          <div className="p-6 rounded-3xl bg-white border border-violet-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                <Sparkles className="w-3.5 h-3.5" />
                Track Your Handwriting Progress
              </span>
              <p className="text-xs sm:text-sm text-slate-600">
                Jump directly to your submitted handwriting attempts or evaluated mentor feedback.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/handwriting/attempts"
                className="px-4 py-2 rounded-full text-xs font-bold bg-slate-100 hover:bg-violet-50 text-slate-800 hover:text-[#7C3AED] transition-colors"
              >
                My Practice History
              </Link>
              <Link
                href="/handwriting/feedback"
                className="px-4 py-2 rounded-full text-xs font-bold bg-slate-950 hover:bg-[#7C3AED] text-white transition-colors"
              >
                My Feedback
              </Link>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
