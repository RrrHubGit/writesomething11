import React from 'react';
import Image from 'next/image';

interface BrandLogoProps {
  variant?: 'navbar' | 'footer' | 'hero' | 'badge';
  theme?: 'light' | 'dark';
  showTagline?: boolean;
}

export default function BrandLogo({
  variant = 'navbar',
  theme = 'light',
  showTagline = true,
}: BrandLogoProps) {
  if (variant === 'hero') {
    return (
      <div className="inline-flex items-center gap-2.5 p-1 pr-3.5 rounded-full bg-white/95 backdrop-blur-md border border-violet-200/80 shadow-xs">
        <span className="relative w-7 h-7 rounded-full overflow-hidden bg-black border border-slate-900 shrink-0">
          <Image
            src="/images/write-something-logo.png"
            alt="WRITE SOMETHING"
            fill
            sizes="28px"
            className="object-cover object-top scale-110"
          />
        </span>
        <span className="text-[11px] font-extrabold tracking-wide text-slate-950 uppercase">
          WRITE <span className="text-[#7C3AED]">SOMETHING</span>
        </span>
      </div>
    );
  }

  const isDark = theme === 'dark';
  const boxSize =
    variant === 'badge'
      ? 'w-24 h-24 rounded-2xl'
      : variant === 'footer'
        ? 'w-12 h-12 rounded-2xl'
        : 'w-10 h-10 rounded-xl';

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`relative ${boxSize} overflow-hidden bg-black shrink-0 shadow-md ${
          isDark
            ? 'border border-white/20 shadow-violet-950/40'
            : 'border border-slate-900/15 shadow-violet-950/10'
        }`}
      >
        <Image
          src="/images/write-something-logo.png"
          alt="WRITE SOMETHING company logo"
          fill
          sizes={variant === 'badge' ? '96px' : variant === 'footer' ? '48px' : '40px'}
          className="object-contain p-0.5"
        />
      </div>

      {variant !== 'badge' && (
        <div className="flex flex-col text-left">
          <span
            className={`font-extrabold tracking-tight leading-none uppercase ${
              variant === 'footer' ? 'text-lg' : 'text-base sm:text-lg'
            } ${isDark ? 'text-white' : 'text-slate-950'}`}
          >
            WRITE{' '}
            <span className={isDark ? 'text-violet-400' : 'text-[#7C3AED]'}>SOMETHING</span>
          </span>
          {showTagline && (
            <span
              className={`text-[10px] tracking-wider uppercase font-semibold mt-1 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Beautiful Writing, Confident Minds
            </span>
          )}
        </div>
      )}
    </div>
  );
}
