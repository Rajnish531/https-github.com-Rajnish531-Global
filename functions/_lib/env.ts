/**
 * Shared Cloudflare Pages Functions environment, HTTP, and cookie helpers.
 */

import type { D1Database } from './d1.ts';

export interface CfEnv {
  DB?: D1Database;
  ADMIN_SECURITY_MASTER_KEY?: string;
  TRUSTED_PROXY_IPS?: string;
  GEOIP_API_KEY?: string;
  GEMINI_API_KEY?: string;
  CASHFREE_APP_ID?: string;
  CASHFREE_SECRET_KEY?: string;
  PAYU_MERCHANT_KEY?: string;
  PAYU_MERCHANT_SALT?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  ADMIN_DEFAULT_TIMEZONE?: string;
}

export function isMasterKeyConfigured(env: CfEnv): boolean {
  return (env.ADMIN_SECURITY_MASTER_KEY || '').trim().length >= 16;
}

export function isGeoIpConfigured(env: CfEnv): boolean {
  return Boolean((env.GEOIP_API_KEY || '').trim());
}

export function getTrustedProxyMode(env: CfEnv): string {
  const val = (env.TRUSTED_PROXY_IPS || '').trim();
  if (!val || val.toLowerCase() === 'cloudflare') return 'cloudflare';
  return `trusted-proxy (${val.slice(0, 32)})`;
}

export function getDefaultTimezone(env: CfEnv): string {
  return (env.ADMIN_DEFAULT_TIMEZONE || '').trim() || 'Asia/Kolkata';
}

export interface CfContext {
  request: Request;
  env: CfEnv;
}

export const SESSION_COOKIE_NAME = 'gi_admin_session';
export const SESSION_TTL_HOURS = 168; // 7 days
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const THROTTLE_MINUTES = 10;

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string | string[]>
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Pragma': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, v);
      }
    }
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export function jsonError(
  status: number,
  error: string,
  code?: string,
  extra?: Record<string, unknown>
): Response {
  return jsonResponse({ ok: false, error, ...(code ? { code } : {}), ...(extra || {}) }, status);
}

export async function readJsonBody<T = Record<string, unknown>>(
  request: Request
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  try {
    const raw = await request.text();
    if (!raw.trim()) return { ok: true, data: {} as T };
    const parsed = JSON.parse(raw) as T;
    if (parsed === null || typeof parsed !== 'object') {
      return { ok: false, response: jsonError(400, 'Invalid JSON request body.', 'INVALID_JSON') };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, response: jsonError(400, 'Invalid JSON request body.', 'INVALID_JSON') };
  }
}

export function parseCookies(headerValue: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headerValue) return out;
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim().toLowerCase() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return true;
  }
}

export function buildSessionCookie(request: Request, token: string, expiresAtIso: string): string {
  const maxAge = Math.max(60, Math.floor((Date.parse(expiresAtIso) - Date.now()) / 1000));
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttpsRequest(request)) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookie(request: Request): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttpsRequest(request)) parts.push('Secure');
  return parts.join('; ');
}

export function extractSessionToken(request: Request): string | null {
  const auth = request.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return t;
  }
  const cookies = parseCookies(request.headers.get('cookie'));
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function getClientIp(request: Request, env?: CfEnv): string {
  // On Cloudflare Workers, CF-Connecting-IP is set reliably by Cloudflare's edge.
  // TRUSTED_PROXY_IPS is optional and defaults to empty (use CF-Connecting-IP).
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim()) return cfIp.trim().slice(0, 45);
  const proxyCfg = (env?.TRUSTED_PROXY_IPS || '').trim();
  if (proxyCfg && proxyCfg !== 'false' && proxyCfg !== '0') {
    const xff = request.headers.get('x-forwarded-for');
    if (xff && xff.trim()) return xff.split(',')[0].trim().slice(0, 45);
  }
  return '127.0.0.1';
}

export function cleanStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function normalizeUsername(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase().slice(0, 40);
}

export function isValidUsername(u: string): boolean {
  return /^[a-z0-9][a-z0-9._-]{2,39}$/.test(u);
}

export function sanitizeRichHtml(input: string): string {
  let html = String(input || '');
  html = html.replace(
    /<(script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|base)[\s\S]*?<\/\1>/gi,
    ''
  );
  html = html.replace(
    /<(script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|base)[^>]*\/?>/gi,
    ''
  );
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript|data:text\/html)[^'"]*\2/gi, '$1="#"');
  return html.slice(0, 120_000);
}

export function slugifyText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}
