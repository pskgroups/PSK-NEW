import {
  mockLoginApi,
  mockRefreshTokenApi,
  mockVerifyTokenApi,
} from '../../data/mockAuthData';
import { AuthTokens, LoginUser } from '../../types';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const USE_MOCK_DATA = !API_URL || process.env.EXPO_PUBLIC_USE_MOCK_AUTH === 'true';

/**
 * Login API - uses mock data if API_URL is not set
 */
export const loginApi = async (
  email: string,
  password: string
): Promise<{ user: LoginUser; tokens: AuthTokens }> => {
  if (USE_MOCK_DATA) {
    return mockLoginApi(email, password);
  }

  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) throw new Error('Login failed');
  return res.json();
};

/**
 * Verify token API - uses mock data if API_URL is not set
 */
export const verifyTokenApi = async (
  accessToken: string
): Promise<LoginUser> => {
  if (USE_MOCK_DATA) {
    return mockVerifyTokenApi(accessToken);
  }

  const res = await fetch(`${API_URL}/verify-token`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) throw new Error('Token invalid');
  return res.json();
};

/**
 * Refresh token API - uses mock data if API_URL is not set
 */
export const refreshTokenApi = async (
  refreshToken: string
): Promise<AuthTokens> => {
  if (USE_MOCK_DATA) {
    return mockRefreshTokenApi(refreshToken);
  }

  const res = await fetch(`${API_URL}/refresh-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) throw new Error('Refresh failed');
  return res.json();
};
