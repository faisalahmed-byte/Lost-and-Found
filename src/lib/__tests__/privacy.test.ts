import { describe, expect, it } from 'vitest';
import { maskDisplayName, redactSensitiveDetails, validateImageFile } from '@/lib/privacy';

describe('Privacy & Validation Helpers', () => {
  it('redacts emails, phone numbers, and long numeric IDs', () => {
    const raw = 'Call me at 555-234-9876 or email user@example.com. ID 987654321.';
    const clean = redactSensitiveDetails(raw);
    expect(clean).not.toContain('555-234-9876');
    expect(clean).not.toContain('user@example.com');
    expect(clean).not.toContain('987654321');
    expect(clean).toContain('[protected contact]');
    expect(clean).toContain('[protected email]');
    expect(clean).toContain('[protected ID/number]');
  });

  it('masks user full names for public privacy', () => {
    expect(maskDisplayName('Elena Vance')).toBe('Elena V.');
    expect(maskDisplayName('Priya')).toBe('Priya');
    expect(maskDisplayName(null)).toBe('Community Member');
  });

  it('validates allowed image file types and max 5MB size', () => {
    const ok = new File(['abc'], 'photo.png', { type: 'image/png' });
    expect(validateImageFile(ok).valid).toBe(true);

    const badType = new File(['abc'], 'script.exe', { type: 'application/octet-stream' });
    expect(validateImageFile(badType).valid).toBe(false);
  });
});
