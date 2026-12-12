import { describe, expect, it } from 'vitest';
import {
  isValidChromeExecutablePath,
  validateExternalHttpUrl,
} from '../electron/main/services/chrome-service';

describe('Chrome Service Security Validation', () => {
  it('accepts valid https and http URLs', () => {
    expect(validateExternalHttpUrl('https://www.facebook.com/groups/example')).toBe(
      'https://www.facebook.com/groups/example'
    );
    expect(validateExternalHttpUrl('http://example.com')).toBe('http://example.com/');
  });

  it('rejects non-http(s) protocols', () => {
    expect(() => validateExternalHttpUrl('javascript:alert(1)')).toThrow();
    expect(() => validateExternalHttpUrl('file:///C:/Windows/System32/cmd.exe')).toThrow();
    expect(() => validateExternalHttpUrl('data:text/html,<h1>x</h1>')).toThrow();
  });

  it('rejects non-chrome executable paths', () => {
    expect(isValidChromeExecutablePath('C:\\Windows\\System32\\cmd.exe')).toBe(false);
    expect(isValidChromeExecutablePath('C:\\non-existent\\chrome.exe')).toBe(false);
  });
});
