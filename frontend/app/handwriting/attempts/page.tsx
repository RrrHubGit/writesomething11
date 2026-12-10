'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import StatusBadge from '@/components/handwriting/StatusBadge';
import {
  discoveryService,
  StudentAttemptRecord,
} from '@/lib/handwriting/discoveryService';
import { fileService } from '@/lib/handwriting/fileService';
import { HandwritingAttemptStatus } from '@/types/handwriting';
import {
  ClipboardList,
  Search,
  Loader2,
  AlertCircle,
  ArrowRight,
  Paperclip,
  CheckCircle2,
  Clock,
  BookOpen,
} from 'lucide-react';

export default function MyPracticeHistoryPage() {
  const [records, setRecords] = useState<StudentAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | HandwritingAttemptStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        const attempts = await discoveryService.discoverAllStudentAttempts();
        const fileCounts = await Promise.allSettled(
          attempts.map((a) => fileService.getMyFiles(a.id))
        );

        const enriched: StudentAttemptRecord[] = attempts.map((attempt, idx) => {
          const res = fileCounts[idx];
          const count = res?.status === 'fulfilled' ? res.value.length : 0;
          return { ...attempt, fileCount: count };
        });

        setRecords(enriched);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to load practice attempt history.');
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, []);

  const filtered = records.filter((rec) => {
    const matchesStatus = statusFilter === 'ALL' || rec.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q || rec.exerciseTitle.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const statusTabs: { label: string; value: 'ALL' | HandwritingAttemptStatus }[] = [
    { label: 'All Attempts', value: 'ALL' },
    { label: 'In Progress', value: 'IN_PROGRESS' },
    { label: 'Submitted', value: 'SUBMITTED' },
    { label: 'Under Review', value: 'UNDER_REVIEW' },
    { label: 'Reviewed', value: 'REVIEWED' },
  ];

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-violet-100 pb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                Attempt Tracking
              </span>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
                My Practice History
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Monitor every handwriting attempt, verify uploaded files, and inspect mentor evaluations.
              </p>
            </div>

            <Link
              href="/handwriting/exercises"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 self-start sm:self-auto"
            >
              <BookOpen className="w-4 h-4" />
              <span>Start New Practice</span>
            </Link>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-full border border-violet-200/80 shadow-xs">
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter === tab.value
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-violet-50 hover:text-[#7C3AED]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by exercise title..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-violet-200/80 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
              />
            </div>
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
              <p className="text-xs font-semibold">Loading your practice attempts...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-violet-200/80 text-center space-y-4 max-w-lg mx-auto shadow-xs">
              <ClipboardList className="w-10 h-10 text-violet-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-950">No Practice Attempts Found</h3>
              <p className="text-xs text-slate-500">
                Start practicing from the Exercise Library to track your submissions and scores here.
              </p>
              <Link
                href="/handwriting/exercises"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold"
              >
                Explore Exercises
              </Link>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Exercise</th>
                      <th className="px-5 py-3.5">Attempt</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Uploaded Files</th>
                      <th className="px-5 py-3.5">Submission Date</th>
                      <th className="px-5 py-3.5">Feedback</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-50">
                    {filtered.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                        <td className="px-5 py-4 font-bold text-slate-950 max-w-xs">
                          {rec.exerciseTitle}
                        </td>
                        <td className="px-5 py-4 font-mono font-bold text-slate-700">
                          #{rec.attemptNumber}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                            <Paperclip className="w-3.5 h-3.5 text-[#7C3AED]" />
                            {rec.fileCount}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {rec.submittedAt
                            ? new Date(rec.submittedAt).toLocaleString()
                            : 'Not submitted'}
                        </td>
                        <td className="px-5 py-4">
                          {rec.status === 'REVIEWED' && rec.feedbackAvailable ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Available
                            </span>
                          ) : rec.status === 'IN_PROGRESS' ? (
                            <span className="text-slate-400">Draft</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#7C3AED] font-medium">
                              <Clock className="w-3.5 h-3.5" />
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/handwriting/attempts/${rec.id}`}
                            className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] font-bold hover:bg-[#7C3AED] hover:text-white hover:border-[#7C3AED] transition-colors"
                          >
                            <span>Open</span>
                            <ArrowRight className="w-3 h-3" />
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