/**
 * Recursively strips MongoDB operator keys ($ and .) and trims string values
 * to protect against NoSQL injection and malformed payloads.
 */
export const sanitizeObject = (input) => {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') {
    return input.trim();
  }
  if (Array.isArray(input)) {
    return input.map(sanitizeObject);
  }
  if (typeof input === 'object') {
    const cleaned = {};
    for (const [key, value] of Object.entries(input)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      cleaned[key] = sanitizeObject(value);
    }
    return cleaned;
  }
  return input;
};

export const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || ''));

export const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
