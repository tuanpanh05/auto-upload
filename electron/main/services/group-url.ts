const ALLOWED_FACEBOOK_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'mbasic.facebook.com',
  'web.facebook.com',
]);

export interface NormalizedFacebookGroupUrl {
  originalUrl: string;
  normalizedUrl: string;
  slug: string;
}

export function normalizeFacebookGroupUrl(rawUrl: string): NormalizedFacebookGroupUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('URL Facebook Group không được để trống');
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('URL không đúng định dạng hợp lệ');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('URL phải sử dụng giao thức http:// hoặc https://');
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_FACEBOOK_HOSTS.has(host)) {
    throw new Error('URL phải thuộc tên miền facebook.com');
  }

  const segments = parsed.pathname
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (segments.length < 2 || segments[0].toLowerCase() !== 'groups') {
    throw new Error('URL phải có dạng https://www.facebook.com/groups/<ten-hoac-id-nhom>');
  }

  const slug = segments[1];
  if (!slug || slug.length > 150) {
    throw new Error('Mã hoặc đường dẫn Facebook Group không hợp lệ');
  }

  const normalizedUrl = `https://www.facebook.com/groups/${slug.toLowerCase()}`;

  return {
    originalUrl: `https://www.facebook.com/groups/${slug}`,
    normalizedUrl,
    slug,
  };
}
