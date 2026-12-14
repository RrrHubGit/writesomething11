import axios, { AxiosError } from 'axios';
import { clearStoredSession, getValidStoredToken } from '@/lib/authSession';

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080')
  .trim()
  .replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use(
  (config) => {
    const token = getValidStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Let browser generate multipart boundary automatically for FormData
    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const STATUS_FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Invalid request data. Please review your input fields.',
  401: 'Authentication required or session expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'Requested handwriting resource was not found.',
  409: 'Action conflicts with current attempt status or attempt limit.',
  413: 'File size exceeds the 10 MB maximum limit per file.',
  500: 'An unexpected server error occurred. Please try again shortly.',
};

async function extractErrorPayload(data: unknown): Promise<{
  message?: string;
  fieldErrors?: Record<string, string>;
}> {
  if (!data) return {};
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      const text = await data.text();
      return extractErrorPayload(text);
    } catch {
      return {};
    }
  }
  if (typeof data === 'string') {
    try {
      return extractErrorPayload(JSON.parse(data));
    } catch {
      return { message: data.trim() || undefined };
    }
  }
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const fieldErrors =
      obj.errors && typeof obj.errors === 'object' && !Array.isArray(obj.errors)
        ? (obj.errors as Record<string, string>)
        : undefined;
    const rawMessage =
      (typeof obj.message === 'string' && obj.message) ||
      (typeof obj.detail === 'string' && obj.detail) ||
      (typeof obj.error === 'string' && obj.error) ||
      undefined;
    return { message: rawMessage, fieldErrors };
  }
  return {};
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (!error.response) {
      return Promise.reject(
        new ApiError(
          'Unable to connect to the backend API. Confirm the server is online and CORS allows this site.',
          0
        )
      );
    }

    const { status, data } = error.response;
    const reqHeaders = error.config?.headers;
    const hasAuthHeader = Boolean(
      reqHeaders &&
        (typeof reqHeaders.get === 'function'
          ? reqHeaders.get('Authorization')
          : (reqHeaders as Record<string, unknown>).Authorization)
    );
    if (status === 401 && hasAuthHeader) {
      clearStoredSession(true);
    }

    const parsed = await extractErrorPayload(data);
    const message =
      parsed.message || STATUS_FALLBACK_MESSAGES[status] || `Request failed (${status}).`;

    return Promise.reject(new ApiError(message, status, parsed.fieldErrors));
  }
);