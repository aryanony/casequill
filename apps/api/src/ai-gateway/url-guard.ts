/**
 * Outbound URL Validator for Custom OpenAI-Compatible Endpoints.
 *
 * Ensures user/admin-configured custom endpoints are strictly public HTTPS URLs
 * and never point to loopback, link-local, cloud metadata, or private networks.
 */

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  reason?: string;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
]);

function isPrivateIpv4(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function isPrivateIpv6(host: string): boolean {
  const lower = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (!lower.includes(':')) return false;
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
  if (lower.startsWith('fe80:')) return true;
  if (lower.startsWith('::ffff:127.') || lower.startsWith('::ffff:10.') || lower.startsWith('::ffff:169.254.') || lower.startsWith('::ffff:192.168.')) {
    return true;
  }
  return false;
}

export function validateExternalProviderBaseUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Base URL is required.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Base URL must be a valid absolute URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only HTTPS provider endpoints are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded URL credentials are not permitted.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) {
    return { valid: false, reason: 'Local, internal, or metadata hosts are not allowed.' };
  }
  if (isPrivateIpv4(host) || isPrivateIpv6(host)) {
    return { valid: false, reason: 'Private or link-local IP addresses are not allowed.' };
  }
  const normalized = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  return { valid: true, normalizedUrl: normalized };
}
