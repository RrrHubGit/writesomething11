'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import HandwritingSubNav from '@/components/handwriting/HandwritingSubNav';
import ExerciseForm from '@/components/handwriting/ExerciseForm';
import { useAuth } from '@/context/AuthContext';
import {
  discoveryService,
  LessonCourseOption,
} from '@/lib/handwriting/discoveryService';
import { exerciseService } from '@/lib/handwriting/exerciseService';
import { HandwritingExerciseRequest } from '@/types/handwriting';
import { ArrowLeft, Loader2, AlertCircle, Info } from 'lucide-react';

export default function CreateHandwritingExercisePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [lessons, setLessons] = useState<LessonCourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const loadLessons = async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await discoveryService.getAccessibleLessons(user.role === 'ADMIN');
        setLessons(list);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Unable to load available lessons automatically.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadLessons();
  }, [user]);

  const handleCreate = async (lessonId: number, payload: HandwritingExerciseRequest) => {
    await exerciseService.createExercise(lessonId, payload);
    router.push('/handwriting/manage/exercises');
  };

  return (
    <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 text-slate-900">
        <HandwritingSubNav />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <Link
            href="/handwriting/manage/exercises"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#7C3AED]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Manage Exercises</span>
          </Link>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              Authoring Studio
            </span>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight mt-1">
              Create Handwriting Exercise
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Publish a new structured handwriting drill linked to a course lesson.
            </p>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading courses and lessons...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {lessons.length === 0 && (
                <div className="p-4 rounded-2xl bg-violet-50 border border-violet-200 text-[#5B21B6] text-xs flex items-start gap-2.5">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#7C3AED]" />
                  <span>
                    No published lessons were returned automatically for your account. Enter the numeric Lesson ID directly below to attach this exercise.
                  </span>
                </div>
              )}

              <div className="rounded-3xl bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8">
                <ExerciseForm
                  mode="create"
                  lessons={lessons}
                  onSubmit={handleCreate}
                  onCancel={() => router.push('/handwriting/manage/exercises')}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}