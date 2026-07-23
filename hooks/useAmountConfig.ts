import { useEffect, useState } from 'react';
import { AmountConfig, getAmountConfig, saveAmountConfig } from '../utils/storage';

/**
 * Hook to get and manage amount configuration (Lakhs/Crore)
 * 
 * @returns An object with the current amount config and a function to update it
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { amountConfig, updateAmountConfig } = useAmountConfig();
 *   // Use amountConfig in formatIndianAmount(amount, decimals, amountConfig)
 * }
 * ```
 */
export function useAmountConfig(): {
  amountConfig: AmountConfig;
  updateAmountConfig: (config: AmountConfig) => Promise<void>;
  loading: boolean;
} {
  const [amountConfig, setAmountConfig] = useState<AmountConfig>('crore');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const config = await getAmountConfig();
        setAmountConfig(config);
      } catch (error) {
        console.error('Error loading amount config:', error);
      } finally {
        setLoading(false);
      }
    };

    loadConfig();
  }, []);

  const updateAmountConfig = async (config: AmountConfig) => {
    try {
      await saveAmountConfig(config);
      setAmountConfig(config);
    } catch (error) {
      console.error('Error updating amount config:', error);
      throw error;
    }
  };

  return { amountConfig, updateAmountConfig, loading };
}

