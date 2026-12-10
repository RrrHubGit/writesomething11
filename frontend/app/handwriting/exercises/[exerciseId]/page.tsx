'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import StatusBadge from '@/components/handwriting/StatusBadge';
import { DifficultyBadge, ExerciseTypeBadge } from '@/components/handwriting/ExerciseBadges';
import { useAuth } from '@/context/AuthContext';
import { attemptService } from '@/lib/handwriting/attemptService';
import { exerciseService } from '@/lib/handwriting/exerciseService';
import { HandwritingAttemptResponse, HandwritingExerciseResponse } from '@/types/handwriting';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  FileText,
  Loader2,
  PenTool,
  Play,
  Repeat,
  User,
} from 'lucide-react';

function HandwritingExerciseDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const exerciseId = Number(params?.exerciseId);

  const [exercise, setExercise] = useState<HandwritingExerciseResponse | null>(null);
  const [attempts, setAttempts] = useState<HandwritingAttemptResponse[]>([]);
  const [studentRemarks, setStudentRemarks] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isStudent = user?.role === 'STUDENT';

  useEffect(() => {
    if (!user || !exerciseId || Number.isNaN(exerciseId)) return;
    let active = true;

    const loadExercise = async () => {
      try {
        const [exData, attemptList] = await Promise.all([
          exerciseService.getExerciseById(exerciseId),
          user.role === 'STUDENT'
            ? attemptService.getMyAttemptsByExercise(exerciseId).catch(() => [] as HandwritingAttemptResponse[])
            : Promise.resolve([] as HandwritingAttemptResponse[]),
        ]);
        if (!active) return;
        setExercise(exData);
        setAttempts([...(attemptList || [])].sort((a, b) => b.attemptNumber - a.attemptNumber));
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load handwriting exercise.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadExercise();
    return () => {
      active = false;
    };
  }, [user, exerciseId]);

  const handleStartAttempt = async () => {
    if (!exercise) return;
    setStarting(true);
    setError(null);
    try {
      const created = await attemptService.createAttempt(exercise.id, {
        studentRemarks: studentRemarks.trim() || undefined,
      });
      router.push(`/handwriting/attempts/${created.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start practice attempt.');
    } finally {
      setStarting(false);
    }
  };

  const remainingAttempts = exercise
    ? Math.max(0, exercise.maximumAttempts - attempts.length)
    : 0;

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <Link
            href={isStudent ? '/handwriting/exercises' : '/handwriting/manage/exercises'}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#7C3AED]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Exercises</span>
          </Link>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading drill specifications...</p>
            </div>
          ) : error && !exercise ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : exercise ? (
            <>
              <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-9 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <ExerciseTypeBadge type={exercise.exerciseType} />
                    <DifficultyBadge difficulty={exercise.difficulty} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Repeat className="w-3.5 h-3.5 text-[#7C3AED]" />
                    Max {exercise.maximumAttempts} attempts
                  </span>
                </div>

                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
                    {exercise.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#7C3AED]" />
                      Lesson: <strong className="text-slate-800">{exercise.lessonTitle}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Mentor: {exercise.createdByName}
                    </span>
                  </div>
                </div>

                {exercise.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">{exercise.description}</p>
                )}

                <div className="p-5 rounded-2xl bg-[#FAF8FF] border border-violet-200/80 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C3AED] flex items-center gap-1.5">
                    <PenTool className="w-3.5 h-3.5" /> Practice Instructions
                  </div>
                  <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {exercise.instructions}
                  </p>
                </div>

                {exercise.referenceFileUrl && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                      <FileText className="w-4 h-4 text-[#7C3AED]" />
                      <span>Reference Worksheet Attached</span>
                    </div>
                    <a
                      href={exercise.referenceFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-xs font-bold text-[#7C3AED]"
                    >
                      <span>Open Reference</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {isStudent && (
                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Optional Practice Note for Your Mentor
                      </label>
                      <input
                        type="text"
                        value={studentRemarks}
                        onChange={(e) => setStudentRemarks(e.target.value)}
                        placeholder="e.g., Focusing on consistent slant and margin spacing today..."
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        Attempts remaining:{' '}
                        <strong className="text-slate-900">
                          {remainingAttempts} / {exercise.maximumAttempts}
                        </strong>
                      </span>

                      <button
                        type="button"
                        disabled={starting || remainingAttempts <= 0}
                        onClick={handleStartAttempt}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-extrabold shadow-md shadow-violet-600/20 cursor-pointer disabled:opacity-50"
                      >
                        {starting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Play className="w-4 h-4 fill-white" />
                        )}
                        <span>
                          {remainingAttempts <= 0
                            ? 'Maximum Attempts Reached'
                            : starting
                              ? 'Starting Session...'
                              : 'Start New Practice Attempt'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Prior Attempts List */}
              {isStudent && attempts.length > 0 && (
                <div className="rounded-3xl bg-white border border-slate-200/90 p-6 space-y-4 shadow-xs">
                  <h2 className="text-base font-extrabold text-slate-950">
                    Your Previous Attempts ({attempts.length})
                  </h2>

                  <div className="divide-y divide-slate-100">
                    {attempts.map((att) => (
                      <div
                        key={att.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-extrabold text-slate-900">
                            Attempt #{att.attemptNumber}
                          </span>
                          <StatusBadge status={att.status} />
                          {att.submittedAt && (
                            <span className="text-slate-500">
                              Submitted {new Date(att.submittedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/handwriting/attempts/${att.id}`}
                          className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-slate-950 hover:bg-[#7C3AED] text-white font-bold transition-colors"
                        >
                          <span>{att.status === 'IN_PROGRESS' ? 'Resume Upload' : 'Open Attempt'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function HandwritingExerciseDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8FF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
        </div>
      }
    >
      <HandwritingExerciseDetailContent />
    </Suspense>
  );
}
