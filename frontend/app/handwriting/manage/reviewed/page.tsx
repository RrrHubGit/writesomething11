'use client';

import React, { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import { useAuth } from '@/context/AuthContext';
import { feedbackService } from '@/lib/handwriting/feedbackService';
import { HandwritingFeedbackResponse } from '@/types/handwriting';
import {
  CheckCircle2,
  Search,
  Loader2,
  AlertCircle,
  User,
  Calendar,
  Award,
  Hash,
} from 'lucide-react';

export default function ReviewedSubmissionsPage() {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState<HandwritingFeedbackResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [lookupId, setLookupId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const loadRecentReviewed = async () => {
      setLoading(true);
      setError(null);
      try {
        const key = `handwriting_reviewed_feedback_ids_${user.id}`;
        const ids: number[] =
          typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(key) || '[]') : [];

        if (ids.length === 0) {
          setFeedbacks([]);
          setLoading(false);
          return;
        }

        const results = await Promise.allSettled(
          ids.map((fbId) => feedbackService.getReviewedFeedback(fbId))
        );
        const verified: HandwritingFeedbackResponse[] = [];
        for (const res of results) {
          if (res.status === 'fulfilled') {
            verified.push(res.value);
          }
        }
        setFeedbacks(verified);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to load reviewed evaluations.');
      } finally {
        setLoading(false);
      }
    };

    loadRecentReviewed();
  }, [user]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const idNum = Number(lookupId);
    if (!idNum || Number.isNaN(idNum) || idNum < 1) {
      setError('Please enter a valid positive Feedback ID.');
      return;
    }

    setLookupLoading(true);
    setError(null);
    try {
      const fb = await feedbackService.getReviewedFeedback(idNum);
      setFeedbacks((prev) => [fb, ...prev.filter((item) => item.id !== fb.id)]);
      if (typeof window !== 'undefined' && user) {
        const key = `handwriting_reviewed_feedback_ids_${user.id}`;
        const existing: number[] = JSON.parse(localStorage.getItem(key) || '[]');
        localStorage.setItem(
          key,
          JSON.stringify([fb.id, ...existing.filter((x) => x !== fb.id)])
        );
      }
      setLookupId('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : `Could not retrieve evaluation #${idNum}.`);
    } finally {
      setLookupLoading(false);
    }
  };

  const filteredFeedbacks = feedbacks.filter((fb) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      fb.studentName.toLowerCase().includes(q) ||
      fb.reviewerName.toLowerCase().includes(q) ||
      fb.feedbackText.toLowerCase().includes(q) ||
      String(fb.attemptId).includes(q) ||
      String(fb.id).includes(q)
    );
  });

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="border-b border-violet-100 pb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              Evaluation History
            </span>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
              Reviewed Submissions
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {user?.role === 'ADMIN'
                ? 'Inspect completed evaluations or look up any evaluation record by Feedback ID.'
                : 'View evaluations you have completed for student handwriting submissions.'}
            </p>
          </div>

          {/* Search & Lookup Controls */}
          <div className="p-5 rounded-3xl bg-white border border-violet-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter loaded records by student name, feedback, or ID..."
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
              />
            </div>

            <form onSubmit={handleLookup} className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="number"
                  min={1}
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                  placeholder="Lookup by Feedback ID"
                  className="w-48 pl-9 pr-3 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold hover:from-[#6D28D9] hover:to-[#5B21B6] disabled:opacity-60 cursor-pointer"
              >
                {lookupLoading ? 'Loading...' : 'Find'}
              </button>
            </form>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading reviewed records...</p>
            </div>
          ) : filteredFeedbacks.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-violet-200/80 text-center space-y-2 max-w-lg mx-auto shadow-xs">
              <CheckCircle2 className="w-10 h-10 text-violet-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-950">No Reviewed Submissions Yet</h3>
              <p className="text-xs text-slate-500">
                Evaluate a student submission from Pending Submissions to see it here, or find an older record using its Feedback ID above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredFeedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 transition-all p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-[#7C3AED]">
                        Feedback #{fb.id} • Attempt #{fb.attemptId}
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-950 mt-0.5 flex items-center gap-2">
                        <User className="w-4 h-4 text-[#7C3AED]" />
                        <span>{fb.studentName}</span>
                      </h3>
                    </div>

                    <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-center shrink-0">
                      <span className="text-lg font-black font-mono text-emerald-700">
                        {fb.score}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-600">/100</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100">
                    <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                      {fb.feedbackText}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-2 border-t border-violet-50">
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#7C3AED]" />
                      Reviewer: <strong className="text-slate-800">{fb.reviewerName}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#7C3AED]" />
                      {new Date(fb.reviewedAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}