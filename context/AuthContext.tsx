import React, { createContext, useEffect, useState } from 'react';
import {
  loginApi,
  refreshTokenApi,
  verifyTokenApi,
} from '../services/authService';
import { LoginUser } from '../types';
import { clearTokens, getTokens, saveTokens } from '../utils/storage';

interface AuthContextType {
  user: LoginUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>(
  {} as AuthContextType
);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<LoginUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrapAuth = async () => {
      try {
        const tokens = await getTokens();
        if (!tokens) return;

        try {
          const userData = await verifyTokenApi(tokens.accessToken);
          setUser(userData);
        } catch {
          const newTokens = await refreshTokenApi(tokens.refreshToken ?? '');
          await saveTokens(newTokens);

          const userData = await verifyTokenApi(newTokens.accessToken);
          setUser(userData);
        }
      } catch {
        await clearTokens();
      } finally {
        setLoading(false);
      }
    };

    bootstrapAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const { user, tokens } = await loginApi(email, password);
      await saveTokens(tokens);
      setUser(user);
      return true;
    } catch {
      return false;
    }
  };

  const logout = async () => {
    await clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
