import axios, { AxiosError } from 'axios';
import { API_BASE_URL, TOKEN_KEY } from '@/lib/constants';
import type { ApiFailure, ApiSuccess } from '@/types/api';

export class ApiClientError extends Error {
  status: number;
  errors?: ApiFailure['errors'];

  constructor(message: string, status: number, errors?: ApiFailure['errors']) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiFailure>) => {
    const status = error.response?.status ?? 500;
    const payload = error.response?.data;
    const message =
      payload?.message ||
      (status === 401
        ? 'Your session has expired. Please sign in again.'
        : status === 403
          ? 'You do not have permission to perform this action.'
          : status === 404
            ? 'The requested resource was not found.'
            : error.message || 'Something went wrong.');

    if (status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem('ww_role');
      document.cookie = 'ww_token=; path=/; max-age=0';
      document.cookie = 'ww_role=; path=/; max-age=0';
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(new ApiClientError(message, status, payload?.errors));
  }
);

export async function unwrap<T>(promise: Promise<{ data: ApiSuccess<T> }>): Promise<T> {
  const response = await promise;
  return response.data.data;
}

export async function unwrapWithMeta<T>(
  promise: Promise<{ data: ApiSuccess<T> }>
): Promise<{ data: T; meta?: ApiSuccess<T>['meta'] }> {
  const response = await promise;
  return { data: response.data.data, meta: response.data.meta };
}

export function getErrorMessage(error: unknown) {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Unexpected error';
}
