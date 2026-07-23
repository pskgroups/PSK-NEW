import { AmountConfig } from './storage';

// Global config cache - will be set by context
let globalAmountConfig: AmountConfig | null = null;

/**
 * Set the global amount config (called by context provider)
 */
export const setGlobalAmountConfig = (config: AmountConfig) => {
  globalAmountConfig = config;
};

/**
 * Get the current global amount config
 */
export const getGlobalAmountConfig = (): AmountConfig => {
  return globalAmountConfig || 'crore';
};

/**
 * Converts amount to Indian currency format (Lakhs or Crore)
 * @param amount - The amount in rupees
 * @param decimals - Number of decimal places (default: 1)
 * @param config - Amount configuration: 'lakhs' or 'crore' (uses global config if not provided)
 * @returns Formatted string in Lakhs or Crore (e.g., "1.2L", "0.5Cr")
 */
export const formatIndianCurrency = (
  amount: number,
  decimals: number = 1,
  config?: AmountConfig
): string => {
  const activeConfig = config || getGlobalAmountConfig();
  if (amount === 0) return '₹0';

  const absAmount = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (activeConfig === 'crore') {
    // Convert to Crore (1 Crore = 10,000,000)
    return `${sign}₹${(absAmount / 10000000).toFixed(decimals)} Cr`;
  } else {
    // Convert to Lakhs (1 Lakh = 100,000)
    return `${sign}₹${(absAmount / 100000).toFixed(decimals)} L`;
  }
};

/**
 * Converts amount to Indian currency format without currency symbol
 * @param amount - The amount in rupees
 * @param decimals - Number of decimal places (default: 2)
 * @param config - Amount configuration: 'lakhs' or 'crore' (uses global config if not provided)
 * @returns Formatted string in Lakhs or Crore (e.g., "1.2L", "0.5Cr")
 */
export const formatIndianAmount = (
  amount: number | string,
  decimals: number = 2,
  config?: AmountConfig
): string => {
  // Convert to number and validate
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  // Check for invalid numbers
  if (isNaN(numAmount) || !isFinite(numAmount)) {
    return '0';
  }
  
  if (numAmount === 0) return '0';

  const activeConfig = config || getGlobalAmountConfig();
  const absAmount = Math.abs(numAmount);
  const sign = numAmount < 0 ? '-' : '';

  if (activeConfig === 'crore') {
    // Convert to Crore (1 Crore = 10,000,000)
    const croreValue = absAmount / 10000000;
    // Check if result is finite before formatting
    if (!isFinite(croreValue)) {
      return '0';
    }
    return `${sign}${croreValue.toFixed(decimals)} Cr`;
  } else {
    // Convert to Lakhs (1 Lakh = 100,000)
    const lakhValue = absAmount / 100000;
    // Check if result is finite before formatting
    if (!isFinite(lakhValue)) {
      return '0';
    }
    return `${sign}${lakhValue.toFixed(decimals)} L`;
  }
};

export const refundAmount = (
  amount: number | string,
  decimals: number = 2,
): string => {
  const numAmount =
    typeof amount === 'string' ? parseFloat(amount) : amount;

  if (!isFinite(numAmount) || isNaN(numAmount)) {
    return '0';
  }

  if (numAmount === 0) return '0';

  const abs = Math.abs(numAmount);
  const sign = numAmount < 0 ? '-' : '';

  // Crore
  if (abs >= 10000000) {
    return `${sign}${(abs / 10000000).toFixed(decimals)}Cr`;
  }

  // Lakh
  if (abs >= 100000) {
    return `${sign}${(abs / 100000).toFixed(decimals)}L`;
  }

  // Thousand
  if (abs >= 1000) {
    return `${sign}${(abs / 1000).toFixed(decimals)}K`;
  }

  // Less than 1000
  return `${sign}${abs.toFixed(decimals)}`;
};

/**
 * Formats currency with Indian numbering system and adds rupee symbol
 * @param amount - The amount in rupees
 * @param showDecimals - Whether to show decimals (default: true)
 * @param config - Amount configuration: 'lakhs' or 'crore' (uses global config if not provided)
 * @returns Formatted string with rupee symbol
 */
export const formatCurrency = (
  amount: number,
  showDecimals: boolean = true,
  config?: AmountConfig
): string => {
  const decimals = showDecimals ? 1 : 0;
  return formatIndianCurrency(amount, decimals, config);
};


export const croreStringToFullInteger = (croreValue: string): string => {
  const cleaned = (croreValue ?? '')
    .toString()
    .trim()
    .replace(/,/g, '')
    .replace(/(₹|rupees?|cr|crore)/gi, '')
    .replace(/\s+/g, '');

  // Keep digits + a single dot.
  const match = cleaned.match(/^\d*\.?\d*$/);
  if (!match) return '0';

  const normalized = match[0] || '';
  if (normalized === '') return '0';

  const [wholePart, fracPart = ''] = normalized.split('.');
  const whole = BigInt(wholePart || '0');

  // 1 Cr = 10,000,000 (1e7). So we only care about up to 7 digits after the decimal.
  const fracDigitsOnly = fracPart.replace(/\D/g, '');
  const fracTruncated = fracDigitsOnly.length > 7 ? fracDigitsOnly.slice(0, 7) : fracDigitsOnly;
  const fracInt = BigInt(fracTruncated || '0');
  const scaleExp = 7 - fracTruncated.length; // >= 0

  const totalRupees =
    whole * 10000000n + fracInt * (10n ** BigInt(scaleExp));

  return totalRupees.toString();
};

