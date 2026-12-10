'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import BrandLogo from '@/components/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { CourseResponse } from '@/types/course';
import {
  AdminStudentCourseProgressResponse,
  CourseProgressResponse,
  LessonProgressResponse,
} from '@/types/progress';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Loader2,
  Play,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';

const formatDuration = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${s}s`;
};

const GAUGE_RADIUS = 38;
const GAUGE_CIRC = 2 * Math.PI * GAUGE_RADIUS;

export default function ProgressHubPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  const [courseProgressList, setCourseProgressList] = useState<CourseProgressResponse[]>([]);
  const [recentActivity, setRecentActivity] = useState<LessonProgressResponse[]>([]);
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);
  const [expandedLessonsMap, setExpandedLessonsMap] = useState<
    Record<number, LessonProgressResponse[]>
  >({});
  const [loadingLessonsFor, setLoadingLessonsFor] = useState<number | null>(null);
  const [togglingLessonId, setTogglingLessonId] = useState<number | null>(null);

  // Admin oversight state
  const [adminCourses, setAdminCourses] = useState<CourseResponse[]>([]);
  const [selectedAdminCourseId, setSelectedAdminCourseId] = useState<string>('');
  const [adminStudentsProgress, setAdminStudentsProgress] = useState<
    AdminStudentCourseProgressResponse[]
  >([]);
  const [adminCourseLoading, setAdminCourseLoading] = useState(false);

  const [certificateCourse, setCertificateCourse] = useState<CourseProgressResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const loadStudentProgress = useCallback(async () => {
    const [overview, recent] = await Promise.all([
      api.getMyProgressOverview(),
      api.getMyRecentProgressActivity(),
    ]);
    setCourseProgressList(overview || []);
    setRecentActivity(recent || []);
  }, []);

  const loadAdminCourseOverview = useCallback(async (courseIdStr: string) => {
    if (!courseIdStr) {
      setAdminStudentsProgress([]);
      return;
    }
    setAdminCourseLoading(true);
    try {
      const rows = await api.getCourseProgressOverviewAdmin(Number(courseIdStr));
      setAdminStudentsProgress(rows || []);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to load course student progress.'));
    } finally {
      setAdminCourseLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const init = async () => {
      try {
        if (user.role === 'STUDENT') {
          const [overview, recent] = await Promise.all([
            api.getMyProgressOverview(),
            api.getMyRecentProgressActivity(),
          ]);
          if (!active) return;
          setCourseProgressList(overview || []);
          setRecentActivity(recent || []);
        } else if (user.role === 'ADMIN') {
          const allCourses = await api.getAllCoursesAdmin();
          if (!active) return;
          setAdminCourses(allCourses || []);
          if (allCourses && allCourses.length > 0) {
            const firstId = String(allCourses[0].id);
            setSelectedAdminCourseId(firstId);
            const rows = await api.getCourseProgressOverviewAdmin(allCourses[0].id);
            if (!active) return;
            setAdminStudentsProgress(rows || []);
          }
        }
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to load learning progress analytics.'));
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
    try {
      if (isStudent) {
        await loadStudentProgress();
      } else if (isAdmin) {
        await loadAdminCourseOverview(selectedAdminCourseId);
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to refresh progress.'));
    } finally {
      setRefreshing(false);
    }
  };

  const toggleExpandCourse = async (courseId: number) => {
    if (expandedCourseId === courseId) {
      setExpandedCourseId(null);
      return;
    }
    setExpandedCourseId(courseId);
    if (!expandedLessonsMap[courseId]) {
      setLoadingLessonsFor(courseId);
      try {
        const list = await api.getCourseProgress(courseId);
        setExpandedLessonsMap((prev) => ({ ...prev, [courseId]: list || [] }));
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load lesson breakdown.'));
      } finally {
        setLoadingLessonsFor(null);
      }
    }
  };

  const toggleLessonCompletion = async (courseId: number, lesson: LessonProgressResponse) => {
    setTogglingLessonId(lesson.lessonId);
    setError(null);
    try {
      const updated = lesson.completed
        ? await api.unmarkLessonCompleted(lesson.lessonId)
        : await api.markLessonCompleted(lesson.lessonId);

      setExpandedLessonsMap((prev) => ({
        ...prev,
        [courseId]: (prev[courseId] || []).map((l) =>
          l.lessonId === updated.lessonId ? updated : l
        ),
      }));
      await loadStudentProgress();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to update lesson status.'));
    } finally {
      setTogglingLessonId(null);
    }
  };

  const totals = useMemo(() => {
    const totalLessons = courseProgressList.reduce((acc, c) => acc + c.totalLessons, 0);
    const completedLessons = courseProgressList.reduce((acc, c) => acc + c.completedLessons, 0);
    const completedCourses = courseProgressList.filter(
      (c) => c.progressPercentage >= 100 || c.enrollmentStatus === 'COMPLETED'
    ).length;
    const totalSeconds = courseProgressList.reduce(
      (acc, c) => acc + (c.totalTimeSpentSeconds || 0),
      0
    );
    const overallPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    return { totalLessons, completedLessons, completedCourses, totalSeconds, overallPct };
  }, [courseProgressList]);

  const continueTarget = useMemo(() => {
    const withAccess = [...courseProgressList]
      .filter((c) => c.lastAccessedLessonId)
      .sort(
        (a, b) =>
          new Date(b.lastAccessedAt || 0).getTime() - new Date(a.lastAccessedAt || 0).getTime()
      );
    return withAccess[0] || courseProgressList[0] || null;
  }, [courseProgressList]);

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Top Banner */}
          <section className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-violet-400/15 blur-3xl" />

            <div className="relative z-10 space-y-2">
              <Link
                href={isAdmin ? '/admin/dashboard' : '/student/dashboard'}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7C3AED]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Dashboard</span>
              </Link>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider ml-2">
                <TrendingUp className="w-3.5 h-3.5" /> Learning Mastery Tracker
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
                {isAdmin ? (
                  <>
                    Student Progress <span className="text-[#7C3AED]">Oversight</span>
                  </>
                ) : (
                  <>
                    My Learning <span className="text-[#7C3AED]">Progress &amp; Certificates</span>
                  </>
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                {isAdmin
                  ? 'Monitor chapter-by-chapter completion rates, active study durations, and student mastery across every published curriculum.'
                  : 'Track chapter completions, study time, saved lecture notes, resume your latest session, and print earned certificates.'}
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
              <button
                type="button"
                disabled={refreshing || loading}
                onClick={handleRefresh}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <Link
                href={isAdmin ? '/admin/enrollments' : '/enrollments'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isAdmin ? 'Enrolled Persons' : 'My Enrollments'}</span>
              </Link>
            </div>
          </section>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="glass-card rounded-3xl py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <span className="text-xs font-semibold">Synchronizing progress metrics...</span>
            </div>
          ) : isAdmin ? (
            /* ================= ADMIN COURSE PROGRESS VIEW ================= */
            <section className="space-y-6">
              <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#7C3AED]" />
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-950">
                      Inspect Student Progress by Course
                    </h2>
                    <p className="text-xs text-slate-500">
                      Select any course to audit enrolled learners&apos; completion percentages and time spent
                    </p>
                  </div>
                </div>

                <select
                  value={selectedAdminCourseId}
                  onChange={(e) => {
                    setSelectedAdminCourseId(e.target.value);
                    loadAdminCourseOverview(e.target.value);
                  }}
                  className="px-4 py-2.5 text-xs rounded-xl glass-input text-slate-900 font-bold min-w-[260px]"
                >
                  {adminCourses.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      #{c.id} · {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="glass-card rounded-3xl overflow-hidden">
                {adminCourseLoading ? (
                  <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                    <span>Loading enrolled learners&apos; progress...</span>
                  </div>
                ) : adminStudentsProgress.length === 0 ? (
                  <div className="py-16 text-center space-y-2 text-slate-500">
                    <Users className="w-9 h-9 mx-auto text-slate-300" />
                    <p className="text-sm font-bold text-slate-800">No active enrollments in this course yet</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold">
                        <tr>
                          <th className="px-6 py-3.5">Student</th>
                          <th className="px-6 py-3.5">Status</th>
                          <th className="px-6 py-3.5">Lessons</th>
                          <th className="px-6 py-3.5">Completion Progress</th>
                          <th className="px-6 py-3.5">Study Time</th>
                          <th className="px-6 py-3.5">Last Activity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {adminStudentsProgress.map((row) => (
                          <tr key={row.studentId} className="hover:bg-violet-50/30">
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-900">{row.studentName}</div>
                              <div className="text-slate-500">{row.studentEmail}</div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-50 text-[#7C3AED] border border-violet-200">
                                {row.enrollmentStatus}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-bold text-slate-800">
                              {row.completedLessons} / {row.totalLessons}
                            </td>
                            <td className="px-6 py-4 w-56">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-[#7C3AED] to-emerald-500"
                                    style={{ width: `${Math.min(100, row.progressPercentage)}%` }}
                                  />
                                </div>
                                <span className="font-extrabold text-[#7C3AED] w-11 text-right">
                                  {Math.round(row.progressPercentage)}%
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 font-semibold text-slate-700">
                              {formatDuration(row.totalTimeSpentSeconds)}
                            </td>
                            <td className="px-6 py-4 text-slate-500">
                              {row.lastAccessedAt
                                ? new Date(row.lastAccessedAt).toLocaleString()
                                : 'Not started'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          ) : (
            /* ================= STUDENT PROGRESS HUB ================= */
            <>
              {/* KPI Strip + Overall Gauge */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="glass-card rounded-3xl p-5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">Overall Mastery</div>
                    <div className="text-3xl font-extrabold text-[#7C3AED] mt-1">
                      {totals.overallPct}%
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {totals.completedLessons} of {totals.totalLessons} chapters done
                    </div>
                  </div>
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <svg className="w-20 h-20 -rotate-90" viewBox="0 0 92 92">
                      <circle
                        cx="46"
                        cy="46"
                        r={GAUGE_RADIUS}
                        fill="transparent"
                        stroke="#EDE9FE"
                        strokeWidth="8"
                      />
                      <circle
                        cx="46"
                        cy="46"
                        r={GAUGE_RADIUS}
                        fill="transparent"
                        stroke="#7C3AED"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${(totals.overallPct / 100) * GAUGE_CIRC} ${GAUGE_CIRC}`}
                      />
                    </svg>
                    <span className="absolute text-xs font-extrabold text-slate-900">
                      {totals.overallPct}%
                    </span>
                  </div>
                </div>

                <div className="glass-card rounded-3xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">Active Tracks</span>
                    <span className="w-9 h-9 rounded-xl bg-violet-100 text-[#7C3AED] flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-slate-950">
                    {courseProgressList.length}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Courses with unlocked curriculum
                  </div>
                </div>

                <div className="glass-card rounded-3xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Certificates Ready
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Award className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-emerald-700">
                    {totals.completedCourses}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Courses finished at 100%
                  </div>
                </div>

                <div className="glass-card rounded-3xl p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">Study Duration</span>
                    <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-extrabold text-slate-950">
                    {formatDuration(totals.totalSeconds)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Logged inside Cinema Player
                  </div>
                </div>
              </section>

              {/* Resume Learning Spotlight */}
              {continueTarget && (
                <section className="rounded-3xl bg-gradient-to-r from-[#7C3AED] via-[#6D28D9] to-[#4C1D95] text-white p-6 sm:p-8 shadow-xl shadow-violet-900/15 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Continue Where You Left Off
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold">
                      {continueTarget.courseTitle}
                    </h2>
                    <p className="text-xs text-violet-100">
                      {continueTarget.lastAccessedLessonTitle
                        ? `Last studied: ${continueTarget.lastAccessedLessonTitle} · `
                        : ''}
                      {continueTarget.completedLessons} of {continueTarget.totalLessons} lessons done (
                      {Math.round(continueTarget.progressPercentage)}%)
                    </p>
                  </div>

                  <Link
                    href={
                      continueTarget.lastAccessedLessonId
                        ? `/courses/${continueTarget.courseId}/learn?lessonId=${continueTarget.lastAccessedLessonId}`
                        : `/courses/${continueTarget.courseId}/learn`
                    }
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#6D28D9] hover:bg-violet-50 text-xs font-extrabold shadow-lg shrink-0 self-start md:self-auto"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Resume Cinema Player</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </section>
              )}

              {/* Course Progress List */}
              <section className="space-y-4">
                <h2 className="text-lg font-extrabold text-slate-950">
                  Enrolled Curriculum Progress
                </h2>

                {courseProgressList.length === 0 ? (
                  <div className="glass-card rounded-3xl p-12 text-center space-y-3">
                    <BookOpen className="w-10 h-10 text-violet-300 mx-auto" />
                    <h3 className="text-base font-extrabold text-slate-950">
                      No active courses to track yet
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Enroll in any published course (or complete payment for pending tuition) to
                      start tracking lesson completions and study notes.
                    </p>
                    <Link
                      href="/courses"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
                    >
                      <span>Explore Courses</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {courseProgressList.map((cp) => {
                      const expanded = expandedCourseId === cp.courseId;
                      const pct = Math.round(cp.progressPercentage);
                      const isFinished =
                        (cp.totalLessons > 0 && pct >= 100) ||
                        cp.enrollmentStatus === 'COMPLETED';
                      const lessonItems = expandedLessonsMap[cp.courseId] || [];

                      return (
                        <div
                          key={cp.courseId}
                          className="glass-card rounded-3xl overflow-hidden border border-violet-100"
                        >
                          <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                            <div className="space-y-2 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {cp.category && (
                                  <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200">
                                    {cp.category}
                                  </span>
                                )}
                                {cp.level && (
                                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                    {cp.level}
                                  </span>
                                )}
                                {isFinished && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <Award className="w-3 h-3" /> Completed
                                  </span>
                                )}
                              </div>

                              <h3 className="text-lg font-extrabold text-slate-950">
                                {cp.courseTitle}
                              </h3>

                              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                                <span>
                                  <strong className="text-slate-900">{cp.completedLessons}</strong> /{' '}
                                  {cp.totalLessons} Lessons Done
                                </span>
                                <span>
                                  Study Time:{' '}
                                  <strong className="text-slate-900">
                                    {formatDuration(cp.totalTimeSpentSeconds)}
                                  </strong>
                                </span>
                                {cp.lastAccessedAt && (
                                  <span>
                                    Last studied{' '}
                                    {new Date(cp.lastAccessedAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>

                              <div className="pt-1 max-w-xl flex items-center gap-3">
                                <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-[#7C3AED] to-emerald-500 transition-all duration-300"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="text-xs font-extrabold text-[#7C3AED] w-10">
                                  {pct}%
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {isFinished && (
                                <button
                                  type="button"
                                  onClick={() => setCertificateCourse(cp)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                                >
                                  <Award className="w-3.5 h-3.5" />
                                  <span>Certificate</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => toggleExpandCourse(cp.courseId)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold cursor-pointer"
                              >
                                <span>{expanded ? 'Hide Modules' : 'Lesson Breakdown'}</span>
                                {expanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <Link
                                href={`/courses/${cp.courseId}/learn`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>Launch Player</span>
                              </Link>
                            </div>
                          </div>

                          {expanded && (
                            <div className="border-t border-slate-100 bg-[#FAF8FF]/60 p-5 space-y-3">
                              {loadingLessonsFor === cp.courseId ? (
                                <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                                  <Loader2 className="w-4 h-4 animate-spin text-[#7C3AED]" />
                                  <span>Loading lesson checklist...</span>
                                </div>
                              ) : lessonItems.length === 0 ? (
                                <p className="text-xs text-slate-500 text-center py-4">
                                  Open any lesson inside Cinema Player to start logging completion &amp;
                                  notes.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {lessonItems.map((ls) => (
                                    <div
                                      key={ls.lessonId}
                                      className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                          <span className="text-[11px] font-mono text-slate-400">
                                            #{ls.lessonOrder}
                                          </span>
                                          <span className="text-xs font-bold text-slate-900">
                                            {ls.lessonTitle}
                                          </span>
                                          {ls.completed && (
                                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                              Done
                                            </span>
                                          )}
                                        </div>
                                        {ls.notes && (
                                          <p className="text-[11px] text-slate-600 line-clamp-1">
                                            Note: {ls.notes}
                                          </p>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-2 self-end sm:self-auto">
                                        <span className="text-[11px] text-slate-400">
                                          {formatDuration(ls.timeSpentSeconds)}
                                        </span>
                                        <button
                                          type="button"
                                          disabled={togglingLessonId === ls.lessonId}
                                          onClick={() => toggleLessonCompletion(cp.courseId, ls)}
                                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer disabled:opacity-60 ${
                                            ls.completed
                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-rose-50 hover:text-rose-700'
                                              : 'bg-white text-slate-700 border-slate-200 hover:border-[#7C3AED] hover:text-[#7C3AED]'
                                          }`}
                                        >
                                          <CheckCircle2 className="w-3 h-3" />
                                          <span>{ls.completed ? 'Completed' : 'Mark Done'}</span>
                                        </button>
                                        <Link
                                          href={`/courses/${cp.courseId}/learn?lessonId=${ls.lessonId}`}
                                          className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-[#7C3AED] text-white text-[11px] font-bold transition-colors"
                                        >
                                          Open
                                        </Link>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Recent Lesson Activity */}
              {recentActivity.length > 0 && (
                <section className="glass-card rounded-3xl p-6 space-y-4">
                  <h2 className="text-base font-extrabold text-slate-950">
                    Recent Study Timeline
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {recentActivity.slice(0, 6).map((act) => (
                      <Link
                        key={act.lessonId}
                        href={
                          act.courseId
                            ? `/courses/${act.courseId}/learn?lessonId=${act.lessonId}`
                            : '/courses'
                        }
                        className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#7C3AED] transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase text-[#7C3AED] truncate">
                            {act.courseTitle || 'Course Chapter'}
                          </span>
                          {act.completed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs font-extrabold text-slate-950 line-clamp-1">
                          {act.lessonTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center justify-between">
                          <span>{formatDuration(act.timeSpentSeconds)} studied</span>
                          <span>
                            {act.lastAccessedAt
                              ? new Date(act.lastAccessedAt).toLocaleDateString()
                              : ''}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Printable Certificate Preview Modal */}
      {certificateCourse && (
        <div
          onClick={() => setCertificateCourse(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[2rem] border-4 border-violet-200 max-w-xl w-full p-8 space-y-6 shadow-2xl text-center relative"
          >
            <button
              type="button"
              onClick={() => setCertificateCourse(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex justify-center">
              <BrandLogo variant="badge" />
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7C3AED]">
                WRITE SOMETHING Certificate of Mastery
              </span>
              <h3 className="text-2xl font-extrabold text-slate-950">
                {user?.fullName || user?.email}
              </h3>
              <p className="text-xs text-slate-500">
                has successfully completed 100% of required curriculum chapters for
              </p>
              <p className="text-lg font-extrabold text-[#6D28D9] pt-1">
                {certificateCourse.courseTitle}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">Modules Completed</span>
                <span className="font-extrabold text-slate-900">
                  {certificateCourse.completedLessons}/{certificateCourse.totalLessons}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Study Hours</span>
                <span className="font-extrabold text-slate-900">
                  {formatDuration(certificateCourse.totalTimeSpentSeconds)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Certificate ID</span>
                <span className="font-mono font-bold text-[#7C3AED]">
                  PS-{certificateCourse.courseId}-{user?.id}
                </span>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setCertificateCourse(null)}
                className="px-5 py-2.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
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
