import { Platform } from 'react-native';
import type { BootstrapData, Category, ImageAnalysis, Profile } from './types';

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
export const API_BASE_URL =
  configuredBaseUrl ?? (Platform.OS === 'web' ? '/api' : 'http://localhost:3000/api');

type ApiError = { error?: { message?: string; code?: string } };

export type Account = { email: string };
type SessionResponse = { account: Account; expiresAt: string; token?: string };

let nativeSessionToken: string | null = null;

export function setNativeSessionToken(token: string | null) {
  nativeSessionToken = token;
}

export function isUnauthorized(error: unknown) {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);
  try {
    const headers = new Headers(init?.headers);
    if (init?.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
    if (Platform.OS !== 'web') {
      headers.set('x-stepwell-client', 'native');
      if (nativeSessionToken) headers.set('authorization', `Bearer ${nativeSessionToken}`);
    }
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: 'include',
      signal: controller.signal,
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as ApiError;
      const error = new Error(payload.error?.message ?? `服務回應 ${response.status}`);
      Object.assign(error, { status: response.status, code: payload.error?.code });
      throw error;
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('連線逾時，請檢查網路後再試。');
    if (error instanceof TypeError) throw new Error('目前無法連線到服務，請稍後再試。');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  register: (input: { email: string; password: string }) =>
    request<SessionResponse>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  login: (input: { email: string; password: string }) =>
    request<SessionResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  me: () => request<{ account: Account }>('/auth/me'),
  bootstrap: () => request<BootstrapData>('/bootstrap', { method: 'POST' }),
  addEvent: (input: {
    category: Category;
    value: number;
    metadata?: Record<string, unknown>;
    source?: 'manual' | 'image-confirmed';
    occurredAt?: string;
  }) => request('/events', { method: 'POST', body: JSON.stringify(input) }),
  updateProfile: (input: Partial<Profile>) =>
    request<{ profile: Profile }>('/profile', { method: 'PATCH', body: JSON.stringify(input) }),
  analyzeImage: (input: { imageDataUrl: string; containerCapacityMl: number }) =>
    request<{ analysis: ImageAnalysis }>('/analyze-image', { method: 'POST', body: JSON.stringify(input) }),
  respond: (input: {
    recommendationId: string;
    response: 'done-now' | 'remind-later' | 'reduce-goal' | 'dismissed';
    remindAfterMinutes?: number;
  }) => request<{ ok: true; remindAt?: string }>('/recommendations/respond', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  resetDemo: () => request<BootstrapData>('/demo/reset', { method: 'POST' }),
  deleteAccount: () => request<void>('/account', { method: 'DELETE' }),
};
