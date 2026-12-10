'use client';

import React from 'react';
import {
  EXERCISE_TYPES,
  HandwritingDifficulty,
  HandwritingExerciseType,
} from '@/types/handwriting';

export function formatExerciseType(type: HandwritingExerciseType): string {
  return EXERCISE_TYPES.find((item) => item.value === type)?.label || type;
}

export function ExerciseTypeBadge({ type }: { type: HandwritingExerciseType }) {
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-50 text-[#7C3AED] border border-violet-200">
      {formatExerciseType(type)}
    </span>
  );
}

const DIFFICULTY_STYLES: Record<HandwritingDifficulty, string> = {
  BEGINNER: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INTERMEDIATE: 'bg-sky-50 text-sky-700 border-sky-200',
  ADVANCED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function DifficultyBadge({ difficulty }: { difficulty: HandwritingDifficulty }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
        DIFFICULTY_STYLES[difficulty] || DIFFICULTY_STYLES.BEGINNER
      }`}
    >
      {difficulty}
    </span>
  );
}