import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getAmountConfig, saveAmountConfig, AmountConfig } from '../utils/storage';
import { setGlobalAmountConfig } from '../utils/currency';

interface AmountConfigContextType {
  amountConfig: AmountConfig;
  updateAmountConfig: (config: AmountConfig) => Promise<void>;
  loading: boolean;
}

const AmountConfigContext = createContext<AmountConfigContextType | undefined>(undefined);

interface AmountConfigProviderProps {
  children: ReactNode;
}

export function AmountConfigProvider({ children }: AmountConfigProviderProps) {
  const [amountConfig, setAmountConfig] = useState<AmountConfig>('crore');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const config = await getAmountConfig();
        setAmountConfig(config);
        setGlobalAmountConfig(config);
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
      setGlobalAmountConfig(config);
    } catch (error) {
      console.error('Error updating amount config:', error);
      throw error;
    }
  };

  return (
    <AmountConfigContext.Provider value={{ amountConfig, updateAmountConfig, loading }}>
      {children}
    </AmountConfigContext.Provider>
  );
}

export function useAmountConfigContext(): AmountConfigContextType {
  const context = useContext(AmountConfigContext);
  if (context === undefined) {
    throw new Error('useAmountConfigContext must be used within an AmountConfigProvider');
  }
  return context;
}

