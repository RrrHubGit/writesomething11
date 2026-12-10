'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { exerciseService } from '@/lib/handwriting/exerciseService';
import { CourseResponse } from '@/types/course';
import { HandwritingExerciseResponse } from '@/types/handwriting';
import { LessonRequest, LessonResponse } from '@/types/lesson';
import { QuizResponse } from '@/types/quiz';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  Layers,
  Loader2,
  Lock,
  PenTool,
  Play,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';

type LessonVisibilityFilter = 'ALL' | 'FREE_PREVIEW' | 'ENROLLED_ONLY' | 'WITH_VIDEO';

interface LessonManagerStudioProps {
  initialCourseId?: number;
}

const getNextOrder = (list: LessonResponse[]): number => {
  if (!list || list.length === 0) return 1;
  return Math.max(...list.map((l) => l.lessonOrder ?? 0)) + 1;
};

const getVideoEmbedInfo = (rawUrl?: string): { type: 'youtube' | 'video' | 'link'; src: string } | null => {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  if (url.includes('youtube.com/watch?v=')) {
    const vid = url.split('v=')[1]?.split('&')[0];
    if (vid) return { type: 'youtube', src: `https://www.youtube.com/embed/${vid}?rel=0` };
  }
  if (url.includes('youtu.be/')) {
    const vid = url.split('youtu.be/')[1]?.split('?')[0];
    if (vid) return { type: 'youtube', src: `https://www.youtube.com/embed/${vid}?rel=0` };
  }
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) {
    return { type: 'video', src: url };
  }
  return { type: 'link', src: url };
};

export default function LessonManagerStudio({ initialCourseId }: LessonManagerStudioProps) {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(initialCourseId ?? null);
  const [lessons, setLessons] = useState<LessonResponse[]>([]);

  const [coursesLoading, setCoursesLoading] = useState(true);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<LessonVisibilityFilter>('ALL');
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Create / Edit Lesson Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonResponse | null>(null);
  const [formCourseId, setFormCourseId] = useState<number | ''>('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [lessonOrder, setLessonOrder] = useState('1');
  const [freePreview, setFreePreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Preview / Inspector Modal (via GET /api/courses/{courseId}/lessons/{lessonId})
  const [previewLesson, setPreviewLesson] = useState<LessonResponse | null>(null);
  const [previewQuizzes, setPreviewQuizzes] = useState<QuizResponse[]>([]);
  const [previewExercises, setPreviewExercises] = useState<HandwritingExerciseResponse[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<LessonResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const loadLessonsForCourse = useCallback(async (courseId: number) => {
    setLessonsLoading(true);
    setError(null);
    try {
      const list = await api.getLessonsByCourse(courseId);
      const sorted = [...(list || [])].sort((a, b) => a.lessonOrder - b.lessonOrder);
      setLessons(sorted);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load lessons for this course.'));
      setLessons([]);
    } finally {
      setLessonsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const allCourses = await api.getAllCoursesAdmin();
        if (!active) return;

        const sortedCourses = [...(allCourses || [])].sort((a, b) => b.id - a.id);
        setCourses(sortedCourses);

        if (sortedCourses.length > 0) {
          const validInitial =
            initialCourseId && sortedCourses.some((c) => c.id === initialCourseId)
              ? initialCourseId
              : sortedCourses[0].id;
          setSelectedCourseId(validInitial);

          const initialLessons = await api.getLessonsByCourse(validInitial);
          if (!active) return;
          setLessons(
            [...(initialLessons || [])].sort((a, b) => a.lessonOrder - b.lessonOrder)
          );
        }
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to load courses and lessons.'));
      } finally {
        if (active) setCoursesLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [initialCourseId]);

  const handleSelectCourse = async (courseId: number) => {
    setSelectedCourseId(courseId);
    setSearchQuery('');
    setVisibilityFilter('ALL');
    setFeedback(null);
    await loadLessonsForCourse(courseId);
  };

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const openCreateModal = () => {
    const defaultCourseId = selectedCourseId ?? courses[0]?.id ?? '';
    setEditingLesson(null);
    setFormCourseId(defaultCourseId);
    setTitle('');
    setContent('');
    setVideoUrl('');
    setFreePreview(false);
    setLessonOrder(
      String(defaultCourseId === selectedCourseId ? getNextOrder(lessons) : 1)
    );
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (lesson: LessonResponse) => {
    setEditingLesson(lesson);
    setFormCourseId(lesson.courseId);
    setTitle(lesson.title);
    setContent(lesson.content || '');
    setVideoUrl(lesson.videoUrl || '');
    setLessonOrder(String(lesson.lessonOrder));
    setFreePreview(lesson.freePreview);
    setFormError(null);
    setFormOpen(true);
  };

  const handleModalTargetCourseChange = async (nextCourseIdStr: string) => {
    if (!nextCourseIdStr) {
      setFormCourseId('');
      return;
    }
    const nextCourseId = Number(nextCourseIdStr);
    setFormCourseId(nextCourseId);
    setFormError(null);
    try {
      const targetLessons = await api.getLessonsByCourse(nextCourseId);
      setLessonOrder(String(getNextOrder(targetLessons || [])));
    } catch {
      setLessonOrder('1');
    }
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setError(null);
    setFeedback(null);

    if (!formCourseId) {
      setFormError('Please select a target course for this lesson.');
      return;
    }

    const parsedOrder = Number(lessonOrder);
    if (!Number.isInteger(parsedOrder) || parsedOrder < 1) {
      setFormError('Lesson order must be a positive whole number (1 or greater).');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Lesson title is required.');
      return;
    }

    const payload: LessonRequest = {
      title: trimmedTitle,
      content: content.trim() || undefined,
      videoUrl: videoUrl.trim() || undefined,
      lessonOrder: parsedOrder,
      freePreview,
    };

    const targetCourseId = Number(formCourseId);
    setSaving(true);
    try {
      if (editingLesson) {
        const updated = await api.updateLesson(targetCourseId, editingLesson.id, payload);
        setLessons((prev) =>
          prev
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.lessonOrder - b.lessonOrder)
        );
        setFeedback(`Updated lesson "#${updated.lessonOrder} ${updated.title}".`);
      } else {
        const created = await api.createLesson(targetCourseId, payload);
        const targetCourseName =
          courses.find((c) => c.id === targetCourseId)?.title || `Course #${targetCourseId}`;
        if (targetCourseId !== selectedCourseId) {
          setSelectedCourseId(targetCourseId);
        }
        await loadLessonsForCourse(targetCourseId);
        setFeedback(
          `Added lesson "#${created.lessonOrder} ${created.title}" to "${targetCourseName}".`
        );
      }
      setFormOpen(false);
    } catch (err: unknown) {
      setFormError(
        getErrorMessage(
          err,
          editingLesson ? 'Failed to update lesson.' : 'Failed to create lesson.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFreePreview = async (lesson: LessonResponse) => {
    setTogglingId(lesson.id);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.updateLesson(lesson.courseId, lesson.id, {
        title: lesson.title,
        content: lesson.content,
        videoUrl: lesson.videoUrl,
        lessonOrder: lesson.lessonOrder,
        freePreview: !lesson.freePreview,
      });
      setLessons((prev) =>
        prev
          .map((item) => (item.id === updated.id ? updated : item))
          .sort((a, b) => a.lessonOrder - b.lessonOrder)
      );
      setFeedback(
        updated.freePreview
          ? `"${updated.title}" is now marked as Free Preview.`
          : `"${updated.title}" is now restricted to Enrolled Students.`
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to update lesson preview visibility.'));
    } finally {
      setTogglingId(null);
    }
  };

  const openLessonPreview = async (lesson: LessonResponse) => {
    setPreviewLesson(lesson);
    setPreviewQuizzes([]);
    setPreviewExercises([]);
    setPreviewLoading(true);
    try {
      const [freshLesson, linkedQuizzes, linkedExercises] = await Promise.all([
        api.getLessonById(lesson.courseId, lesson.id).catch(() => lesson),
        api.getAdminQuizzesByLesson(lesson.id).catch(() => [] as QuizResponse[]),
        exerciseService.getAllExercisesByLessonManage(lesson.id).catch(() => []),
      ]);
      setPreviewLesson(freshLesson);
      setPreviewQuizzes(linkedQuizzes || []);
      setPreviewExercises(linkedExercises || []);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    setFeedback(null);
    try {
      const msg = await api.deleteLesson(deleteTarget.courseId, deleteTarget.id);
      setLessons((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (previewLesson?.id === deleteTarget.id) {
        setPreviewLesson(null);
      }
      setFeedback(msg || `Deleted lesson "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          'Could not delete lesson because quizzes, progress records, or handwriting exercises still reference it.'
        )
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const freePreviewCount = lessons.filter((l) => l.freePreview).length;
  const videoCount = lessons.filter((l) => Boolean(l.videoUrl && l.videoUrl.trim())).length;

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lessons.filter((l) => {
      if (visibilityFilter === 'FREE_PREVIEW' && !l.freePreview) return false;
      if (visibilityFilter === 'ENROLLED_ONLY' && l.freePreview) return false;
      if (visibilityFilter === 'WITH_VIDEO' && !l.videoUrl?.trim()) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        (l.content || '').toLowerCase().includes(q) ||
        String(l.lessonOrder).includes(q) ||
        String(l.id).includes(q)
      );
    });
  }, [lessons, searchQuery, visibilityFilter]);

  const previewEmbed = getVideoEmbedInfo(previewLesson?.videoUrl);

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {/* Header & Multi-Course Selector */}
          <section className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 relative overflow-hidden space-y-6">
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-violet-400/15 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
                  <Link
                    href="/admin/courses"
                    className="inline-flex items-center gap-1.5 hover:text-[#7C3AED] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Admin Course Studio</span>
                  </Link>
                  <span className="text-slate-300">/</span>
                  <Link
                    href="/admin/dashboard"
                    className="hover:text-[#7C3AED] transition-colors"
                  >
                    Dashboard
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin Lesson Architect
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                    Multi-Course Curriculum Builder
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
                  Course Lessons &amp;{' '}
                  <span className="text-[#7C3AED]">Syllabus Builder</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                  Switch across courses seamlessly, author ordered lessons with video streams &amp;
                  study notes, toggle free previews, and inspect linked quizzes &amp; handwriting
                  drills.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                {selectedCourse && (
                  <Link
                    href={`/courses/${selectedCourse.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Course</span>
                  </Link>
                )}

                <button
                  type="button"
                  disabled={!selectedCourseId || lessonsLoading}
                  onClick={() => selectedCourseId && loadLessonsForCourse(selectedCourseId)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${lessonsLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>

                <button
                  type="button"
                  disabled={courses.length === 0}
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create New Lesson</span>
                </button>
              </div>
            </div>

            {/* Interactive Course Switcher */}
            {!coursesLoading && courses.length > 0 && (
              <div className="relative z-10 rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#7C3AED]" />
                    <span>Active Course Workspace ({courses.length} courses available)</span>
                  </div>

                  <select
                    aria-label="Select course to manage lessons"
                    value={selectedCourseId ?? ''}
                    onChange={(e) => handleSelectCourse(Number(e.target.value))}
                    className="px-3.5 py-2 text-xs rounded-xl bg-white border border-violet-200 focus:border-[#7C3AED] focus:outline-none font-bold text-slate-900 sm:min-w-[280px]"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        #{c.id} · {c.title} ({c.published ? 'Published' : 'Draft'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quick Course Switcher Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {courses.map((c) => {
                    const active = c.id === selectedCourseId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCourse(c.id)}
                        className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#7C3AED] text-white border-[#7C3AED] shadow-sm shadow-violet-600/20'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300 hover:text-[#7C3AED]'
                        }`}
                      >
                        <span>#{c.id}</span>
                        <span className="max-w-[180px] truncate">{c.title}</span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            c.published
                              ? active
                                ? 'bg-emerald-300'
                                : 'bg-emerald-500'
                              : 'bg-amber-400'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selected Course Lesson KPI Strip */}
            {selectedCourse && (
              <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white border border-slate-200/90 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">Course Chapters</div>
                    <div className="text-2xl font-extrabold text-slate-950 mt-0.5">
                      {lessons.length}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-violet-100 text-[#7C3AED] flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-700">Free Previews</div>
                    <div className="text-2xl font-extrabold text-emerald-800 mt-0.5">
                      {freePreviewCount}{' '}
                      <span className="text-xs font-semibold text-emerald-700/80">
                        / {lessons.length}
                      </span>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-sky-700">Video Lectures</div>
                    <div className="text-2xl font-extrabold text-sky-900 mt-0.5">{videoCount}</div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                    <Video className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF8FF] border border-violet-200 p-4 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-500">Course Mode</div>
                    <div className="text-sm font-extrabold text-slate-950 truncate mt-1">
                      {selectedCourse.published ? 'Published Live' : 'Draft Mode'} ·{' '}
                      {selectedCourse.level}
                    </div>
                  </div>
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 ${
                      selectedCourse.published ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Alerts */}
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

          {/* No Courses Empty State */}
          {!coursesLoading && courses.length === 0 ? (
            <div className="glass-card rounded-3xl py-20 px-6 text-center space-y-4">
              <BookOpen className="w-10 h-10 text-violet-400 mx-auto" />
              <h2 className="text-lg font-extrabold text-slate-950">No courses created yet</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create a course in the Admin Course Studio first, then author its structured
                lessons here.
              </p>
              <Link
                href="/admin/courses"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
              >
                <span>Open Admin Course Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <>
              {/* Filter & Search Bar */}
              <section className="glass-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: 'ALL', label: `All (${lessons.length})` },
                      { key: 'FREE_PREVIEW', label: `Free Previews (${freePreviewCount})` },
                      {
                        key: 'ENROLLED_ONLY',
                        label: `Enrolled Only (${lessons.length - freePreviewCount})`,
                      },
                      { key: 'WITH_VIDEO', label: `With Video (${videoCount})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setVisibilityFilter(tab.key)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        visibilityFilter === tab.key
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
                    placeholder="Search lesson title, notes, or order..."
                    className="pl-9 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 w-full sm:w-64"
                  />
                </div>
              </section>

              {/* Ordered Lessons List */}
              <section className="glass-card rounded-3xl p-6 space-y-4">
                {coursesLoading || lessonsLoading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
                    <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED]" />
                    <span className="text-xs font-semibold">Loading curriculum chapters...</span>
                  </div>
                ) : filteredLessons.length === 0 ? (
                  <div className="py-16 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-violet-50 border border-violet-200 text-[#7C3AED] flex items-center justify-center mx-auto">
                      <FileText className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950">
                      {lessons.length === 0
                        ? `No lessons authored for "${selectedCourse?.title || 'this course'}" yet`
                        : 'No lessons match your current filter'}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      {lessons.length === 0
                        ? 'Click "Create New Lesson" to add chapter #1 with video URL, study notes, and preview access.'
                        : 'Clear your search query or switch lesson tabs.'}
                    </p>
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Create Lesson</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredLessons.map((lesson) => {
                      const hasVideo = Boolean(lesson.videoUrl && lesson.videoUrl.trim());
                      return (
                        <div
                          key={lesson.id}
                          className="rounded-2xl bg-white border border-slate-200/90 hover:border-violet-300 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all shadow-xs"
                        >
                          <div className="flex items-start gap-4 min-w-0">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                              <span className="text-[9px] uppercase font-bold opacity-80 leading-none">
                                Order
                              </span>
                              <span className="text-sm font-extrabold leading-tight">
                                #{lesson.lessonOrder}
                              </span>
                            </div>

                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-extrabold text-slate-950">
                                  {lesson.title}
                                </h3>
                                <span className="text-[10px] font-mono text-slate-400">
                                  ID #{lesson.id}
                                </span>
                              </div>

                              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                {lesson.content || 'No written study notes attached yet.'}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={togglingId === lesson.id}
                                  onClick={() => handleToggleFreePreview(lesson)}
                                  title="Click to toggle Free Preview vs Enrolled-Only visibility"
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                                    lesson.freePreview
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                      : 'bg-violet-50 text-[#7C3AED] border-violet-200 hover:bg-violet-100'
                                  }`}
                                >
                                  {togglingId === lesson.id ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : lesson.freePreview ? (
                                    <Sparkles className="w-3 h-3" />
                                  ) : (
                                    <Lock className="w-3 h-3" />
                                  )}
                                  <span>
                                    {lesson.freePreview ? 'Free Preview' : 'Enrolled Only'}
                                  </span>
                                </button>

                                {hasVideo ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                                    <Play className="w-2.5 h-2.5 fill-current" /> Video Linked
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                                    Reading Module
                                  </span>
                                )}

                                {lesson.createdAt && (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                                    <Clock className="w-3 h-3" />
                                    {new Date(lesson.createdAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0 self-end lg:self-center">
                            <button
                              type="button"
                              onClick={() => openLessonPreview(lesson)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 hover:bg-violet-100 text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(lesson)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-violet-50 hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white border border-violet-200 hover:border-[#7C3AED] text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(lesson)}
                              title="Delete Lesson"
                              className="p-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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

      {/* Create / Edit Lesson Modal (supports picking any course when creating!) */}
      {formOpen && (
        <div
          onClick={() => {
            if (!saving) setFormOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-7 max-w-xl w-full space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  {editingLesson
                    ? `Editing Lesson #${editingLesson.id}`
                    : 'Multi-Course Lesson Builder'}
                </span>
                <h2 className="text-lg font-extrabold text-slate-950 mt-0.5">
                  {editingLesson ? 'Update Lesson Details' : 'Create New Lesson'}
                </h2>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveLesson} className="space-y-4">
              {/* Target Course Selector (allows creating lesson for ANY course!) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Target Course <span className="text-rose-500">*</span>
                </label>
                {editingLesson ? (
                  <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
                    #{editingLesson.courseId} ·{' '}
                    {courses.find((c) => c.id === editingLesson.courseId)?.title ||
                      `Course #${editingLesson.courseId}`}
                  </div>
                ) : (
                  <select
                    required
                    value={formCourseId}
                    onChange={(e) => handleModalTargetCourseChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none font-bold text-slate-900"
                  >
                    <option value="">Choose a course...</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        #{c.id} · {c.title} ({c.published ? 'Published' : 'Draft'})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Lesson Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Chapter 1: Ergonomic Grip & Posture Mechanics"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Lesson Order (Unique per course) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                  />
                </div>

                <label
                  htmlFor="lessonPreviewToggle"
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FAF8FF] border border-violet-200 cursor-pointer mt-4 sm:mt-5"
                >
                  <input
                    type="checkbox"
                    id="lessonPreviewToggle"
                    checked={freePreview}
                    onChange={(e) => setFreePreview(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#7C3AED] focus:ring-[#7C3AED]"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Free Preview Lesson</div>
                    <div className="text-[10px] text-slate-500">
                      Visible before student enrolls
                    </div>
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Video Stream URL (Optional — YouTube or MP4)
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://.../lesson.mp4"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Study Notes / Lesson Content
                </label>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Add structured lecture notes, practice instructions, or reference reading..."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {saving
                      ? 'Saving...'
                      : editingLesson
                      ? 'Save Lesson Changes'
                      : 'Create Lesson'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lesson Preview & Linked Modules Modal (GET /api/courses/{courseId}/lessons/{lessonId}) */}
      {previewLesson && (
        <div
          onClick={() => setPreviewLesson(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-6 sm:p-8 max-w-3xl w-full max-h-[92vh] overflow-y-auto space-y-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-[#7C3AED] text-[10px] font-extrabold">
                    Order #{previewLesson.lessonOrder}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      previewLesson.freePreview
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {previewLesson.freePreview ? 'Free Preview' : 'Enrolled Only'}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-slate-950">{previewLesson.title}</h2>
              </div>

              <button
                type="button"
                onClick={() => setPreviewLesson(null)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                <span>Loading lesson inspection...</span>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Embedded Video Preview */}
                {previewEmbed && (
                  <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
                    {previewEmbed.type === 'youtube' ? (
                      <div className="aspect-video w-full">
                        <iframe
                          src={previewEmbed.src}
                          title={previewLesson.title}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ) : previewEmbed.type === 'video' ? (
                      <video src={previewEmbed.src} controls className="w-full max-h-80" />
                    ) : (
                      <div className="p-4 flex items-center justify-between bg-[#FAF8FF] text-xs">
                        <span className="font-semibold text-slate-700 truncate max-w-md">
                          Video URL: {previewEmbed.src}
                        </span>
                        <a
                          href={previewEmbed.src}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#7C3AED] text-white font-bold"
                        >
                          <span>Open Link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Study Notes */}
                <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-5 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7C3AED] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Study Notes &amp; Material
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {previewLesson.content || 'No lecture notes provided for this lesson.'}
                  </p>
                </div>

                {/* Linked Quizzes & Handwriting Drills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                        <FileCheck2 className="w-4 h-4 text-[#7C3AED]" />
                        Linked Quizzes ({previewQuizzes.length})
                      </span>
                      <Link
                        href="/quizzes"
                        className="text-[11px] font-bold text-[#7C3AED] hover:underline"
                      >
                        Quizzes
                      </Link>
                    </div>
                    {previewQuizzes.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        No quizzes attached to lesson #{previewLesson.id} yet.
                      </p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {previewQuizzes.map((q) => (
                          <li
                            key={q.id}
                            className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2"
                          >
                            <span className="font-semibold text-slate-800 truncate">{q.title}</span>
                            <span className="text-[10px] font-bold text-[#7C3AED]">
                              Pass {q.passingScore}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                        <PenTool className="w-4 h-4 text-[#7C3AED]" />
                        Handwriting Exercises ({previewExercises.length})
                      </span>
                      <Link
                        href="/handwriting/manage/exercises/create"
                        className="text-[11px] font-bold text-[#7C3AED] hover:underline"
                      >
                        + Exercise
                      </Link>
                    </div>
                    {previewExercises.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        No handwriting exercises attached to lesson #{previewLesson.id} yet.
                      </p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {previewExercises.map((ex) => (
                          <li
                            key={ex.id}
                            className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2"
                          >
                            <span className="font-semibold text-slate-800 truncate">
                              {ex.title}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700">
                              {ex.difficulty}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = previewLesson;
                  setPreviewLesson(null);
                  openEditModal(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit This Lesson</span>
              </button>

              <div className="flex items-center gap-2">
                <Link
                  href={`/courses/${previewLesson.courseId}/learn`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Open in Cinema Player</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setPreviewLesson(null)}
                  className="px-5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Lesson Confirmation Modal */}
      {deleteTarget && (
        <div
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-rose-200 p-7 max-w-md w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">Delete Lesson</h3>
                  <p className="text-xs text-slate-500">
                    Order #{deleteTarget.lessonOrder} · {deleteTarget.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 leading-relaxed">
              Deleting this lesson removes it permanently from the course syllabus. Note that a
              lesson with existing quizzes, student progress, or handwriting exercises cannot be
              removed until those dependent records are cleared.
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleting ? 'Deleting...' : 'Yes, Delete Lesson'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
