/**
 * Safely parses a date string and handles malformed dates
 * Supports DD-MM-YYYY format (e.g., '21-12-2025') and DD-MM-YYYY HH:mm:ss format (e.g., '05-01-2025 00:00:00')
 * Fixes incorrect years (e.g., 0026 -> 2026)
 * @param dateString - The date string to parse
 * @returns A valid Date object or null if parsing fails
 */
export const parseDate = (dateString: string | null | undefined): Date | null => {
  if (!dateString) return null;

  try {
    const dateStr = String(dateString).trim();

    // Handle DD-MM-YYYY HH:mm:ss format first (e.g., '05-01-2025 00:00:00')
    const ddMmYyyyHhMmSsMatch = dateStr.match(/^(\d{1,2})-(\d{1,2})-(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/);
    if (ddMmYyyyHhMmSsMatch) {
      const day = parseInt(ddMmYyyyHhMmSsMatch[1], 10);
      const month = parseInt(ddMmYyyyHhMmSsMatch[2], 10);
      const year = parseInt(ddMmYyyyHhMmSsMatch[3], 10);
      const hour = parseInt(ddMmYyyyHhMmSsMatch[4], 10);
      const minute = parseInt(ddMmYyyyHhMmSsMatch[5], 10);
      const second = parseInt(ddMmYyyyHhMmSsMatch[6], 10);

      // Validate ranges
      if (
        day >= 1 && day <= 31 &&
        month >= 1 && month <= 12 &&
        year >= 1000 && year <= 9999 &&
        hour >= 0 && hour <= 23 &&
        minute >= 0 && minute <= 59 &&
        second >= 0 && second <= 59
      ) {
        // Create date using Date constructor (month is 0-indexed)
        const parsedDate = new Date(year, month - 1, day, hour, minute, second);

        // Validate the parsed date matches the input
        if (
          !isNaN(parsedDate.getTime()) &&
          parsedDate.getDate() === day &&
          parsedDate.getMonth() === month - 1 &&
          parsedDate.getFullYear() === year &&
          parsedDate.getHours() === hour &&
          parsedDate.getMinutes() === minute &&
          parsedDate.getSeconds() === second
        ) {
          return parsedDate;
        }
      }
    }

    // Handle DD-MM-YYYY format (e.g., '21-12-2025')
    // This format must be handled before trying new Date() as it doesn't parse DD-MM-YYYY correctly
    const ddMmYyyyMatch = dateStr.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (ddMmYyyyMatch) {
      const day = parseInt(ddMmYyyyMatch[1], 10);
      const month = parseInt(ddMmYyyyMatch[2], 10);
      const year = parseInt(ddMmYyyyMatch[3], 10);

      // Validate day, month, and year ranges
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 1000 && year <= 9999) {
        // Create date using Date constructor (month is 0-indexed)
        const parsedDate = new Date(year, month - 1, day);

        // Validate the parsed date matches the input
        if (
          !isNaN(parsedDate.getTime()) &&
          parsedDate.getDate() === day &&
          parsedDate.getMonth() === month - 1 &&
          parsedDate.getFullYear() === year
        ) {
          return parsedDate;
        }
      }
    }

    // Handle ISO date strings with incorrect years (e.g., 0026-08-16T00:00:00.000Z)
    // Match the year part at the start of the string
    const yearMatch = dateStr.match(/^(\d{4})/);
    if (yearMatch) {
      const yearStr = yearMatch[1];
      const year = parseInt(yearStr, 10);

      // Fix years that are 0-99 (like 0026 -> 2026, 0025 -> 2025)
      // Years like 0026 should be interpreted as 2026
      if (year >= 0 && year < 100) {
        const fixedYear = 2000 + year;
        // Replace the 4-digit year with the fixed year
        const fixedDateStr = dateStr.replace(/^\d{4}/, String(fixedYear));
        const parsedDate = new Date(fixedDateStr);

        // Validate the parsed date
        if (!isNaN(parsedDate.getTime())) {
          return parsedDate;
        }
      }
    }

    // Try parsing the original date string first
    let parsedDate = new Date(dateStr);

    // Check if date is valid
    if (!isNaN(parsedDate.getTime())) {
      // Additional check: if year is still invalid (like 0026), try to fix it
      const year = parsedDate.getFullYear();
      if (year >= 0 && year < 100) {
        parsedDate.setFullYear(2000 + year);
      }

      return parsedDate;
    }

    // If parsing failed, try to fix the year and parse again
    if (yearMatch) {
      const year = parseInt(yearMatch[1], 10);
      if (year >= 0 && year < 100) {
        const fixedYear = 2000 + year;
        const fixedDateStr = dateStr.replace(/^\d{4}/, String(fixedYear));
        parsedDate = new Date(fixedDateStr);

        if (!isNaN(parsedDate.getTime())) {
          return parsedDate;
        }
      }
    }

    return null;
  } catch (error) {
    console.error('Error parsing date:', dateString, error);
    return null;
  }
};

// const normaliseDateString = (value: string): string => {
//     return value
//         .trim()
//         .replace(' ', 'T')   // space separator → T  ("2025-10-27 10:52:39.0" → "2025-10-27T10:52:39.0")
//         .replace(/\.\d+$/, ''); // strip fractional seconds (.0 / .00 / .000 → gone)
// }
const normaliseDateString = (value: string): string => {
  const trimmed = value.trim();

  // DD/MM/YYYY or DD/MM/YYYY HH:mm:ss or DD/MM/YYYY HH:mm:ss.ms
  const slashFmt = /^(\d{2})\/(\d{2})\/(\d{4})(?:[T ](\d{2}:\d{2}:\d{2}))?(?:\.\d+)?$/;
  const slashMatch = trimmed.match(slashFmt);
  if (slashMatch) {
    const [, dd, mm, yyyy, time] = slashMatch;
    return time ? `${yyyy}-${mm}-${dd}T${time}` : `${yyyy}-${mm}-${dd}`;
  }

  // DD-MM-YYYY or DD-MM-YYYY HH:mm:ss or DD-MM-YYYY HH:mm:ss.ms
  const dashFmt = /^(\d{2})-(\d{2})-(\d{4})(?:[T ](\d{2}:\d{2}:\d{2}))?(?:\.\d+)?$/;
  const dashMatch = trimmed.match(dashFmt);
  if (dashMatch) {
    const [, dd, mm, yyyy, time] = dashMatch;
    return time ? `${yyyy}-${mm}-${dd}T${time}` : `${yyyy}-${mm}-${dd}`;
  }

  // ISO / YYYY-MM-DD style — original logic
  return trimmed
    .replace(' ', 'T')       // "2025-10-27 10:52:39.0" → "2025-10-27T10:52:39.0"
    .replace(/\.\d+$/, '');  // strip fractional seconds
};

/**
 * formatRelativeTime
 * Converts a date+time string (e.g. from max(db.created_on)) into a
 * human-readable relative string like "2 days ago", "5 hours ago", "Just now".
 *
 * Example input:  "2025-10-27 10:52:39.0"
 * Example output: "4 months ago"
 */
export const formatRelativeTime = (value: string | null | undefined): string => {
  if (!value) return '—';

  const date = new Date(normaliseDateString(value));
  if (isNaN(date.getTime())) return value; // fallback: return raw if still unparseable

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return 'Just now'; // future date guard

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (seconds < 60) return 'Just now';
  if (minutes < 60) return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  if (days < 7) return days === 1 ? 'Yesterday' : `${days} days ago`;
  if (weeks < 5) return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  if (months < 12) return months === 1 ? '1 month ago' : `${months} months ago`;
  return years === 1 ? '1 year ago' : `${years} years ago`;
}

/**
 * Formats a date string to a readable format
 * @param dateString - The date string to format
 * @param options - Intl.DateTimeFormatOptions
 * @returns Formatted date string or 'N/A' if invalid
 */
export const formatDate = (
  dateString: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
): string => {
  const date = parseDate(dateString);
  if (!date) return 'N/A';

  try {
    return date.toLocaleDateString('en-IN', options);
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'N/A';
  }
};

/**
 * Checks if a date is overdue (before today)
 * @param dateString - The date string to check
 * @returns true if date is before today, false otherwise
 */
export const isOverdue = (dateString: string | null | undefined): boolean => {
  const date = parseDate(dateString);
  if (!date) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);

  return date < today;
};

/**
 * Extracts time from a datetime string and formats it as 12-hour with AM/PM.
 * Supports formats like "2026-01-06 11:12:34.0" or "2026-01-06 11:12:34".
 * @param dateTimeString - Datetime string (e.g. CREATED_ON from API)
 * @returns Time string like "11:12 AM" or "N/A" if invalid
 */
export const formatTime12h = (dateTimeString: string | null | undefined): string => {
  if (!dateTimeString) return 'N/A';
  const s = String(dateTimeString).trim();
  const match = s.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\.\d+)?/);
  if (!match) return 'N/A';
  const hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return 'N/A';
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  const minStr = String(minute).padStart(2, '0');
  return `${hour12}:${minStr} ${ampm}`;
};

/**
 * Extracts time from a datetime string and formats it as 24-hour (HH:mm).
 * Supports formats like "2026-01-06 18:12:34.0" or "2026-01-06 18:12:34".
 * @param dateTimeString - Datetime string
 * @returns Time string like "18:12" or "N/A" if invalid
 */
export const formatTime = (dateTimeString: string | null | undefined): string => {
  if (!dateTimeString) return 'N/A';
  const s = String(dateTimeString).trim();
  const match = s.match(/(\d{1,2}):(\d{1,2})/);
  if (!match) return 'N/A';
  const hour = String(match[1]).padStart(2, '0');
  const minute = String(match[2]).padStart(2, '0');
  return `${hour}:${minute}`;
};

export const formatExpenseDate = (dateString: string) => {
  const date = new Date(dateString);

  const day = date.getDate();
  const month = date.toLocaleString('en-US', { month: 'short' });

  return `${day} ${month}`;
};


export const formatApprovalDateTime = (date: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
};


export const formatDateslash = (input: string | null | undefined): string => {
  if (!input) return "N/A";
  try {
    const parts = input.split(" ");
    if (parts.length < 1) return "N/A";
    const datePart = parts[0];
    const dateParts = datePart.split("/");
    if (dateParts.length < 3) return input; // Return original string if format is unexpected

    const [day, month, year] = dateParts;

    const months = [
      "jan", "feb", "mar", "apr", "may", "jun",
      "jul", "aug", "sep", "oct", "nov", "dec"
    ];

    const monthIndex = parseInt(month, 10) - 1;
    if (monthIndex < 0 || monthIndex >= 12) return input;

    return `${day} ${months[monthIndex]} ${year}`;
  } catch (error) {
    console.error('Error formatting date slash:', input, error);
    return input || "N/A";
  }
};
