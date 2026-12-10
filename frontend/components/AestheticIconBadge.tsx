import React from 'react';

export type IconTone = 'violet' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
export type IconSize = 'xs' | 'sm' | 'md' | 'lg';

interface AestheticIconBadgeProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: IconTone;
  size?: IconSize;
  interactive?: boolean;
  className?: string;
}

const FRAME_TONES: Record<IconTone, string> = {
  violet: 'from-violet-300/90 via-purple-200/70 to-indigo-300/80 shadow-violet-500/15',
  indigo: 'from-indigo-300/90 via-violet-200/70 to-sky-300/80 shadow-indigo-500/15',
  emerald: 'from-emerald-300/90 via-teal-200/70 to-cyan-300/80 shadow-emerald-500/15',
  amber: 'from-amber-300/90 via-orange-200/70 to-rose-200/80 shadow-amber-500/15',
  rose: 'from-fuchsia-300/90 via-rose-200/70 to-violet-300/80 shadow-fuchsia-500/15',
  sky: 'from-sky-300/90 via-cyan-200/70 to-indigo-300/80 shadow-sky-500/15',
};

const SURFACE_TONES: Record<IconTone, string> = {
  violet: 'from-white via-[#FAF7FF] to-violet-100/85 text-[#6D28D9]',
  indigo: 'from-white via-[#F6F8FF] to-indigo-100/85 text-indigo-700',
  emerald: 'from-white via-emerald-50/70 to-teal-100/80 text-emerald-700',
  amber: 'from-white via-amber-50/80 to-orange-100/80 text-amber-700',
  rose: 'from-white via-fuchsia-50/70 to-purple-100/80 text-fuchsia-700',
  sky: 'from-white via-sky-50/75 to-indigo-100/80 text-sky-700',
};

const HOVER_TONES: Record<IconTone, string> = {
  violet:
    'group-hover:from-[#7C3AED] group-hover:via-[#6D28D9] group-hover:to-[#4F46E5] group-hover:text-white',
  indigo:
    'group-hover:from-indigo-600 group-hover:via-[#6D28D9] group-hover:to-violet-600 group-hover:text-white',
  emerald:
    'group-hover:from-emerald-600 group-hover:via-teal-600 group-hover:to-cyan-600 group-hover:text-white',
  amber:
    'group-hover:from-amber-500 group-hover:via-orange-500 group-hover:to-[#7C3AED] group-hover:text-white',
  rose: 'group-hover:from-fuchsia-600 group-hover:via-[#7C3AED] group-hover:to-indigo-600 group-hover:text-white',
  sky: 'group-hover:from-sky-600 group-hover:via-indigo-600 group-hover:to-[#7C3AED] group-hover:text-white',
};

const SIZE_CLASSES: Record<
  IconSize,
  { outer: string; inner: string; icon: string; dot: string }
> = {
  xs: {
    outer: 'w-8 h-8 rounded-xl',
    inner: 'rounded-[10.5px]',
    icon: 'w-4 h-4',
    dot: 'w-1 h-1 top-1 right-1',
  },
  sm: {
    outer: 'w-10 h-10 rounded-xl',
    inner: 'rounded-[10.5px]',
    icon: 'w-[18px] h-[18px]',
    dot: 'w-1 h-1 top-1.5 right-1.5',
  },
  md: {
    outer: 'w-12 h-12 rounded-2xl',
    inner: 'rounded-[14.5px]',
    icon: 'w-[21px] h-[21px]',
    dot: 'w-1.5 h-1.5 top-1.5 right-1.5',
  },
  lg: {
    outer: 'w-14 h-14 rounded-2xl',
    inner: 'rounded-[14.5px]',
    icon: 'w-6 h-6',
    dot: 'w-1.5 h-1.5 top-2 right-2',
  },
};

export default function AestheticIconBadge({
  icon: Icon,
  tone = 'violet',
  size = 'md',
  interactive = true,
  className = '',
}: AestheticIconBadgeProps) {
  const s = SIZE_CLASSES[size];

  return (
    <span
      className={`relative inline-flex shrink-0 p-[1.5px] bg-gradient-to-br shadow-sm transition-transform duration-300 ${
        FRAME_TONES[tone]
      } ${s.outer} ${interactive ? 'group-hover:scale-105 group-hover:shadow-md' : ''} ${className}`}
    >
      <span
        className={`relative flex items-center justify-center w-full h-full bg-gradient-to-br overflow-hidden transition-all duration-300 ${
          SURFACE_TONES[tone]
        } ${s.inner} ${interactive ? HOVER_TONES[tone] : ''}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_18%,rgba(255,255,255,0.92),transparent_62%)] group-hover:opacity-25 transition-opacity"
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute rounded-full bg-current opacity-25 group-hover:opacity-60 transition-opacity ${s.dot}`}
        />
        <Icon className={`relative z-10 transition-transform duration-300 ${s.icon}`} strokeWidth={1.85} />
      </span>
    </span>
  );
}
