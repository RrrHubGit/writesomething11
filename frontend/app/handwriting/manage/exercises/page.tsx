'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import ConfirmModal from '@/components/handwriting/ConfirmModal';
import ExerciseForm from '@/components/handwriting/ExerciseForm';
import {
  DifficultyBadge,
  ExerciseTypeBadge,
} from '@/components/handwriting/ExerciseBadges';
import { useAuth } from '@/context/AuthContext';
import {
  discoveryService,
  LessonCourseOption,
} from '@/lib/handwriting/discoveryService';
import { exerciseService } from '@/lib/handwriting/exerciseService';
import {
  HandwritingExerciseRequest,
  HandwritingExerciseResponse,
} from '@/types/handwriting';
import {
  PlusCircle,
  Search,
  Edit3,
  Power,
  Eye,
  Loader2,
  AlertCircle,
  X,
  Lock,
  Layers,
  ExternalLink,
} from 'lucide-react';

export default function ManageHandwritingExercisesPage() {
  const { user } = useAuth();
  const [exercises, setExercises] = useState<HandwritingExerciseResponse[]>([]);
  const [lessons, setLessons] = useState<LessonCourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [lessonFilter, setLessonFilter] = useState<string>('ALL');
  const [onlyMine, setOnlyMine] = useState(false);

  // Modals
  const [viewTarget, setViewTarget] = useState<HandwritingExerciseResponse | null>(null);
  const [editTarget, setEditTarget] = useState<HandwritingExerciseResponse | null>(null);
  const [toggleTarget, setToggleTarget] = useState<HandwritingExerciseResponse | null>(null);
  const [toggling, setToggling] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (!user) return;
    let active = true;

    const init = async () => {
      try {
        const data = await discoveryService.discoverExercises(true);
        if (!active) return;
        setLessons(data.lessons);
        setExercises(data.exercises);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load handwriting exercises.');
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [user]);

  const canManageExercise = (ex: HandwritingExerciseResponse): boolean => {
    if (isAdmin) return true;
    if (!ex.createdByName) return true;
    const creator = ex.createdByName.trim().toLowerCase();
    return (
      creator === (user?.fullName || '').trim().toLowerCase() ||
      creator === (user?.email || '').trim().toLowerCase()
    );
  };

  const handleEditSave = async (_lessonId: number, payload: HandwritingExerciseRequest) => {
    if (!editTarget) return;
    const updated = await exerciseService.updateExercise(editTarget.id, payload);
    setExercises((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditTarget(null);
    setActionBanner(`Updated "${updated.title}".`);
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    setError(null);
    try {
      const updated = await exerciseService.updateExerciseStatus(
        toggleTarget.id,
        !toggleTarget.active
      );
      setExercises((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setActionBanner(
        `"${updated.title}" is now ${updated.active ? 'Active' : 'Inactive'}.`
      );
      setToggleTarget(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update exercise status.');
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  };

  const filtered = exercises.filter((ex) => {
    if (onlyMine && !canManageExercise(ex)) {
      return false;
    }
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && ex.active) ||
      (statusFilter === 'INACTIVE' && !ex.active);
    const matchesLesson = lessonFilter === 'ALL' || String(ex.lessonId) === lessonFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ex.title.toLowerCase().includes(q) ||
      ex.lessonTitle.toLowerCase().includes(q) ||
      ex.createdByName.toLowerCase().includes(q);
    return matchesStatus && matchesLesson && matchesSearch;
  });

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-violet-100 pb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                {isAdmin ? 'Platform Exercise Directory' : 'Educator Exercises'}
              </span>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
                {isAdmin ? 'All Handwriting Exercises' : 'Manage Handwriting Exercises'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {isAdmin
                  ? 'Inspect, edit, and control availability of handwriting exercises across all teachers.'
                  : 'View exercises and edit or toggle exercises created by your account.'}
              </p>
            </div>

            <Link
              href="/handwriting/manage/exercises/create"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 self-start sm:self-auto"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create Exercise</span>
            </Link>
          </div>

          {actionBanner && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
              <span>{actionBanner}</span>
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Filters */}
          <div className="p-5 rounded-3xl bg-white border border-violet-200/80 space-y-3 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative md:col-span-2">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, lesson, or author..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
                aria-label="Filter by status"
                className="px-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Only</option>
                <option value="INACTIVE">Inactive Only</option>
              </select>

              <select
                value={lessonFilter}
                onChange={(e) => setLessonFilter(e.target.value)}
                aria-label="Filter by lesson"
                className="px-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
              >
                <option value="ALL">All Lessons</option>
                {lessons.map((l) => (
                  <option key={l.lessonId} value={String(l.lessonId)}>
                    {l.courseTitle} — {l.lessonTitle}
                  </option>
                ))}
              </select>
            </div>

            {user?.role === 'TEACHER' && (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={onlyMine}
                  onChange={(e) => setOnlyMine(e.target.checked)}
                  className="rounded border-violet-300 text-[#7C3AED] focus:ring-[#7C3AED]"
                />
                <span>Show only exercises created by me ({user.fullName})</span>
              </label>
            )}
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading exercises...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-violet-200/80 text-center space-y-4 max-w-lg mx-auto shadow-xs">
              <Layers className="w-10 h-10 text-violet-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-950">No Exercises Found</h3>
              <p className="text-xs text-slate-500">
                Create a handwriting exercise for one of your lessons to get started.
              </p>
              <Link
                href="/handwriting/manage/exercises/create"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Create Exercise</span>
              </Link>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Exercise</th>
                      <th className="px-5 py-3.5">Type & Difficulty</th>
                      <th className="px-5 py-3.5">Lesson</th>
                      <th className="px-5 py-3.5">Creator</th>
                      <th className="px-5 py-3.5">Max Attempts</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-50">
                    {filtered.map((ex) => {
                      const allowed = canManageExercise(ex);
                      return (
                        <tr key={ex.id} className="hover:bg-[#FAF8FF]/70 transition-colors">
                          <td className="px-5 py-4 max-w-xs">
                            <div className="font-bold text-slate-950">{ex.title}</div>
                            {ex.description && (
                              <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                {ex.description}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-col items-start gap-1.5">
                              <ExerciseTypeBadge type={ex.exerciseType} />
                              <DifficultyBadge difficulty={ex.difficulty} />
                            </div>
                          </td>
                          <td className="px-5 py-4 text-slate-700 font-medium">
                            {ex.lessonTitle}
                          </td>
                          <td className="px-5 py-4 text-slate-600">{ex.createdByName}</td>
                          <td className="px-5 py-4 font-mono font-bold text-slate-800">
                            {ex.maximumAttempts}
                          </td>
                          <td className="px-5 py-4">
                            {ex.active ? (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Active
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">
                                Inactive
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewTarget(ex)}
                                className="p-2 rounded-full bg-violet-50 text-[#7C3AED] hover:bg-violet-100 cursor-pointer"
                                title="View Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {allowed ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setEditTarget(ex)}
                                    className="p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-violet-100 hover:text-[#7C3AED] cursor-pointer"
                                    title="Edit Exercise"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setToggleTarget(ex)}
                                    className={`p-2 rounded-full border cursor-pointer ${
                                      ex.active
                                        ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                                        : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                    }`}
                                    title={ex.active ? 'Deactivate' : 'Activate'}
                                  >
                                    <Power className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <span
                                  className="p-2 rounded-full bg-slate-50 text-slate-400"
                                  title="Owned by another teacher"
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* View Details Modal */}
        {viewTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-2xl bg-white rounded-3xl border border-violet-200 shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 border-b border-violet-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <ExerciseTypeBadge type={viewTarget.exerciseType} />
                    <DifficultyBadge difficulty={viewTarget.difficulty} />
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-950">{viewTarget.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setViewTarget(null)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {viewTarget.description && (
                <p className="text-xs sm:text-sm text-slate-600">{viewTarget.description}</p>
              )}

              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-[#7C3AED] block">
                  Instructions
                </span>
                <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line">
                  {viewTarget.instructions}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-violet-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    Lesson
                  </span>
                  <strong className="text-slate-900">{viewTarget.lessonTitle}</strong>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-violet-100">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">
                    Max Attempts
                  </span>
                  <strong className="text-slate-900">{viewTarget.maximumAttempts}</strong>
                </div>
              </div>

              {viewTarget.referenceFileUrl &&
                (/^https?:\/\//i.test(viewTarget.referenceFileUrl.trim()) ||
                  viewTarget.referenceFileUrl.trim().startsWith('/')) && (
                  <a
                    href={viewTarget.referenceFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C3AED] hover:underline"
                  >
                    <span>Open Reference File</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {editTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-2xl bg-white rounded-3xl border border-violet-200 shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-violet-100 pb-4">
                <h2 className="text-xl font-extrabold text-slate-950">Edit Handwriting Exercise</h2>
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ExerciseForm
                mode="edit"
                readOnlyLessonTitle={editTarget.lessonTitle}
                initialValues={{
                  title: editTarget.title,
                  description: editTarget.description || '',
                  exerciseType: editTarget.exerciseType,
                  difficulty: editTarget.difficulty,
                  instructions: editTarget.instructions,
                  referenceFileUrl: editTarget.referenceFileUrl || '',
                  maximumAttempts: editTarget.maximumAttempts,
                }}
                onSubmit={handleEditSave}
                onCancel={() => setEditTarget(null)}
              />
            </div>
          </div>
        )}

        {/* Activate / Deactivate Confirm Modal */}
        <ConfirmModal
          open={Boolean(toggleTarget)}
          title={
            toggleTarget?.active
              ? 'Deactivate Handwriting Exercise?'
              : 'Activate Handwriting Exercise?'
          }
          description={
            toggleTarget?.active
              ? `Students will no longer be able to view or start new attempts for "${toggleTarget?.title}". Existing student attempts remain preserved.`
              : `"${toggleTarget?.title}" will become visible and open to students again.`
          }
          confirmLabel={toggleTarget?.active ? 'Deactivate' : 'Activate'}
          variant={toggleTarget?.active ? 'danger' : 'primary'}
          loading={toggling}
          onConfirm={handleConfirmToggle}
          onCancel={() => setToggleTarget(null)}
        />
      </div>
    </ProtectedRoute>
  );
}