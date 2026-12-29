export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let csrfTokenCache = '';

export function setCsrfToken(token: string) {
  csrfTokenCache = token;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (init.method && init.method !== 'GET' && csrfTokenCache) {
    headers.set('X-CSRF-Token', csrfTokenCache);
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}
