/**
 * Data Hooks - Specific hooks for fetching different data types
 * Uses the central API service from services/api/api.ts
 */

import { useApi } from './api';
import { ENDPOINTS } from './endpoints';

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


export const changelogApi = async (deviceId: string) => {
  try {
    const formData = new FormData();
    formData.append('deviceId', deviceId);

    const response = await fetch(
      `${process.env.EXPO_PUBLIC_API_BASE_URL}${ENDPOINTS.CHANGELOG}`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('changelogApi error:', error);
    return null;
  }
};

export const FetchRecordsApi = async (tablename: string,recordid: string) => {
  try {
    const formData = new FormData();
    formData.append('tablename', tablename);  
    formData.append('recordid', recordid);

    const response = await fetch(
      `${process.env.EXPO_PUBLIC_API_BASE_URL}${ENDPOINTS.FETCH_RECORDS}`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('changelogApi error:', error);
    return null;
  }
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
