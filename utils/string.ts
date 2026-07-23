/**
 * Capitalizes the first letter of a string and makes the rest lowercase
 * @param str - The string to transform
 * @returns String with first letter capitalized and rest lowercase
 * @example
 * initcap('hello world') // Returns 'Hello world'
 * initcap('HELLO WORLD') // Returns 'Hello world'
 * initcap('hELLO') // Returns 'Hello'
 */
export const initcap = (str: string | null | undefined): string => {
  if (!str || str.length === 0) return '';
  
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

