export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return '/api';
  }

  const raw = (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:4000/api'
  )
    .trim()
    .replace(/\/+$/, '');

  const withProto = /^https?:\/\//i.test(raw)
    ? raw
    : `${raw.startsWith('localhost') || raw.startsWith('127.0.0.1') ? 'http' : 'https'}://${
        !raw.includes('.') && !raw.startsWith('localhost') ? `${raw}.onrender.com` : raw
      }`;
  return withProto.endsWith('/api') ? withProto : `${withProto}/api`;
}

export const API_BASE_URL = '/api';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  error?: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}

let inMemoryTokenGetter: (() => Promise<string | null>) | null = null;

export function registerTokenGetter(getter: () => Promise<string | null>) {
  inMemoryTokenGetter = getter;
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: Array<{ path: string; message: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { tokenOverride?: string } = {}
): Promise<ApiEnvelope<T>> {
  const token = options.tokenOverride ?? (inMemoryTokenGetter ? await inMemoryTokenGetter() : null);

  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const json = (await res.json().catch(() => ({}))) as ApiEnvelope<T>;
  if (!res.ok || json.success === false) {
    throw new ApiClientError(
      res.status,
      json.error?.code || 'REQUEST_FAILED',
      json.error?.message || `Request failed with status ${res.status}`,
      json.error?.details
    );
  }

  return json;
}
