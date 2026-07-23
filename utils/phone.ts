/**
 * Formats a mobile number for display by removing country code prefixes
 * @param mobileNumber - The mobile number string (may include +91 or 91 prefix)
 * @returns Formatted number without +91/91 prefix, or empty string if invalid
 */
export const formatMobileNumber = (mobileNumber: string | undefined): string => {
  if (!mobileNumber) return '';
  // Remove +91 or 91 prefix if present
  return mobileNumber.replace(/^(\+91|91)/, '').trim();
};

/**
 * Gets a callable phone number for tel: links by removing country code prefixes
 * @param mobileNumber - The mobile number string (may include +91 or 91 prefix)
 * @returns Callable number without +91/91 prefix, or empty string if invalid
 */
export const getCallableNumber = (mobileNumber: string | undefined): string => {
  if (!mobileNumber) return '';
  // Remove +91 or 91 prefix if present for calling
  return mobileNumber.replace(/^(\+91|91)/, '').trim();
};

