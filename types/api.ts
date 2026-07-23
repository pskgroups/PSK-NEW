/**
 * API Type Definitions
 * Centralized type definitions for all external API responses
 */

// =============================================================================
// JSONPlaceholder API Types (https://jsonplaceholder.typicode.com)
// =============================================================================

// User Types
export interface Company {
    name: string;
    catchPhrase: string;
    bs: string;
}

export interface User {
    id: number;
    name: string;
    username: string;
    email: string;
    phone: string;
    website: string;
    company: Company;
}

// =============================================================================
// Generic API Types
// =============================================================================

// API Response wrapper for consistent error handling
export interface ApiResponse<T> {
    data: T | null;
    error: string | null;
    status: number;
}

// Pagination types (for APIs that support pagination)
export interface PaginationParams {
    page?: number;
    limit?: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

// API Error types
export interface ApiError {
    message: string;
    code?: string;
    status?: number;
}

// Request configuration types
export interface RequestConfig {
    headers?: Record<string, string>;
    params?: Record<string, string | number | boolean>;
    timeout?: number;
}

// HTTP Methods
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// =============================================================================
// API Endpoints Map (for type-safe endpoint usage)
// =============================================================================

export interface ApiEndpoints {
    users: User;
}

export type ApiEndpoint = keyof ApiEndpoints;
