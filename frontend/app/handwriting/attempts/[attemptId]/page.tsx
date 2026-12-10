'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import StatusBadge from '@/components/handwriting/StatusBadge';
import AuthenticatedFileViewer from '@/components/handwriting/AuthenticatedFileViewer';
import { useAuth } from '@/context/AuthContext';
import { attemptService } from '@/lib/handwriting/attemptService';
import { exerciseService } from '@/lib/handwriting/exerciseService';
import { feedbackService } from '@/lib/handwriting/feedbackService';
import {
  fileService,
  formatFileSize,
  validateFilesBeforeUpload,
} from '@/lib/handwriting/fileService';
import {
  HandwritingAttemptResponse,
  HandwritingExerciseResponse,
  HandwritingFeedbackResponse,
  HandwritingSubmissionFileResponse,
  MAX_FILES_PER_ATTEMPT,
} from '@/types/handwriting';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Loader2,
  Paperclip,
  Send,
  Upload,
} from 'lucide-react';

function HandwritingAttemptDetailContent() {
  const params = useParams();
  const { user } = useAuth();
  const attemptId = Number(params?.attemptId);

  const [attempt, setAttempt] = useState<HandwritingAttemptResponse | null>(null);
  const [exercise, setExercise] = useState<HandwritingExerciseResponse | null>(null);
  const [files, setFiles] = useState<HandwritingSubmissionFileResponse[]>([]);
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [feedbackData, setFeedbackData] = useState<HandwritingFeedbackResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const refreshFiles = useCallback(async (id: number) => {
    const fileList = await fileService.getMyFiles(id);
    setFiles(fileList || []);
  }, []);

  useEffect(() => {
    if (!user || !attemptId || Number.isNaN(attemptId)) return;
    let active = true;

    const loadAttempt = async () => {
      try {
        const att = await attemptService.getMyAttemptById(attemptId);
        if (!active) return;
        setAttempt(att);

        const [exRes, fileRes, fbRes] = await Promise.all([
          exerciseService.getExerciseById(att.exerciseId).catch(() => null),
          fileService.getMyFiles(attemptId).catch(() => [] as HandwritingSubmissionFileResponse[]),
          att.feedbackAvailable
            ? feedbackService.getMyFeedback(attemptId).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (!active) return;
        setExercise(exRes);
        setFiles(fileRes || []);
        setFeedbackData(fbRes);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load practice attempt.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAttempt();
    return () => {
      active = false;
    };
  }, [user, attemptId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (!attempt || selected.length === 0) return;

    const validationErr = validateFilesBeforeUpload(selected, files.length);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setUploading(true);
    setUploadPct(0);
    setError(null);
    setBanner(null);

    try {
      await fileService.uploadFiles(attempt.id, selected, (pct) => setUploadPct(pct));
      await refreshFiles(attempt.id);
      setBanner(`Uploaded ${selected.length} file${selected.length === 1 ? '' : 's'} cleanly.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleSubmitAttempt = async () => {
    if (!attempt) return;
    if (files.length === 0) {
      setError('Upload at least one image or PDF scan before submitting for mentor review.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const updated = await attemptService.submitAttempt(attempt.id);
      setAttempt(updated);
      setBanner('Attempt submitted! Your mentor can now inspect your handwriting and grade it.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit attempt.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeFile = files[selectedFileIdx] || null;
  const isDraft = attempt?.status === 'IN_PROGRESS';

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/handwriting/attempts"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#7C3AED]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My Practice History</span>
            </Link>

            {attempt && (
              <Link
                href={`/handwriting/exercises/${attempt.exerciseId}`}
                className="text-xs font-bold text-[#7C3AED] hover:underline"
              >
                View Exercise Brief
              </Link>
            )}
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading submission workspace...</p>
            </div>
          ) : !attempt ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error || 'Practice attempt not found.'}</span>
            </div>
          ) : (
            <>
              {error && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {banner && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>{banner}</span>
                </div>
              )}

              {/* Header Summary Card */}
              <div className="rounded-3xl bg-white border border-violet-200/80 p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200 text-[10px] font-bold">
                      Attempt #{attempt.attemptNumber}
                    </span>
                    <StatusBadge status={attempt.status} />
                  </div>
                  <h1 className="text-2xl font-extrabold text-slate-950">{attempt.exerciseTitle}</h1>
                  {exercise && (
                    <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                      <strong>Instructions:</strong> {exercise.instructions}
                    </p>
                  )}
                </div>

                {isDraft && (
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>Upload Scans ({files.length}/{MAX_FILES_PER_ATTEMPT})</span>
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      disabled={submitting || files.length === 0}
                      onClick={handleSubmitAttempt}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-extrabold shadow-md shadow-violet-600/20 cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>Submit for Review</span>
                    </button>
                  </div>
                )}
              </div>

              {uploading && (
                <div className="p-4 rounded-2xl bg-white border border-violet-200 space-y-2">
                  <div className="flex justify-between text-xs font-bold text-[#7C3AED]">
                    <span>Uploading handwriting sheet...</span>
                    <span>{uploadPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-violet-100 overflow-hidden">
                    <div
                      className="h-full bg-[#7C3AED] transition-all duration-150"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Mentor Evaluation Card if Reviewed */}
              {feedbackData && (
                <div className="rounded-3xl bg-gradient-to-r from-emerald-50 to-[#FAF8FF] border border-emerald-200 p-6 sm:p-7 space-y-3 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                      <Award className="w-5 h-5 text-emerald-600" />
                      <span>Mentor Evaluation Completed</span>
                    </div>
                    <span className="px-4 py-1.5 rounded-full bg-emerald-600 text-white font-mono font-extrabold text-sm">
                      Score: {feedbackData.score} / 100
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {feedbackData.feedbackText}
                  </p>
                  <div className="text-[11px] text-slate-500">
                    Evaluated by <strong>{feedbackData.reviewerName}</strong> on{' '}
                    {new Date(feedbackData.reviewedAt).toLocaleString()}
                  </div>
                </div>
              )}

              {/* Uploaded Files Tabs + Interactive Viewer */}
              {files.length === 0 ? (
                <div className="rounded-3xl bg-white border border-dashed border-violet-300 p-12 text-center space-y-3">
                  <Paperclip className="w-10 h-10 text-violet-300 mx-auto" />
                  <h2 className="text-base font-extrabold text-slate-950">No Sheets Uploaded Yet</h2>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Upload clear photos (JPG/PNG/WebP) or PDFs of your handwritten practice sheets before submitting for mentor grading.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {files.map((f, idx) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFileIdx(idx)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                          idx === selectedFileIdx
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#7C3AED]'
                        }`}
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span className="truncate max-w-[180px]">{f.originalFilename}</span>
                        <span className="opacity-70">({formatFileSize(f.fileSize)})</span>
                      </button>
                    ))}
                  </div>

                  {activeFile && <AuthenticatedFileViewer file={activeFile} heightClass="h-[520px]" />}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function HandwritingAttemptDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8FF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
        </div>
      }
    >
      <HandwritingAttemptDetailContent />
    </Suspense>
  );
}
