'use client';

import React, { Suspense, use } from 'react';
import LessonManagerStudio from '@/components/LessonManagerStudio';

function CourseLessonsContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const courseId = Number(resolvedParams.id);

  return (
    <LessonManagerStudio
      initialCourseId={Number.isInteger(courseId) && courseId > 0 ? courseId : undefined}
    />
  );
}

export default function CourseLessonsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8FF] flex items-center justify-center text-xs font-semibold text-slate-500">
          Loading course lesson studio...
        </div>
      }
    >
      <CourseLessonsContent params={params} />
    </Suspense>
  );
}
