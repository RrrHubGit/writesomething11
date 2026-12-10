'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import PaymentCheckoutModal from '@/components/PaymentCheckoutModal';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { CourseResponse } from '@/types/course';
import { EnrollmentResponse, EnrollmentStatus } from '@/types/enrollment';
import { CourseProgressResponse } from '@/types/progress';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';

type StatusTab = 'ALL' | EnrollmentStatus;

export default function StudentEnrollmentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [publishedCourses, setPublishedCourses] = useState<CourseResponse[]>([]);
  const [progressByCourse, setProgressByCourse] = useState<Record<number, CourseProgressResponse>>(
    {}
  );
  const [checkoutTarget, setCheckoutTarget] = useState<{
    courseId: number;
    courseTitle: string;
    courseCategory?: string;
    courseLevel?: string;
    coursePrice: number;
    enrollmentId?: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyCourseId, setBusyCourseId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<EnrollmentResponse | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const fetchData = useCallback(async () => {
    const [courseList, myEnrollments, myProgress] = await Promise.all([
      api.getPublishedCourses().catch(() => [] as CourseResponse[]),
      isStudent ? api.getMyEnrollments() : Promise.resolve([] as EnrollmentResponse[]),
      isStudent ? api.getMyProgressOverview().catch(() => [] as CourseProgressResponse[]) : Promise.resolve([]),
    ]);
    setPublishedCourses(courseList || []);
    setEnrollments(myEnrollments || []);
    const pMap: Record<number, CourseProgressResponse> = {};
    for (const p of myProgress || []) {
      pMap[p.courseId] = p;
    }
    setProgressByCourse(pMap);
  }, [isStudent]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const init = async () => {
      try {
        const [courseList, myEnrollments, myProgress] = await Promise.all([
          api.getPublishedCourses().catch(() => [] as CourseResponse[]),
          user.role === 'STUDENT'
            ? api.getMyEnrollments()
            : Promise.resolve([] as EnrollmentResponse[]),
          user.role === 'STUDENT'
            ? api.getMyProgressOverview().catch(() => [] as CourseProgressResponse[])
            : Promise.resolve([] as CourseProgressResponse[]),
        ]);
        if (!active) return;
        setPublishedCourses(courseList || []);
        setEnrollments(myEnrollments || []);
        const pMap: Record<number, CourseProgressResponse> = {};
        for (const p of myProgress || []) {
          pMap[p.courseId] = p;
        }
        setProgressByCourse(pMap);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load your course enrollments.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [user]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    setFeedback(null);
    try {
      await fetchData();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to refresh enrollments.'));
    } finally {
      setRefreshing(false);
    }
  };

  const handleEnrollOrReenroll = async (courseId: number, courseTitle: string) => {
    setBusyCourseId(courseId);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.enrollInCourse(courseId);
      setEnrollments((prev) => {
        const exists = prev.some((e) => e.enrollmentId === updated.enrollmentId || e.courseId === courseId);
        if (exists) {
          return prev.map((e) => (e.courseId === courseId ? updated : e));
        }
        return [updated, ...prev];
      });
      setFeedback(
        updated.status === 'ACTIVE'
          ? `Enrolled in "${courseTitle}"! Full lessons are now unlocked.`
          : `Enrollment registered for "${courseTitle}" (Status: ${updated.status}).`
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to enroll in course.'));
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.cancelEnrollment(cancelTarget.enrollmentId);
      setEnrollments((prev) =>
        prev.map((e) => (e.enrollmentId === updated.enrollmentId ? updated : e))
      );
      setFeedback(`Cancelled enrollment for "${cancelTarget.courseTitle}".`);
      setCancelTarget(null);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Could not cancel this enrollment.'));
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const activeCount = enrollments.filter((e) => e.status === 'ACTIVE').length;
  const completedCount = enrollments.filter((e) => e.status === 'COMPLETED').length;
  const pendingCount = enrollments.filter((e) => e.status === 'PENDING_PAYMENT').length;
  const cancelledCount = enrollments.filter((e) => e.status === 'CANCELLED').length;
  const completionPct =
    enrollments.length > 0 ? Math.round((completedCount / enrollments.length) * 100) : 0;

  const filteredEnrollments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrollments.filter((e) => {
      if (statusTab !== 'ALL' && e.status !== statusTab) return false;
      if (!q) return true;
      return (
        e.courseTitle.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.level.toLowerCase().includes(q) ||
        String(e.enrollmentId).includes(q) ||
        String(e.courseId).includes(q)
      );
    });
  }, [enrollments, statusTab, searchQuery]);

  const discoverableCourses = useMemo(() => {
    const activeSet = new Set(
      enrollments
        .filter((e) => e.status !== 'CANCELLED')
        .map((e) => e.courseId)
    );
    return publishedCourses.filter((c) => !activeSet.has(c.id));
  }, [publishedCourses, enrollments]);

  const getStatusMeta = (status: EnrollmentStatus) => {
    switch (status) {
      case 'ACTIVE':
        return {
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          bar: 'from-emerald-500 to-teal-500',
          label: 'Active Access',
        };
      case 'COMPLETED':
        return {
          badge: 'bg-violet-100 text-[#6D28D9] border-violet-200',
          bar: 'from-[#7C3AED] to-indigo-500',
          label: 'Completed',
        };
      case 'PENDING_PAYMENT':
        return {
          badge: 'bg-amber-50 text-amber-800 border-amber-200',
          bar: 'from-amber-400 to-orange-500',
          label: 'Pending Payment',
        };
      case 'CANCELLED':
      default:
        return {
          badge: 'bg-rose-50 text-rose-700 border-rose-200',
          bar: 'from-rose-400 to-rose-500',
          label: 'Cancelled',
        };
    }
  };

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {/* Header Hero Card */}
          <section className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 relative overflow-hidden space-y-6">
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-violet-400/15 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <Link
                  href={isAdmin ? '/admin/dashboard' : '/student/dashboard'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7C3AED] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Dashboard</span>
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                    <GraduationCap className="w-3.5 h-3.5" /> Learning Enrollments
                  </span>
                  {isStudent && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                      {completionPct}% Track Completion
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
                  My Course <span className="text-[#7C3AED]">Enrollments</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                  Track your active courses, payment verification status, completed tracks, and
                  launch directly into interactive lessons or enroll in new curricula.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                {isAdmin && (
                  <Link
                    href="/admin/enrollments"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Admin Enrollment Console</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>

                {isStudent && (
                  <>
                    <Link
                      href="/progress"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-800 hover:text-[#7C3AED] text-xs font-bold transition-all"
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-[#7C3AED]" />
                      <span>Progress Hub</span>
                    </Link>
                    <Link
                      href="/payments"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-800 hover:text-[#7C3AED] text-xs font-bold transition-all"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-[#7C3AED]" />
                      <span>Payments</span>
                    </Link>
                  </>
                )}

                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Browse All Courses</span>
                </Link>
              </div>
            </div>

            {isAdmin && (
              <div className="relative z-10 p-4 rounded-2xl bg-violet-50 border border-violet-200 text-xs text-slate-700 flex items-center justify-between gap-3">
                <span>
                  You are signed in as an <strong>Administrator</strong>. Only student accounts hold
                  personal course enrollments—use the Admin Enrollment Console to inspect and
                  manage all student enrollments.
                </span>
                <Link
                  href="/admin/enrollments"
                  className="px-4 py-2 rounded-full bg-[#7C3AED] text-white font-bold shrink-0"
                >
                  Open Admin Enrollments
                </Link>
              </div>
            )}

            {/* KPI Strip */}
            {isStudent && (
              <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Total Enrollments
                    </div>
                    <div className="text-2xl font-extrabold text-slate-950 mt-0.5">
                      {enrollments.length}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-700">Active</div>
                    <div className="text-2xl font-extrabold text-emerald-800 mt-0.5">
                      {activeCount}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-[#7C3AED]">Completed</div>
                    <div className="text-2xl font-extrabold text-[#5B21B6] mt-0.5">
                      {completedCount}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-800">
                      Pending Payment
                    </div>
                    <div className="text-2xl font-extrabold text-amber-900 mt-0.5">
                      {pendingCount}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
              </div>
            )}
          </section>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="font-semibold">{feedback}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Student Enrolled Courses Section */}
          {isStudent && (
            <section className="space-y-5">
              <div className="glass-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: 'ALL', label: `All (${enrollments.length})` },
                      { key: 'ACTIVE', label: `Active (${activeCount})` },
                      { key: 'PENDING_PAYMENT', label: `Pending Pay (${pendingCount})` },
                      { key: 'COMPLETED', label: `Completed (${completedCount})` },
                      { key: 'CANCELLED', label: `Cancelled (${cancelledCount})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusTab(tab.key)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        statusTab === tab.key
                          ? 'bg-[#7C3AED] text-white shadow-sm shadow-violet-600/20'
                          : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300 hover:text-[#7C3AED]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search enrolled courses..."
                    className="pl-9 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 w-full sm:w-64"
                  />
                </div>
              </div>

              {loading ? (
                <div className="glass-card rounded-3xl py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED]" />
                  <span className="text-xs font-semibold">Loading your course enrollments...</span>
                </div>
              ) : filteredEnrollments.length === 0 ? (
                <div className="glass-card rounded-3xl py-16 px-6 text-center space-y-3">
                  <BookOpen className="w-10 h-10 text-violet-300 mx-auto" />
                  <h2 className="text-lg font-extrabold text-slate-950">
                    {enrollments.length === 0
                      ? 'You have not enrolled in any courses yet'
                      : 'No enrollments match this filter'}
                  </h2>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {enrollments.length === 0
                      ? 'Pick any published curriculum below or explore the full catalog to get started.'
                      : 'Switch status tabs or clear your search query.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEnrollments.map((en) => {
                    const meta = getStatusMeta(en.status);
                    const canCancel =
                      en.status === 'ACTIVE' || en.status === 'PENDING_PAYMENT';
                    const canReenroll = en.status === 'CANCELLED';
                    const courseObj = publishedCourses.find((c) => c.id === en.courseId);
                    const prog = progressByCourse[en.courseId];

                    return (
                      <div
                        key={en.enrollmentId}
                        className="glass-card rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden"
                      >
                        <div
                          className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${meta.bar}`}
                        />

                        <div className="space-y-3 pt-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 truncate max-w-[160px]">
                              {en.category}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${meta.badge}`}
                            >
                              {meta.label}
                            </span>
                          </div>

                          <div>
                            <span className="text-[11px] font-mono text-slate-400">
                              Enrollment #{en.enrollmentId} · {en.level}
                            </span>
                            <h3 className="text-lg font-extrabold text-slate-950 line-clamp-2 mt-0.5">
                              {en.courseTitle}
                            </h3>
                          </div>

                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                            <span>
                              Enrolled{' '}
                              {en.enrolledAt
                                ? new Date(en.enrolledAt).toLocaleDateString()
                                : 'Recently'}
                            </span>
                          </div>

                          {prog && prog.totalLessons > 0 && (
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] font-bold text-slate-600">
                                <span>
                                  {prog.completedLessons}/{prog.totalLessons} Lessons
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

                          {en.status === 'PENDING_PAYMENT' && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800 flex items-center justify-between gap-2">
                              <span>Complete tuition checkout to unlock chapters.</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-5 mt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <Link
                            href={`/courses/${en.courseId}`}
                            className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-violet-50 text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-colors"
                          >
                            Syllabus
                          </Link>

                          <div className="flex items-center gap-2">
                            {en.status === 'PENDING_PAYMENT' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setCheckoutTarget({
                                    courseId: en.courseId,
                                    courseTitle: en.courseTitle,
                                    courseCategory: en.category,
                                    courseLevel: en.level,
                                    coursePrice: Number(courseObj?.price || 0),
                                    enrollmentId: en.enrollmentId,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>Pay Now</span>
                              </button>
                            ) : canReenroll ? (
                              <button
                                type="button"
                                disabled={busyCourseId === en.courseId}
                                onClick={() =>
                                  handleEnrollOrReenroll(en.courseId, en.courseTitle)
                                }
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                              >
                                {busyCourseId === en.courseId ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5" />
                                )}
                                <span>Re-Enroll</span>
                              </button>
                            ) : (
                              <Link
                                href={`/courses/${en.courseId}/learn`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>Open Player</span>
                              </Link>
                            )}

                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(en)}
                                title="Cancel Enrollment"
                                className="p-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Quick Discover & Instant Enroll Shelf */}
          {discoverableCourses.length > 0 && (
            <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                    Recommended Curricula
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-950 mt-0.5">
                    Discover More Published Courses
                  </h2>
                </div>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#7C3AED] hover:underline"
                >
                  <span>Full Course Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {discoverableCourses.slice(0, 6).map((c) => {
                  const isFree = !c.price || Number(c.price) === 0;
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl bg-[#FAF8FF]/80 border border-violet-100 p-5 flex flex-col justify-between space-y-4 hover:border-violet-300 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                          <span className="text-[#7C3AED] truncate">{c.category}</span>
                          <span className="text-slate-500">{c.level}</span>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-950 line-clamp-2">
                          {c.title}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {c.description || 'Structured video lessons and assessments.'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-violet-100">
                        <span className="text-sm font-extrabold text-slate-950">
                          {isFree ? (
                            <span className="text-emerald-600">Free Access</span>
                          ) : (
                            `$${Number(c.price).toFixed(2)}`
                          )}
                        </span>

                        {isStudent ? (
                          isFree ? (
                            <button
                              type="button"
                              disabled={busyCourseId === c.id}
                              onClick={() => handleEnrollOrReenroll(c.id, c.title)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                            >
                              {busyCourseId === c.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
                              <span>Enroll Free</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setCheckoutTarget({
                                  courseId: c.id,
                                  courseTitle: c.title,
                                  courseCategory: c.category,
                                  courseLevel: c.level,
                                  coursePrice: Number(c.price || 0),
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Enroll &amp; Pay</span>
                            </button>
                          )
                        ) : (
                          <Link
                            href={`/courses/${c.id}`}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-[#7C3AED]"
                          >
                            <span>View</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Cancel Enrollment Confirmation Modal */}
      {cancelTarget && (
        <div
          onClick={() => {
            if (!cancelling) setCancelTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-rose-200 p-7 max-w-md w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">Cancel Enrollment</h3>
                  <p className="text-xs text-slate-500">{cancelTarget.courseTitle}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 leading-relaxed">
              Cancelling revokes active lesson access for this course. You can re-enroll anytime
              from this page or the course catalog.
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Keep Enrollment
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {cancelling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{cancelling ? 'Cancelling...' : 'Yes, Cancel'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {checkoutTarget && (
        <PaymentCheckoutModal
          open={Boolean(checkoutTarget)}
          onClose={() => setCheckoutTarget(null)}
          courseId={checkoutTarget.courseId}
          courseTitle={checkoutTarget.courseTitle}
          courseCategory={checkoutTarget.courseCategory}
          courseLevel={checkoutTarget.courseLevel}
          coursePrice={checkoutTarget.coursePrice}
          enrollmentId={checkoutTarget.enrollmentId}
          defaultBillingName={user?.fullName}
          defaultBillingEmail={user?.email}
          onPaymentSuccess={async () => {
            await fetchData();
            setFeedback(
              `Payment verified! "${checkoutTarget.courseTitle}" is now ACTIVE and unlocked.`
            );
          }}
        />
      )}
    </ProtectedRoute>
  );
}
