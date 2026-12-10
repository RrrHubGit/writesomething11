'use client';

import React from 'react';
import { HandwritingAttemptStatus } from '@/types/handwriting';
import { Clock, Send, Eye, CheckCircle2 } from 'lucide-react';

const STATUS_STYLES: Record<
  HandwritingAttemptStatus,
  { label: string; classes: string; icon: React.ComponentType<{ className?: string }> }
> = {
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  SUBMITTED: {
    label: 'Submitted',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Send,
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    classes: 'bg-violet-50 text-[#7C3AED] border-violet-200',
    icon: Eye,
  },
  REVIEWED: {
    label: 'Reviewed',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
};

export default function StatusBadge({ status }: { status: HandwritingAttemptStatus }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.IN_PROGRESS;
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${cfg.classes}`}
    >
      <Icon className="w-3 h-3" />
      <span>{cfg.label}</span>
    </span>
  );
}