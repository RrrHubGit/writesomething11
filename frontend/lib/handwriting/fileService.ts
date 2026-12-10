import { httpClient } from '@/lib/httpClient';
import {
  ALLOWED_HANDWRITING_EXTENSIONS,
  ALLOWED_HANDWRITING_MIME_TYPES,
  HandwritingSubmissionFileResponse,
  MAX_FILES_PER_ATTEMPT,
  MAX_FILE_SIZE_BYTES,
} from '@/types/handwriting';

export function validateFilesBeforeUpload(
  candidateFiles: File[],
  existingFileCount: number
): string | null {
  if (candidateFiles.length === 0) {
    return 'Please choose at least one file to upload.';
  }

  if (existingFileCount + candidateFiles.length > MAX_FILES_PER_ATTEMPT) {
    const remaining = Math.max(0, MAX_FILES_PER_ATTEMPT - existingFileCount);
    return `Maximum ${MAX_FILES_PER_ATTEMPT} files allowed per attempt (${remaining} slot${
      remaining === 1 ? '' : 's'
    } remaining).`;
  }

  for (const file of candidateFiles) {
    const ext = file.name.includes('.')
      ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
      : '';
    const validType =
      ALLOWED_HANDWRITING_MIME_TYPES.includes(
        file.type.toLowerCase() as (typeof ALLOWED_HANDWRITING_MIME_TYPES)[number]
      ) || ALLOWED_HANDWRITING_EXTENSIONS.includes(ext);

    if (!validType) {
      return `"${file.name}" is not a supported format. Allowed: JPG, JPEG, PNG, WEBP, PDF.`;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return `"${file.name}" exceeds the 10 MB limit per file.`;
    }
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const fileService = {
  async uploadFiles(
    attemptId: number,
    files: File[],
    onProgress?: (percent: number) => void
  ): Promise<HandwritingSubmissionFileResponse[]> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file); // Matches @RequestPart("files")
    });

    const { data } = await httpClient.post<HandwritingSubmissionFileResponse[]>(
      `/api/handwriting/files/attempt/${attemptId}`,
      formData,
      {
        onUploadProgress: (progressEvent) => {
          if (!onProgress || !progressEvent.total) return;
          const pct = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total));
          onProgress(pct);
        },
      }
    );
    return data;
  },

  async getMyFiles(attemptId: number): Promise<HandwritingSubmissionFileResponse[]> {
    const { data } = await httpClient.get<HandwritingSubmissionFileResponse[]>(
      `/api/handwriting/files/attempt/${attemptId}`
    );
    return data;
  },

  async fetchFileBlobUrl(
    fileId: number,
    fallbackContentType?: string
  ): Promise<{ url: string; contentType: string }> {
    const response = await httpClient.get<Blob>(`/api/handwriting/files/${fileId}/view`, {
      responseType: 'blob',
    });
    const contentType =
      (response.headers['content-type'] as string | undefined) ||
      fallbackContentType ||
      'application/octet-stream';
    const blob = new Blob([response.data], { type: contentType });
    return {
      url: URL.createObjectURL(blob),
      contentType,
    };
  },
};