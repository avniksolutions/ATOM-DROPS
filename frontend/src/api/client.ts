import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse, User } from '../types/auth';

const baseURL = import.meta.env.VITE_API_URL ?? '/api';

export const api = axios.create({ baseURL, withCredentials: true });

// The access token lives only in memory; the refresh token is an httpOnly cookie the browser sends itself.
let accessToken: string | null = null;
let refreshing: Promise<AuthResponse> | null = null;
let onUserChange: ((u: User | null) => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setUserChangeHandler(fn: (u: User | null) => void) {
  onUserChange = fn;
}

const isPublicAuthUrl = (url = '') => url.startsWith('/auth/') && url !== '/auth/me';

/** One refresh at a time: every caller shares the same request, because each refresh token works only once. */
export function refreshSession(): Promise<AuthResponse> {
  if (!refreshing) {
    refreshing = axios
      .post<AuthResponse>(`${baseURL}/auth/refresh`, null, { withCredentials: true })
      .then((r) => {
        accessToken = r.data.accessToken;
        onUserChange?.(r.data.user);
        return r.data;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

api.interceptors.request.use((config) => {
  if (accessToken && !isPublicAuthUrl(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (error.response?.status === 401 && config && !config._retry && !isPublicAuthUrl(config.url)) {
      config._retry = true;
      try {
        await refreshSession();
        return api(config);
      } catch {
        accessToken = null;
        onUserChange?.(null);
      }
    }
    return Promise.reject(error);
  },
);

/** The stable error code the backend sends, e.g. "BAD_CREDENTIALS"; "NETWORK" when the server is unreachable. */
export function errorInfo(err: unknown): { code: string; message: string } {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { code?: string; message?: string } | undefined;
    if (!err.response) return { code: 'NETWORK', message: 'Cannot reach the server.' };
    return { code: data?.code ?? 'SERVER_ERROR', message: data?.message ?? 'Something went wrong.' };
  }
  return { code: 'SERVER_ERROR', message: 'Something went wrong.' };
}
