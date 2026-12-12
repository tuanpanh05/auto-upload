import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  resolveSafeMediaAbsolutePath,
  toMediaUrl,
} from '../electron/main/services/image-service';

describe('Image Service Path Security', () => {
  const fakeUserData = path.resolve('C:/temp/gp-userdata');

  it('resolves valid relative media paths inside media/images', () => {
    const abs = resolveSafeMediaAbsolutePath(fakeUserData, 'content-1/img-1.png');
    expect(abs).toBe(path.resolve(fakeUserData, 'media', 'images', 'content-1', 'img-1.png'));
  });

  it('blocks path traversal attempts outside media/images', () => {
    expect(() => resolveSafeMediaAbsolutePath(fakeUserData, '../../secret.txt')).toThrow();
    expect(() => resolveSafeMediaAbsolutePath(fakeUserData, 'a/../../data/group-publisher.db')).toThrow();
    expect(() => resolveSafeMediaAbsolutePath(fakeUserData, '')).toThrow();
  });

  it('builds gp-media:// URL cleanly', () => {
    expect(toMediaUrl('abc/img 1.png')).toBe('gp-media://abc/img%201.png');
  });
});
