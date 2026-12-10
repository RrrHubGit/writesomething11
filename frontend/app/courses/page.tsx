'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import PaymentCheckoutModal from '@/components/PaymentCheckoutModal';
import { CourseLevel, CourseResponse } from '@/types/course';
import { EnrollmentResponse } from '@/types/enrollment';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Loader2,
  Play,
  PlusCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

const PAGE_SIZE = 9;

const DEFAULT_CATEGORIES = [
  'ALL',
  'Handwriting & Penmanship',
  'Exam Taking Strategies',
  'Modern Tech Literacy',
  'Personality & Communication',
];

export default function CoursesPage() {
  const { user, loading: authLoading } = useAuth();

  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [enrollmentByCourse, setEnrollmentByCourse] = useState<Record<number, EnrollmentResponse>>(
    {}
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [enrollingId, setEnrollingId] = useState<number | null>(null);
  const [checkoutCourse, setCheckoutCourse] = useState<CourseResponse | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<'ALL' | CourseLevel>('ALL');

  // Pagination state (used for backend /api/courses/page & /api/courses/page/category/{category})
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [isPaginatedMode, setIsPaginatedMode] = useState(true);

  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const levels: { label: string; value: 'ALL' | CourseLevel }[] = [
    { label: 'All Levels', value: 'ALL' },
    { label: 'Beginner', value: 'BEGINNER' },
    { label: 'Intermediate', value: 'INTERMEDIATE' },
    { label: 'Advanced', value: 'ADVANCED' },
  ];

  // Load dynamic categories publicly and student enrollments when authenticated
  useEffect(() => {
    if (authLoading) return;
    let active = true;

    const loadAuxiliary = async () => {
      try {
        const allPublished = await api.getPublishedCourses();
        if (active && Array.isArray(allPublished)) {
          const merged = new Set<string>(['ALL']);
          for (const c of allPublished) {
            if (c.category?.trim()) merged.add(c.category.trim());
          }
          if (merged.size > 1) {
            setCategories(Array.from(merged));
          }
        }
      } catch {
        // Keep default category chips if auxiliary catalog call fails
      }

      if (user?.role === 'STUDENT') {
        try {
          const myEnrollments = await api.getMyEnrollments();
          if (active && Array.isArray(myEnrollments)) {
            const map: Record<number, EnrollmentResponse> = {};
            for (const en of myEnrollments) {
              map[en.courseId] = en;
            }
            setEnrollmentByCourse(map);
          }
        } catch {
          // Ignore if student has no enrollments yet
        }
      }
    };

    loadAuxiliary();
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const fetchCourses = useCallback(
    async (q: string, cat: string, lvl: 'ALL' | CourseLevel, pageIdx: number) => {
      const trimmed = q.trim();
      setError(null);

      try {
        if (trimmed.length > 0) {
          let data = await api.searchCourses(trimmed);
          if (cat !== 'ALL') {
            data = data.filter((c) => c.category.toLowerCase() === cat.toLowerCase());
          }
          if (lvl !== 'ALL') {
            data = data.filter((c) => c.level === lvl);
          }
          setCourses(data);
          setTotalElements(data.length);
          setTotalPages(1);
          setIsPaginatedMode(false);
        } else if (lvl !== 'ALL') {
          let data = await api.getCoursesByLevel(lvl);
          if (cat !== 'ALL') {
            data = data.filter((c) => c.category.toLowerCase() === cat.toLowerCase());
          }
          setCourses(data);
          setTotalElements(data.length);
          setTotalPages(1);
          setIsPaginatedMode(false);
        } else if (cat !== 'ALL') {
          const pageData = await api.getCoursesByCategoryPaginated(cat, pageIdx, PAGE_SIZE);
          setCourses(pageData.content || []);
          setTotalElements(pageData.totalElements ?? 0);
          setTotalPages(Math.max(1, pageData.totalPages ?? 1));
          setIsPaginatedMode(true);
        } else {
          const pageData = await api.getCoursesPaginated(pageIdx, PAGE_SIZE);
          setCourses(pageData.content || []);
          setTotalElements(pageData.totalElements ?? 0);
          setTotalPages(Math.max(1, pageData.totalPages ?? 1));
          setIsPaginatedMode(true);
        }
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load courses from server.'));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (authLoading) return;

    const timer = setTimeout(() => {
      fetchCourses(searchQuery, selectedCategory, selectedLevel, page);
    }, 220);

    return () => clearTimeout(timer);
  }, [authLoading, searchQuery, selectedCategory, selectedLevel, page, fetchCourses]);

  const handleEnroll = async (course: CourseResponse) => {
    setEnrollingId(course.id);
    setError(null);
    setFeedback(null);
    try {
      const created = await api.enrollInCourse(course.id);
      setEnrollmentByCourse((prev) => ({
        ...prev,
        [course.id]: created,
      }));
      setFeedback(
        created.status === 'ACTIVE'
          ? `Enrolled in "${course.title}"! Full course lessons are now unlocked.`
          : `Enrollment registered for "${course.title}" (Status: ${created.status}).`
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Could not complete course enrollment.'));
    } finally {
      setEnrollingId(null);
    }
  };

  const getLevelBadge = (level: CourseLevel) => {
    switch (level) {
      case 'ADVANCED':
        return 'bg-violet-100 text-[#6D28D9] border-violet-200';
      case 'INTERMEDIATE':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'BEGINNER':
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const renderEnrollmentBadge = (enrollment: EnrollmentResponse) => {
    switch (enrollment.status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Enrolled (Active)
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-[#6D28D9] border border-violet-200">
            <CheckCircle2 className="w-3 h-3" /> Completed
          </span>
        );
      case 'PENDING_PAYMENT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3" /> Pending Payment
          </span>
        );
      case 'CANCELLED':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Cancelled
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/40">
      {/* Light Royal-Violet Showcase Hero */}
      <section className="relative overflow-hidden py-14 sm:py-16 border-b border-violet-100/80 bg-gradient-to-b from-[#FAF8FF] to-white">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[680px] h-[260px] bg-violet-400/15 blur-[120px] rounded-full" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold tracking-wide">
              <Sparkles className="h-3.5 w-3.5" />
              Admin-Curated Skill &amp; Academic Curricula
            </div>

            {isAdmin && (
              <Link
                href="/admin/courses"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20 transition-all"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Manage &amp; Add Courses</span>
              </Link>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-tight">
            Explore Curricula &amp;{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7C3AED] via-indigo-600 to-violet-500">
              Specialized Learning
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed">
            Browse published courses, inspect ordered chapter syllabi, enroll with one click, and
            launch the interactive Cinema Learning Player.
          </p>

          {/* Search Pill */}
          <div className="max-w-2xl mx-auto pt-2">
            <div className="flex items-center bg-white border border-violet-200 rounded-full p-2 shadow-lg shadow-violet-950/5 focus-within:border-[#7C3AED] focus-within:ring-4 focus-within:ring-violet-500/10 transition-all">
              <Search className="h-5 w-5 text-[#7C3AED] ml-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                  setLoading(true);
                }}
                placeholder="Search published courses by title..."
                className="w-full bg-transparent px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(0);
                    setLoading(true);
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-[#7C3AED] px-3 py-1.5 rounded-full hover:bg-violet-50 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Area */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-7">
            {/* Admin Management Banner (ONLY visible to ADMIN) */}
            {isAdmin && (
              <div className="rounded-2xl bg-gradient-to-r from-violet-50 via-[#FAF8FF] to-white border border-violet-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-950">
                      Administrator Course Control
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Only administrators can add, edit, publish/unpublish, or delete courses.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/courses"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors self-start sm:self-auto"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Open Admin Course Studio</span>
                </Link>
              </div>
            )}

            {/* Filter & Category Controls */}
            <div className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setPage(0);
                      setLoading(true);
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#7C3AED] text-white shadow-md shadow-violet-600/20'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300 hover:text-[#7C3AED]'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#7C3AED]" /> Difficulty:
                  </span>
                  <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-full">
                    {levels.map((lvl) => (
                      <button
                        key={lvl.value}
                        type="button"
                        onClick={() => {
                          setSelectedLevel(lvl.value);
                          setPage(0);
                          setLoading(true);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          selectedLevel === lvl.value
                            ? 'bg-white text-[#7C3AED] shadow-xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-slate-500 font-medium">
                  Showing <strong className="text-slate-950">{courses.length}</strong> of{' '}
                  <strong className="text-slate-950">{totalElements}</strong> published course
                  {totalElements === 1 ? '' : 's'}
                </div>
              </div>
            </div>

            {feedback && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="font-semibold">{feedback}</span>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Course Cards Grid */}
            {authLoading || (Boolean(user) && loading) ? (
              <div className="glass-card rounded-3xl py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="h-7 w-7 animate-spin text-[#7C3AED]" />
                <p className="text-xs font-semibold">Loading published curricula...</p>
              </div>
            ) : courses.length === 0 ? (
              <div className="py-20 text-center glass-card rounded-3xl p-10 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-violet-50 border border-violet-200 text-[#7C3AED] flex items-center justify-center mx-auto">
                  <BookOpen className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-950">
                  No published courses match your filters
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try selecting a different category, level, or clearing your search query.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setSelectedLevel('ALL');
                    setSearchQuery('');
                    setPage(0);
                    setLoading(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white font-bold text-xs transition-all cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {courses.map((course) => {
                    const enrollment = enrollmentByCourse[course.id];
                    const isFree = !course.price || Number(course.price) === 0;
                    const canEnroll =
                      isStudent && (!enrollment || enrollment.status === 'CANCELLED');

                    return (
                      <div
                        key={course.id}
                        className="glass-card rounded-3xl p-6 flex flex-col justify-between relative group overflow-hidden"
                      >
                        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#7C3AED] via-indigo-500 to-violet-400 opacity-80 group-hover:opacity-100 transition-opacity" />

                        <div className="space-y-4 pt-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full uppercase tracking-wider truncate max-w-[165px]">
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

                          <div className="space-y-1.5">
                            {enrollment && <div>{renderEnrollmentBadge(enrollment)}</div>}
                            <h3 className="text-lg font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2 leading-snug">
                              {course.title}
                            </h3>
                          </div>

                          <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                            {course.description ||
                              'Structured curriculum with ordered video lessons and practice checkpoints.'}
                          </p>
                        </div>

                        <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                              Tuition
                            </span>
                            <span className="text-base font-extrabold text-slate-950">
                              {isFree ? (
                                <span className="text-emerald-600">Free Access</span>
                              ) : (
                                `$${Number(course.price).toFixed(2)}`
                              )}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Link
                              href={`/courses/${course.id}`}
                              className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-violet-50 text-slate-700 hover:text-[#7C3AED] text-xs font-bold transition-colors"
                            >
                              Syllabus
                            </Link>

                            {canEnroll ? (
                              isFree ? (
                                <button
                                  type="button"
                                  onClick={() => handleEnroll(course)}
                                  disabled={enrollingId === course.id}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs shadow-md shadow-violet-600/20 transition-all cursor-pointer disabled:opacity-60"
                                >
                                  {enrollingId === course.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Sparkles className="h-3.5 w-3.5" />
                                  )}
                                  <span>{enrollingId === course.id ? 'Enrolling...' : 'Enroll Free'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setCheckoutCourse(course)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs shadow-md shadow-violet-600/20 transition-all cursor-pointer"
                                >
                                  <CreditCard className="h-3.5 w-3.5" />
                                  <span>Enroll &amp; Pay</span>
                                </button>
                              )
                            ) : isStudent && enrollment?.status === 'PENDING_PAYMENT' ? (
                              <button
                                type="button"
                                onClick={() => setCheckoutCourse(course)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-sm cursor-pointer"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                <span>Pay Now</span>
                              </button>
                            ) : (
                              <Link
                                href={`/courses/${course.id}/learn`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white font-bold text-xs transition-all shadow-sm"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Learn</span>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Spring Data Page Pagination Bar */}
                {isPaginatedMode && totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t border-slate-200/80">
                    <span className="text-xs text-slate-500 font-medium">
                      Page <strong className="text-slate-900">{page + 1}</strong> of{' '}
                      <strong className="text-slate-900">{totalPages}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={page === 0}
                        onClick={() => {
                          setPage((p) => Math.max(0, p - 1));
                          setLoading(true);
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#7C3AED] hover:text-[#7C3AED] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={page + 1 >= totalPages}
                        onClick={() => {
                          setPage((p) => p + 1);
                          setLoading(true);
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#7C3AED] hover:text-[#7C3AED] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
      </section>

      {checkoutCourse && (
        <PaymentCheckoutModal
          open={Boolean(checkoutCourse)}
          onClose={() => setCheckoutCourse(null)}
          courseId={checkoutCourse.id}
          courseTitle={checkoutCourse.title}
          courseCategory={checkoutCourse.category}
          courseLevel={checkoutCourse.level}
          coursePrice={Number(checkoutCourse.price || 0)}
          enrollmentId={enrollmentByCourse[checkoutCourse.id]?.enrollmentId}
          defaultBillingName={user?.fullName}
          defaultBillingEmail={user?.email}
          onPaymentSuccess={async () => {
            const list = await api.getMyEnrollments().catch(() => []);
            const map: Record<number, EnrollmentResponse> = {};
            for (const item of list) map[item.courseId] = item;
            setEnrollmentByCourse(map);
            setFeedback(
              `Payment confirmed! "${checkoutCourse.title}" is now ACTIVE and unlocked.`
            );
          }}
        />
      )}
    </div>
  );
}
