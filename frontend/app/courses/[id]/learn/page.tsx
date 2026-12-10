'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { CourseResponse } from '@/types/course';
import { LessonResponse } from '@/types/lesson';
import { CourseProgressResponse, LessonProgressResponse } from '@/types/progress';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  FileText,
  Loader2,
  Play,
  Save,
  Sparkles,
} from 'lucide-react';

const formatDuration = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${s % 60}s`;
  return `${s}s`;
};

function CinemaPlayerContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string | undefined;
  const requestedLessonId = searchParams.get('lessonId');
  const { user, loading: authLoading } = useAuth();

  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [lessons, setLessons] = useState<LessonResponse[]>([]);
  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  const [progressMap, setProgressMap] = useState<Record<number, LessonProgressResponse>>({});
  const [summary, setSummary] = useState<CourseProgressResponse | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [studyNotes, setStudyNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);

  const sessionStartRef = useRef<number>(0);

  const refreshSummary = useCallback(async (courseIdNum: number) => {
    try {
      const sum = await api.getCourseProgressSummary(courseIdNum);
      setSummary(sum);
    } catch {
      // Summary requires active/completed enrollment or admin preview
    }
  }, []);

  const selectLesson = useCallback(
    (nextIdx: number) => {
      setCurrentLessonIdx(nextIdx);
      const target = lessons[nextIdx];
      setStudyNotes(target ? progressMap[target.id]?.notes || '' : '');
      setProgressError(null);
      setFeedback(null);
    },
    [lessons, progressMap]
  );

  useEffect(() => {
    if (!id || authLoading) return;
    let active = true;
    const courseIdNum = Number(id);

    const loadContent = async () => {
      setLoading(true);
      try {
        const [courseRes, lessonRes, progressList, summaryRes] = await Promise.all([
          api.getCourseById(courseIdNum).catch(() => null),
          api.getLessonsByCourse(courseIdNum).catch(() => [] as LessonResponse[]),
          user ? api.getCourseProgress(courseIdNum).catch(() => [] as LessonProgressResponse[]) : Promise.resolve([]),
          user ? api.getCourseProgressSummary(courseIdNum).catch(() => null) : Promise.resolve(null),
        ]);

        if (!active) return;

        setCourse(courseRes);
        const orderedLessons = [...(lessonRes || [])].sort(
          (a, b) => (a.lessonOrder ?? 0) - (b.lessonOrder ?? 0)
        );
        setLessons(orderedLessons);

        const map: Record<number, LessonProgressResponse> = {};
        for (const p of progressList || []) {
          map[p.lessonId] = p;
        }
        setProgressMap(map);
        setSummary(summaryRes);

        if (orderedLessons.length > 0) {
          let startIdx = 0;
          if (requestedLessonId) {
            const matchedIdx = orderedLessons.findIndex(
              (l) => l.id === Number(requestedLessonId)
            );
            if (matchedIdx >= 0) startIdx = matchedIdx;
          } else if (summaryRes?.lastAccessedLessonId) {
            const resumeIdx = orderedLessons.findIndex(
              (l) => l.id === summaryRes.lastAccessedLessonId
            );
            if (resumeIdx >= 0) startIdx = resumeIdx;
          }
          setCurrentLessonIdx(startIdx);
          setStudyNotes(map[orderedLessons[startIdx].id]?.notes || '');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadContent();
    return () => {
      active = false;
    };
  }, [id, user, authLoading, requestedLessonId]);

  const activeLesson = lessons[currentLessonIdx];

  // Record access whenever active lesson changes
  useEffect(() => {
    if (!activeLesson || !user) return;
    sessionStartRef.current = Date.now();

    let active = true;
    api
      .recordLessonAccess(activeLesson.id)
      .then((res) => {
        if (!active) return;
        setProgressMap((prev) => ({ ...prev, [res.lessonId]: res }));
        if (res.notes !== undefined && res.notes !== null) {
          setStudyNotes((curr) => (curr ? curr : res.notes || ''));
        }
      })
      .catch(() => {
        // Ignore if free preview / awaiting enrollment
      });

    return () => {
      active = false;
    };
  }, [activeLesson, user]);

  const consumeElapsedSeconds = () => {
    const now = Date.now();
    const start = sessionStartRef.current || now;
    const elapsed = Math.floor((now - start) / 1000);
    sessionStartRef.current = now;
    return Math.min(Math.max(elapsed, 0), 3600);
  };

  const handleToggleComplete = async (lesson: LessonResponse) => {
    if (!user) {
      setProgressError('Sign in to save your lesson progress.');
      return;
    }

    setTogglingId(lesson.id);
    setProgressError(null);
    setFeedback(null);

    try {
      const elapsed = consumeElapsedSeconds();
      if (elapsed > 1) {
        await api.updateLessonStudyState(lesson.id, { addSeconds: elapsed }).catch(() => null);
      }

      const currentlyDone = Boolean(progressMap[lesson.id]?.completed);
      const updated = currentlyDone
        ? await api.unmarkLessonCompleted(lesson.id)
        : await api.markLessonCompleted(lesson.id);

      setProgressMap((prev) => ({ ...prev, [updated.lessonId]: updated }));
      if (course?.id) {
        await refreshSummary(course.id);
      } else if (id) {
        await refreshSummary(Number(id));
      }

      setFeedback(
        updated.completed
          ? `"${lesson.title}" marked as completed!`
          : `"${lesson.title}" unmarked.`
      );
    } catch (err: unknown) {
      setProgressError(
        err instanceof Error
          ? err.message
          : 'Active course enrollment is required to record lesson progress.'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!activeLesson || !user) return;
    setSavingNotes(true);
    setProgressError(null);
    setFeedback(null);
    try {
      const elapsed = consumeElapsedSeconds();
      const updated = await api.updateLessonStudyState(activeLesson.id, {
        notes: studyNotes,
        addSeconds: elapsed > 0 ? elapsed : undefined,
      });
      setProgressMap((prev) => ({ ...prev, [updated.lessonId]: updated }));
      if (id) await refreshSummary(Number(id));
      setFeedback('Personal study notes & session time saved.');
    } catch (err: unknown) {
      setProgressError(
        err instanceof Error ? err.message : 'Unable to save notes for this lesson.'
      );
    } finally {
      setSavingNotes(false);
    }
  };

  const completedCount = useMemo(() => {
    if (summary && summary.totalLessons >= lessons.length) {
      return summary.completedLessons;
    }
    return lessons.filter((l) => progressMap[l.id]?.completed).length;
  }, [summary, lessons, progressMap]);

  const totalCount = summary?.totalLessons || lessons.length;
  const progressPct = useMemo(() => {
    if (typeof summary?.progressPercentage === 'number' && summary.totalLessons > 0) {
      return Math.round(summary.progressPercentage);
    }
    return totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  }, [summary, totalCount, completedCount]);

  const getEmbedUrl = (url?: string) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) {
      const vId = url.split('v=')[1]?.split('&')[0];
      return `https://www.youtube.com/embed/${vId}?rel=0`;
    }
    if (url.includes('youtu.be/')) {
      const vId = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${vId}?rel=0`;
    }
    return url;
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#07080A] text-stone-100 gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-violet-500" />
        <p className="text-stone-400 text-sm font-medium">
          Entering Cinema Learning Experience...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07080A] text-stone-100 flex flex-col">
      {/* Top Header Bar */}
      <header className="min-h-14 py-2 border-b border-stone-800/80 px-4 flex flex-wrap items-center justify-between gap-3 bg-[#0A0B0D]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/courses/${id}`}
            className="flex items-center gap-1.5 text-xs font-semibold text-stone-400 hover:text-violet-400 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Course Syllabus</span>
          </Link>
          <span className="text-stone-700">|</span>
          <span className="text-xs font-bold text-stone-200 truncate max-w-xs sm:max-w-md">
            {course?.title || 'Learning Cinema'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Course Completion Pill */}
          <div className="hidden sm:flex items-center gap-2.5 px-3 py-1 rounded-full bg-stone-900 border border-stone-800">
            <div className="w-20 h-1.5 rounded-full bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-violet-300">
              {progressPct}% Done
            </span>
          </div>

          <Link
            href="/progress"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-stone-900 text-violet-300 border border-stone-800 hover:border-violet-500 transition-colors"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Progress Hub</span>
          </Link>

          {activeLesson && (
            <Link
              href={`/quizzes/${activeLesson.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#7C3AED] text-white hover:bg-[#6D28D9] transition-all shadow-md shadow-violet-600/20"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Take Lesson Quiz</span>
            </Link>
          )}
        </div>
      </header>

      {/* Main Cinema Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Video Player & Study Notes */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          {/* Video Container */}
          <div className="relative w-full aspect-video bg-black flex items-center justify-center border-b border-stone-800">
            {activeLesson?.videoUrl ? (
              <iframe
                src={getEmbedUrl(activeLesson.videoUrl) || ''}
                title={activeLesson.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="text-center p-8 space-y-3">
                <Play className="w-12 h-12 text-stone-700 mx-auto" />
                <p className="text-sm font-semibold text-stone-300">
                  {activeLesson?.title || 'Interactive Lesson Material'}
                </p>
                <p className="text-xs text-stone-500 max-w-md">
                  {lessons.length === 0
                    ? 'No lessons accessible yet. Enroll or verify payment in Course Syllabus to unlock chapters.'
                    : 'No video stream URL configured for this chapter. Read the study notes below and mark completed when ready.'}
                </p>
              </div>
            )}
          </div>

          {/* Lesson Details & Actions Bar */}
          <div className="p-6 space-y-6 max-w-4xl">
            {progressPct === 100 && lessons.length > 0 && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-950/70 to-emerald-950/60 border border-emerald-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold text-white">
                      100% Course Completion Reached!
                    </p>
                    <p className="text-[11px] text-stone-300">
                      All {lessons.length} modules completed. Preview your completion certificate in Progress Hub.
                    </p>
                  </div>
                </div>
                <Link
                  href="/progress"
                  className="px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-extrabold shrink-0 text-center"
                >
                  View Certificate
                </Link>
              </div>
            )}

            {progressError && (
              <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{progressError}</span>
              </div>
            )}

            {feedback && (
              <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{feedback}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-800">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-violet-400 uppercase tracking-wider">
                  <span>
                    Module {lessons.length > 0 ? `${currentLessonIdx + 1} of ${lessons.length}` : '0 of 0'}
                  </span>
                  {activeLesson && progressMap[activeLesson.id]?.timeSpentSeconds ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-400 normal-case">
                      <Clock className="w-3 h-3" />
                      {formatDuration(progressMap[activeLesson.id].timeSpentSeconds)} studied
                    </span>
                  ) : null}
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">
                  {activeLesson?.title || course?.title || 'Course Overview'}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeLesson && (
                  <button
                    type="button"
                    disabled={togglingId === activeLesson.id}
                    onClick={() => handleToggleComplete(activeLesson)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-60 ${
                      progressMap[activeLesson.id]?.completed
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700'
                        : 'bg-stone-900 text-stone-200 border-stone-700 hover:border-emerald-500'
                    }`}
                  >
                    {togglingId === activeLesson.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                    <span>
                      {progressMap[activeLesson.id]?.completed ? 'Completed' : 'Mark as Done'}
                    </span>
                  </button>
                )}

                {activeLesson && (
                  <Link
                    href={`/quizzes?lessonId=${activeLesson.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-violet-950/60 text-violet-300 border border-violet-800/60 hover:bg-violet-950 transition-all"
                  >
                    <FileCheck2 className="w-4 h-4 text-violet-400" />
                    <span>Test Knowledge</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Lesson Content / Notes */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-violet-400" />
                Lecture Study Notes
              </h3>
              <div className="p-4 rounded-xl bg-[#101114] border border-stone-800/80 text-sm text-stone-300 leading-relaxed whitespace-pre-line">
                {activeLesson?.content ||
                  'Sign in and enroll to access full curriculum study notes and exercises.'}
              </div>
            </div>

            {/* Personal Study Notes (Synced to LessonProgress) */}
            {activeLesson && user && (
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                    Personal Study Notes &amp; Bookmarks
                  </label>
                  <button
                    type="button"
                    disabled={savingNotes}
                    onClick={handleSaveNotes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    {savingNotes ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>Save Notes</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={studyNotes}
                  onChange={(e) => setStudyNotes(e.target.value)}
                  placeholder="Jot down key takeaways, timestamps, or revision questions for this chapter..."
                  className="w-full p-3.5 rounded-xl bg-[#101114] border border-stone-800 focus:border-violet-500 focus:outline-none text-xs text-stone-200 placeholder:text-stone-600"
                />
              </div>
            )}

            {/* Previous / Next Navigation */}
            {lessons.length > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-stone-800">
                <button
                  type="button"
                  disabled={currentLessonIdx === 0}
                  onClick={() => selectLesson(Math.max(0, currentLessonIdx - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 border border-stone-800 text-xs font-bold text-stone-300 hover:border-violet-500 cursor-pointer disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous Chapter</span>
                </button>

                <button
                  type="button"
                  disabled={currentLessonIdx >= lessons.length - 1}
                  onClick={() => selectLesson(Math.min(lessons.length - 1, currentLessonIdx + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  <span>Next Chapter</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Curriculum Sidebar */}
        <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-stone-800 bg-[#0B0C0E] flex flex-col h-auto lg:h-[calc(100vh-3.5rem)]">
          <div className="p-4 border-b border-stone-800 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-300">
                Course Syllabus
              </h3>
              <span className="text-[11px] font-bold text-violet-300 bg-violet-950/60 px-2 py-0.5 rounded border border-violet-800/50">
                {completedCount} / {totalCount} Done
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#7C3AED] to-emerald-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {summary && (
              <div className="flex items-center justify-between text-[10px] text-stone-500">
                <span>{progressPct}% completed</span>
                <span>Study Time: {formatDuration(summary.totalTimeSpentSeconds)}</span>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-stone-800/60">
            {lessons.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500">
                No accessible lessons found. Enroll or complete payment in Syllabus to view all modules.
              </div>
            ) : (
              lessons.map((lesson, idx) => {
                const isActive = idx === currentLessonIdx;
                const isDone = Boolean(progressMap[lesson.id]?.completed);

                return (
                  <div
                    key={lesson.id}
                    onClick={() => selectLesson(idx)}
                    className={`p-3.5 flex items-center justify-between cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-violet-950/30 border-l-2 border-violet-500'
                        : 'hover:bg-stone-900/40 text-stone-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        disabled={togglingId === lesson.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleComplete(lesson);
                        }}
                        className="text-stone-500 hover:text-emerald-400 shrink-0 cursor-pointer"
                      >
                        {togglingId === lesson.id ? (
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                        ) : isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-stone-700" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold truncate ${
                            isActive ? 'text-violet-300' : 'text-stone-200'
                          }`}
                        >
                          {lesson.lessonOrder || idx + 1}. {lesson.title}
                        </p>
                        <span className="text-[10px] text-stone-500">
                          {lesson.freePreview ? 'Free Preview' : 'Module Lesson'}
                          {progressMap[lesson.id]?.notes ? ' · Has Notes' : ''}
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/quizzes/${lesson.id}`}
                      onClick={(e) => e.stopPropagation()}
                      title="Take Assessment for this module"
                      className="p-1 rounded hover:bg-violet-950/40 text-stone-500 hover:text-violet-400 shrink-0"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CinemaPlayerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#07080A] text-stone-400 text-sm">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500 mr-2" />
          Launching Cinema Player...
        </div>
      }
    >
      <CinemaPlayerContent />
    </Suspense>
  );
}
