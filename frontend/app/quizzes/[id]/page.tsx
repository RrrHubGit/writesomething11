'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { QuizAttemptHistoryResponse, QuizResponse } from '@/types/quiz';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  History,
  Loader2,
  Play,
  ShieldCheck,
  Target,
  XCircle,
} from 'lucide-react';

function QuizOverviewContent() {
  const router = useRouter();
  const routeParams = useParams();
  const quizId = Number(routeParams?.id);
  const { user, loading: authLoading } = useAuth();

  const [quiz, setQuiz] = useState<QuizResponse | null>(null);
  const [history, setHistory] = useState<QuizAttemptHistoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [startLoading, setStartLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  useEffect(() => {
    if (authLoading || !user || !quizId || Number.isNaN(quizId)) {
      return;
    }

    let active = true;
    const fetchDetails = async () => {
      try {
        const quizPromise = isAdmin
          ? api.getQuizById(quizId)
          : api.getPublishedQuizById(quizId);
        const historyPromise = isStudent
          ? api.getAttemptHistory(quizId).catch(() => [] as QuizAttemptHistoryResponse[])
          : Promise.resolve([] as QuizAttemptHistoryResponse[]);

        const [quizData, historyData] = await Promise.all([quizPromise, historyPromise]);
        if (!active) return;
        setQuiz(quizData);
        setHistory(historyData || []);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load assessment overview.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDetails();
    return () => {
      active = false;
    };
  }, [authLoading, user, quizId, isAdmin, isStudent]);

  const handleStartAttempt = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!isStudent) {
      setError('Only enrolled students can start timed quiz attempts.');
      return;
    }

    setStartLoading(true);
    setError(null);
    try {
      const attempt = await api.startAttempt(quizId);
      sessionStorage.setItem('current_quiz_attempt', JSON.stringify(attempt));
      router.push(`/quizzes/${quizId}/take`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to start quiz attempt.');
    } finally {
      setStartLoading(false);
    }
  };

  const invalidQuizId = !quizId || Number.isNaN(quizId);
  const isFetchingDetails = Boolean(user && !invalidQuizId) && loading;

  if (authLoading || isFetchingDetails) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-8 w-8 animate-spin text-[#7C3AED]" />
        <p className="text-xs font-semibold">Preparing assessment overview...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#7C3AED] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Timed Assessments
        </Link>

        {!user && (
          <div className="rounded-3xl bg-white border border-violet-200 p-10 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-200 text-[#7C3AED] flex items-center justify-center mx-auto">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-950">Sign In to View Assessment Details</h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Timed quizzes and score histories are tied to your WRITE SOMETHING learner account.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
            >
              Sign In to Continue
            </Link>
          </div>
        )}

        {user && invalidQuizId && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>Invalid assessment identifier. Return to Timed Assessments and choose an active quiz.</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {quiz && (
          <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-8 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                <Award className="h-3.5 w-3.5" /> Official Assessment
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
                {quiz.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {quiz.description ||
                  'Timed evaluation designed to verify concept comprehension under realistic exam conditions.'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
                <Clock className="h-4 w-4 text-[#7C3AED] mb-1" />
                <div className="text-[11px] text-slate-500">Duration</div>
                <div className="text-sm font-extrabold text-slate-950">
                  {quiz.timeLimitMinutes} Minutes
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
                <Target className="h-4 w-4 text-emerald-600 mb-1" />
                <div className="text-[11px] text-slate-500">Passing Score</div>
                <div className="text-sm font-extrabold text-slate-950">{quiz.passingScore}%</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
                <ShieldCheck className="h-4 w-4 text-[#7C3AED] mb-1" />
                <div className="text-[11px] text-slate-500">Max Attempts</div>
                <div className="text-sm font-extrabold text-slate-950">
                  {quiz.maxAttempts} Allowed
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
                <History className="h-4 w-4 text-slate-600 mb-1" />
                <div className="text-[11px] text-slate-500">Attempts Taken</div>
                <div className="text-sm font-extrabold text-slate-950">
                  {history.length} Completed
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100 text-xs text-slate-700">
              <h3 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-[#7C3AED]" /> Instructions for Examinees
              </h3>
              <ul className="space-y-2 list-disc list-inside text-slate-600 leading-relaxed">
                <li>The countdown timer starts immediately once you click Begin Assessment.</li>
                <li>Every selected answer saves automatically as you progress.</li>
                <li>If the timer expires, your completed responses submit automatically for grading.</li>
                <li>Keep this browser tab active during your timed assessment attempt.</li>
              </ul>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-end gap-3">
              {isAdmin && (
                <Link
                  href="/admin/quizzes"
                  className="px-6 py-3 rounded-full bg-slate-950 text-white font-bold text-xs"
                >
                  Manage in Admin Studio
                </Link>
              )}
              {isStudent && (
                <button
                  type="button"
                  onClick={handleStartAttempt}
                  disabled={startLoading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-extrabold text-sm shadow-lg shadow-violet-600/20 cursor-pointer disabled:opacity-60"
                >
                  {startLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Initializing Attempt...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-white" />
                      <span>Begin Assessment</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {history.length > 0 && (
          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
              <History className="h-4 w-4 text-[#7C3AED]" /> Previous Assessment Attempts
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Attempt</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Percentage</th>
                    <th className="px-4 py-3">Outcome</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((att) => (
                    <tr key={att.attemptId} className="hover:bg-violet-50/30 transition-colors">
                      <td className="px-4 py-3.5 font-bold font-mono">Attempt #{att.attemptNumber}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        {att.obtainedMarks} / {att.totalMarks}
                      </td>
                      <td className="px-4 py-3.5 font-bold font-mono text-[#7C3AED]">
                        {att.scorePercentage}%
                      </td>
                      <td className="px-4 py-3.5">
                        {att.passed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                            <CheckCircle2 className="h-3 w-3" /> Passed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                            <XCircle className="h-3 w-3" /> Failed
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {att.submittedAt ? new Date(att.submittedAt).toLocaleDateString() : 'In Progress'}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/quizzes/attempts/${att.attemptId}/result`}
                          className="text-[#7C3AED] hover:underline font-bold"
                        >
                          View Scorecard →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuizOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF]">
          <Loader2 className="h-8 w-8 animate-spin text-[#7C3AED]" />
        </div>
      }
    >
      <QuizOverviewContent />
    </Suspense>
  );
}
