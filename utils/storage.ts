import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthTokens, LoginUser } from '../types';

const TOKEN_KEY = 'AUTH_TOKENS';
const USER_KEY = 'USER_DATA';
const AMOUNT_CONFIG_KEY = 'AMOUNT_CONFIG';
/** Set only after user completes ERP login; used to show biometric on next launch. Prevents showing biometric when tokens exist from a previous install (e.g. app update that kept data). */
const BIOMETRIC_ELIGIBLE_KEY = 'BIOMETRIC_ELIGIBLE';

/**
 * Save access token and session data
 */
export const saveTokens = async (tokens: AuthTokens): Promise<void> => {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  } catch (error) {
    console.error('Error saving tokens', error);
  }
};

/**
 * Get stored tokens
 */
export const getTokens = async (): Promise<AuthTokens | null> => {
  try {
    const data = await AsyncStorage.getItem(TOKEN_KEY);
    return data ? (JSON.parse(data) as AuthTokens) : null;
  } catch (error) {
    console.error('Error getting tokens', error);
    return null;
  }
};

/**
 * Save user data
 */
export const saveUser = async (user: LoginUser): Promise<void> => {
  try {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Error saving user', error);
  }
};

/**
 * Get stored user data
 */
export const getUser = async (): Promise<LoginUser | null> => {
  try {
    const data = await AsyncStorage.getItem(USER_KEY);
    return data ? (JSON.parse(data) as LoginUser) : null;
  } catch (error) {
    console.error('Error getting user', error);
    return null;
  }
};

/**
 * Clear all auth tokens and user data (and biometric-eligible flag so next launch shows login)
 */
export const clearTokens = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY, BIOMETRIC_ELIGIBLE_KEY]);
  } catch (error) {
    console.error('Error clearing tokens', error);
  }
};

/**
 * Mark that user has completed ERP login at least once (so we can show biometric on next launch).
 * Call this only after successful ERP login.
 */
export const setBiometricEligible = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(BIOMETRIC_ELIGIBLE_KEY, 'true');
  } catch (error) {
    console.error('Error setting biometric eligible', error);
  }
};

/**
 * Whether we should show biometric (true only after user has logged in via ERP at least once).
 * Prevents showing biometric when tokens exist from a previous install (e.g. app update kept data).
 */
export const getBiometricEligible = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(BIOMETRIC_ELIGIBLE_KEY);
    return value === 'true';
  } catch (error) {
    console.error('Error getting biometric eligible', error);
    return false;
  }
};

/**
 * Check if token is expired
 */
export const isTokenExpired = (expiresAt: number): boolean => {
  return Date.now() >= expiresAt;
};

/**
 * Check if user session is valid
 */
export const isSessionValid = async (): Promise<boolean> => {
  try {
    const tokens = await getTokens();
    if (!tokens) {
      return false;
    }

    // Check if token is expired
    if (isTokenExpired(tokens.expiresAt)) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error checking session validity', error);
    return false;
  }
};

/**
 * Amount configuration type
 */
export type AmountConfig = 'lakhs' | 'crore';

/**
 * Save amount configuration preference
 */
export const saveAmountConfig = async (config: AmountConfig): Promise<void> => {
  try {
    await AsyncStorage.setItem(AMOUNT_CONFIG_KEY, config);
  } catch (error) {
    console.error('Error saving amount config', error);
  }
};

/**
 * Get stored amount configuration preference
 * Defaults to 'crore' if not set
 */
export const getAmountConfig = async (): Promise<AmountConfig> => {
  try {
    const config = await AsyncStorage.getItem(AMOUNT_CONFIG_KEY);
    return (config as AmountConfig) || 'crore';
  } catch (error) {
    console.error('Error getting amount config', error);
    return 'crore';
  }
};