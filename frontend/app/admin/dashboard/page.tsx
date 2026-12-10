'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { DashboardSummaryResponse, RevenueAnalyticsResponse } from '@/types/analytics';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CreditCard,
  FileCheck,
  Loader2,
  Newspaper,
  PenTool,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [revenue, setRevenue] = useState<RevenueAnalyticsResponse | null>(null);
  const [pendingUsersCount, setPendingUsersCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const [dashboardRes, pendingCountRes, revenueRes] = await Promise.all([
          api.getAdminDashboardSummary(),
          api.getPendingUserCount(),
          api.getRevenueAnalytics().catch(() => null),
        ]);
        if (!active) return;
        setSummary(dashboardRes);
        setPendingUsersCount(pendingCountRes.pendingCount ?? 0);
        setRevenue(revenueRes);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load admin analytics summary.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="h-3.5 w-3.5" /> Platform Administration
            </div>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
              Executive Governance — {user?.fullName}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Live Spring Boot analytics, enrollment oversight, and user approval pipelines
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 transition-all"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Platform Analytics</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/admin/courses"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Courses</span>
            </Link>
            <Link
              href="/admin/lessons"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <FileCheck className="h-3.5 w-3.5" />
              <span>Lesson Studio</span>
            </Link>
            <Link
              href="/admin/quizzes"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <FileCheck className="h-3.5 w-3.5" />
              <span>Quiz Studio</span>
            </Link>
            <Link
              href="/admin/enrollments"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Enrolled Persons</span>
            </Link>
            <Link
              href="/admin/payments"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Payments</span>
            </Link>
            <Link
              href="/progress"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Progress</span>
            </Link>
            <Link
              href="/admin/blogs"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Blog Moderation</span>
            </Link>
            <Link
              href="/admin/articles"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <Newspaper className="h-3.5 w-3.5" />
              <span>Editorial Articles</span>
            </Link>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-800 hover:text-[#7C3AED] text-xs font-bold shadow-xs transition-all"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>All Users &amp; Approvals ({pendingUsersCount} Pending)</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Executive Metric Cards */}
        {loading ? (
          <div className="glass-card p-14 rounded-3xl flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#7C3AED]" />
            <span>Loading platform summary...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <Link href="/admin/enrollments" className="glass-card p-6 rounded-3xl group block">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center group-hover:bg-[#7C3AED] group-hover:text-white transition-colors">
                  <Users className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED] bg-violet-50 px-2.5 py-0.5 rounded-full border border-violet-200">
                  Enrollments
                </span>
              </div>
              <div className="text-xs text-slate-500 font-semibold">Total Enrollments</div>
              <div className="text-3xl font-extrabold text-slate-950 mt-1">
                {summary?.totalEnrollments ?? 0}
              </div>
              <div className="mt-3 text-xs text-slate-600">
                Active: <strong>{summary?.activeEnrollments ?? 0}</strong> • Completed:{' '}
                <strong>{summary?.completedEnrollments ?? 0}</strong>
              </div>
              <span className="mt-4 text-xs font-bold text-[#7C3AED] inline-flex items-center gap-1">
                See all enrolled persons <ArrowRight className="h-3 w-3" />
              </span>
            </Link>

            <Link href="/admin/users" className="glass-card p-6 rounded-3xl group block">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center group-hover:bg-[#7C3AED] group-hover:text-white transition-colors">
                  <UserCheck className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  {pendingUsersCount} Pending
                </span>
              </div>
              <div className="text-xs text-slate-500 font-semibold">Total Platform Users</div>
              <div className="text-3xl font-extrabold text-slate-950 mt-1">
                {summary?.totalUsers ?? 0}
              </div>
              <div className="mt-3 text-xs text-slate-600">
                Students: <strong>{summary?.totalStudents ?? 0}</strong> • Teachers:{' '}
                <strong>{summary?.totalTeachers ?? 0}</strong>
              </div>
              <span className="mt-4 text-xs font-bold text-[#7C3AED] inline-flex items-center gap-1">
                Review registrations <ArrowRight className="h-3 w-3" />
              </span>
            </Link>

            <Link href="/admin/courses" className="glass-card p-6 rounded-3xl group block">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center group-hover:bg-[#7C3AED] group-hover:text-white transition-colors">
                  <BookOpen className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {summary?.publishedCourses ?? 0} Published
                </span>
              </div>
              <div className="text-xs text-slate-500 font-semibold">Course Registry</div>
              <div className="text-3xl font-extrabold text-slate-950 mt-1">
                {summary?.totalCourses ?? 0}
              </div>
              <div className="mt-3 text-xs text-slate-600">
                Create, edit &amp; publish curricula
              </div>
              <span className="mt-4 text-xs font-bold text-[#7C3AED] inline-flex items-center gap-1">
                Manage Courses <ArrowRight className="h-3 w-3" />
              </span>
            </Link>

            <Link href="/admin/payments" className="glass-card p-6 rounded-3xl group block">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center group-hover:bg-[#7C3AED] group-hover:text-white transition-colors">
                  <CreditCard className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {revenue?.totalSuccessfulPayments ?? 0} Paid
                </span>
              </div>
              <div className="text-xs text-slate-500 font-semibold">Verified Revenue</div>
              <div className="text-3xl font-extrabold text-slate-950 mt-1">
                ${Number(revenue?.totalRevenue ?? 0).toFixed(2)}
              </div>
              <div className="mt-3 text-xs text-slate-600">
                Pending enrollment checkouts: <strong>{summary?.pendingPayments ?? 0}</strong>
              </div>
              <span className="mt-4 text-xs font-bold text-[#7C3AED] inline-flex items-center gap-1">
                Open Payments Ledger <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          </div>
        )}

        {/* Quick Workspace Shortcuts */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link
            href="/admin/analytics"
            className="p-6 rounded-3xl bg-gradient-to-br from-[#FAF8FF] to-white border border-violet-200 hover:border-[#7C3AED] transition-all flex items-center justify-between group shadow-xs"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center shadow-sm shadow-violet-600/20">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">Analytics Hub</h2>
                <p className="text-xs text-slate-500">Courses, students &amp; quiz scorecards</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#7C3AED] group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>

          <Link
            href="/handwriting"
            className="p-6 rounded-3xl bg-white border border-slate-200 hover:border-[#7C3AED] transition-all flex items-center justify-between group shadow-xs"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                <PenTool className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">Handwriting Studio</h2>
                <p className="text-xs text-slate-500">Create exercises &amp; grade pending scans</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#7C3AED] group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/admin/quizzes"
            className="p-6 rounded-3xl bg-white border border-slate-200 hover:border-[#7C3AED] transition-all flex items-center justify-between group shadow-xs"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">Quizzes Studio</h2>
                <p className="text-xs text-slate-500">Create timed quizzes &amp; questions</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#7C3AED] group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/admin/courses"
            className="p-6 rounded-3xl bg-white border border-slate-200 hover:border-[#7C3AED] transition-all flex items-center justify-between group shadow-xs"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">Course Creation Console</h2>
                <p className="text-xs text-slate-500">Create, publish &amp; manage curricula</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#7C3AED] group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </ProtectedRoute>
  );
}
