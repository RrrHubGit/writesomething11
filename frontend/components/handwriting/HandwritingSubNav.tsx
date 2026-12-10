'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  PenTool,
  BookOpen,
  ClipboardList,
  Award,
  Layers,
  PlusCircle,
  Clock,
  CheckCircle2,
} from 'lucide-react';

function SubNavContent() {
  const { user } = useAuth();
  const pathname = usePathname();

  if (!user) return null;

  const isTeacher = user.role === 'TEACHER';
  const isAdmin = user.role === 'ADMIN';

  const links =
    isTeacher || isAdmin
      ? [
          { label: 'Handwriting Dashboard', href: '/handwriting', icon: PenTool, exact: true },
          {
            label: isAdmin ? 'All Exercises' : 'Manage Exercises',
            href: '/handwriting/manage/exercises',
            icon: Layers,
            exact: true,
          },
          {
            label: 'Create Exercise',
            href: '/handwriting/manage/exercises/create',
            icon: PlusCircle,
            exact: true,
          },
          { label: 'Pending Submissions', href: '/handwriting/manage/pending', icon: Clock },
          {
            label: 'Reviewed Submissions',
            href: '/handwriting/manage/reviewed',
            icon: CheckCircle2,
          },
        ]
      : user.role === 'STUDENT'
      ? [
          { label: 'Handwriting Dashboard', href: '/handwriting', icon: PenTool, exact: true },
          { label: 'Explore Exercises', href: '/handwriting/exercises', icon: BookOpen },
          { label: 'My Attempts', href: '/handwriting/attempts', icon: ClipboardList },
          { label: 'My Feedback', href: '/handwriting/feedback', icon: Award },
        ]
      : [{ label: 'Handwriting Overview', href: '/handwriting', icon: PenTool, exact: true }];

  return (
    <div className="bg-white/95 backdrop-blur-md border-b border-violet-100 sticky top-16 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 overflow-x-auto py-3 scrollbar-none">
          {links.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white shadow-sm shadow-violet-600/20'
                    : 'text-slate-600 hover:text-[#7C3AED] hover:bg-violet-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function HandwritingSubNav() {
  return (
    <Suspense fallback={<div className="h-14 bg-white border-b border-violet-100" />}>
      <SubNavContent />
    </Suspense>
  );
}