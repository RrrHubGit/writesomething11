'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { CourseResponse } from '@/types/course';
import { LessonResponse } from '@/types/lesson';
import { QuizResponse } from '@/types/quiz';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  Loader2,
  Lock,
  PlusCircle,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';

interface EnrichedQuiz extends QuizResponse {
  courseId: number;
  courseTitle: string;
  lessonTitle: string;
  lessonOrder: number;
}

function QuizzesCatalogContent() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const initialLessonId = searchParams.get('lessonId') || 'ALL';

  const [quizzes, setQuizzes] = useState<EnrichedQuiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(initialLessonId);

  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (authLoading || !user) {
      return;
    }

    let active = true;
    const loadRealQuizzes = async () => {
      try {
        const courses = await (isAdmin
          ? api.getAllCoursesAdmin().catch(() => api.getPublishedCourses())
          : api.getPublishedCourses());

        const lessonBuckets = await Promise.allSettled(
          (courses || []).map(async (course: CourseResponse) => {
            const lessons = await api.getLessonsByCourse(course.id);
            return (lessons || []).map((lesson: LessonResponse) => ({
              course,
              lesson,
            }));
          })
        );

        const accessibleLessons: { course: CourseResponse; lesson: LessonResponse }[] = [];
        for (const res of lessonBuckets) {
          if (res.status === 'fulfilled') accessibleLessons.push(...res.value);
        }

        const quizBuckets = await Promise.allSettled(
          accessibleLessons.map(async ({ course, lesson }) => {
            const list = isAdmin
              ? await api.getAdminQuizzesByLesson(lesson.id)
              : await api.getPublishedQuizzesByLesson(lesson.id);
            return (list || []).map((q) => ({
              ...q,
              courseId: course.id,
              courseTitle: course.title,
              lessonTitle: lesson.title,
              lessonOrder: lesson.lessonOrder,
            }));
          })
        );

        const merged: EnrichedQuiz[] = [];
        const seenIds = new Set<number>();
        for (const res of quizBuckets) {
          if (res.status === 'fulfilled') {
            for (const q of res.value) {
              if (!seenIds.has(q.id)) {
                seenIds.add(q.id);
                merged.push(q);
              }
            }
          }
        }

        merged.sort((a, b) => a.courseTitle.localeCompare(b.courseTitle) || a.lessonOrder - b.lessonOrder);

        if (!active) return;
        setQuizzes(merged);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load available quizzes.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadRealQuizzes();
    return () => {
      active = false;
    };
  }, [authLoading, user, isAdmin]);

  const lessonFilterOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const q of quizzes) {
      map.set(q.lessonId, `${q.courseTitle} — Ch. ${q.lessonOrder}: ${q.lessonTitle}`);
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [quizzes]);

  const filteredQuizzes = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return quizzes.filter((item) => {
      if (selectedLessonId !== 'ALL' && String(item.lessonId) !== selectedLessonId) {
        return false;
      }
      if (!qLower) return true;
      return (
        item.title.toLowerCase().includes(qLower) ||
        (item.description && item.description.toLowerCase().includes(qLower)) ||
        item.courseTitle.toLowerCase().includes(qLower) ||
        item.lessonTitle.toLowerCase().includes(qLower)
      );
    });
  }, [quizzes, selectedLessonId, searchQuery]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-violet-100 bg-white py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Timed Exam Strategy Assessments
            </span>
            {isAdmin && (
              <Link
                href="/admin/quizzes"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Manage &amp; Add Quizzes</span>
              </Link>
            )}
          </div>

          <div className="space-y-2 max-w-2xl mx-auto">
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight">
              Timed Assessments &amp;{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7C3AED] to-indigo-600">
                Mastery Checks
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Practice under real time limits with automatic answer saving, instant grading, and passing score benchmarks linked to your course modules.
            </p>
          </div>

          {user && (
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row gap-3 pt-2">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7C3AED]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search quizzes by course, chapter, or topic..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-slate-50 border border-violet-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              {lessonFilterOptions.length > 0 && (
                <select
                  value={selectedLessonId}
                  onChange={(e) => setSelectedLessonId(e.target.value)}
                  aria-label="Filter by lesson"
                  className="px-4 py-2.5 rounded-full bg-slate-50 border border-violet-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value="ALL">All Accessible Lessons</option>
                  {lessonFilterOptions.map((opt) => (
                    <option key={opt.id} value={String(opt.id)}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              {(selectedLessonId !== 'ALL' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLessonId('ALL');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Reset
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {authLoading || (Boolean(user) && loading) ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
            <p className="text-xs font-semibold">Loading lesson assessments...</p>
          </div>
        ) : !user ? (
          <div className="rounded-3xl bg-white border border-violet-200 p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-5 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-violet-50 border border-violet-200 text-[#7C3AED] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-slate-950">
                Sign In to Access Timed Assessments
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Timed quizzes belong to enrolled courses and free-preview chapters so scores and attempt histories are saved to your account.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
              >
                <span>Sign In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/courses"
                className="px-6 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                Browse Courses
              </Link>
            </div>
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5 max-w-2xl mx-auto">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="rounded-3xl bg-white border border-violet-200/80 p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
            <FileCheck2 className="w-10 h-10 text-violet-300 mx-auto" />
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-950">No Quizzes Found</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {quizzes.length === 0
                  ? 'No published assessments exist yet in your unlocked lessons. Enroll in a course or check back once an administrator publishes lesson quizzes.'
                  : 'No published quizzes matched your current filter.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {isAdmin && (
                <Link
                  href="/admin/quizzes"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white text-xs font-bold"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create Quiz in Admin Studio</span>
                </Link>
              )}
              <Link
                href="/courses"
                className="px-5 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold"
              >
                Explore Courses
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="group rounded-3xl bg-white border border-violet-100 hover:border-[#7C3AED] shadow-sm hover:shadow-xl hover:shadow-violet-600/10 hover:-translate-y-1 transition-all p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200 text-[10px] font-bold truncate max-w-[175px]">
                      {quiz.courseTitle}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${
                        quiz.published
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {quiz.published ? 'Published' : 'Draft'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2">
                      {quiz.title}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500 mt-1">
                      Ch. {quiz.lessonOrder}: {quiz.lessonTitle}
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {quiz.description || 'Timed checkpoint assessment for this lesson.'}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                      {quiz.timeLimitMinutes} mins
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Target className="w-3.5 h-3.5 text-emerald-600" />
                      Pass: {quiz.passingScore}%
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#7C3AED]" />
                      {quiz.maxAttempts} attempts
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                      Lesson #{quiz.lessonId}
                    </span>
                  </div>
                </div>

                {isAdmin ? (
                  <Link
                    href="/admin/quizzes"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Manage in Studio</span>
                  </Link>
                ) : (
                  <Link
                    href={`/quizzes/${quiz.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 transition-all"
                  >
                    <span>Open Assessment</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function QuizzesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF] text-slate-500 text-xs">
          <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED] mr-2" />
          Loading timed assessments...
        </div>
      }
    >
      <QuizzesCatalogContent />
    </Suspense>
  );
}
