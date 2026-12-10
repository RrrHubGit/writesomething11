'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import PaymentCheckoutModal from '@/components/PaymentCheckoutModal';
import { CourseResponse } from '@/types/course';
import { EnrollmentResponse } from '@/types/enrollment';
import { LessonResponse } from '@/types/lesson';
import { CourseProgressResponse, LessonProgressResponse } from '@/types/progress';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  FileCheck2,
  GraduationCap,
  Layers,
  Loader2,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

function CourseDetailContent() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const { user, loading: authLoading } = useAuth();

  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [lessons, setLessons] = useState<LessonResponse[]>([]);
  const [enrollment, setEnrollment] = useState<EnrollmentResponse | null>(null);
  const [progressSummary, setProgressSummary] = useState<CourseProgressResponse | null>(null);
  const [lessonProgressMap, setLessonProgressMap] = useState<
    Record<number, LessonProgressResponse>
  >({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  useEffect(() => {
    if (authLoading || !id) return;

    let active = true;
    const courseId = Number(id);

    const fetchCourseData = async () => {
      try {
        const courseData = await api.getCourseById(courseId);
        if (!active) return;
        setCourse(courseData);

        const [lessonRes, enrollRes, progListRes, progSummaryRes] = await Promise.all([
          api.getLessonsByCourse(courseId).catch(() => [] as LessonResponse[]),
          user?.role === 'STUDENT'
            ? api.getMyEnrollments().catch(() => [] as EnrollmentResponse[])
            : Promise.resolve([] as EnrollmentResponse[]),
          user
            ? api.getCourseProgress(courseId).catch(() => [] as LessonProgressResponse[])
            : Promise.resolve([] as LessonProgressResponse[]),
          user
            ? api.getCourseProgressSummary(courseId).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (!active) return;
        setLessons(
          [...(lessonRes || [])].sort((a, b) => (a.lessonOrder ?? 0) - (b.lessonOrder ?? 0))
        );
        const match = (enrollRes || []).find((e) => e.courseId === courseId) || null;
        setEnrollment(match);
        const pMap: Record<number, LessonProgressResponse> = {};
        for (const p of progListRes || []) {
          pMap[p.lessonId] = p;
        }
        setLessonProgressMap(pMap);
        setProgressSummary(progSummaryRes);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to retrieve course details.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchCourseData();
    return () => {
      active = false;
    };
  }, [authLoading, user, id]);

  const handleEnroll = async () => {
    if (!course) return;
    setActionBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const created = await api.enrollInCourse(course.id);
      setEnrollment(created);
      setFeedback(
        created.status === 'ACTIVE'
          ? 'Successfully enrolled! All course chapters are now unlocked.'
          : `Enrollment created with status ${created.status}. Complete payment verification to unlock full access.`
      );
      const updatedLessons = await api.getLessonsByCourse(course.id).catch(() => lessons);
      setLessons(
        [...(updatedLessons || [])].sort((a, b) => (a.lessonOrder ?? 0) - (b.lessonOrder ?? 0))
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to enroll in this course.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelEnrollment = async () => {
    if (!enrollment || !course) return;
    setActionBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.cancelEnrollment(enrollment.enrollmentId);
      setEnrollment(updated);
      setConfirmCancel(false);
      setFeedback('Your enrollment for this course has been cancelled.');
      const updatedLessons = await api.getLessonsByCourse(course.id).catch(() => []);
      setLessons(
        [...(updatedLessons || [])].sort((a, b) => (a.lessonOrder ?? 0) - (b.lessonOrder ?? 0))
      );
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to cancel enrollment.'));
    } finally {
      setActionBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center bg-[#FAF8FF]/60 text-slate-700 gap-3">
        <Loader2 className="w-9 h-9 animate-spin text-[#7C3AED]" />
        <p className="text-slate-500 text-xs font-semibold">Loading syllabus &amp; curriculum...</p>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 bg-[#FAF8FF]/60">
        <div className="glass-card rounded-3xl p-8 max-w-md w-full text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-slate-950">Course Not Available</h2>
          <p className="text-xs text-slate-600">
            {error || 'This curriculum could not be retrieved from the server.'}
          </p>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] text-white font-bold text-xs hover:bg-[#6D28D9] transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Course Catalog</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!course) return null;

  const isFree = !course.price || Number(course.price) === 0;
  const canEnroll = isStudent && course.published && (!enrollment || enrollment.status === 'CANCELLED');
  const canCancel =
    isStudent &&
    enrollment &&
    (enrollment.status === 'ACTIVE' || enrollment.status === 'PENDING_PAYMENT');

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 pb-20">
      {/* Top Course Hero Banner */}
      <section className="relative overflow-hidden border-b border-violet-100 py-12 sm:py-16 bg-gradient-to-b from-[#FAF8FF] to-white">
        <div className="pointer-events-none absolute -top-20 right-10 w-80 h-80 bg-violet-400/15 blur-[110px] rounded-full" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#7C3AED] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Courses</span>
            </Link>

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/admin/courses"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit in Admin Studio</span>
                </Link>
                <Link
                  href={`/courses/${course.id}/lessons`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white text-xs font-bold transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Manage Lessons</span>
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
            <div className="space-y-4 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-violet-50 text-[#7C3AED] border border-violet-200">
                  {course.category}
                </span>
                <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white text-slate-700 border border-slate-200">
                  {course.level}
                </span>
                {course.published ? (
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Published
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Draft
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight leading-tight">
                {course.title}
              </h1>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                {course.description ||
                  'Structured learning modules with ordered lessons and integrated assessments.'}
              </p>

              <div className="flex flex-wrap items-center gap-6 text-xs text-slate-500 pt-2">
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#7C3AED]" />
                  <span>
                    Tuition:{' '}
                    <strong className="text-slate-950">
                      {isFree ? 'Free Access' : `$${Number(course.price).toFixed(2)}`}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#7C3AED]" />
                  <span>
                    <strong className="text-slate-950">{lessons.length}</strong> Accessible Lesson
                    {lessons.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            </div>

            {/* Enrollment & Learning Action Card */}
            <div className="w-full lg:w-96 rounded-3xl bg-white border border-violet-200/80 p-6 space-y-4 shadow-xl shadow-violet-950/5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Course Access
                  </span>
                  <span className="text-2xl font-extrabold text-slate-950">
                    {isFree ? (
                      <span className="text-emerald-600">Free</span>
                    ) : (
                      `$${Number(course.price).toFixed(2)}`
                    )}
                  </span>
                </div>

                {enrollment && (
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                      enrollment.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : enrollment.status === 'COMPLETED'
                        ? 'bg-violet-100 text-[#6D28D9] border-violet-200'
                        : enrollment.status === 'PENDING_PAYMENT'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {enrollment.status}
                  </span>
                )}
              </div>

              {!user && (
                <Link
                  href="/login"
                  className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full font-bold text-xs bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white shadow-md shadow-violet-600/20 transition-all"
                >
                  <Lock className="w-4 h-4" />
                  <span>Sign In to Enroll</span>
                </Link>
              )}

              {isStudent && canEnroll && (
                isFree ? (
                  <button
                    type="button"
                    onClick={handleEnroll}
                    disabled={actionBusy}
                    className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full font-bold text-xs bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white shadow-md shadow-violet-600/20 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {actionBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>{actionBusy ? 'Submitting Enrollment...' : 'Enroll Now (Instant Access)'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(true)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full font-bold text-xs bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white shadow-md shadow-violet-600/20 transition-all cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Enroll &amp; Pay (${Number(course.price).toFixed(2)})</span>
                  </button>
                )
              )}

              {isStudent && enrollment?.status === 'PENDING_PAYMENT' && (
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full font-bold text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md transition-all cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Complete Payment Now</span>
                </button>
              )}

              {progressSummary && progressSummary.totalLessons > 0 && (
                <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#7C3AED]">Your Course Progress</span>
                    <span className="text-slate-900">
                      {progressSummary.completedLessons}/{progressSummary.totalLessons} (
                      {Math.round(progressSummary.progressPercentage)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-violet-100 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#7C3AED] to-emerald-500 transition-all"
                      style={{ width: `${Math.min(100, progressSummary.progressPercentage)}%` }}
                    />
                  </div>
                </div>
              )}

              <Link
                href={`/courses/${course.id}/learn`}
                className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full font-bold text-xs bg-slate-950 hover:bg-[#7C3AED] text-white transition-all shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Launch Cinema Player</span>
              </Link>

              <Link
                href="/quizzes"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-5 rounded-full font-bold text-xs bg-[#FAF8FF] border border-violet-200 text-[#7C3AED] hover:border-[#7C3AED] transition-all"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Browse Assessments</span>
              </Link>

              {canCancel && (
                <div className="pt-2 border-t border-slate-100">
                  {confirmCancel ? (
                    <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 space-y-2.5">
                      <p className="text-[11px] text-rose-800 font-semibold">
                        Cancel your enrollment in this course?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCancelEnrollment}
                          disabled={actionBusy}
                          className="flex-1 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                        >
                          Confirm Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(false)}
                          className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer"
                        >
                          Keep
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(true)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel Enrollment</span>
                    </button>
                  )}
                </div>
              )}

              {isAdmin && (
                <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-[#7C3AED] shrink-0" />
                  <span>Admin access active — use Studio links above to edit course.</span>
                </div>
              )}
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
        </div>
      </section>

      {/* Curriculum Syllabus Breakdown */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-950">
              Curriculum &amp; Lesson Syllabus
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {enrollment?.status === 'ACTIVE'
                ? 'All course chapters are unlocked for your active enrollment.'
                : 'Preview free chapters or enroll to unlock the complete course syllabus.'}
            </p>
          </div>
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200 self-start sm:self-auto">
            {lessons.length} Lesson{lessons.length === 1 ? '' : 's'} Accessible
          </span>
        </div>

        {lessons.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 text-center max-w-lg mx-auto space-y-3">
            <BookOpen className="w-10 h-10 text-violet-400 mx-auto" />
            <h3 className="text-base font-extrabold text-slate-950">
              {isStudent && (!enrollment || enrollment.status !== 'ACTIVE')
                ? 'Enroll to Unlock Lessons'
                : 'No Lessons Published Yet'}
            </h3>
            <p className="text-xs text-slate-500">
              {isStudent && (!enrollment || enrollment.status !== 'ACTIVE')
                ? 'This course has no free-preview lessons visible before enrollment.'
                : 'Administrators can add structured lessons to this course anytime.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {lessons.map((lesson, idx) => (
              <div
                key={lesson.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-violet-300 transition-all shadow-xs group"
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 text-[#7C3AED] flex items-center justify-center font-extrabold text-xs shrink-0">
                    {lesson.lessonOrder || idx + 1}
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors">
                      {lesson.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          lesson.freePreview
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-violet-50 text-[#7C3AED] border-violet-200'
                        }`}
                      >
                        {lesson.freePreview ? 'Free Preview' : 'Enrolled Chapter'}
                      </span>
                      {lesson.videoUrl && (
                        <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                          <Play className="w-3 h-3 text-[#7C3AED]" /> Video Lesson
                        </span>
                      )}
                      {lessonProgressMap[lesson.id]?.completed && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Completed
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <Link
                    href={`/quizzes?lessonId=${lesson.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#FAF8FF] text-[#7C3AED] border border-violet-200 hover:border-[#7C3AED] transition-colors"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Take Quiz</span>
                  </Link>

                  <Link
                    href={`/courses/${course.id}/learn?lessonId=${lesson.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-slate-950 hover:bg-[#7C3AED] text-white transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Stream</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <PaymentCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        courseId={course.id}
        courseTitle={course.title}
        courseCategory={course.category}
        courseLevel={course.level}
        coursePrice={Number(course.price || 0)}
        enrollmentId={enrollment?.enrollmentId}
        defaultBillingName={user?.fullName || ''}
        defaultBillingEmail={user?.email || ''}
        onPaymentSuccess={async () => {
          const [enrollRes, lessonRes] = await Promise.all([
            api.getMyEnrollments().catch(() => []),
            api.getLessonsByCourse(course.id).catch(() => lessons),
          ]);
          const match = enrollRes.find((e) => e.courseId === course.id) || null;
          setEnrollment(match);
          setLessons(
            [...(lessonRes || [])].sort((a, b) => (a.lessonOrder ?? 0) - (b.lessonOrder ?? 0))
          );
          setFeedback(`Payment confirmed! "${course.title}" is now unlocked.`);
        }}
      />
    </div>
  );
}

export default function CourseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center bg-[#FAF8FF]/60 text-slate-500 text-xs">
          <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED] mr-2" />
          Loading syllabus...
        </div>
      }
    >
      <CourseDetailContent />
    </Suspense>
  );
}
