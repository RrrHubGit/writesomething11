'use client';

import React, { useState } from 'react';
import {
  DIFFICULTY_LEVELS,
  EXERCISE_TYPES,
  HandwritingDifficulty,
  HandwritingExerciseRequest,
  HandwritingExerciseType,
} from '@/types/handwriting';
import { LessonCourseOption } from '@/lib/handwriting/discoveryService';
import { ApiError } from '@/lib/httpClient';
import { AlertCircle, Loader2, Save } from 'lucide-react';

interface ExerciseFormProps {
  mode: 'create' | 'edit';
  lessons?: LessonCourseOption[];
  initialLessonId?: number;
  readOnlyLessonTitle?: string;
  initialValues?: Partial<HandwritingExerciseRequest>;
  submitLabel?: string;
  onCancel?: () => void;
  onSubmit: (lessonId: number, payload: HandwritingExerciseRequest) => Promise<void>;
}

export default function ExerciseForm({
  mode,
  lessons = [],
  initialLessonId,
  readOnlyLessonTitle,
  initialValues,
  submitLabel,
  onCancel,
  onSubmit,
}: ExerciseFormProps) {
  const [useManualLessonId, setUseManualLessonId] = useState<boolean>(lessons.length === 0);
  const [lessonId, setLessonId] = useState<string>(
    initialLessonId ? String(initialLessonId) : lessons[0] ? String(lessons[0].lessonId) : ''
  );
  const [title, setTitle] = useState(initialValues?.title || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [exerciseType, setExerciseType] = useState<HandwritingExerciseType>(
    initialValues?.exerciseType || 'ALPHABET'
  );
  const [difficulty, setDifficulty] = useState<HandwritingDifficulty>(
    initialValues?.difficulty || 'BEGINNER'
  );
  const [instructions, setInstructions] = useState(initialValues?.instructions || '');
  const [referenceFileUrl, setReferenceFileUrl] = useState(
    initialValues?.referenceFileUrl || ''
  );
  const [maximumAttempts, setMaximumAttempts] = useState<number>(
    initialValues?.maximumAttempts ?? 5
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const parsedLessonId = Number(lessonId);
    if (mode === 'create' && (!parsedLessonId || Number.isNaN(parsedLessonId) || parsedLessonId < 1)) {
      setError('Please select or enter a valid associated Lesson ID.');
      return;
    }

    if (!title.trim()) {
      setError('Exercise title is required.');
      return;
    }
    if (title.trim().length > 200) {
      setError('Title cannot exceed 200 characters.');
      return;
    }
    if (!instructions.trim()) {
      setError('Instructions are required.');
      return;
    }
    if (referenceFileUrl.trim().length > 500) {
      setError('Reference file URL cannot exceed 500 characters.');
      return;
    }
    if (
      referenceFileUrl.trim() &&
      !/^https?:\/\//i.test(referenceFileUrl.trim()) &&
      !referenceFileUrl.trim().startsWith('/')
    ) {
      setError('Reference file URL must start with http://, https://, or /.');
      return;
    }

    const attemptsNum = Number(maximumAttempts);
    if (!Number.isInteger(attemptsNum) || attemptsNum < 1 || attemptsNum > 20) {
      setError('Maximum attempts must be a whole number between 1 and 20.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsedLessonId || 0, {
        title: title.trim(),
        description: description.trim() || undefined,
        exerciseType,
        difficulty,
        instructions: instructions.trim(),
        referenceFileUrl: referenceFileUrl.trim() || undefined,
        maximumAttempts: attemptsNum,
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setError(err instanceof Error ? err.message : 'Failed to save handwriting exercise.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div>{error}</div>
            {Object.keys(fieldErrors).length > 0 && (
              <ul className="list-disc list-inside text-[11px]">
                {Object.entries(fieldErrors).map(([field, msg]) => (
                  <li key={field}>
                    <span className="font-semibold">{field}:</span> {msg}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Associated Lesson */}
      {mode === 'create' ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="lessonField"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Associated Lesson <span className="text-rose-600">*</span>
            </label>
            {lessons.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setUseManualLessonId((prev) => !prev);
                  setLessonId('');
                }}
                className="text-[11px] font-bold text-[#7C3AED] hover:underline cursor-pointer"
              >
                {useManualLessonId ? 'Select from lesson list' : 'Enter Lesson ID manually'}
              </button>
            )}
          </div>

          {!useManualLessonId && lessons.length > 0 ? (
            <select
              id="lessonField"
              required
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
            >
              <option value="">Select a lesson...</option>
              {lessons.map((l) => (
                <option key={l.lessonId} value={String(l.lessonId)}>
                  {l.courseTitle} — Lesson {l.lessonOrder}: {l.lessonTitle} (ID #{l.lessonId})
                </option>
              ))}
            </select>
          ) : (
            <input
              id="lessonField"
              type="number"
              min={1}
              required
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              placeholder="Enter numeric Lesson ID (e.g., 1)"
              className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
            />
          )}
        </div>
      ) : (
        readOnlyLessonTitle && (
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-200/80 text-xs text-slate-600">
            Associated Lesson: <strong className="text-slate-950">{readOnlyLessonTitle}</strong>
          </div>
        )
      )}

      {/* Title */}
      <div>
        <label
          htmlFor="exerciseTitle"
          className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
        >
          Exercise Title <span className="text-rose-600">*</span>
        </label>
        <input
          id="exerciseTitle"
          type="text"
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Uppercase & Lowercase Slant Consistency Drill"
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
        />
        <span className="text-[10px] text-slate-400 mt-1 block text-right">
          {title.length}/200
        </span>
      </div>

      {/* Type, Difficulty, Max Attempts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="exerciseType"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Exercise Type <span className="text-rose-600">*</span>
          </label>
          <select
            id="exerciseType"
            value={exerciseType}
            onChange={(e) => setExerciseType(e.target.value as HandwritingExerciseType)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7C3AED]"
          >
            {EXERCISE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="exerciseDifficulty"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Difficulty <span className="text-rose-600">*</span>
          </label>
          <select
            id="exerciseDifficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as HandwritingDifficulty)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7C3AED]"
          >
            {DIFFICULTY_LEVELS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="maxAttempts"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Max Attempts (1–20) <span className="text-rose-600">*</span>
          </label>
          <input
            id="maxAttempts"
            type="number"
            min={1}
            max={20}
            required
            value={maximumAttempts}
            onChange={(e) => setMaximumAttempts(Number(e.target.value))}
            className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="exerciseDescription"
          className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
        >
          Description (Optional)
        </label>
        <textarea
          id="exerciseDescription"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief overview of what skill this handwriting exercise develops..."
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
        />
      </div>

      {/* Instructions */}
      <div>
        <label
          htmlFor="exerciseInstructions"
          className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
        >
          Student Instructions <span className="text-rose-600">*</span>
        </label>
        <textarea
          id="exerciseInstructions"
          rows={4}
          required
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Step-by-step practice directions (ruled paper guidelines, line counts, grip posture, upload expectations)..."
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
        />
      </div>

      {/* Reference URL */}
      <div>
        <label
          htmlFor="referenceUrl"
          className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
        >
          Reference Worksheet / Guide URL (Optional)
        </label>
        <input
          id="referenceUrl"
          type="text"
          maxLength={500}
          value={referenceFileUrl}
          onChange={(e) => setReferenceFileUrl(e.target.value)}
          placeholder="https://example.com/practice-sheet.pdf"
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 border border-violet-200/80 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7C3AED]"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-3 border-t border-violet-100">
        {onCancel && (
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="px-5 py-2.5 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-extrabold shadow-md shadow-violet-600/20 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>{submitLabel || (mode === 'create' ? 'Create Exercise' : 'Save Changes')}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}