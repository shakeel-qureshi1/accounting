const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/accounting/api';

interface FetchOptions extends RequestInit {
  token?: string;
}

async function fetchApi<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { token, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const storedToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  if (!token && storedToken) {
    headers['Authorization'] = `Bearer ${storedToken}`;
  }

  const tenantSlug = typeof window !== 'undefined' ? localStorage.getItem('tenantSlug') : null;
  if (tenantSlug) {
    headers['X-Tenant-Slug'] = tenantSlug;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          });
          if (refreshRes.ok) {
            const data = await refreshRes.json();
            localStorage.setItem('accessToken', data.data.accessToken);
            localStorage.setItem('refreshToken', data.data.refreshToken);
            headers['Authorization'] = `Bearer ${data.data.accessToken}`;
            const retryRes = await fetch(`${API_BASE}${endpoint}`, { ...fetchOptions, headers });
            if (!retryRes.ok) throw new Error('Request failed after token refresh');
            return retryRes.json().then(d => d.data ?? d);
          }
        } catch {
          // Refresh failed
        }
      }
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/accounting/login';
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: ['Request failed'] }));
    throw new Error(Array.isArray(error.message) ? error.message[0] : error.message);
  }

  const json = await res.json();
  return json.data ?? json;
}

export const api = {
  get: <T>(url: string) => fetchApi<T>(url),
  post: <T>(url: string, body?: unknown) =>
    fetchApi<T>(url, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: <T>(url: string, body?: unknown) =>
    fetchApi<T>(url, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(url: string, body?: unknown) =>
    fetchApi<T>(url, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(url: string) => fetchApi<T>(url, { method: 'DELETE' }),
};
