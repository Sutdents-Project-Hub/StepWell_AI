import { Platform } from 'react-native';
import type { BootstrapData, Category, ImageAnalysis, Profile } from './types';

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
export const API_BASE_URL =
  configuredBaseUrl ?? (Platform.OS === 'web' ? '/api' : 'http://localhost:3000/api');

type ApiError = { error?: { message?: string } };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);
  try {
    const headers = new Headers(init?.headers);
    if (init?.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as ApiError;
      throw new Error(payload.error?.message ?? `服務回應 ${response.status}`);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('連線逾時，請檢查網路後再試。');
    }
    if (error instanceof TypeError) {
      throw new Error('目前無法連線到服務，請稍後再試。');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  bootstrap: (userId: string) =>
    request<BootstrapData>(`/bootstrap?userId=${encodeURIComponent(userId)}`),
  addEvent: (input: {
    userId: string;
    category: Category;
    value: number;
    metadata?: Record<string, unknown>;
    source?: 'manual' | 'image-confirmed';
    occurredAt?: string;
  }) => request('/events', { method: 'POST', body: JSON.stringify(input) }),
  updateProfile: (input: Partial<Profile> & { userId: string }) =>
    request<{ profile: Profile }>('/profile', { method: 'PATCH', body: JSON.stringify(input) }),
  analyzeImage: (input: {
    userId: string;
    imageDataUrl: string;
    containerCapacityMl: number;
  }) =>
    request<{ analysis: ImageAnalysis }>('/analyze-image', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  respond: (input: {
    userId: string;
    recommendationId: string;
    response: 'done-now' | 'remind-later' | 'reduce-goal' | 'dismissed';
    remindAfterMinutes?: number;
  }) => request<{ ok: true; remindAt?: string }>('/recommendations/respond', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  resetDemo: (userId: string) =>
    request<BootstrapData>('/demo/reset', { method: 'POST', body: JSON.stringify({ userId }) }),
  deleteUser: (userId: string) => request<void>(`/users/${encodeURIComponent(userId)}`, { method: 'DELETE' }),
};
