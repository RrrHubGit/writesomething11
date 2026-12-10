'use client';

import React, { useState } from 'react';
import { api } from '@/lib/api';
import { Check, Copy } from 'lucide-react';

export interface TocHeading {
  id: string;
  text: string;
  level: 1 | 2 | 3;
}

export function extractMarkdownHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const lines = (markdown || '').split('\n');
  let inCode = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;

    const match = /^(#{1,3})\s+(.+)$/.exec(line);
    if (match) {
      const level = match[1].length as 1 | 2 | 3;
      const text = match[2].replace(/[*_`]/g, '').trim();
      const baseId = text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const id = baseId ? `${baseId}-${headings.length + 1}` : `section-${headings.length + 1}`;
      headings.push({ id, text, level });
    }
  }
  return headings;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="my-5 rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 text-slate-100 shadow-md">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-[11px]">
        <span className="font-mono font-bold uppercase tracking-wider text-violet-300">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInlineNodes(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    keyCounter += 1;

    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={keyCounter} className="font-bold text-slate-950">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={keyCounter} className="italic text-slate-800">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={keyCounter}
          className="px-1.5 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-[#6D28D9] font-mono text-[0.9em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('![')) {
      const m = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(token);
      if (m) {
        const resolved = api.resolveAssetUrl(m[2]) || m[2];
        tokens.push(
          <span key={keyCounter} className="block my-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolved}
              alt={m[1] || 'Blog diagram'}
              className="rounded-2xl border border-slate-200 max-h-[420px] w-auto object-contain shadow-sm"
            />
          </span>
        );
      }
    } else if (token.startsWith('[')) {
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (m) {
        const safeHref =
          m[2].startsWith('http://') || m[2].startsWith('https://') || m[2].startsWith('/')
            ? m[2]
            : '#';
        tokens.push(
          <a
            key={keyCounter}
            href={safeHref}
            target={safeHref.startsWith('/') ? undefined : '_blank'}
            rel={safeHref.startsWith('/') ? undefined : 'noopener noreferrer'}
            className="text-[#7C3AED] underline font-semibold hover:text-[#5B21B6]"
          >
            {m[1]}
          </a>
        );
      }
    }

    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }

  return tokens;
}

export default function BlogMarkdownRenderer({
  content,
  fontSize = 'md',
}: {
  content: string;
  fontSize?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    fontSize === 'sm'
      ? 'text-sm leading-relaxed'
      : fontSize === 'lg'
      ? 'text-base sm:text-lg leading-8'
      : 'text-sm sm:text-base leading-7';

  const lines = (content || '').split('\n');
  const blocks: React.ReactNode[] = [];
  let headingCounter = 0;
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      blocks.push(<CodeBlock key={`code-${i}`} language={lang} code={codeLines.join('\n')} />);
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawText = headingMatch[2];
      const clean = rawText.replace(/[*_`]/g, '').trim();
      headingCounter += 1;
      const baseId = clean
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const headingId = baseId ? `${baseId}-${headingCounter}` : `section-${headingCounter}`;

      if (level === 1) {
        blocks.push(
          <h2
            id={headingId}
            key={`h1-${i}`}
            className="text-2xl sm:text-3xl font-extrabold text-slate-950 mt-8 mb-3 scroll-mt-24"
          >
            {renderInlineNodes(rawText)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h2
            id={headingId}
            key={`h2-${i}`}
            className="text-xl sm:text-2xl font-extrabold text-slate-950 mt-7 mb-3 scroll-mt-24 border-b border-violet-100 pb-2"
          >
            {renderInlineNodes(rawText)}
          </h2>
        );
      } else {
        blocks.push(
          <h3
            id={headingId}
            key={`h3-${i}`}
            className="text-lg font-bold text-[#6D28D9] mt-6 mb-2 scroll-mt-24"
          >
            {renderInlineNodes(rawText)}
          </h3>
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`quote-${i}`}
          className="my-5 pl-4 pr-5 py-3.5 border-l-4 border-[#7C3AED] bg-[#FAF8FF] rounded-r-2xl text-slate-700 italic"
        >
          {renderInlineNodes(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Unordered / Ordered list
    if (/^[-*+]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const isOrdered = /^\d+\.\s+/.test(trimmed);
      const items: string[] = [];
      while (
        i < lines.length &&
        (isOrdered
          ? /^\d+\.\s+/.test(lines[i].trim())
          : /^[-*+]\s+/.test(lines[i].trim()))
      ) {
        items.push(lines[i].trim().replace(isOrdered ? /^\d+\.\s+/ : /^[-*+]\s+/, ''));
        i += 1;
      }
      const ListTag = isOrdered ? 'ol' : 'ul';
      blocks.push(
        <ListTag
          key={`list-${i}`}
          className={`my-4 pl-6 space-y-2 text-slate-700 ${
            isOrdered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineNodes(item)}</li>
          ))}
        </ListTag>
      );
      continue;
    }

    // Standalone image line
    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
    if (imgMatch) {
      const resolved = api.resolveAssetUrl(imgMatch[2]) || imgMatch[2];
      blocks.push(
        <figure key={`img-${i}`} className="my-6 space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolved}
            alt={imgMatch[1] || 'Illustration'}
            className="rounded-3xl border border-slate-200 max-h-[460px] w-full object-cover shadow-md"
          />
          {imgMatch[1] && (
            <figcaption className="text-center text-xs text-slate-500">
              {imgMatch[1]}
            </figcaption>
          )}
        </figure>
      );
      i += 1;
      continue;
    }

    // Paragraph block
    const paraLines: string[] = [rawLine];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|```|>|[-*+]\s|\d+\.\s|!\[)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }

    blocks.push(
      <p key={`p-${i}`} className={`my-4 text-slate-700 ${sizeClass}`}>
        {renderInlineNodes(paraLines.join(' '))}
      </p>
    );
  }

  return <div className="max-w-none">{blocks}</div>;
}
