/**
 * API Service - Complete HTTP client with React hook support
 * All API logic (methods, headers, retry, cache, state management) in one place
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiResponse, HttpMethod, RequestConfig } from '../../types/api';

// Configuration
const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'https://jsonplaceholder.typicode.com';
const DEFAULT_TIMEOUT = 10000;
const RETRY_ATTEMPTS = 2;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const DEFAULT_HEADERS: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
};

// =============================================================================
// Cache Management
// =============================================================================

interface CacheEntry<T> { data: T; expiresAt: number; }
const cache = new Map<string, CacheEntry<unknown>>();

const getCache = <T>(key: string): T | null => {
    const entry = cache.get(key) as CacheEntry<T> | undefined;
    if (!entry || Date.now() > entry.expiresAt) {
        entry && cache.delete(key);
        return null;
    }
    return entry.data;
};

const setCache = <T>(key: string, data: T) =>
    cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL });

export const clearCache = (pattern?: string) => {
    if (!pattern) return cache.clear();
    cache.forEach((_, key) => key.includes(pattern) && cache.delete(key));
};

// =============================================================================
// Types
// =============================================================================

export interface FetchConfig extends RequestConfig {
    retryAttempts?: number;
    useCache?: boolean;
    signal?: AbortSignal;
}

interface ApiState<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

interface UseApiResult<T> extends ApiState<T> {
    refetch: () => Promise<void>;
    reset: () => void;
}

interface UseApiOptions {
    immediate?: boolean;
    config?: FetchConfig;
}

// =============================================================================
// Core Fetch Function
// =============================================================================

const buildUrl = (endpoint: string, params?: Record<string, string | number | boolean>) => {
    const url = `${BASE_URL}${endpoint}`;
    if (!params) return url;
    const searchParams = new URLSearchParams(
        Object.entries(params).map(([k, v]) => [k, String(v)])
    );
    return `${url}?${searchParams}`;
};

export async function apiFetch<T>(
    endpoint: string,
    method: HttpMethod = 'GET',
    body?: unknown,
    config: FetchConfig = {}
): Promise<ApiResponse<T>> {
    const {
        retryAttempts = RETRY_ATTEMPTS,
        useCache,
        signal,
        headers,
        params,
        timeout = DEFAULT_TIMEOUT,
    } = config;

    const url = buildUrl(endpoint, params);
    const cacheKey = `GET:${url}`;
    const shouldCache = method === 'GET' && (useCache ?? true);

    // Return cached data for GET requests
    if (shouldCache) {
        const cached = getCache<T>(cacheKey);
        if (cached) return { data: cached, error: null, status: 200 };
    }

    let lastError = 'Unknown error';

    for (let attempt = 0; attempt <= retryAttempts; attempt++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const abortHandler = () => controller.abort();
        signal?.addEventListener('abort', abortHandler);

        try {
            const response = await fetch(url, {
                method,
                headers: { ...DEFAULT_HEADERS, ...headers },
                body: body ? JSON.stringify(body) : undefined,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);
            signal?.removeEventListener('abort', abortHandler);

            if (!response.ok) {
                if (response.status >= 400 && response.status < 500) {
                    return { data: null, error: `${response.status} ${response.statusText}`, status: response.status };
                }
                lastError = `${response.status} ${response.statusText}`;
                continue;
            }

            const data = await response.json() as T;
            if (shouldCache) setCache(cacheKey, data);

            return { data, error: null, status: response.status };
        } catch (err) {
            clearTimeout(timeoutId);
            signal?.removeEventListener('abort', abortHandler);

            if (err instanceof Error) {
                if (err.name === 'AbortError') {
                    if (signal?.aborted) return { data: null, error: 'Request cancelled', status: 0 };
                    lastError = 'Request timeout';
                } else {
                    lastError = err.message;
                }
            }
        }
    }

    return { data: null, error: lastError, status: 0 };
}

// =============================================================================
// Convenience API Methods
// =============================================================================

export const apiGet = <T>(endpoint: string, config?: FetchConfig) =>
    apiFetch<T>(endpoint, 'GET', undefined, config);

export const apiPost = <T>(endpoint: string, body: unknown, config?: FetchConfig) =>
    apiFetch<T>(endpoint, 'POST', body, config);

export const apiPut = <T>(endpoint: string, body: unknown, config?: FetchConfig) =>
    apiFetch<T>(endpoint, 'PUT', body, config);

export const apiPatch = <T>(endpoint: string, body: unknown, config?: FetchConfig) =>
    apiFetch<T>(endpoint, 'PATCH', body, config);

export const apiDelete = <T>(endpoint: string, config?: FetchConfig) =>
    apiFetch<T>(endpoint, 'DELETE', undefined, config);

// =============================================================================
// React Hook for API Calls (useApi)
// =============================================================================

/**
 * Universal React hook for API calls with state management
 * Handles loading, error, data states with proper cleanup
 * 
 * @example
 * const { data, loading, error, refetch } = useApi<User>('/users/1');
 * const { data, loading } = useApi<User>('/users/1', { immediate: false });
 */
export function useApi<T>(
    endpoint: string,
    method: HttpMethod = 'GET',
    body?: unknown,
    options: UseApiOptions = {}
): UseApiResult<T> {
    const { immediate = true, config } = options;

    const [state, setState] = useState<ApiState<T>>({
        data: null,
        loading: immediate,
        error: null,
    });

    const abortRef = useRef<AbortController | null>(null);
    const mountedRef = useRef(true);

    const fetchData = useCallback(async () => {
        abortRef.current?.abort();
        abortRef.current = new AbortController();

        setState(prev => ({ ...prev, loading: true, error: null }));

        const response = await apiFetch<T>(endpoint, method, body, {
            ...config,
            signal: abortRef.current.signal,
        });

        if (!mountedRef.current) return;

        if (response.error) {
            if (response.error !== 'Request cancelled') {
                setState({ data: null, loading: false, error: response.error });
            }
        } else {
            setState({ data: response.data, loading: false, error: null });
        }
    }, [endpoint, method, JSON.stringify(body), JSON.stringify(config)]);

    useEffect(() => {
        mountedRef.current = true;
        if (immediate) fetchData();

        return () => {
            mountedRef.current = false;
            abortRef.current?.abort();
        };
    }, [immediate, fetchData]);

    const reset = useCallback(() => {
        abortRef.current?.abort();
        setState({ data: null, loading: false, error: null });
    }, []);

    return { ...state, refetch: fetchData, reset };
}

/**
 * Simplified GET hook
 * @example const { data, loading, error } = useApiGet<User[]>('/users');
 */
export const useApiGet = <T>(endpoint: string, options?: UseApiOptions) =>
    useApi<T>(endpoint, 'GET', undefined, options);

/**
 * POST hook - typically used with immediate: false for form submissions
 * @example const { data, loading, refetch: submit } = useApiPost<User>('/users', userData, { immediate: false });
 */
export const useApiPost = <T>(endpoint: string, body: unknown, options?: UseApiOptions) =>
    useApi<T>(endpoint, 'POST', body, { immediate: false, ...options });

/**
 * PUT hook - typically used with immediate: false for updates
 * @example const { data, loading, refetch: update } = useApiPut<User>('/users/1', userData, { immediate: false });
 */
export const useApiPut = <T>(endpoint: string, body: unknown, options?: UseApiOptions) =>
    useApi<T>(endpoint, 'PUT', body, { immediate: false, ...options });

/**
 * PATCH hook - typically used with immediate: false for partial updates
 * @example const { data, loading, refetch: patch } = useApiPatch<User>('/users/1', partialData, { immediate: false });
 */
export const useApiPatch = <T>(endpoint: string, body: unknown, options?: UseApiOptions) =>
    useApi<T>(endpoint, 'PATCH', body, { immediate: false, ...options });

/**
 * DELETE hook - typically used with immediate: false
 * @example const { loading, refetch: remove } = useApiDelete('/users/1', { immediate: false });
 */
export const useApiDelete = <T>(endpoint: string, options?: UseApiOptions) =>
    useApi<T>(endpoint, 'DELETE', undefined, { immediate: false, ...options });

// =============================================================================
// Mutation Hook (for manual trigger operations)
// =============================================================================

interface UseMutationResult<T, TBody = unknown> {
    data: T | null;
    loading: boolean;
    error: string | null;
    mutate: (body?: TBody) => Promise<ApiResponse<T>>;
    reset: () => void;
}

/**
 * Mutation hook for POST/PUT/PATCH/DELETE operations
 * Returns a mutate function that can be called with dynamic body
 * 
 * @example
 * const { mutate, loading, error } = useMutation<User>('/users', 'POST');
 * const handleSubmit = async () => {
 *   const result = await mutate({ name: 'John', email: 'john@example.com' });
 *   if (result.data) console.log('User created:', result.data);
 * };
 */
export function useMutation<T, TBody = unknown>(
    endpoint: string,
    method: HttpMethod = 'POST',
    config?: FetchConfig
): UseMutationResult<T, TBody> {
    const [state, setState] = useState<ApiState<T>>({
        data: null,
        loading: false,
        error: null,
    });

    const abortRef = useRef<AbortController | null>(null);
    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            abortRef.current?.abort();
        };
    }, []);

    const mutate = useCallback(async (body?: TBody): Promise<ApiResponse<T>> => {
        abortRef.current?.abort();
        abortRef.current = new AbortController();

        setState(prev => ({ ...prev, loading: true, error: null }));

        const response = await apiFetch<T>(endpoint, method, body, {
            ...config,
            signal: abortRef.current.signal,
        });

        if (!mountedRef.current) return response;

        if (response.error) {
            setState({ data: null, loading: false, error: response.error });
        } else {
            setState({ data: response.data, loading: false, error: null });
        }

        return response;
    }, [endpoint, method, JSON.stringify(config)]);

    const reset = useCallback(() => {
        abortRef.current?.abort();
        setState({ data: null, loading: false, error: null });
    }, []);

    return { ...state, mutate, reset };
}

/**
 * Convenience mutation hooks
 */
export const usePostMutation = <T, TBody = unknown>(endpoint: string, config?: FetchConfig) =>
    useMutation<T, TBody>(endpoint, 'POST', config);

export const usePutMutation = <T, TBody = unknown>(endpoint: string, config?: FetchConfig) =>
    useMutation<T, TBody>(endpoint, 'PUT', config);

export const usePatchMutation = <T, TBody = unknown>(endpoint: string, config?: FetchConfig) =>
    useMutation<T, TBody>(endpoint, 'PATCH', config);

export const useDeleteMutation = <T>(endpoint: string, config?: FetchConfig) =>
    useMutation<T, void>(endpoint, 'DELETE', config);

