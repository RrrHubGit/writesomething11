'use client';

import React, { useEffect, useState } from 'react';
import { HandwritingSubmissionFileResponse } from '@/types/handwriting';
import { fileService, formatFileSize } from '@/lib/handwriting/fileService';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  ExternalLink,
  Download,
  Loader2,
  AlertCircle,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';

interface AuthenticatedFileViewerProps {
  file: HandwritingSubmissionFileResponse;
  heightClass?: string;
}

export default function AuthenticatedFileViewer({
  file,
  heightClass = 'h-[480px]',
}: AuthenticatedFileViewerProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [resolvedMime, setResolvedMime] = useState<string>(file.contentType || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const loadBlob = async () => {
      setLoading(true);
      setError(null);
      setZoom(1);
      setRotation(0);
      try {
        const res = await fileService.fetchFileBlobUrl(file.id, file.contentType);
        if (!active) {
          URL.revokeObjectURL(res.url);
          return;
        }
        createdUrl = res.url;
        setBlobUrl(res.url);
        setResolvedMime(res.contentType);
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load submission file.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBlob();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file.id, file.contentType]);

  const isPdf = resolvedMime.toLowerCase().includes('pdf');

  return (
    <div className="rounded-3xl border border-violet-200/80 bg-white overflow-hidden shadow-sm">
      {/* Toolbar */}
      <div className="px-4 py-3 bg-[#FAF8FF] border-b border-violet-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isPdf ? (
            <FileText className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <ImageIcon className="w-4 h-4 text-[#7C3AED] shrink-0" />
          )}
          <span className="text-xs font-bold text-slate-950 truncate max-w-[220px] sm:max-w-xs">
            {file.originalFilename}
          </span>
          <span className="text-[11px] text-slate-500 shrink-0">
            ({formatFileSize(file.fileSize)})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isPdf && blobUrl && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="p-1.5 rounded-lg bg-white border border-violet-200/80 text-slate-600 hover:text-[#7C3AED] cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono font-bold text-slate-600 px-1">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                className="p-1.5 rounded-lg bg-white border border-violet-200/80 text-slate-600 hover:text-[#7C3AED] cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="p-1.5 rounded-lg bg-white border border-violet-200/80 text-slate-600 hover:text-[#7C3AED] cursor-pointer"
                title="Rotate 90°"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setRotation(0);
                }}
                className="p-1.5 rounded-lg bg-white border border-violet-200/80 text-slate-600 hover:text-[#7C3AED] cursor-pointer"
                title="Reset View"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {blobUrl && (
            <>
              <button
                type="button"
                onClick={() => window.open(blobUrl, '_blank', 'noopener,noreferrer')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-violet-200 text-[11px] font-bold text-slate-700 hover:text-[#7C3AED] hover:border-[#7C3AED] cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open</span>
              </button>
              <a
                href={blobUrl}
                download={file.originalFilename}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-[11px] font-bold text-white"
              >
                <Download className="w-3 h-3" />
                <span>Download</span>
              </a>
            </>
          )}
        </div>
      </div>

      {/* Preview Surface */}
      <div className={`${heightClass} bg-[#FAF8FF]/70 flex items-center justify-center overflow-auto p-4`}>
        {loading ? (
          <div className="flex flex-col items-center gap-2 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED]" />
            <span className="text-xs font-medium">Loading submission file...</span>
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 max-w-md">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : blobUrl && isPdf ? (
          <iframe
            src={blobUrl}
            title={file.originalFilename}
            className="w-full h-full rounded-2xl border border-violet-200 bg-white"
          />
        ) : blobUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={blobUrl}
              alt={file.originalFilename}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
              }}
              className="max-h-full max-w-full object-contain rounded-lg shadow-sm transition-transform duration-150"
            />
          </>
        ) : null}
      </div>
    </div>
  );
}