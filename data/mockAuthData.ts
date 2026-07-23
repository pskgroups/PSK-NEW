import { AuthTokens, LoginUser, Module } from '../types';

// Mock modules available in the system
export const availableModules: Module[] = [
  { id: 'billtrack', name: 'Bill Track Management', enabled: true },
  { id: 'inventory', name: 'Inventory Management', enabled: true },
  { id: 'workforce', name: 'Workforce Management', enabled: true },
  { id: 'expenses', name: 'Site Expenses Management', enabled: true },
  { id: 'tender', name: 'Tender Management', enabled: true },
];

// Mock user data based on role
// NOTE: this mock uses a legacy user/token shape (name/role/modules) that predates the
// current LoginUser/AuthTokens types, so it is intentionally typed loosely.
const mockUsers: Record<string, { user: any; tokens: any }> = {
  'test@gmail.com': {
    user: {
      id: '1',
      email: 'test@gmail.com',
      name: 'Managing Director',
      role: 'md',
      modules: availableModules, // MD has access to all modules
    },
    tokens: {
      accessToken: 'mock_access_token_test_user_' + Date.now(),
      refreshToken: 'mock_refresh_token_test_user_' + Date.now(),
    },
  },
  'rajesh.kumar@company.com': {
    user: {
      id: '2',
      email: 'rajesh.kumar@company.com',
      name: 'Dr. Rajesh Kumar',
      role: 'md',
      modules: availableModules, // MD has access to all modules
    },
    tokens: {
      accessToken: 'mock_access_token_md_' + Date.now(),
      refreshToken: 'mock_refresh_token_md_' + Date.now(),
    },
  },
  'priya.sharma@company.com': {
    user: {
      id: '3',
      email: 'priya.sharma@company.com',
      name: 'Priya Sharma',
      role: 'bill-in-charge',
      modules: [
        { id: 'billtrack', name: 'Bill Track', enabled: true },
        { id: 'inventory', name: 'Inventory', enabled: true },
        { id: 'expenses', name: 'Site Expenses', enabled: false },
        { id: 'tender', name: 'Tender', enabled: false },
        { id: 'workforce', name: 'Workforce Management', enabled: false },
      ],
    },
    tokens: {
      accessToken: 'mock_access_token_bill_in_charge_' + Date.now(),
      refreshToken: 'mock_refresh_token_bill_in_charge_' + Date.now(),
    },
  },
  'arun.venkat@company.com': {
    user: {
      id: '4',
      email: 'arun.venkat@company.com',
      name: 'Arun Venkat',
      role: 'liaison',
      modules: [
        { id: 'billtrack', name: 'Bill Track', enabled: true },
        { id: 'tender', name: 'Tender', enabled: true },
        { id: 'inventory', name: 'Inventory', enabled: false },
        { id: 'expenses', name: 'Site Expenses', enabled: false },
        { id: 'workforce', name: 'Workforce Management', enabled: false },
      ],
    },
    tokens: {
      accessToken: 'mock_access_token_liaison_' + Date.now(),
      refreshToken: 'mock_refresh_token_liaison_' + Date.now(),
    },
  },
};

/**
 * Mock login API - simulates API response
 */
export const mockLoginApi = async (
  email: string,
  password: string
): Promise<{ user: LoginUser; tokens: AuthTokens }> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Check if user exists in mock data
  const userData = mockUsers[email.toLowerCase()];

  if (!userData) {
    throw new Error('Invalid credentials');
  }

  // For test@gmail.com, accept any password (including empty)
  if (email.toLowerCase() === 'test@gmail.com') {
    return userData;
  }

  // For other users, accept any non-empty password (simple validation for demo)
  // In production, this would validate against actual password hash
  if (!password || password.trim().length === 0) {
    throw new Error('Invalid credentials');
  }

  return userData;
};

/**
 * Mock verify token API
 */
export const mockVerifyTokenApi = async (
  accessToken: string
): Promise<LoginUser> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Find user by token (in real app, this would verify with backend)
  for (const userData of Object.values(mockUsers)) {
    if (accessToken.startsWith(userData.tokens.accessToken.split('_')[0])) {
      return userData.user;
    }
  }

  throw new Error('Token invalid');
};

/**
 * Mock refresh token API
 */
export const mockRefreshTokenApi = async (
  refreshToken: string
): Promise<any> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Find user by refresh token and generate new tokens
  for (const userData of Object.values(mockUsers)) {
    if (refreshToken.startsWith(userData.tokens.refreshToken.split('_')[0])) {
      return {
        accessToken: 'mock_access_token_refreshed_' + Date.now(),
        refreshToken: 'mock_refresh_token_refreshed_' + Date.now(),
      };
    }
  }

  throw new Error('Refresh failed');
};

