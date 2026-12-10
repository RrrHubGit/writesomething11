'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function UnauthorizedPage() {
  const { user, getDashboardPath } = useAuth();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="glass-card max-w-md w-full p-8 rounded-3xl text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <h1 className="text-xl font-extrabold text-stone-900">Restricted Workspace</h1>
        <p className="text-xs text-stone-600 leading-relaxed">
          Your current account role <span className="font-bold text-amber-700">({user?.role || 'Guest'})</span> is not authorized to access this section of the platform.
        </p>

        <div className="pt-2">
          <Link
            href={getDashboardPath()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A0B0D] hover:bg-stone-800 text-amber-400 font-bold text-xs shadow-md transition-all"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to My Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}