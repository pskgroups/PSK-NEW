import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { LoginUser } from '../types';
import { getUser } from '../utils/storage';

interface UserContextType {
  user: LoginUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  /**
   * Extra role flag that can be changed at runtime (e.g. 'executive')
   * without touching the original user.role loaded from storage.
   */
  newRole: string | null;
  setNewRole: (role: string | null) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

interface UserProviderProps {
  children: ReactNode;
}

export function UserProvider({ children }: UserProviderProps) {
  const [user, setUser] = useState<LoginUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [newRole, setNewRole] = useState<string | null>(null);

  const loadUser = async () => {
    try {
      const userData = await getUser();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user data:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const refreshUser = async () => {
    await loadUser();
  };

  return (
    <UserContext.Provider value={{ user, loading, refreshUser, newRole, setNewRole }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUserContext(): UserContextType {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUserContext must be used within a UserProvider');
  }
  return context;
}

