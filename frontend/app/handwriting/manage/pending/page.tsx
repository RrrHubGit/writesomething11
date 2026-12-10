'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import StatusBadge from '@/components/handwriting/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { attemptService } from '@/lib/handwriting/attemptService';
import { HandwritingPendingSubmissionResponse } from '@/types/handwriting';
import {
  Clock,
  Search,
  Loader2,
  AlertCircle,
  Paperclip,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export default function PendingSubmissionsPage() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<HandwritingPendingSubmissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'SUBMITTED' | 'UNDER_REVIEW'>(
    'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const loadPending = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await attemptService.getPendingSubmissions();
      setSubmissions(data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load pending submissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const data = await attemptService.getPendingSubmissions();
        if (!active) return;
        setSubmissions(data || []);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load pending submissions.');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  // Build unique exercise filter options from loaded pending submissions
  const exerciseOptions = Array.from(
    new Map(submissions.map((s) => [s.exerciseId, s.exerciseTitle])).entries()
  ).map(([id, title]) => ({ id, title }));

  const filtered = submissions.filter((sub) => {
    const matchesEx =
      selectedExerciseId === 'ALL' || String(sub.exerciseId) === selectedExerciseId;
    const matchesStatus = selectedStatus === 'ALL' || sub.status === selectedStatus;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      sub.studentName.toLowerCase().includes(q) ||
      sub.exerciseTitle.toLowerCase().includes(q) ||
      (sub.studentRemarks && sub.studentRemarks.toLowerCase().includes(q));
    return matchesEx && matchesStatus && matchesSearch;
  });

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-violet-100 pb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                Manual Evaluation Queue
              </span>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
                Pending Handwriting Submissions
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {user?.role === 'ADMIN'
                  ? 'Viewing pending student submissions across all exercises.'
                  : 'Open any student submission for your exercises to inspect uploaded files and grade manually.'}
              </p>
            </div>

            <button
              type="button"
              onClick={loadPending}
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-violet-200 text-xs font-bold text-slate-700 hover:border-[#7C3AED] hover:text-[#7C3AED] shadow-xs self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#7C3AED]' : ''}`} />
              <span>Refresh Queue</span>
            </button>
          </div>

          {/* Filter */}
          <div className="p-5 rounded-3xl bg-white border border-violet-200/80 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-xs">
            <div className="relative md:col-span-2">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by student name, exercise, or remarks..."
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
              />
            </div>

            <select
              value={selectedExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
              aria-label="Filter by exercise"
              className="px-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
            >
              <option value="ALL">All Exercises</option>
              {exerciseOptions.map((ex) => (
                <option key={ex.id} value={String(ex.id)}>
                  {ex.title}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as 'ALL' | 'SUBMITTED' | 'UNDER_REVIEW')
              }
              aria-label="Filter by submission status"
              className="px-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
            >
              <option value="ALL">All Pending Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
            </select>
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
              <p className="text-xs font-semibold">Fetching pending submissions...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-violet-200/80 text-center space-y-2 max-w-lg mx-auto shadow-xs">
              <Clock className="w-10 h-10 text-violet-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-950">Queue Clear</h3>
              <p className="text-xs text-slate-500">
                No pending handwriting submissions match your filters right now.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Student</th>
                      <th className="px-5 py-3.5">Exercise</th>
                      <th className="px-5 py-3.5">Attempt</th>
                      <th className="px-5 py-3.5">Submitted</th>
                      <th className="px-5 py-3.5">Remarks</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Files</th>
                      <th className="px-5 py-3.5 text-right">Evaluate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-50">
                    {filtered.map((sub) => (
                      <tr key={sub.attemptId} className="hover:bg-[#FAF8FF]/70 transition-colors">
                        <td className="px-5 py-4 font-bold text-slate-950">{sub.studentName}</td>
                        <td className="px-5 py-4 font-medium text-slate-800 max-w-xs">
                          {sub.exerciseTitle}
                        </td>
                        <td className="px-5 py-4 font-mono font-bold text-slate-700">
                          #{sub.attemptNumber}
                        </td>
                        <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                          {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : '—'}
                        </td>
                        <td className="px-5 py-4 text-slate-600 max-w-xs">
                          <span className="line-clamp-2">
                            {sub.studentRemarks || <span className="text-slate-400">None</span>}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={sub.status} />
                        </td>
                        <td className="px-5 py-4 font-semibold text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <Paperclip className="w-3.5 h-3.5 text-[#7C3AED]" />
                            {sub.files?.length || 0}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/handwriting/manage/review/${sub.attemptId}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold shadow-xs"
                          >
                            <span>
                              {sub.status === 'UNDER_REVIEW' ? 'Continue Review' : 'Open & Review'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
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
    </ProtectedRoute>
  );
}