'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import LessonManagerStudio from '@/components/LessonManagerStudio';
import { Loader2 } from 'lucide-react';

function AdminLessonsContent() {
  const searchParams = useSearchParams();
  const courseIdParam = searchParams.get('courseId');
  const parsedCourseId = courseIdParam ? Number(courseIdParam) : undefined;
  const initialCourseId =
    parsedCourseId && Number.isInteger(parsedCourseId) && parsedCourseId > 0
      ? parsedCourseId
      : undefined;

  return <LessonManagerStudio initialCourseId={initialCourseId} />;
}

export default function AdminLessonsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center bg-[#FAF8FF] text-slate-500 text-xs">
          <Loader2 className="w-7 h-7 animate-spin text-[#7C3AED] mr-2" />
          Loading Lesson Studio...
        </div>
      }
    >
      <AdminLessonsContent />
    </Suspense>
  );
}
