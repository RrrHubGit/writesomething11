'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { QuestionResponse, QuizAttemptResponse } from '@/types/quiz';
import { AlertCircle, ChevronLeft, ChevronRight, Clock, Loader2, Send } from 'lucide-react';

function TimedQuizContent() {
  const router = useRouter();
  const routeParams = useParams();
  const quizId = Number(routeParams?.id);

  const [questions, setQuestions] = useState<QuestionResponse[]>([]);
  const [attempt, setAttempt] = useState<QuizAttemptResponse | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(1800);
  const [loading, setLoading] = useState(true);
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  const submittedRef = useRef(false);
  const attemptId = attempt?.attemptId;

  const handleFinalSubmit = useCallback(async () => {
    if (!attemptId || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      await api.submitAttempt(attemptId);
      sessionStorage.removeItem('current_quiz_attempt');
      router.push(`/quizzes/attempts/${attemptId}/result`);
    } catch (err: unknown) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(err instanceof Error ? err.message : 'Error submitting assessment.');
    }
  }, [attemptId, router]);

  useEffect(() => {
    if (!quizId || Number.isNaN(quizId)) return;
    let active = true;

    const loadSessionAndQuestions = async () => {
      try {
        const rawAttempt =
          typeof window !== 'undefined' ? sessionStorage.getItem('current_quiz_attempt') : null;
        if (rawAttempt) {
          const parsed: QuizAttemptResponse = JSON.parse(rawAttempt);
          if (active) {
            setAttempt(parsed);
            if (parsed.deadline) {
              const diff = Math.floor(
                (new Date(parsed.deadline).getTime() - Date.now()) / 1000
              );
              setTimeLeftSeconds(diff > 0 ? diff : 0);
            }
          }
        }

        const data = await api.getQuestionsByQuiz(quizId);
        if (!active) return;
        setQuestions([...(data || [])].sort((a, b) => a.questionOrder - b.questionOrder));
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load assessment questions.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSessionAndQuestions();
    return () => {
      active = false;
    };
  }, [quizId]);

  useEffect(() => {
    if (loading || !attempt?.attemptId) return;
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, attempt?.attemptId, handleFinalSubmit]);

  const handleSelectOption = async (questionId: number, optionId: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));

    if (attempt?.attemptId) {
      setSavingAnswer(true);
      try {
        await api.saveAnswer(attempt.attemptId, {
          questionId,
          selectedOptionId: optionId,
        });
      } catch {
        // Answer still kept locally until retry/submit
      } finally {
        setSavingAnswer(false);
      }
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0A16] text-slate-200 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
        <p className="text-xs font-semibold">Preparing timed assessment room...</p>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const isLast = questions.length > 0 && currentIndex === questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="min-h-screen bg-[#0D0A16] text-slate-100 flex flex-col">
      <header className="h-16 border-b border-white/10 bg-[#140F23]/95 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40">
        <div>
          <span className="text-[10px] uppercase font-bold text-violet-300 tracking-wider block">
            Timed Assessment Room
          </span>
          <h1 className="text-xs sm:text-sm font-bold text-white max-w-sm truncate">
            {attempt?.quizTitle || 'Evaluation Checkpoint'}
          </h1>
        </div>

        <div
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-mono font-bold ${
            timeLeftSeconds < 300
              ? 'bg-rose-950/80 border-rose-600 text-rose-300 animate-pulse'
              : 'bg-white/10 border-white/15 text-violet-200'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>{formatTime(timeLeftSeconds)}</span>
        </div>

        <button
          type="button"
          onClick={() => setConfirmModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
        >
          <Send className="h-3 w-3" />
          <span className="hidden sm:inline">Submit Quiz</span>
        </button>
      </header>

      {error && (
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-8 pt-6">
          <div className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-700 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-8 py-8 flex-1 grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 space-y-4">
          <div className="p-5 rounded-3xl space-y-3 bg-[#161127] border border-white/10">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>Question Grid</span>
              <span className="text-violet-300">
                {answeredCount}/{questions.length} Answered
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 pt-1">
              {questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isCurrent = idx === currentIndex;

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                      isCurrent
                        ? 'ring-2 ring-violet-300 bg-[#7C3AED] text-white shadow-md'
                        : isAnswered
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700'
                          : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {savingAnswer && (
              <div className="text-[10px] text-violet-300 animate-pulse pt-2 flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" /> Saving answer...
              </div>
            )}
          </div>
        </aside>

        <main className="lg:col-span-3 space-y-6">
          {currentQ ? (
            <div className="p-8 rounded-3xl space-y-6 bg-[#161127] border border-white/10">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="text-xs font-mono font-bold text-violet-300 uppercase tracking-wider">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span className="text-xs font-semibold text-slate-300 bg-white/5 px-2.5 py-1 rounded-lg">
                  {currentQ.marks} {currentQ.marks === 1 ? 'Mark' : 'Marks'}
                </span>
              </div>

              <h2 className="text-base sm:text-lg font-bold text-white leading-relaxed">
                {currentQ.questionText}
              </h2>

              <div className="space-y-3 pt-2">
                {currentQ.options?.map((opt) => {
                  const isSelected = answers[currentQ.id] === opt.id;

                  return (
                    <label
                      key={opt.id}
                      onClick={() => void handleSelectOption(currentQ.id, opt.id)}
                      className={`p-4 rounded-2xl border transition-all flex items-center justify-between cursor-pointer select-none ${
                        isSelected
                          ? 'border-[#7C3AED] bg-violet-600/20 text-white ring-1 ring-violet-400/40'
                          : 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 text-xs sm:text-sm font-medium">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-violet-300 bg-[#7C3AED]'
                              : 'border-slate-500 bg-transparent'
                          }`}
                        >
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                        <span>{opt.optionText}</span>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 font-bold text-xs transition-all cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>

                {isLast ? (
                  <button
                    type="button"
                    onClick={() => setConfirmModalOpen(true)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-extrabold text-xs shadow-md transition-all cursor-pointer"
                  >
                    Finish &amp; Submit <Send className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-violet-300 font-bold text-xs transition-all cursor-pointer"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400">
              No questions found for this assessment.
            </div>
          )}
        </main>
      </div>

      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-md w-full p-6 rounded-3xl space-y-4 bg-[#161127] border border-white/15 text-white">
            <h3 className="text-base font-bold">Submit Assessment?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              You have answered <span className="font-bold text-violet-300">{answeredCount}</span> of{' '}
              <span className="font-bold text-white">{questions.length}</span> questions. Once submitted,
              your score will be evaluated immediately.
            </p>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Continue Answering
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleFinalSubmit()}
                className="px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Submitting & Evaluating...' : 'Confirm Submission'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TimedQuizPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0D0A16] text-slate-300 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-violet-400" />
        </div>
      }
    >
      <TimedQuizContent />
    </Suspense>
  );
}
