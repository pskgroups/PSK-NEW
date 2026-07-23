import { syncScheduler } from '@/services/sqlitedb/SyncScheduler';
import { useEffect, useState } from 'react';

/**
 * Hook to listen to sync completion events and trigger re-renders
 * 
 * When sync completes, this hook will update a state variable,
 * causing components using this hook to re-render and refresh their data.
 * 
 * @returns A counter that increments each time sync completes
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   useSyncListener(); // Component will re-render when sync completes
 *   const data = selectByKey('select_bills', []);
 *   // ... rest of component
 * }
 * ```
 */
export function useSyncListener(): number {
  const [syncCounter, setSyncCounter] = useState(0);

  useEffect(() => {
    const unsubscribe = syncScheduler.onSyncComplete(() => {
      // Increment counter to trigger re-render
      // This happens asynchronously, so it won't block the UI
      setSyncCounter(prev => prev + 1);
    });

    return unsubscribe;
  }, []);

  return syncCounter;
}

