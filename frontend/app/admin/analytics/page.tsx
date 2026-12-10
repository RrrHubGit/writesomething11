'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import {
  CourseEnrollmentAnalyticsResponse,
  DashboardSummaryResponse,
  RevenueAnalyticsResponse,
  StudentAnalyticsResponse,
} from '@/types/analytics';
import { BlogModerationStatsResponse } from '@/types/blog';
import { EnrollmentSummaryResponse } from '@/types/enrollment';
import { QuizAnalyticsResponse } from '@/types/quiz';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Eye,
  FileCheck2,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';

type CourseSortOption = 'TOTAL_DESC' | 'ACTIVE_DESC' | 'COMPLETED_DESC' | 'PENDING_DESC' | 'TITLE_ASC';
type StudentSegmentFilter = 'ALL' | 'ENROLLED' | 'COMPLETED' | 'PENDING_PAYMENT';

const DONUT_RADIUS = 54;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const GAUGE_RADIUS = 28;
const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS;

const toPercent = (value: number, total: number): number => {
  if (!total || total <= 0) return 0;
  return Math.round((value / total) * 100);
};

export default function AdminAnalyticsPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [enrollmentSummary, setEnrollmentSummary] = useState<EnrollmentSummaryResponse | null>(null);
  const [courseAnalytics, setCourseAnalytics] = useState<CourseEnrollmentAnalyticsResponse[]>([]);
  const [studentAnalytics, setStudentAnalytics] = useState<StudentAnalyticsResponse[]>([]);
  const [quizAnalytics, setQuizAnalytics] = useState<QuizAnalyticsResponse[]>([]);
  const [blogStats, setBlogStats] = useState<BlogModerationStatsResponse | null>(null);
  const [revenueStats, setRevenueStats] = useState<RevenueAnalyticsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Course section filters
  const [courseSearch, setCourseSearch] = useState('');
  const [courseSort, setCourseSort] = useState<CourseSortOption>('TOTAL_DESC');

  // Student section filters
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState<StudentSegmentFilter>('ALL');

  // Quiz search & deep-dive modal
  const [quizSearch, setQuizSearch] = useState('');
  const [selectedQuizDetail, setSelectedQuizDetail] = useState<QuizAnalyticsResponse | null>(null);
  const [quizDetailLoading, setQuizDetailLoading] = useState(false);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const fetchAnalyticsBundle = useCallback(async () => {
    const [dashRes, enrollSummaryRes, coursesRes, studentsRes, quizzesRes, blogStatsRes, revRes] =
      await Promise.all([
        api.getAdminDashboardSummary(),
        api.getEnrollmentSummary(),
        api.getAdminCourseAnalytics(),
        api.getAdminStudentAnalytics(),
        api.getAllQuizAnalytics(),
        api.getBlogModerationStats().catch(() => null),
        api.getAdminRevenueAnalytics().catch(() => null),
      ]);

    setSummary(dashRes);
    setEnrollmentSummary(enrollSummaryRes);
    setCourseAnalytics(coursesRes);
    setStudentAnalytics(studentsRes);
    setQuizAnalytics(quizzesRes);
    setBlogStats(blogStatsRes);
    setRevenueStats(revRes);
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [
          dashRes,
          enrollSummaryRes,
          coursesRes,
          studentsRes,
          quizzesRes,
          blogStatsRes,
          revRes,
        ] = await Promise.all([
          api.getAdminDashboardSummary(),
          api.getEnrollmentSummary(),
          api.getAdminCourseAnalytics(),
          api.getAdminStudentAnalytics(),
          api.getAllQuizAnalytics(),
          api.getBlogModerationStats().catch(() => null),
          api.getAdminRevenueAnalytics().catch(() => null),
        ]);
        if (!active) return;
        setSummary(dashRes);
        setEnrollmentSummary(enrollSummaryRes);
        setCourseAnalytics(coursesRes);
        setStudentAnalytics(studentsRes);
        setQuizAnalytics(quizzesRes);
        setBlogStats(blogStatsRes);
        setRevenueStats(revRes);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load platform analytics from Spring Boot.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await fetchAnalyticsBundle();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to refresh analytics data.'));
    } finally {
      setRefreshing(false);
    }
  };

  const inspectQuiz = async (quiz: QuizAnalyticsResponse) => {
    setSelectedQuizDetail(quiz);
    setQuizDetailLoading(true);
    try {
      const fresh = await api.getQuizAnalytics(quiz.quizId);
      setSelectedQuizDetail(fresh);
    } catch {
      // Retain list payload if single lookup transiently fails
    } finally {
      setQuizDetailLoading(false);
    }
  };

  // Derived overall metrics strictly from backend responses
  const totalUsers = summary?.totalUsers ?? 0;
  const totalStudents = summary?.totalStudents ?? 0;
  const totalTeachers = summary?.totalTeachers ?? 0;
  const otherRolesCount = Math.max(0, totalUsers - totalStudents - totalTeachers);

  const totalCourses = summary?.totalCourses ?? 0;
  const publishedCourses = summary?.publishedCourses ?? 0;
  const draftCourses = Math.max(0, totalCourses - publishedCourses);
  const publishRate = toPercent(publishedCourses, totalCourses);

  const totalEnrollments = enrollmentSummary?.totalEnrollments ?? summary?.totalEnrollments ?? 0;
  const activeEnrollments = enrollmentSummary?.activeEnrollments ?? summary?.activeEnrollments ?? 0;
  const completedEnrollments =
    enrollmentSummary?.completedEnrollments ?? summary?.completedEnrollments ?? 0;
  const pendingPayments = enrollmentSummary?.pendingPayments ?? summary?.pendingPayments ?? 0;
  const cancelledEnrollments = enrollmentSummary?.cancelledEnrollments ?? 0;
  const healthyEnrollmentsRate = toPercent(
    activeEnrollments + completedEnrollments,
    totalEnrollments
  );

  // Donut segments calculation
  const enrollmentSegments = useMemo(() => {
    const raw = [
      {
        key: 'ACTIVE',
        label: 'Active Learners',
        count: activeEnrollments,
        color: '#10B981',
        pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        barClass: 'bg-emerald-500',
      },
      {
        key: 'COMPLETED',
        label: 'Completed Courses',
        count: completedEnrollments,
        color: '#7C3AED',
        pillClass: 'bg-violet-50 text-[#7C3AED] border-violet-200',
        barClass: 'bg-[#7C3AED]',
      },
      {
        key: 'PENDING_PAYMENT',
        label: 'Pending Payments',
        count: pendingPayments,
        color: '#F59E0B',
        pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
        barClass: 'bg-amber-500',
      },
      {
        key: 'CANCELLED',
        label: 'Cancelled',
        count: cancelledEnrollments,
        color: '#F43F5E',
        pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
        barClass: 'bg-rose-500',
      },
    ];

    let cumulativeLength = 0;
    return raw.map((seg) => {
      const length =
        totalEnrollments > 0 ? (seg.count / totalEnrollments) * DONUT_CIRCUMFERENCE : 0;
      const offset = -cumulativeLength;
      cumulativeLength += length;
      return {
        ...seg,
        pct: toPercent(seg.count, totalEnrollments),
        dashArray: `${length} ${DONUT_CIRCUMFERENCE}`,
        dashOffset: offset,
      };
    });
  }, [
    activeEnrollments,
    completedEnrollments,
    pendingPayments,
    cancelledEnrollments,
    totalEnrollments,
  ]);

  // Filtered & sorted courses
  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    const list = courseAnalytics.filter(
      (c) => !q || c.courseTitle.toLowerCase().includes(q) || String(c.courseId).includes(q)
    );
    return [...list].sort((a, b) => {
      switch (courseSort) {
        case 'ACTIVE_DESC':
          return b.activeEnrollments - a.activeEnrollments || b.totalEnrollments - a.totalEnrollments;
        case 'COMPLETED_DESC':
          return (
            b.completedEnrollments - a.completedEnrollments ||
            b.totalEnrollments - a.totalEnrollments
          );
        case 'PENDING_DESC':
          return b.pendingPayments - a.pendingPayments || b.totalEnrollments - a.totalEnrollments;
        case 'TITLE_ASC':
          return a.courseTitle.localeCompare(b.courseTitle);
        case 'TOTAL_DESC':
        default:
          return b.totalEnrollments - a.totalEnrollments || a.courseId - b.courseId;
      }
    });
  }, [courseAnalytics, courseSearch, courseSort]);

  const maxCourseTotal = useMemo(
    () => Math.max(1, ...filteredCourses.map((c) => c.totalEnrollments)),
    [filteredCourses]
  );

  // Student highlights & filtered list
  const topLearners = useMemo(
    () =>
      [...studentAnalytics]
        .filter((s) => s.totalEnrollments > 0)
        .sort(
          (a, b) =>
            b.completedEnrollments - a.completedEnrollments ||
            b.totalEnrollments - a.totalEnrollments
        )
        .slice(0, 3),
    [studentAnalytics]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return studentAnalytics.filter((s) => {
      const matchesQuery =
        !q ||
        s.studentName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        String(s.studentId).includes(q);
      if (!matchesQuery) return false;

      switch (studentFilter) {
        case 'ENROLLED':
          return s.totalEnrollments > 0;
        case 'COMPLETED':
          return s.completedEnrollments > 0;
        case 'PENDING_PAYMENT':
          return s.pendingPayments > 0;
        case 'ALL':
        default:
          return true;
      }
    });
  }, [studentAnalytics, studentSearch, studentFilter]);

  // Quiz summary aggregates & filter
  const quizOverview = useMemo(() => {
    const totalAttempts = quizAnalytics.reduce((acc, q) => acc + (q.totalAttempts ?? 0), 0);
    const totalPassed = quizAnalytics.reduce((acc, q) => acc + (q.passedAttempts ?? 0), 0);
    const totalFailed = quizAnalytics.reduce((acc, q) => acc + (q.failedAttempts ?? 0), 0);
    const evaluatedTotal = totalPassed + totalFailed;
    const weightedAvgScore =
      quizAnalytics.length > 0
        ? quizAnalytics.reduce((acc, q) => acc + Number(q.averageScorePercentage ?? 0), 0) /
          quizAnalytics.length
        : 0;

    return {
      totalQuizzes: quizAnalytics.length,
      totalAttempts,
      overallPassRate: evaluatedTotal > 0 ? Math.round((totalPassed / evaluatedTotal) * 100) : 0,
      avgScore: Number(weightedAvgScore.toFixed(1)),
    };
  }, [quizAnalytics]);

  const filteredQuizzes = useMemo(() => {
    const q = quizSearch.trim().toLowerCase();
    return quizAnalytics.filter(
      (quiz) => !q || quiz.quizTitle.toLowerCase().includes(q) || String(quiz.quizId).includes(q)
    );
  }, [quizAnalytics, quizSearch]);

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
          {/* ==================== 1. HERO & EXECUTIVE KPI STRIP ==================== */}
          <section className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 relative overflow-hidden space-y-7">
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-violet-400/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-indigo-400/10 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
              <div className="space-y-2">
                <Link
                  href="/admin/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7C3AED] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Admin Dashboard</span>
                </Link>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                    <BarChart3 className="w-3.5 h-3.5" />
                    Platform Analytics
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Spring Boot Live Telemetry
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
                  Executive Analytics &amp;{' '}
                  <span className="text-[#7C3AED]">Performance Hub</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                  Real-time metrics across user roles, course enrollment distribution, student
                  progression, blog moderation, and timed assessment scorecards.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                <Link
                  href="/admin/enrollments"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Enrollments</span>
                </Link>
                <Link
                  href="/admin/users"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-all"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>User Directory</span>
                </Link>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 transition-all disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  />
                  <span>{refreshing ? 'Syncing...' : 'Refresh Telemetry'}</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="relative z-10 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Top 4 Executive KPI Cards */}
            {loading ? (
              <div className="relative z-10 py-14 flex items-center justify-center gap-2.5 text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                <span>Synchronizing backend analytics...</span>
              </div>
            ) : (
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* Users KPI */}
                <div className="rounded-3xl bg-[#FAF8FF]/90 border border-violet-100 p-5 space-y-3 hover:border-violet-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Registered Users
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center shadow-sm shadow-violet-600/25">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold text-slate-950">{totalUsers}</div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-white border border-violet-200 text-[#7C3AED]">
                      {totalStudents} Students
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-sky-200 text-sky-700">
                      {totalTeachers} Teachers
                    </span>
                    {otherRolesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700">
                        {otherRolesCount} Admins &amp; Pros
                      </span>
                    )}
                  </div>
                </div>

                {/* Courses KPI */}
                <div className="rounded-3xl bg-white border border-slate-200/90 p-5 space-y-3 hover:border-violet-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Course Catalog
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-extrabold text-slate-950">{totalCourses}</span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      {publishRate}% Live
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-emerald-500 transition-all duration-500"
                        style={{ width: `${publishRate}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Published: {publishedCourses}</span>
                      <span>Drafts: {draftCourses}</span>
                    </div>
                  </div>
                </div>

                {/* Enrollment Velocity KPI */}
                <div className="rounded-3xl bg-white border border-slate-200/90 p-5 space-y-3 hover:border-violet-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Total Enrollments
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-extrabold text-slate-950">
                      {totalEnrollments}
                    </span>
                    <span className="text-xs font-bold text-[#7C3AED] bg-violet-50 border border-violet-200 px-2.5 py-0.5 rounded-full">
                      {healthyEnrollmentsRate}% Engaged
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
                    <span>
                      Active: <strong className="text-emerald-700">{activeEnrollments}</strong>
                    </span>
                    <span>
                      Completed: <strong className="text-[#7C3AED]">{completedEnrollments}</strong>
                    </span>
                  </div>
                </div>

                {/* Payment & Attention KPI */}
                <div className="rounded-3xl bg-white border border-slate-200/90 p-5 space-y-3 hover:border-violet-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Payment Queue
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-extrabold text-slate-950">{pendingPayments}</span>
                    <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                      {cancelledEnrollments} Cancelled
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Paid course enrollments awaiting completion across {totalCourses} curricula
                  </p>
                </div>
              </div>
            )}
          </section>

          {!loading && (
            <>
              {/* ==================== REVENUE & PAYMENT TELEMETRY ==================== */}
              <section className="glass-card rounded-3xl p-6 sm:p-7 space-y-5 border border-violet-200/80">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                        Financial Overview (/api/admin/analytics/revenue)
                      </span>
                      <h2 className="text-lg font-extrabold text-slate-950">
                        Revenue &amp; Payment Checkout Performance
                      </h2>
                    </div>
                  </div>
                  <Link
                    href="/admin/payments"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors self-start sm:self-auto"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Open Payments Ledger</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-[#FAF8FF] border border-violet-200 p-4">
                    <span className="text-[11px] font-semibold text-slate-500">Total Revenue</span>
                    <div className="text-2xl font-extrabold text-[#7C3AED] mt-1">
                      ${Number(revenueStats?.totalRevenue ?? 0).toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Successful Payments
                    </span>
                    <div className="text-2xl font-extrabold text-emerald-800 mt-1">
                      {revenueStats?.totalSuccessfulPayments ?? 0}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
                    <span className="text-[11px] font-semibold text-amber-800">
                      Pending Checkouts
                    </span>
                    <div className="text-2xl font-extrabold text-amber-900 mt-1">
                      {revenueStats?.totalPendingPayments ?? 0}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4">
                    <span className="text-[11px] font-semibold text-rose-700">
                      Failed Attempts
                    </span>
                    <div className="text-2xl font-extrabold text-rose-800 mt-1">
                      {revenueStats?.totalFailedPayments ?? 0}
                    </div>
                  </div>
                </div>
              </section>

              {/* ==================== 2. COMPOSITION & MODERATION BENTO ==================== */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Enrollment Lifecycle Donut */}
                <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-7 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                        Enrollment Lifecycle
                      </span>
                      <h2 className="text-lg font-extrabold text-slate-950 mt-0.5">
                        Status Distribution Breakdown
                      </h2>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#FAF8FF] border border-violet-200 text-xs font-bold text-[#7C3AED]">
                      {totalEnrollments} Total
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-7">
                    {/* Interactive SVG Donut */}
                    <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                      <svg className="w-40 h-40 -rotate-90" viewBox="0 0 140 140">
                        <circle
                          cx="70"
                          cy="70"
                          r={DONUT_RADIUS}
                          fill="transparent"
                          stroke="#F1F5F9"
                          strokeWidth="16"
                        />
                        {totalEnrollments > 0 &&
                          enrollmentSegments.map((seg) =>
                            seg.count > 0 ? (
                              <circle
                                key={seg.key}
                                cx="70"
                                cy="70"
                                r={DONUT_RADIUS}
                                fill="transparent"
                                stroke={seg.color}
                                strokeWidth="16"
                                strokeDasharray={seg.dashArray}
                                strokeDashoffset={seg.dashOffset}
                                strokeLinecap="butt"
                                className="transition-all duration-700"
                              />
                            ) : null
                          )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-extrabold text-slate-950">
                          {healthyEnrollmentsRate}%
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Active &amp; Done
                        </span>
                      </div>
                    </div>

                    {/* Legend & Progress Bars */}
                    <div className="flex-1 w-full space-y-3.5">
                      {enrollmentSegments.map((seg) => (
                        <div key={seg.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: seg.color }}
                              />
                              <span className="font-bold text-slate-800">{seg.label}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-slate-950">{seg.count}</span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${seg.pillClass}`}
                              >
                                {seg.pct}%
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${seg.barClass} transition-all duration-500`}
                              style={{ width: `${seg.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* User Role Composition & Blog Editorial Stats */}
                <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-7 space-y-6 flex flex-col justify-between">
                  {/* Role Mix */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                          Audience &amp; Content Pulse
                        </span>
                        <h2 className="text-lg font-extrabold text-slate-950 mt-0.5">
                          Role Ratio &amp; Editorial Pipeline
                        </h2>
                      </div>
                      <Sparkles className="w-5 h-5 text-[#7C3AED]" />
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">Platform Account Mix</span>
                        <span className="text-slate-500">{totalUsers} Total Accounts</span>
                      </div>

                      <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                        {totalUsers > 0 && (
                          <>
                            <div
                              className="h-full bg-[#7C3AED] transition-all duration-500"
                              style={{ width: `${toPercent(totalStudents, totalUsers)}%` }}
                              title={`Students: ${totalStudents}`}
                            />
                            <div
                              className="h-full bg-sky-500 transition-all duration-500"
                              style={{ width: `${toPercent(totalTeachers, totalUsers)}%` }}
                              title={`Teachers: ${totalTeachers}`}
                            />
                            <div
                              className="h-full bg-emerald-500 transition-all duration-500"
                              style={{ width: `${toPercent(otherRolesCount, totalUsers)}%` }}
                              title={`Admins & Professionals: ${otherRolesCount}`}
                            />
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                        <div className="rounded-xl bg-[#FAF8FF] border border-violet-100 px-3 py-2">
                          <div className="text-slate-500 font-semibold">Students</div>
                          <div className="text-sm font-extrabold text-[#7C3AED]">
                            {totalStudents} ({toPercent(totalStudents, totalUsers)}%)
                          </div>
                        </div>
                        <div className="rounded-xl bg-sky-50/70 border border-sky-100 px-3 py-2">
                          <div className="text-slate-500 font-semibold">Teachers</div>
                          <div className="text-sm font-extrabold text-sky-700">
                            {totalTeachers} ({toPercent(totalTeachers, totalUsers)}%)
                          </div>
                        </div>
                        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-3 py-2">
                          <div className="text-slate-500 font-semibold">Admins &amp; Pros</div>
                          <div className="text-sm font-extrabold text-emerald-700">
                            {otherRolesCount} ({toPercent(otherRolesCount, totalUsers)}%)
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Blog Moderation Stats */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                        <FileText className="w-4 h-4 text-[#7C3AED]" />
                        Blog Moderation Stats
                      </span>
                      <Link
                        href="/blog"
                        className="text-[11px] font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
                      >
                        Open Hub <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>

                    {blogStats ? (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {[
                          {
                            label: 'Published',
                            val: blogStats.publishedBlogs,
                            cls: 'bg-emerald-50 border-emerald-200 text-emerald-700',
                          },
                          {
                            label: 'Approved',
                            val: blogStats.approvedBlogs,
                            cls: 'bg-violet-50 border-violet-200 text-[#7C3AED]',
                          },
                          {
                            label: 'Pending Blogs',
                            val: blogStats.pendingBlogs,
                            cls: 'bg-amber-50 border-amber-200 text-amber-800',
                          },
                          {
                            label: 'Revisions',
                            val: blogStats.pendingRevisions,
                            cls: 'bg-sky-50 border-sky-200 text-sky-700',
                          },
                          {
                            label: 'Rejected',
                            val: blogStats.rejectedBlogs,
                            cls: 'bg-rose-50 border-rose-200 text-rose-700',
                          },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className={`rounded-2xl border p-2.5 text-center ${item.cls}`}
                          >
                            <div className="text-lg font-extrabold leading-tight">{item.val}</div>
                            <div className="text-[10px] font-bold mt-0.5 truncate">{item.label}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Blog moderation summary unavailable right now.
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* ==================== 3. COURSE ENROLLMENT ANALYTICS ==================== */}
              <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                      <Layers className="w-3.5 h-3.5" /> Course Enrollment Intelligence
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-950 mt-0.5">
                      Course-Wise Enrollment &amp; Completion Comparison
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        placeholder="Search course title or ID..."
                        className="pl-9 pr-3.5 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 w-56"
                      />
                    </div>

                    <select
                      value={courseSort}
                      onChange={(e) => setCourseSort(e.target.value as CourseSortOption)}
                      className="px-3.5 py-2 text-xs rounded-xl glass-input font-semibold text-slate-700 focus:outline-none"
                    >
                      <option value="TOTAL_DESC">Sort: Highest Enrollments</option>
                      <option value="ACTIVE_DESC">Sort: Most Active</option>
                      <option value="COMPLETED_DESC">Sort: Most Completed</option>
                      <option value="PENDING_DESC">Sort: Pending Payments</option>
                      <option value="TITLE_ASC">Sort: Course Title (A-Z)</option>
                    </select>
                  </div>
                </div>

                {filteredCourses.length === 0 ? (
                  <div className="py-12 text-center space-y-2 text-slate-500">
                    <BookOpen className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-sm font-bold text-slate-800">No course analytics found</p>
                    <p className="text-xs">Try adjusting your search or create a course first.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Horizontal Segmented Bar Comparison */}
                    <div className="rounded-2xl bg-[#FAF8FF]/80 border border-violet-100 p-5 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-slate-900">
                          Top Courses Enrollment Volume
                        </span>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Active
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-[#7C3AED]" /> Completed
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Pending Pay
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" /> Cancelled
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {filteredCourses.slice(0, 6).map((c) => {
                          const scaleFactor =
                            maxCourseTotal > 0 ? (c.totalEnrollments / maxCourseTotal) * 100 : 0;
                          const activeW =
                            c.totalEnrollments > 0
                              ? (c.activeEnrollments / c.totalEnrollments) * scaleFactor
                              : 0;
                          const compW =
                            c.totalEnrollments > 0
                              ? (c.completedEnrollments / c.totalEnrollments) * scaleFactor
                              : 0;
                          const pendW =
                            c.totalEnrollments > 0
                              ? (c.pendingPayments / c.totalEnrollments) * scaleFactor
                              : 0;
                          const cancW =
                            c.totalEnrollments > 0
                              ? (c.cancelledEnrollments / c.totalEnrollments) * scaleFactor
                              : 0;

                          return (
                            <div key={c.courseId} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-800 truncate max-w-md">
                                  #{c.courseId} — {c.courseTitle}
                                </span>
                                <span className="font-extrabold text-slate-950 shrink-0">
                                  {c.totalEnrollments} enrollments
                                </span>
                              </div>
                              <div className="h-3 w-full rounded-full bg-white border border-slate-200/80 overflow-hidden flex">
                                <div
                                  className="h-full bg-emerald-500"
                                  style={{ width: `${activeW}%` }}
                                />
                                <div
                                  className="h-full bg-[#7C3AED]"
                                  style={{ width: `${compW}%` }}
                                />
                                <div
                                  className="h-full bg-amber-500"
                                  style={{ width: `${pendW}%` }}
                                />
                                <div
                                  className="h-full bg-rose-400"
                                  style={{ width: `${cancW}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Full Course Breakdown Table */}
                    <div className="rounded-2xl border border-slate-200 overflow-x-auto bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                          <tr>
                            <th className="px-5 py-3.5">Course</th>
                            <th className="px-5 py-3.5 text-center">Total</th>
                            <th className="px-5 py-3.5 text-center">Active</th>
                            <th className="px-5 py-3.5 text-center">Completed</th>
                            <th className="px-5 py-3.5 text-center">Pending Pay</th>
                            <th className="px-5 py-3.5 text-center">Cancelled</th>
                            <th className="px-5 py-3.5">Completion Rate</th>
                            <th className="px-5 py-3.5 text-right">Course Page</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredCourses.map((c) => {
                            const completionRate = toPercent(
                              c.completedEnrollments,
                              c.totalEnrollments
                            );
                            return (
                              <tr key={c.courseId} className="hover:bg-violet-50/30 transition-colors">
                                <td className="px-5 py-4">
                                  <div className="font-bold text-slate-950">{c.courseTitle}</div>
                                  <div className="text-[11px] font-mono text-slate-400">
                                    Course #{c.courseId}
                                  </div>
                                </td>
                                <td className="px-5 py-4 text-center font-extrabold text-slate-950">
                                  {c.totalEnrollments}
                                </td>
                                <td className="px-5 py-4 text-center">
                                  <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {c.activeEnrollments}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-center">
                                  <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-violet-100 text-[#6D28D9] border border-violet-200">
                                    {c.completedEnrollments}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-center">
                                  <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    {c.pendingPayments}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-center">
                                  <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                    {c.cancelledEnrollments}
                                  </span>
                                </td>
                                <td className="px-5 py-4 min-w-[140px]">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-[#7C3AED]"
                                        style={{ width: `${completionRate}%` }}
                                      />
                                    </div>
                                    <span className="text-[11px] font-bold text-slate-700 w-9 text-right">
                                      {completionRate}%
                                    </span>
                                  </div>
                                </td>
                                <td className="px-5 py-4 text-right">
                                  <Link
                                    href={`/courses/${c.courseId}`}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-violet-100 text-slate-700 hover:text-[#7C3AED] font-bold text-[11px] transition-colors"
                                  >
                                    <span>View</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </Link>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>

              {/* ==================== 4. STUDENT ENGAGEMENT ANALYTICS ==================== */}
              <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                      <GraduationCap className="w-3.5 h-3.5" /> Student Enrollment Telemetry
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-950 mt-0.5">
                      Student Activity &amp; Course Progress Matrix
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Search student name, email, or ID..."
                        className="pl-9 pr-3.5 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 w-60"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { key: 'ALL', label: `All (${studentAnalytics.length})` },
                          { key: 'ENROLLED', label: 'Enrolled' },
                          { key: 'COMPLETED', label: 'Completed' },
                          { key: 'PENDING_PAYMENT', label: 'Pending Pay' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setStudentFilter(tab.key)}
                          className={`px-3.5 py-2 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                            studentFilter === tab.key
                              ? 'bg-[#7C3AED] text-white shadow-sm shadow-violet-600/20'
                              : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300 hover:text-[#7C3AED]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Top Learners Spotlight */}
                {topLearners.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {topLearners.map((learner, idx) => {
                      const completionPct = toPercent(
                        learner.completedEnrollments,
                        learner.totalEnrollments
                      );
                      return (
                        <div
                          key={learner.studentId}
                          className="rounded-2xl bg-gradient-to-br from-[#FAF8FF] to-white border border-violet-200/80 p-4 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-sm">
                              #{idx + 1}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-slate-950 truncate">
                                {learner.studentName}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {learner.email}
                              </div>
                              <div className="text-[10px] font-bold text-[#7C3AED] mt-1">
                                {learner.totalEnrollments} Total • {learner.completedEnrollments}{' '}
                                Completed
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
                              <Award className="w-3 h-3" />
                              {completionPct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Student Table */}
                {filteredStudents.length === 0 ? (
                  <div className="py-12 text-center space-y-2 text-slate-500">
                    <Users className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-sm font-bold text-slate-800">No students match this filter</p>
                    <p className="text-xs">Try switching to All Students or clearing search.</p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 overflow-x-auto bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                        <tr>
                          <th className="px-5 py-3.5">Student</th>
                          <th className="px-5 py-3.5 text-center">Total</th>
                          <th className="px-5 py-3.5 text-center">Active</th>
                          <th className="px-5 py-3.5 text-center">Completed</th>
                          <th className="px-5 py-3.5 text-center">Pending Pay</th>
                          <th className="px-5 py-3.5 text-center">Cancelled</th>
                          <th className="px-5 py-3.5">Status Mix</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((s) => {
                          const total = Math.max(1, s.totalEnrollments);
                          return (
                            <tr
                              key={s.studentId}
                              className="hover:bg-violet-50/30 transition-colors"
                            >
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-violet-100 text-[#7C3AED] flex items-center justify-center font-extrabold text-xs uppercase shrink-0">
                                    {s.studentName?.[0] || s.email?.[0] || 'S'}
                                  </div>
                                  <div>
                                    <div className="font-bold text-slate-950">{s.studentName}</div>
                                    <div className="text-[11px] text-slate-500">
                                      #{s.studentId} · {s.email}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4 text-center font-extrabold text-slate-950">
                                {s.totalEnrollments}
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {s.activeEnrollments}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-violet-100 text-[#6D28D9] border border-violet-200">
                                  {s.completedEnrollments}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  {s.pendingPayments}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                  {s.cancelledEnrollments}
                                </span>
                              </td>
                              <td className="px-5 py-4 min-w-[140px]">
                                {s.totalEnrollments === 0 ? (
                                  <span className="text-[11px] text-slate-400">No enrollments</span>
                                ) : (
                                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                                    <div
                                      className="h-full bg-emerald-500"
                                      style={{ width: `${(s.activeEnrollments / total) * 100}%` }}
                                    />
                                    <div
                                      className="h-full bg-[#7C3AED]"
                                      style={{ width: `${(s.completedEnrollments / total) * 100}%` }}
                                    />
                                    <div
                                      className="h-full bg-amber-500"
                                      style={{ width: `${(s.pendingPayments / total) * 100}%` }}
                                    />
                                    <div
                                      className="h-full bg-rose-400"
                                      style={{
                                        width: `${(s.cancelledEnrollments / total) * 100}%`,
                                      }}
                                    />
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* ==================== 5. ASSESSMENT & QUIZ ANALYTICS ==================== */}
              <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                      <FileCheck2 className="w-3.5 h-3.5" /> Assessment &amp; Quiz Intelligence
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-950 mt-0.5">
                      Quiz Attempt Outcomes, Pass Rates &amp; Average Scores
                    </h2>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={quizSearch}
                      onChange={(e) => setQuizSearch(e.target.value)}
                      placeholder="Filter quizzes by title or ID..."
                      className="pl-9 pr-3.5 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 w-64"
                    />
                  </div>
                </div>

                {/* Aggregate Assessment KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4">
                    <div className="text-[11px] font-semibold text-slate-500">Tracked Quizzes</div>
                    <div className="text-2xl font-extrabold text-slate-950 mt-1">
                      {quizOverview.totalQuizzes}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4">
                    <div className="text-[11px] font-semibold text-slate-500">Total Attempts</div>
                    <div className="text-2xl font-extrabold text-slate-950 mt-1">
                      {quizOverview.totalAttempts}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4">
                    <div className="text-[11px] font-semibold text-emerald-700">
                      Overall Pass Rate
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                      {quizOverview.overallPassRate}%
                    </div>
                  </div>
                  <div className="rounded-2xl bg-violet-50/80 border border-violet-200 p-4">
                    <div className="text-[11px] font-semibold text-[#7C3AED]">
                      Mean Score Across Quizzes
                    </div>
                    <div className="text-2xl font-extrabold text-[#7C3AED] mt-1">
                      {quizOverview.avgScore}%
                    </div>
                  </div>
                </div>

                {filteredQuizzes.length === 0 ? (
                  <div className="py-12 text-center space-y-2 text-slate-500">
                    <FileCheck2 className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-sm font-bold text-slate-800">No quiz analytics recorded yet</p>
                    <p className="text-xs">
                      Quiz analytics appear once quizzes and student attempts exist in the database.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredQuizzes.map((q) => {
                      const passRate = Math.min(100, Math.max(0, Number(q.passRate ?? 0)));
                      const avgScore = Math.min(
                        100,
                        Math.max(0, Number(q.averageScorePercentage ?? 0))
                      );
                      const strokeLen = (passRate / 100) * GAUGE_CIRCUMFERENCE;
                      const attemptsBase = Math.max(1, q.totalAttempts);

                      return (
                        <div
                          key={q.quizId}
                          className="rounded-3xl bg-white border border-slate-200/90 hover:border-violet-300 p-5 flex flex-col justify-between space-y-4 transition-all shadow-xs"
                        >
                          <div className="space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <span className="text-[10px] font-mono font-bold text-slate-400">
                                  Quiz #{q.quizId}
                                </span>
                                <h3 className="text-sm font-extrabold text-slate-950 line-clamp-2 mt-0.5">
                                  {q.quizTitle}
                                </h3>
                              </div>

                              {/* SVG Pass Rate Ring */}
                              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 68 68">
                                  <circle
                                    cx="34"
                                    cy="34"
                                    r={GAUGE_RADIUS}
                                    fill="transparent"
                                    stroke="#F1F5F9"
                                    strokeWidth="6"
                                  />
                                  <circle
                                    cx="34"
                                    cy="34"
                                    r={GAUGE_RADIUS}
                                    fill="transparent"
                                    stroke={passRate >= 50 ? '#7C3AED' : '#F59E0B'}
                                    strokeWidth="6"
                                    strokeLinecap="round"
                                    strokeDasharray={`${strokeLen} ${GAUGE_CIRCUMFERENCE}`}
                                  />
                                </svg>
                                <span className="absolute text-[11px] font-extrabold text-slate-950">
                                  {Math.round(passRate)}%
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 text-xs">
                              <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-3">
                                <div className="text-[10px] font-semibold text-slate-500">
                                  Avg Score
                                </div>
                                <div className="text-base font-extrabold text-[#7C3AED]">
                                  {avgScore.toFixed(1)}%
                                </div>
                              </div>
                              <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                                <div className="text-[10px] font-semibold text-slate-500">
                                  Attempts
                                </div>
                                <div className="text-base font-extrabold text-slate-950">
                                  {q.totalAttempts}
                                </div>
                              </div>
                            </div>

                            {/* Outcome stacked mini-bar */}
                            <div className="space-y-1.5">
                              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
                                {q.totalAttempts > 0 && (
                                  <>
                                    <div
                                      className="h-full bg-emerald-500"
                                      style={{ width: `${(q.passedAttempts / attemptsBase) * 100}%` }}
                                    />
                                    <div
                                      className="h-full bg-rose-500"
                                      style={{ width: `${(q.failedAttempts / attemptsBase) * 100}%` }}
                                    />
                                    <div
                                      className="h-full bg-sky-400"
                                      style={{
                                        width: `${(q.inProgressAttempts / attemptsBase) * 100}%`,
                                      }}
                                    />
                                  </>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold">
                                <span className="text-emerald-700">
                                  Passed: {q.passedAttempts}
                                </span>
                                <span className="text-rose-700">Failed: {q.failedAttempts}</span>
                                <span className="text-amber-700">
                                  Timed Out: {q.timedOutAttempts}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => inspectQuiz(q)}
                            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-slate-100 hover:bg-[#7C3AED] text-slate-800 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect Live Breakdown</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      {/* ==================== QUIZ DEEP-DIVE MODAL ==================== */}
      {selectedQuizDetail && (
        <div
          onClick={() => setSelectedQuizDetail(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Quiz #{selectedQuizDetail.quizId} Telemetry
                </span>
                <h3 className="text-lg font-extrabold text-slate-950 mt-0.5">
                  {selectedQuizDetail.quizTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedQuizDetail(null)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quizDetailLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                <span>Refreshing quiz analytics...</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#FAF8FF] border border-violet-200 p-4">
                    <div className="text-[11px] font-semibold text-slate-500">Average Score</div>
                    <div className="text-2xl font-extrabold text-[#7C3AED]">
                      {Number(selectedQuizDetail.averageScorePercentage ?? 0).toFixed(2)}%
                    </div>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                    <div className="text-[11px] font-semibold text-emerald-700">Pass Rate</div>
                    <div className="text-2xl font-extrabold text-emerald-700">
                      {Number(selectedQuizDetail.passRate ?? 0).toFixed(2)}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                    <div className="text-slate-500">Total Attempts</div>
                    <div className="text-lg font-extrabold text-slate-950">
                      {selectedQuizDetail.totalAttempts}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                    <div className="text-slate-500">Evaluated</div>
                    <div className="text-lg font-extrabold text-slate-950">
                      {selectedQuizDetail.evaluatedAttempts}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3">
                    <div className="text-sky-700">In Progress</div>
                    <div className="text-lg font-extrabold text-sky-800">
                      {selectedQuizDetail.inProgressAttempts}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between">
                    <div>
                      <div className="text-emerald-700">Passed</div>
                      <div className="text-lg font-extrabold text-emerald-800">
                        {selectedQuizDetail.passedAttempts}
                      </div>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 flex items-center justify-between">
                    <div>
                      <div className="text-rose-700">Failed</div>
                      <div className="text-lg font-extrabold text-rose-800">
                        {selectedQuizDetail.failedAttempts}
                      </div>
                    </div>
                    <XCircle className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3">
                    <div className="text-amber-800">Timed Out</div>
                    <div className="text-lg font-extrabold text-amber-900">
                      {selectedQuizDetail.timedOutAttempts}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedQuizDetail(null)}
                className="px-5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
