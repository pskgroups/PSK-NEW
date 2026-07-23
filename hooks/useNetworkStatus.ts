import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

/**
 * Hook to monitor network connectivity status
 * 
 * @returns An object with isConnected boolean indicating internet availability
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { isConnected } = useNetworkStatus();
 *   // ... rest of component
 * }
 * ```
 */
export function useNetworkStatus(): { isConnected: boolean } {
  const [isConnected, setIsConnected] = useState<boolean>(true);

  useEffect(() => {
    // Get initial network state
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected ?? false);
    });

    // Check initial state
    NetInfo.fetch().then(state => {
      setIsConnected(state.isConnected ?? false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return { isConnected };
}

