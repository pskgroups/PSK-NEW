/**
 * Read a field from an expo-sqlite row regardless of column alias casing.
 * Release Android builds often return lowercase keys even when SQL uses uppercase aliases.
 */
export function pickSqliteRowValue(
  row: Record<string, unknown> | null | undefined,
  ...keys: string[]
): string {
  if (!row || typeof row !== 'object') {
    return '';
  }

  for (const key of keys) {
    if (key in row) {
      const value = row[key];
      if (value !== null && value !== undefined && String(value) !== '') {
        return String(value);
      }
    }
  }

  const wanted = new Set(keys.map(k => k.toLowerCase()));
  for (const [key, value] of Object.entries(row)) {
    if (
      wanted.has(key.toLowerCase()) &&
      value !== null &&
      value !== undefined &&
      String(value) !== ''
    ) {
      return String(value);
    }
  }

  return '';
}
