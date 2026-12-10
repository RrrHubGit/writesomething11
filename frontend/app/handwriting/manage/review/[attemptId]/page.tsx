'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import StatusBadge from '@/components/handwriting/StatusBadge';
import AuthenticatedFileViewer from '@/components/handwriting/AuthenticatedFileViewer';
import { useAuth } from '@/context/AuthContext';
import { attemptService } from '@/lib/handwriting/attemptService';
import { feedbackService } from '@/lib/handwriting/feedbackService';
import { formatFileSize } from '@/lib/handwriting/fileService';
import {
  HandwritingFeedbackResponse,
  HandwritingPendingSubmissionResponse,
} from '@/types/handwriting';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Eye,
  Send,
  Award,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Calendar,
} from 'lucide-react';

function ManualReviewContent() {
  const { user } = useAuth();
  const params = useParams();
  const attemptId = Number(params?.attemptId);

  const [submission, setSubmission] = useState<HandwritingPendingSubmissionResponse | null>(null);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Lifecycle & evaluation form state
  const [startingReview, setStartingReview] = useState(false);
  const [score, setScore] = useState<string>('');
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [submittedFeedback, setSubmittedFeedback] = useState<HandwritingFeedbackResponse | null>(
    null
  );

  useEffect(() => {
    if (!attemptId || Number.isNaN(attemptId)) return;

    const loadSubmission = async () => {
      setLoading(true);
      setError(null);
      try {
        const pendingList = await attemptService.getPendingSubmissions();
        const found = pendingList.find((item) => item.attemptId === attemptId);
        if (!found) {
          setError(
            'This submission is no longer in the pending review queue (it may already be reviewed or belong to another teacher).'
          );
          setSubmission(null);
        } else {
          setSubmission(found);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to load submission details.');
      } finally {
        setLoading(false);
      }
    };

    loadSubmission();
  }, [attemptId]);

  const handleStartReview = async () => {
    if (!submission) return;
    setStartingReview(true);
    setEvalError(null);
    try {
      const updated = await attemptService.startReview(submission.attemptId);
      setSubmission({ ...submission, status: updated.status });
    } catch (err: unknown) {
      setEvalError(
        err instanceof Error ? err.message : 'Failed to transition submission to Under Review.'
      );
    } finally {
      setStartingReview(false);
    }
  };

  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission) return;
    setEvalError(null);

    const parsedScore = Number(score);
    if (score.trim() === '' || Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 100) {
      setEvalError('Score must be a valid number between 0 and 100.');
      return;
    }
    if (!feedbackText.trim()) {
      setEvalError('Written feedback is required.');
      return;
    }
    if (feedbackText.trim().length > 5000) {
      setEvalError('Feedback cannot exceed 5000 characters.');
      return;
    }

    setSubmittingFeedback(true);
    try {
      const result = await feedbackService.submitFeedback(submission.attemptId, {
        score: parsedScore,
        feedbackText: feedbackText.trim(),
      });
      setSubmittedFeedback(result);
      setSubmission({ ...submission, status: 'REVIEWED' });

      // Store feedbackId for quick access in Reviewed Submissions page
      if (typeof window !== 'undefined' && user) {
        const key = `handwriting_reviewed_feedback_ids_${user.id}`;
        const existing: number[] = JSON.parse(localStorage.getItem(key) || '[]');
        const nextIds = [result.id, ...existing.filter((id) => id !== result.id)].slice(0, 100);
        localStorage.setItem(key, JSON.stringify(nextIds));
      }
    } catch (err: unknown) {
      setEvalError(err instanceof Error ? err.message : 'Failed to submit manual evaluation.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const files = submission?.files || [];
  const activeFile = files[selectedFileIndex] || null;

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/handwriting/manage/pending"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#7C3AED]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Pending Submissions</span>
            </Link>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading submission workspace...</p>
            </div>
          ) : error || !submission ? (
            <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-700 text-xs space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{error || 'Submission not found.'}</span>
              </div>
              <Link
                href="/handwriting/manage/pending"
                className="inline-flex items-center px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold"
              >
                Return to Pending Queue
              </Link>
            </div>
          ) : (
            <>
              {/* Submission Header */}
              <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xs p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200">
                      Attempt #{submission.attemptNumber}
                    </span>
                    <StatusBadge status={submission.status} />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                    {submission.exerciseTitle}
                  </h1>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#7C3AED]" />
                      Student: <strong className="text-slate-950">{submission.studentName}</strong>
                    </span>
                    {submission.submittedAt && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#7C3AED]" />
                        Submitted:{' '}
                        <strong className="text-slate-950">
                          {new Date(submission.submittedAt).toLocaleString()}
                        </strong>
                      </span>
                    )}
                  </div>
                  {submission.studentRemarks && (
                    <p className="text-xs text-slate-700 bg-[#FAF8FF] border border-violet-100 rounded-2xl px-4 py-2.5 mt-2">
                      <strong>Student remarks:</strong> {submission.studentRemarks}
                    </p>
                  )}
                </div>

                {submission.status === 'SUBMITTED' && (
                  <button
                    type="button"
                    disabled={startingReview}
                    onClick={handleStartReview}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 self-start lg:self-auto disabled:opacity-60 cursor-pointer"
                  >
                    {startingReview ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                    <span>Start Review (Mark Under Review)</span>
                  </button>
                )}
              </div>

              {/* Completed Feedback Confirmation State */}
              {submittedFeedback && submission.status === 'REVIEWED' && (
                <div className="rounded-3xl bg-white border-2 border-emerald-300 shadow-xs p-6 sm:p-8 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-violet-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase text-emerald-700">
                          Evaluation Submitted
                        </span>
                        <h2 className="text-lg font-extrabold text-slate-950">
                          Attempt #{submission.attemptNumber} Marked as Reviewed
                        </h2>
                      </div>
                    </div>

                    <div className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                      <span className="text-xl font-black font-mono text-emerald-800">
                        {submittedFeedback.score} / 100
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {submittedFeedback.feedbackText}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link
                      href="/handwriting/manage/pending"
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold"
                    >
                      Return to Pending Submissions
                    </Link>
                    <Link
                      href="/handwriting/manage/reviewed"
                      className="px-6 py-2.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold hover:bg-violet-100"
                    >
                      View Reviewed History
                    </Link>
                  </div>
                </div>
              )}

              {/* Split Workspace: Left = Multi-File Viewer, Right = Manual Evaluation Form */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 7 cols: Multi-File Viewer */}
                <div className="lg:col-span-7 space-y-4">
                  {files.length > 0 && (
                    <div className="p-3 rounded-2xl bg-white border border-violet-200/80 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 overflow-x-auto">
                        {files.map((f, idx) => {
                          const isPdf = f.contentType.toLowerCase().includes('pdf');
                          const active = idx === selectedFileIndex;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setSelectedFileIndex(idx)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                                  : 'bg-[#FAF8FF] text-slate-700 border-violet-200 hover:border-[#7C3AED]'
                              }`}
                            >
                              {isPdf ? (
                                <FileText className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-rose-500'}`} />
                              ) : (
                                <ImageIcon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-[#7C3AED]'}`} />
                              )}
                              <span>
                                File {idx + 1} ({formatFileSize(f.fileSize)})
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {files.length > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={selectedFileIndex === 0}
                            onClick={() => setSelectedFileIndex((i) => Math.max(0, i - 1))}
                            className="p-1.5 rounded-lg border border-violet-200 bg-[#FAF8FF] disabled:opacity-40 cursor-pointer"
                            title="Previous File"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <span className="text-[11px] font-mono font-bold px-2 text-slate-600">
                            {selectedFileIndex + 1}/{files.length}
                          </span>
                          <button
                            type="button"
                            disabled={selectedFileIndex === files.length - 1}
                            onClick={() =>
                              setSelectedFileIndex((i) => Math.min(files.length - 1, i + 1))
                            }
                            className="p-1.5 rounded-lg border border-violet-200 bg-[#FAF8FF] disabled:opacity-40 cursor-pointer"
                            title="Next File"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {activeFile ? (
                    <AuthenticatedFileViewer file={activeFile} heightClass="h-[560px]" />
                  ) : (
                    <div className="p-12 rounded-3xl bg-white border border-violet-200/80 text-center text-xs text-slate-500">
                      No uploaded files attached to this attempt.
                    </div>
                  )}
                </div>

                {/* Right 5 cols: Evaluation Form */}
                <div className="lg:col-span-5 rounded-3xl bg-white border border-violet-200/80 shadow-xs p-6 space-y-5 sticky top-32">
                  <div className="flex items-center gap-2.5 border-b border-violet-100 pb-4">
                    <div className="w-10 h-10 rounded-2xl bg-violet-50 text-[#7C3AED] border border-violet-200 flex items-center justify-center">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-slate-950">
                        Manual Evaluation
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Score out of 100 and write constructive feedback
                      </p>
                    </div>
                  </div>

                  {evalError && (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{evalError}</span>
                    </div>
                  )}

                  {submission.status === 'REVIEWED' ? (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                      Evaluation has been submitted and this submission has been removed from pending review.
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitEvaluation} className="space-y-4">
                      {submission.status === 'SUBMITTED' && (
                        <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-200 text-[11px] text-[#5B21B6]">
                          Click <strong>&quot;Start Review&quot;</strong> above before submitting if your workflow locks submissions under review first.
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="evalScore"
                          className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                        >
                          Score (0 – 100) <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="evalScore"
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          required
                          value={score}
                          onChange={(e) => setScore(e.target.value)}
                          placeholder="e.g., 85.5"
                          className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="evalFeedback"
                          className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                        >
                          Reviewer Feedback <span className="text-rose-600">*</span>
                        </label>
                        <textarea
                          id="evalFeedback"
                          rows={7}
                          required
                          maxLength={5000}
                          value={feedbackText}
                          onChange={(e) => setFeedbackText(e.target.value)}
                          placeholder="Comment on letter spacing, baseline alignment, slant consistency, stroke neatness, and specific next-step drills..."
                          className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block text-right">
                          {feedbackText.length}/5000
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={submittingFeedback || submission.status !== 'UNDER_REVIEW'}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-extrabold shadow-md shadow-violet-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {submittingFeedback ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Submitting Evaluation...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Submit Final Evaluation</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function ManualEvaluationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF] text-slate-500 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED] mr-2" />
          Loading manual evaluation desk...
        </div>
      }
    >
      <ManualReviewContent />
    </Suspense>
  );
}