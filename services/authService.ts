import { AuthTokens, LoginUser } from '../types';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const loginApi = async (
  email: string,
  password: string
): Promise<{ user: LoginUser; tokens: AuthTokens }> => {
  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) throw new Error('Login failed');
  return res.json();
};

export const verifyTokenApi = async (
  accessToken: string
): Promise<LoginUser> => {
  const res = await fetch(`${API_URL}/verify-token`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) throw new Error('Token invalid');
  return res.json();
};

export const refreshTokenApi = async (
  refreshToken: string
): Promise<AuthTokens> => {
  const res = await fetch(`${API_URL}/refresh-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) throw new Error('Refresh failed');
  return res.json();
};
