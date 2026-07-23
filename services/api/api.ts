import { useCallback, useEffect, useRef, useState } from 'react';

/* =========================================================
   CONFIG
========================================================= */

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type HeadersMap = Record<string, string>;

/* =========================================================
   CORE REQUEST FUNCTION
========================================================= */

async function request<T>(
  endpoint: string,
  method: HttpMethod,
  body?: unknown,
  options?: {
    headers?: HeadersMap;
    signal?: AbortSignal;
  }
): Promise<T> {
  // Check if body is FormData
  const isFormData = body instanceof FormData;
  
  const headers: HeadersMap = {
    // Only set Content-Type for non-FormData requests
    // FormData will set its own Content-Type with boundary
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options?.headers || {}),
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: isFormData ? body : (body ? JSON.stringify(body) : undefined),
    signal: options?.signal,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Something went wrong');
  }

  return response.json();
}

/* =========================================================
   API HELPERS (DIRECT USAGE)
========================================================= */

export const api = {
  get: <T>(url: string, options?: { headers?: HeadersMap; signal?: AbortSignal }) =>
    request<T>(url, 'GET', undefined, options),

  post: <T>(
    url: string,
    data: unknown,
    options?: { headers?: HeadersMap; signal?: AbortSignal }
  ) => request<T>(url, 'POST', data, options),

  put: <T>(
    url: string,
    data: unknown,
    options?: { headers?: HeadersMap; signal?: AbortSignal }
  ) => request<T>(url, 'PUT', data, options),

  patch: <T>(
    url: string,
    data: unknown,
    options?: { headers?: HeadersMap; signal?: AbortSignal }
  ) => request<T>(url, 'PATCH', data, options),

  delete: <T>(url: string, options?: { headers?: HeadersMap; signal?: AbortSignal }) =>
    request<T>(url, 'DELETE', undefined, options),
};

/* =========================================================
   useApi HOOK
========================================================= */

export function useApi<T>(
  endpoint: string,
  method: HttpMethod,
  body: unknown,
  immediate: boolean = true,
  headers?: HeadersMap
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const refetch = useCallback(async () => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      let result: T;

      switch (method) {
        case 'POST':
          result = await api.post<T>(endpoint, body, {
            headers,
            signal: abortRef.current.signal,
          });
          break;

        case 'PUT':
          result = await api.put<T>(endpoint, body, {
            headers,
            signal: abortRef.current.signal,
          });
          break;

        case 'PATCH':
          result = await api.patch<T>(endpoint, body, {
            headers,
            signal: abortRef.current.signal,
          });
          break;

        case 'DELETE':
          result = await api.delete<T>(endpoint, {
            headers,
            signal: abortRef.current.signal,
          });
          break;

        default:
          result = await api.get<T>(endpoint, {
            headers,
            signal: abortRef.current.signal,
          });
      }

      setData(result);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [endpoint, method]);

  useEffect(() => {
    if (immediate) refetch();
    return () => abortRef.current?.abort();
  }, [refetch, immediate]);

  const reset = () => {
    abortRef.current?.abort();
    setData(null);
    setError(null);
    setLoading(false);
  };

  return { data, loading, error, refetch, reset };
}