/**
 * Data Hooks - Specific hooks for fetching different data types
 * Uses the central API service from services/api/api.ts
 */

import { useApi } from '../services/api/api';
import { ENDPOINTS } from '../services/api/endpoints';

/**
 * Fetch changelog data
 * @param deviceId - Device ID parameter (required for changelog API)
 */
export const useChangelog = (deviceId: string) => {
    const endpoint = `${ENDPOINTS.CHANGELOG}`;
    const result = useApi<any>(endpoint, 'POST', { deviceId: deviceId }, true);
    return { 
        data: result.data,
        loading: result.loading,
        error: result.error,
        refetch: result.refetch,
        reset: result.reset
    };
};

/**
 * Fetch records
 */
export const useFetchRecords = () => {
    const result = useApi<any>(`/${ENDPOINTS.FETCH_RECORDS}`, 'GET', undefined, true);
    return { 
        data: result.data,
        loading: result.loading,
        error: result.error,
        refetch: result.refetch,
        reset: result.reset
    };
};


// =============================================================================
// Add more specific hooks here as needed
// =============================================================================

// Example: Posts hooks
// export const usePost = (postId: number) => {
//     const result = useApi<Post>(`/posts/${postId}`, 'GET', undefined, true);
//     return { 
//         post: result.data, 
//         loading: result.loading, 
//         error: result.error, 
//         refetch: result.refetch,
//         reset: result.reset 
//     };
// };

// Example: Todos hooks
// export const useTodos = () => {
//     const result = useApi<Todo[]>('/todos', 'GET', undefined, true);
//     return { 
//         todos: result.data ?? [], 
//         loading: result.loading, 
//         error: result.error, 
//         refetch: result.refetch,
//         reset: result.reset 
//     };
// };

// Example: POST request hook
// export const useCreateRecord = () => {
//     const result = useApi<any>('/records', 'POST', undefined, false); // immediate: false for manual trigger
//     return {
//         data: result.data,
//         loading: result.loading,
//         error: result.error,
//         create: async (recordData: any) => {
//             // You would need to update useApi to accept dynamic body, or use api.post directly
//             return result.refetch();
//         },
//         reset: result.reset
//     };
// };
