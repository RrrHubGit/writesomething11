'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { CourseEnrollmentAnalyticsResponse } from '@/types/analytics';
import { CourseLevel, CourseRequest, CourseResponse } from '@/types/course';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  ExternalLink,
  Layers,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';

type PublishFilter = 'ALL' | 'PUBLISHED' | 'DRAFT';
type LevelFilter = 'ALL' | CourseLevel;

const SUGGESTED_CATEGORIES = [
  'Handwriting & Penmanship',
  'Exam Taking Strategies',
  'Modern Tech Literacy',
  'Personality & Communication',
  'Student Foundations',
];

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [courseStatsMap, setCourseStatsMap] = useState<
    Record<number, CourseEnrollmentAnalyticsResponse>
  >({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [publishFilter, setPublishFilter] = useState<PublishFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');

  // Row busy state
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Handwriting & Penmanship');
  const [level, setLevel] = useState<CourseLevel>('BEGINNER');
  const [price, setPrice] = useState('0.00');
  const [published, setPublished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<CourseResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const fetchCoursesAndStats = useCallback(async () => {
    const [allCourses, analyticsList] = await Promise.all([
      api.getAllCoursesAdmin(),
      api.getAdminCourseAnalytics().catch(() => [] as CourseEnrollmentAnalyticsResponse[]),
    ]);
    setCourses(allCourses);
    const map: Record<number, CourseEnrollmentAnalyticsResponse> = {};
    for (const item of analyticsList) {
      map[item.courseId] = item;
    }
    setCourseStatsMap(map);
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [allCourses, analyticsList] = await Promise.all([
          api.getAllCoursesAdmin(),
          api.getAdminCourseAnalytics().catch(() => [] as CourseEnrollmentAnalyticsResponse[]),
        ]);
        if (!active) return;
        setCourses(allCourses);
        const map: Record<number, CourseEnrollmentAnalyticsResponse> = {};
        for (const item of analyticsList) {
          map[item.courseId] = item;
        }
        setCourseStatsMap(map);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load admin course catalog.'));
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
    setFeedback(null);
    try {
      await fetchCoursesAndStats();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to refresh course catalog.'));
    } finally {
      setRefreshing(false);
    }
  };

  const openCreateModal = () => {
    setEditingCourse(null);
    setTitle('');
    setDescription('');
    setCategory('Handwriting & Penmanship');
    setLevel('BEGINNER');
    setPrice('0.00');
    setPublished(false);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course);
    setTitle(course.title);
    setDescription(course.description || '');
    setCategory(course.category);
    setLevel(course.level);
    setPrice(Number(course.price ?? 0).toFixed(2));
    setPublished(course.published);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setError(null);
    setFeedback(null);

    const parsedPrice = Number(price);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setFormError('Price must be 0.00 or a positive amount.');
      return;
    }

    const payload: CourseRequest = {
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      level,
      price: Number(parsedPrice.toFixed(2)),
      published,
    };

    if (!payload.title) {
      setFormError('Course title is required.');
      return;
    }
    if (!payload.category) {
      setFormError('Category is required.');
      return;
    }

    setSaving(true);
    try {
      if (editingCourse) {
        const updated = await api.updateCourse(editingCourse.id, payload);
        setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        setFeedback(`Updated course "${updated.title}" successfully.`);
      } else {
        const created = await api.createCourse(payload);
        setCourses((prev) => [created, ...prev]);
        setFeedback(`Created course "${created.title}" (#${created.id}).`);
      }
      setFormOpen(false);
    } catch (err: unknown) {
      setFormError(
        getErrorMessage(
          err,
          editingCourse ? 'Failed to update course.' : 'Failed to create course.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (course: CourseResponse) => {
    setTogglingId(course.id);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.updateCourseStatus(course.id, !course.published);
      setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setFeedback(
        updated.published
          ? `"${updated.title}" is now published and visible in the catalog.`
          : `"${updated.title}" moved back to draft mode.`
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to change course publish status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    setFeedback(null);
    try {
      const msg = await api.deleteCourse(deleteTarget.id);
      setCourses((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setFeedback(msg || `Deleted course "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setError(
        getErrorMessage(
          err,
          'Could not delete course. Ensure no dependent lessons or enrollments block deletion.'
        )
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      if (c.category?.trim()) set.add(c.category.trim());
    }
    return ['ALL', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses
      .filter((c) => {
        if (publishFilter === 'PUBLISHED' && !c.published) return false;
        if (publishFilter === 'DRAFT' && c.published) return false;
        if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
        if (levelFilter !== 'ALL' && c.level !== levelFilter) return false;
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          String(c.id).includes(q)
        );
      })
      .sort((a, b) => b.id - a.id);
  }, [courses, publishFilter, categoryFilter, levelFilter, searchQuery]);

  const publishedCount = courses.filter((c) => c.published).length;
  const draftCount = courses.length - publishedCount;
  const freeCount = courses.filter((c) => !c.price || Number(c.price) === 0).length;

  const getLevelBadge = (lvl: CourseLevel) => {
    switch (lvl) {
      case 'ADVANCED':
        return 'bg-violet-100 text-[#6D28D9] border-violet-200';
      case 'INTERMEDIATE':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'BEGINNER':
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {/* Hero Header & Admin Exclusive Notice */}
          <section className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 relative overflow-hidden space-y-6">
            <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-violet-400/15 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <Link
                  href="/admin/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7C3AED] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Admin Dashboard</span>
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin-Only Course Studio
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                    Full Curriculum Control
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
                  Course Creation &amp; <span className="text-[#7C3AED]">Catalog Control</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                  Only administrators can create, edit, publish, unpublish, or delete courses.
                  Students and teachers browse published curricula from the catalog.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                <Link
                  href="/admin/lessons"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-all"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Lesson Studio</span>
                </Link>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Public Catalog View</span>
                </Link>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/25 transition-all cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Add New Course</span>
                </button>
              </div>
            </div>

            {/* KPI Strip */}
            <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">Total Courses</div>
                  <div className="text-2xl font-extrabold text-slate-950 mt-0.5">
                    {courses.length}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
              </div>

              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-emerald-700">Published Live</div>
                  <div className="text-2xl font-extrabold text-emerald-800 mt-0.5">
                    {publishedCount}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-amber-800">Drafts</div>
                  <div className="text-2xl font-extrabold text-amber-900 mt-0.5">
                    {draftCount}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500">Free vs Paid</div>
                  <div className="text-xl font-extrabold text-slate-950 mt-0.5">
                    {freeCount} <span className="text-xs font-medium text-slate-400">Free</span> ·{' '}
                    {courses.length - freeCount}{' '}
                    <span className="text-xs font-medium text-slate-400">Paid</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-violet-100 text-[#7C3AED] flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
            </div>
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

          {/* Filter & Search Bar */}
          <section className="glass-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'ALL', label: `All Courses (${courses.length})` },
                  { key: 'PUBLISHED', label: `Published (${publishedCount})` },
                  { key: 'DRAFT', label: `Drafts (${draftCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPublishFilter(tab.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    publishFilter === tab.key
                      ? 'bg-[#7C3AED] text-white shadow-sm shadow-violet-600/20'
                      : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300 hover:text-[#7C3AED]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, category, or ID..."
                  className="pl-9 pr-3.5 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 w-56"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3.5 py-2 text-xs rounded-xl glass-input font-semibold text-slate-700 focus:outline-none"
              >
                {uniqueCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>

              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as LevelFilter)}
                className="px-3.5 py-2 text-xs rounded-xl glass-input font-semibold text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
          </section>

          {/* Courses Grid */}
          {loading ? (
            <div className="glass-card rounded-3xl py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED]" />
              <span className="text-xs font-semibold">Loading all courses from Spring Boot...</span>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="glass-card rounded-3xl py-20 px-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-violet-50 border border-violet-200 text-[#7C3AED] flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-extrabold text-slate-950">No courses match your view</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {courses.length === 0
                  ? 'Start building your curriculum catalog by clicking "Add New Course".'
                  : 'Clear your filters or create a new course to populate this view.'}
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Add New Course</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => {
                const stats = courseStatsMap[course.id];
                const isFree = !course.price || Number(course.price) === 0;
                return (
                  <div
                    key={course.id}
                    className="glass-card rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden group"
                  >
                    <div
                      className={`absolute inset-x-0 top-0 h-1 ${
                        course.published
                          ? 'bg-gradient-to-r from-[#7C3AED] via-indigo-500 to-emerald-500'
                          : 'bg-gradient-to-r from-amber-400 to-amber-500'
                      }`}
                    />

                    <div className="space-y-4 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 truncate max-w-[160px]">
                          {course.category}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${getLevelBadge(
                            course.level
                          )}`}
                        >
                          {course.level}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-mono text-slate-400">
                            Course #{course.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(course)}
                            disabled={togglingId === course.id}
                            title="Toggle Published / Draft status"
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-all cursor-pointer disabled:opacity-60 ${
                              course.published
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {togglingId === course.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : course.published ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            <span>{course.published ? 'Published' : 'Draft'}</span>
                          </button>
                        </div>

                        <h3 className="text-lg font-extrabold text-slate-950 line-clamp-2 leading-snug">
                          {course.title}
                        </h3>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {course.description ||
                          'No description added yet. Click Edit to add syllabus highlights.'}
                      </p>

                      {/* Metadata & Live Enrollment Pill */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                            Tuition
                          </span>
                          <span className="font-extrabold text-slate-950">
                            {isFree ? (
                              <span className="text-emerald-600">Free Access</span>
                            ) : (
                              `$${Number(course.price).toFixed(2)}`
                            )}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                            Enrollments
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-[#7C3AED]">
                            <Users className="w-3.5 h-3.5" />
                            {stats?.totalEnrollments ?? 0} ({stats?.activeEnrollments ?? 0} Active)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Admin Card Actions */}
                    <div className="pt-4 mt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(course)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-violet-50 hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white border border-violet-200 hover:border-[#7C3AED] text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>

                        <Link
                          href={`/courses/${course.id}/lessons`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
                        >
                          <Layers className="w-3 h-3" />
                          <span>Lessons</span>
                        </Link>

                        <Link
                          href={`/courses/${course.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-violet-300 text-slate-600 hover:text-[#7C3AED] text-[11px] font-bold transition-colors"
                        >
                          <span>View</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(course)}
                        title="Delete Course"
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
        </div>
      </div>

      {/* Create / Edit Course Modal (ADMIN ONLY) */}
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
                  {editingCourse ? `Editing Course #${editingCourse.id}` : 'Admin Course Builder'}
                </span>
                <h2 className="text-lg font-extrabold text-slate-950 mt-0.5">
                  {editingCourse ? 'Update Curriculum Details' : 'Create New Course'}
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

            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Course Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Mastery of Neat & Fast Cursive Penmanship"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Course Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summarize key learning outcomes, syllabus modules, and target learners..."
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g., Handwriting & Penmanship"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Difficulty Level <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as CourseLevel)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none font-semibold text-slate-800"
                  >
                    <option value="BEGINNER">BEGINNER</option>
                    <option value="INTERMEDIATE">INTERMEDIATE</option>
                    <option value="ADVANCED">ADVANCED</option>
                  </select>
                </div>
              </div>

              {/* Quick-pick Category Chips */}
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                        : 'bg-[#FAF8FF] text-slate-600 border-violet-200 hover:border-[#7C3AED]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Price (USD — 0.00 for Free) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                  />
                </div>

                <label
                  htmlFor="adminPublishCheck"
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FAF8FF] border border-violet-200 cursor-pointer mt-4 sm:mt-5"
                >
                  <input
                    type="checkbox"
                    id="adminPublishCheck"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#7C3AED] focus:ring-[#7C3AED]"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">Publish immediately</div>
                    <div className="text-[10px] text-slate-500">
                      Visible to enrolled &amp; catalog users
                    </div>
                  </div>
                </label>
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
                      : editingCourse
                      ? 'Save Course Changes'
                      : 'Create Course'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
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
                  <h3 className="text-base font-extrabold text-slate-950">Delete Course</h3>
                  <p className="text-xs text-slate-500">
                    #{deleteTarget.id} · {deleteTarget.title}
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
              Deleting this course removes it permanently from the database. If you only want to
              hide it from students while keeping enrollments, toggle it to Draft instead.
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
                <span>{deleting ? 'Deleting...' : 'Yes, Delete Course'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
