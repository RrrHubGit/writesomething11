'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import {
  DifficultyBadge,
  ExerciseTypeBadge,
} from '@/components/handwriting/ExerciseBadges';
import {
  discoveryService,
  LessonCourseOption,
} from '@/lib/handwriting/discoveryService';
import { exerciseService } from '@/lib/handwriting/exerciseService';
import {
  DIFFICULTY_LEVELS,
  EXERCISE_TYPES,
  HandwritingExerciseResponse,
} from '@/types/handwriting';
import {
  Search,
  BookOpen,
  ArrowRight,
  Loader2,
  AlertCircle,
  SlidersHorizontal,
  FileText,
  Repeat,
  RotateCcw,
} from 'lucide-react';

function ExerciseLibraryContent() {
  const searchParams = useSearchParams();
  const initialLessonParam = searchParams.get('lessonId') || 'ALL';

  const [exercises, setExercises] = useState<HandwritingExerciseResponse[]>([]);
  const [lessons, setLessons] = useState<LessonCourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(initialLessonParam);

  useEffect(() => {
    const loadLibrary = async () => {
      setLoading(true);
      setError(null);
      try {
        const discovered = await discoveryService.discoverExercises(false);
        setLessons(discovered.lessons);

        // If navigated with a specific ?lessonId= query not yet in discovered list, fetch directly
        if (
          initialLessonParam !== 'ALL' &&
          !discovered.exercises.some((ex) => String(ex.lessonId) === initialLessonParam)
        ) {
          try {
            const lessonExercises = await exerciseService.getActiveExercisesByLesson(
              Number(initialLessonParam)
            );
            const merged = [...discovered.exercises];
            lessonExercises.forEach((ex) => {
              if (!merged.some((item) => item.id === ex.id)) merged.push(ex);
            });
            setExercises(merged);
            return;
          } catch {
            // Fall through with discovered list if lesson is restricted
          }
        }

        setExercises(discovered.exercises);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load handwriting exercises.');
      } finally {
        setLoading(false);
      }
    };

    loadLibrary();
  }, [initialLessonParam]);

  const filteredExercises = exercises.filter((ex) => {
    const matchesType = selectedType === 'ALL' || ex.exerciseType === selectedType;
    const matchesDifficulty =
      selectedDifficulty === 'ALL' || ex.difficulty === selectedDifficulty;
    const matchesLesson =
      selectedLessonId === 'ALL' || String(ex.lessonId) === selectedLessonId;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ex.title.toLowerCase().includes(q) ||
      (ex.description && ex.description.toLowerCase().includes(q)) ||
      ex.instructions.toLowerCase().includes(q) ||
      ex.lessonTitle.toLowerCase().includes(q);
    return matchesType && matchesDifficulty && matchesLesson && matchesSearch;
  });

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedType('ALL');
    setSelectedDifficulty('ALL');
    setSelectedLessonId('ALL');
  };

  return (
    <ProtectedRoute allowedRoles={['STUDENT']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-violet-100 pb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                Practice Curriculum
              </span>
              <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
                Handwriting Exercise Library
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Browse active exercises, inspect detailed penmanship instructions, and start independent practice attempts.
              </p>
            </div>
            <div className="text-xs font-semibold text-slate-600 bg-white px-4 py-2 rounded-full border border-violet-200/80 shadow-xs">
              Showing <span className="font-extrabold text-[#7C3AED]">{filteredExercises.length}</span>{' '}
              exercise{filteredExercises.length === 1 ? '' : 's'}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-violet-200/80 shadow-xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative md:col-span-2">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, instructions, or lesson..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              <div>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  aria-label="Filter by exercise type"
                  className="w-full px-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value="ALL">All Exercise Types</option>
                  {EXERCISE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  aria-label="Filter by difficulty"
                  className="w-full px-4 py-2.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value="ALL">All Difficulty Levels</option>
                  {DIFFICULTY_LEVELS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {lessons.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-violet-100">
                <div className="flex items-center gap-2 text-xs">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#7C3AED]" />
                  <span className="font-semibold text-slate-600">Lesson:</span>
                  <select
                    value={selectedLessonId}
                    onChange={(e) => setSelectedLessonId(e.target.value)}
                    aria-label="Filter by lesson"
                    className="px-3.5 py-1.5 rounded-full bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#7C3AED]"
                  >
                    <option value="ALL">All Accessible Lessons</option>
                    {lessons.map((l) => (
                      <option key={l.lessonId} value={String(l.lessonId)}>
                        {l.courseTitle} — {l.lessonTitle}
                      </option>
                    ))}
                  </select>
                </div>

                {(searchQuery ||
                  selectedType !== 'ALL' ||
                  selectedDifficulty !== 'ALL' ||
                  selectedLessonId !== 'ALL') && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#7C3AED] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Exercise Cards */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading active handwriting exercises...</p>
            </div>
          ) : filteredExercises.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-violet-200/80 text-center space-y-4 max-w-lg mx-auto shadow-xs">
              <BookOpen className="w-10 h-10 text-violet-300 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-950">No Exercises Found</h3>
              <p className="text-xs text-slate-500">
                No active handwriting exercises match your current filters, or no lessons have exercises published yet.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExercises.map((exercise) => (
                <div
                  key={exercise.id}
                  className="group rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 hover:-translate-y-1 transition-all p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <ExerciseTypeBadge type={exercise.exerciseType} />
                      <DifficultyBadge difficulty={exercise.difficulty} />
                    </div>

                    <div>
                      <h3 className="text-lg font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2">
                        {exercise.title}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-500 mt-1">
                        Lesson: <span className="text-slate-700">{exercise.lessonTitle}</span>
                      </p>
                    </div>

                    {exercise.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {exercise.description}
                      </p>
                    )}

                    <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED] block">
                        Instructions
                      </span>
                      <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
                        {exercise.instructions}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Repeat className="w-3.5 h-3.5 text-[#7C3AED]" />
                        Max {exercise.maximumAttempts} attempts
                      </span>
                      {exercise.referenceFileUrl && (
                        <span className="inline-flex items-center gap-1 font-bold text-[#7C3AED]">
                          <FileText className="w-3.5 h-3.5" />
                          Reference Attached
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/handwriting/exercises/${exercise.id}`}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-sm shadow-violet-600/20 transition-all"
                    >
                      <span>Open Exercise</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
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

export default function HandwritingExercisesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF] text-slate-500 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED] mr-2" />
          Loading exercise library...
        </div>
      }
    >
      <ExerciseLibraryContent />
    </Suspense>
  );
}