import { describe, expect, it } from 'vitest';
import { normalizeFacebookGroupUrl } from '../electron/main/services/group-url';

describe('Facebook Group URL Normalization', () => {
  it('normalizes mobile, trailing slash, and query parameters', () => {
    const res = normalizeFacebookGroupUrl(
      'https://m.facebook.com/groups/MarketingVN/?ref=share&mibextid=abc'
    );
    expect(res.normalizedUrl).toBe('https://www.facebook.com/groups/marketingvn');
    expect(res.originalUrl).toBe('https://www.facebook.com/groups/MarketingVN');
  });

  it('accepts URLs without protocol by prepending https', () => {
    const res = normalizeFacebookGroupUrl('facebook.com/groups/1234567890');
    expect(res.normalizedUrl).toBe('https://www.facebook.com/groups/1234567890');
  });

  it('rejects non-facebook domains and non-group facebook paths', () => {
    expect(() => normalizeFacebookGroupUrl('https://google.com/groups/abc')).toThrow();
    expect(() => normalizeFacebookGroupUrl('https://www.facebook.com/profile.php?id=1')).toThrow();
    expect(() => normalizeFacebookGroupUrl('javascript:alert(1)')).toThrow();
  });
});
