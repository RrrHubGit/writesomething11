'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { QuizResultResponse } from '@/types/quiz';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';

function QuizResultContent() {
  const routeParams = useParams();
  const attemptId = Number(routeParams?.attemptId);

  const [result, setResult] = useState<QuizResultResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) return;
    let active = true;

    const fetchResult = async () => {
      try {
        const data = await api.getAttemptResult(attemptId);
        if (!active) return;
        setResult(data);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to retrieve assessment evaluation.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchResult();
    return () => {
      active = false;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-[#7C3AED]" />
        <p className="text-xs font-semibold">Evaluating assessment submission...</p>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-center gap-2">
          <AlertCircle className="h-5 w-5" />
          <span>{error || 'Result not found.'}</span>
        </div>
        <Link href="/courses" className="text-xs font-bold text-[#7C3AED] hover:underline">
          Return to Curricula
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 py-16 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="rounded-[2rem] bg-white border border-violet-200/80 p-8 sm:p-10 text-center space-y-6 shadow-xl shadow-violet-950/5">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              Assessment Outcome
            </div>
            <h1 className="text-2xl font-extrabold text-slate-950">{result.quizTitle}</h1>
            <p className="text-xs text-slate-500">Attempt #{result.attemptNumber}</p>
          </div>

          <div className="py-4">
            <div
              className={`w-32 h-32 rounded-full mx-auto flex flex-col items-center justify-center shadow-lg border-4 ${
                result.passed
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : 'bg-rose-50 border-rose-500 text-rose-800'
              }`}
            >
              <span className="text-3xl font-extrabold font-mono">{result.scorePercentage}%</span>
              <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
                {result.passed ? 'PASSED' : 'FAILED'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto text-left">
            <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
              <span className="text-[11px] text-slate-500 block">Marks Obtained</span>
              <span className="text-base font-extrabold text-slate-950">
                {result.obtainedMarks} / {result.totalMarks}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
              <span className="text-[11px] text-slate-500 block">Passing Benchmark</span>
              <span className="text-base font-extrabold text-slate-950">
                {result.passingScore}%
              </span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={`/quizzes/${result.quizId}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs transition-all"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Assessment Overview
            </Link>

            <Link
              href="/courses"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs shadow-md shadow-violet-600/20 transition-all"
            >
              Continue Learning →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function QuizResultPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF]">
          <Loader2 className="h-8 w-8 animate-spin text-[#7C3AED]" />
        </div>
      }
    >
      <QuizResultContent />
    </Suspense>
  );
}
