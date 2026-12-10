'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import { discoveryService } from '@/lib/handwriting/discoveryService';
import { feedbackService } from '@/lib/handwriting/feedbackService';
import {
  HandwritingAttemptResponse,
  HandwritingFeedbackResponse,
} from '@/types/handwriting';
import {
  Award,
  Loader2,
  AlertCircle,
  ArrowRight,
  User,
  Calendar,
  BookOpen,
} from 'lucide-react';

interface EvaluatedAttemptItem {
  attempt: HandwritingAttemptResponse;
  feedback: HandwritingFeedbackResponse;
}

export default function StudentFeedbackListPage() {
  const [items, setItems] = useState<EvaluatedAttemptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadFeedbacks = async () => {
      setLoading(true);
      setError(null);
      try {
        const attempts = await discoveryService.discoverAllStudentAttempts();
        const reviewedAttempts = attempts.filter(
          (a) => a.status === 'REVIEWED' && a.feedbackAvailable
        );

        const fbResults = await Promise.allSettled(
          reviewedAttempts.map((a) => feedbackService.getMyFeedback(a.id))
        );

        const evaluated: EvaluatedAttemptItem[] = [];
        reviewedAttempts.forEach((attempt, idx) => {
          const res = fbResults[idx];
          if (res?.status === 'fulfilled') {
            evaluated.push({ attempt, feedback: res.value });
          }
        });

        setItems(evaluated);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Unable to retrieve evaluated handwriting feedback.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadFeedbacks();
  }, []);

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="border-b border-violet-100 pb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              Evaluated Results
            </span>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
              My Handwriting Feedback
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Review scores and detailed personalized guidance submitted by your instructors and mentors.
            </p>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading evaluated feedback...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-violet-200/80 text-center space-y-4 max-w-lg mx-auto shadow-xs">
              <Award className="w-10 h-10 text-violet-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-950">No Evaluated Feedback Yet</h3>
              <p className="text-xs text-slate-500">
                Feedback is displayed once a teacher or administrator finishes evaluating your submitted attempt.
              </p>
              <Link
                href="/handwriting/exercises"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Browse Exercises</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {items.map(({ attempt, feedback }) => (
                <div
                  key={feedback.id}
                  className="rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-[#7C3AED]">
                          Attempt #{attempt.attemptNumber}
                        </span>
                        <h3 className="text-lg font-extrabold text-slate-950 mt-0.5">
                          {attempt.exerciseTitle}
                        </h3>
                      </div>

                      <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-center shrink-0">
                        <span className="text-lg font-black font-mono text-emerald-700">
                          {feedback.score}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-600">/100</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
                      <p className="text-xs sm:text-sm text-slate-700 line-clamp-3 leading-relaxed">
                        {feedback.feedbackText}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-[#7C3AED]" />
                        Reviewer: <strong className="text-slate-800">{feedback.reviewerName}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#7C3AED]" />
                        {new Date(feedback.reviewedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/handwriting/attempts/${attempt.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-sm shadow-violet-600/20 transition-all"
                  >
                    <span>View Full Scorecard &amp; Submitted Files</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}