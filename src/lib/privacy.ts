const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g;
const SERIAL_OR_ID_REGEX = /\b(?=[A-Za-z0-9-]*\d)[A-Za-z0-9-]{6,}\b/g;
const CARD_LIKE_REGEX = /\b\d{4}[\s-]?\d{4,}\b/g;

/**
 * Redacts phone numbers, emails, ID numbers, and serial numbers from public descriptions
 * so sensitive ownership clues are never leaked publicly.
 */
export function redactSensitiveText(text: string): string {
  if (!text) return '';
  return text
    .replace(EMAIL_REGEX, '[protected email]')
    .replace(PHONE_REGEX, '[protected contact]')
    .replace(CARD_LIKE_REGEX, '[protected ID/number]')
    .replace(SERIAL_OR_ID_REGEX, (token) => {
      // Preserve common years (e.g. 2024-2026) or model numbers like "iPhone15" / "14-inch"
      if (/^(19|20)\d{2}$/.test(token)) return token;
      if (/^\d{1,2}-(inch|oz|gb|tb|mm)$/i.test(token)) return token;
      const digitCount = (token.match(/\d/g) || []).length;
      if (digitCount >= 4) {
        return '[protected ID/serial]';
      }
      return token;
    });
}

export const redactSensitiveDetails = redactSensitiveText;

/**
 * Masks full name to first name + last initial for privacy on public pages.
 */
export function maskDisplayName(fullName?: string | null): string {
  if (!fullName || !fullName.trim()) return 'Community Member';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported file format. Please upload a JPEG, PNG, WebP, or GIF image.',
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 5 MB size limit. Please choose a smaller file.',
    };
  }
  return { valid: true };
}
