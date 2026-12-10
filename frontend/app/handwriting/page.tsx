'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import StatusBadge from '@/components/handwriting/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { discoveryService } from '@/lib/handwriting/discoveryService';
import { attemptService } from '@/lib/handwriting/attemptService';
import {
  HandwritingAttemptResponse,
  HandwritingExerciseResponse,
  HandwritingPendingSubmissionResponse,
} from '@/types/handwriting';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  Layers,
  Loader2,
  PenTool,
  PlusCircle,
  Sparkles,
  Upload,
} from 'lucide-react';

const STUDIO_PILLARS = [
  {
    title: 'Motor-Neuron Drills',
    desc: 'Structured cursive, alignment, spacing, and exam-endurance exercises tailored by level.',
    icon: PenTool,
  },
  {
    title: 'Scan & PDF Uploads',
    desc: 'Practice offline on lined paper and submit crisp sheet scans across independent attempts.',
    icon: Upload,
  },
  {
    title: 'Mentor Rubric Evaluation',
    desc: 'Teachers and evaluators review uploaded sheets directly and return itemized scores out of 100.',
    icon: FileCheck2,
  },
];

export default function HandwritingDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Student stats
  const [exercises, setExercises] = useState<HandwritingExerciseResponse[]>([]);
  const [attempts, setAttempts] = useState<HandwritingAttemptResponse[]>([]);

  // Teacher/Admin stats
  const [pendingSubmissions, setPendingSubmissions] = useState<
    HandwritingPendingSubmissionResponse[]
  >([]);

  const isReviewer = user?.role === 'TEACHER' || user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  useEffect(() => {
    if (authLoading || !user || (!isReviewer && !isStudent)) {
      return;
    }

    let active = true;
    const loadDashboard = async () => {
      try {
        if (isReviewer) {
          const [discovered, pending] = await Promise.all([
            discoveryService.discoverExercises(true),
            attemptService.getPendingSubmissions(),
          ]);
          if (!active) return;
          setExercises(discovered.exercises);
          setPendingSubmissions(pending);
        } else if (isStudent) {
          const [discovered, studentAttempts] = await Promise.all([
            discoveryService.discoverExercises(false),
            discoveryService.discoverAllStudentAttempts(),
          ]);
          if (!active) return;
          setExercises(discovered.exercises);
          setAttempts(studentAttempts);
        }
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load handwriting studio data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [authLoading, user, isReviewer, isStudent]);

  const activeCount = exercises.filter((e) => e.active).length;
  const inProgressCount = attempts.filter((a) => a.status === 'IN_PROGRESS').length;
  const reviewedCount = attempts.filter((a) => a.status === 'REVIEWED').length;
  const isFetchingRoleData = Boolean(user && (isReviewer || isStudent)) && loading;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900 flex flex-col overflow-x-hidden">
      {user && <HandwritingSubNav />}

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 flex-1">
        {/* ================================================================ */}
        {/* 1. CLEAN TWO-COLUMN STUDIO HEADER CARD (No Text Over Photo)      */}
        {/* ================================================================ */}
        <section className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                  <PenTool className="w-3.5 h-3.5" />
                  WRITE SOMETHING Handwriting Studio
                </span>
                {user && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FAF8FF] border border-violet-100 text-slate-600 text-[11px] font-bold">
                    {isReviewer
                      ? 'Mentor & Admin Evaluation Desk'
                      : isStudent
                        ? 'Student Practice Workspace'
                        : 'Studio Overview'}
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight leading-[1.12]">
                {isReviewer ? 'Handwriting Evaluation' : 'Master Legible Speed'}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#9333EA]">
                  {isReviewer ? '& Exercise Studio' : '& Exam Endurance'}
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
                {isReviewer
                  ? 'Create structured penmanship drills, inspect student sheet uploads cleanly, and return personalized scores out of 100.'
                  : 'Build effortless penmanship, ergonomic grip, and clear written presentation reviewed directly by expert mentors.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!user ? (
                  <>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-violet-600/25 hover:-translate-y-0.5 transition-all"
                    >
                      <span>Sign In to Practice</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] font-bold text-xs sm:text-sm transition-all"
                    >
                      <span>Create Free Account</span>
                    </Link>
                  </>
                ) : isReviewer ? (
                  <>
                    <Link
                      href="/handwriting/manage/pending"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-violet-600/25 hover:-translate-y-0.5 transition-all"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Pending Queue ({pendingSubmissions.length})</span>
                    </Link>
                    <Link
                      href="/handwriting/manage/exercises/create"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] font-bold text-xs sm:text-sm transition-all"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Create Exercise</span>
                    </Link>
                  </>
                ) : isStudent ? (
                  <>
                    <Link
                      href="/handwriting/exercises"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-violet-600/25 hover:-translate-y-0.5 transition-all"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Explore Exercises</span>
                    </Link>
                    <Link
                      href="/handwriting/attempts"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] font-bold text-xs sm:text-sm transition-all"
                    >
                      <span>My Practice History</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </>
                ) : (
                  <Link
                    href="/professional/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white font-bold text-xs sm:text-sm shadow-lg shadow-violet-600/25 transition-all"
                  >
                    <span>Open Contributor Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>

            {/* Clean Framed Visual Showcase (16:10 natural crop, zero overlaid clutter) */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-violet-100 bg-[#FAF8FF] shadow-md shadow-violet-950/5">
                <Image
                  src="/images/slide-handwriting.jpg"
                  alt="Student practicing neat legible cursive handwriting on lined paper"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover object-center"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 2. ROLE WORKSPACE OR PUBLIC STUDIO OVERVIEW                      */}
        {/* ================================================================ */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {authLoading || isFetchingRoleData ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
            <p className="text-xs font-semibold">Loading handwriting studio...</p>
          </div>
        ) : !user ? (
          <>
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                    <Sparkles className="w-3.5 h-3.5" /> Studio Workflow
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
                    Structured Penmanship Practice in Three Steps
                  </h2>
                </div>
                <Link
                  href="/courses"
                  className="text-xs font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
                >
                  <span>Explore Guided Courses</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {STUDIO_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 hover:-translate-y-1 transition-all space-y-3.5"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-extrabold text-slate-950">{pillar.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {pillar.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#8B5CF6] text-white px-6 sm:px-12 py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xl shadow-violet-700/20">
              <div className="pointer-events-none absolute -top-20 right-1/4 w-64 h-64 bg-white/15 blur-3xl rounded-full" />
              <div className="relative z-10 space-y-1.5 max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-200">
                  <Award className="w-3.5 h-3.5" /> Start Today
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  Ready to improve writing speed, spacing, and exam presentation?
                </h2>
              </div>
              <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-white text-[#5B21B6] hover:bg-violet-50 font-extrabold text-xs sm:text-sm shadow-lg"
                >
                  <span>Join WRITE SOMETHING Free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm backdrop-blur-md"
                >
                  Sign In
                </Link>
              </div>
            </section>
          </>
        ) : user.role === 'PROFESSIONAL' ? (
          <div className="p-8 sm:p-10 rounded-3xl bg-white border border-violet-200/80 text-center space-y-4 max-w-xl mx-auto shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center mx-auto">
              <PenTool className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-950">Contributor Account Scope</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Handwriting Practice exercises, sheet uploads, and manual rubric evaluations are scoped to Student, Teacher, and Administrator accounts.
            </p>
            <Link
              href="/professional/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
            >
              <span>Open Contributor Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : isReviewer ? (
          <>
            {/* Teacher / Admin Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">Active Exercises</div>
                  <div className="text-2xl font-extrabold text-slate-950">{activeCount}</div>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">Pending Review</div>
                  <div className="text-2xl font-extrabold text-slate-950">
                    {pendingSubmissions.length}
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">Total Managed</div>
                  <div className="text-2xl font-extrabold text-slate-950">{exercises.length}</div>
                </div>
              </div>
            </div>

            {/* Recent Pending Submissions Preview */}
            <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xs overflow-hidden">
              <div className="px-6 py-4 bg-[#FAF8FF] border-b border-violet-100 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Submissions Awaiting Manual Review
                </h2>
                <Link
                  href="/handwriting/manage/pending"
                  className="text-xs font-bold text-[#7C3AED] hover:underline flex items-center gap-1"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {pendingSubmissions.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-500">
                  All student submissions have been evaluated.
                </div>
              ) : (
                <div className="divide-y divide-violet-50">
                  {pendingSubmissions.slice(0, 5).map((sub) => (
                    <div
                      key={sub.attemptId}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8FF]/70 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-950">
                            {sub.studentName}
                          </span>
                          <StatusBadge status={sub.status} />
                        </div>
                        <p className="text-xs text-slate-600">
                          {sub.exerciseTitle} • Attempt #{sub.attemptNumber} •{' '}
                          {sub.files?.length || 0} file(s)
                        </p>
                      </div>

                      <Link
                        href={`/handwriting/manage/review/${sub.attemptId}`}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-sm shadow-violet-600/20 self-start sm:self-auto"
                      >
                        <span>Review Submission</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Student Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-50 text-[#7C3AED] flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">Available Exercises</div>
                  <div className="text-2xl font-extrabold text-slate-950">{activeCount}</div>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">Active Drafts</div>
                  <div className="text-2xl font-extrabold text-slate-950">{inProgressCount}</div>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold">Evaluated Attempts</div>
                  <div className="text-2xl font-extrabold text-slate-950">{reviewedCount}</div>
                </div>
              </div>
            </div>

            {/* Recent Student Attempts */}
            <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xs overflow-hidden">
              <div className="px-6 py-4 bg-[#FAF8FF] border-b border-violet-100 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-950">Recent Practice Attempts</h2>
                <Link
                  href="/handwriting/attempts"
                  className="text-xs font-bold text-[#7C3AED] hover:underline flex items-center gap-1"
                >
                  <span>View All History</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {attempts.length === 0 ? (
                <div className="p-12 text-center space-y-4">
                  <p className="text-xs text-slate-500">
                    You have not started any handwriting practice attempts yet.
                  </p>
                  <Link
                    href="/handwriting/exercises"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
                  >
                    <span>Browse Exercises</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-violet-50">
                  {attempts.slice(0, 5).map((attempt) => (
                    <div
                      key={attempt.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8FF]/70 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-950">
                            {attempt.exerciseTitle}
                          </span>
                          <StatusBadge status={attempt.status} />
                        </div>
                        <p className="text-xs text-slate-500">
                          Attempt #{attempt.attemptNumber}
                          {attempt.submittedAt
                            ? ` • Submitted ${new Date(attempt.submittedAt).toLocaleDateString()}`
                            : ' • Ready for file upload'}
                        </p>
                      </div>

                      <Link
                        href={`/handwriting/attempts/${attempt.id}`}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-violet-50 border border-violet-200 hover:bg-[#7C3AED] hover:text-white hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-colors self-start sm:self-auto"
                      >
                        <span>
                          {attempt.status === 'IN_PROGRESS'
                            ? 'Continue Upload'
                            : attempt.status === 'REVIEWED' && attempt.feedbackAvailable
                              ? 'View Feedback'
                              : 'View Attempt'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
