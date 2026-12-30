/**
 * Lightweight HTTPS Supabase PostgREST client for Cloudflare Workers & Pages Functions.
 * Standardized on current Supabase secret keys (SUPABASE_SECRET_KEY, format: sb_secret_...).
 * Optional fallback to legacy SUPABASE_SERVICE_ROLE_KEY JWTs ONLY when role=service_role
 * (accidentally configured role=anon JWTs and sb_publishable_ keys are strictly rejected).
 */
export interface SupabaseLegacyEnv {
  SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

export class DatabaseConfigError extends Error {
  code: string;
  status: number;
  constructor(message: string, code = 'DATABASE_NOT_CONFIGURED', status = 503) {
    super(message);
    this.name = 'DatabaseConfigError';
    this.code = code;
    this.status = status;
  }
}

export class SupabaseRequestError extends Error {
  status: number;
  details: string;
  code?: string;
  constructor(message: string, status: number, details: string, code?: string) {
    super(message);
    this.name = 'SupabaseRequestError';
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

export type SupabaseKeyMode = 'secret_key' | 'legacy_service_role' | 'none';

const JWT_PATTERN = /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  return (rawUrl || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '')
    .replace(/\/+$/, '');
}

export function isValidSupabaseBaseUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') return true;
    // Allow loopback HTTP strictly for automated local unit testing
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isJwtApiKey(key: string): boolean {
  const clean = key.trim();
  return !clean.startsWith('sb_secret_') && JWT_PATTERN.test(clean);
}

/**
 * Safely inspects ONLY the non-secret `role` claim of a JWT without logging the key.
 * Returns null for non-JWT keys (e.g. sb_secret_...).
 */
export function decodeJwtRoleClaim(key: string): string | null {
  const clean = key.trim();
  if (!JWT_PATTERN.test(clean)) return null;
  try {
    const payloadB64 = clean.split('.')[1];
    const normalized = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof decoded.role === 'string' ? decoded.role.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export function isPrivilegedSupabaseKey(key: string): boolean {
  const clean = key.trim();
  if (!clean) return false;
  if (clean.startsWith('sb_publishable_')) return false;
  if (clean.startsWith('sb_secret_')) return true;
  if (JWT_PATTERN.test(clean)) {
    return decodeJwtRoleClaim(clean) === 'service_role';
  }
  return true;
}

function resolveKeySelection(env: SupabaseLegacyEnv): {
  key: string;
  mode: SupabaseKeyMode;
  rejectedReason?: string;
} {
  const secretKey = (env.SUPABASE_SECRET_KEY || '').trim();
  if (secretKey) {
    if (!isPrivilegedSupabaseKey(secretKey)) {
      return {
        key: '',
        mode: 'none',
        rejectedReason:
          'SUPABASE_SECRET_KEY contains a publishable/anon key instead of a privileged sb_secret_... key.',
      };
    }
    return { key: secretKey, mode: 'secret_key' };
  }

  const legacyKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (legacyKey) {
    if (!isPrivilegedSupabaseKey(legacyKey)) {
      return {
        key: '',
        mode: 'none',
        rejectedReason:
          'SUPABASE_SERVICE_ROLE_KEY contains an anon/publishable key instead of a service_role key. Configure SUPABASE_SECRET_KEY (sb_secret_...) as a Worker Runtime Secret.',
      };
    }
    return { key: legacyKey, mode: 'legacy_service_role' };
  }

  return { key: '', mode: 'none' };
}

export function getSupabaseKeyMode(env: SupabaseLegacyEnv): SupabaseKeyMode {
  return resolveKeySelection(env).mode;
}

function getSupabaseConfig(env: SupabaseLegacyEnv): { url: string; key: string; useBearerAuth: boolean } {
  const url = normalizeSupabaseUrl(env.SUPABASE_URL);
  const { key, rejectedReason } = resolveKeySelection(env);

  if (rejectedReason) {
    throw new DatabaseConfigError(rejectedReason, 'INVALID_PRIVILEGED_KEY', 503);
  }

  if (!url || !key) {
    throw new DatabaseConfigError(
      'Database credentials are not configured in Cloudflare. Set SUPABASE_URL and SUPABASE_SECRET_KEY (sb_secret_...) as Secrets in Workers & Pages > Settings > Variables and Secrets, then redeploy.',
      'DATABASE_NOT_CONFIGURED',
      503
    );
  }

  if (!isValidSupabaseBaseUrl(url)) {
    throw new DatabaseConfigError(
      'SUPABASE_URL must be a valid HTTPS Supabase project URL (without /rest/v1/).',
      'INVALID_DATABASE_URL',
      503
    );
  }

  // Opaque sb_secret_... keys authenticate via the apikey header only.
  // Legacy service_role JWTs (eyJ...) also require Authorization: Bearer.
  return {
    url,
    key,
    useBearerAuth: isJwtApiKey(key),
  };
}

export function isSupabaseConfigured(env: SupabaseLegacyEnv): boolean {
  const url = normalizeSupabaseUrl(env.SUPABASE_URL);
  const { key } = resolveKeySelection(env);
  return Boolean(isValidSupabaseBaseUrl(url) && key);
}

async function sbFetch(
  env: SupabaseLegacyEnv,
  pathWithQuery: string,
  init: {
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    prefer?: string;
    signal?: AbortSignal;
  }
): Promise<Response> {
  const { url, key, useBearerAuth } = getSupabaseConfig(env);
  const headers = new Headers({
    apikey: key,
    Accept: 'application/json',
  });
  if (useBearerAuth) {
    headers.set('Authorization', `Bearer ${key}`);
  }
  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (init.prefer) {
    headers.set('Prefer', init.prefer);
  }

  const res = await fetch(`${url}/rest/v1/${pathWithQuery}`, {
    method: init.method,
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
  });

  if (!res.ok) {
    const raw = await res.text().catch(() => '');
    let parsed: { message?: string; code?: string; hint?: string } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      // keep raw
    }
    if (parsed.code === '42P01' || parsed.code === 'PGRST205' || parsed.code === '42703') {
      throw new DatabaseConfigError(
        'Database schema needs the latest setup migration. Run supabase/production_setup.sql in Supabase Dashboard > SQL Editor.',
        'SCHEMA_MIGRATION_REQUIRED',
        503
      );
    }
    if (res.status === 401 || res.status === 403) {
      throw new SupabaseRequestError(
        'Supabase rejected the server API key. Verify SUPABASE_URL and SUPABASE_SECRET_KEY (sb_secret_...) in Cloudflare Worker Runtime Secrets.',
        res.status,
        raw.slice(0, 200),
        parsed.code || 'SUPABASE_AUTH_FAILED'
      );
    }
    throw new SupabaseRequestError(
      parsed.message || `Database request failed (${res.status})`,
      res.status,
      raw.slice(0, 400),
      parsed.code
    );
  }
  return res;
}

export async function sbSelect<T>(env: SupabaseLegacyEnv, table: string, query = 'select=*'): Promise<T[]> {
  const res = await sbFetch(env, `${table}?${query}`, { method: 'GET' });
  const data = (await res.json()) as T[];
  return Array.isArray(data) ? data : [];
}

export async function sbInsert<T>(env: SupabaseLegacyEnv, table: string, row: Record<string, unknown>): Promise<T> {
  const res = await sbFetch(env, table, {
    method: 'POST',
    body: row,
    prefer: 'return=representation',
  });
  const rows = (await res.json()) as T[];
  return rows[0];
}

export async function sbUpsert<T>(
  env: SupabaseLegacyEnv,
  table: string,
  row: Record<string, unknown>,
  onConflict?: string
): Promise<T> {
  const query = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
  const res = await sbFetch(env, `${table}${query}`, {
    method: 'POST',
    body: row,
    prefer: 'resolution=merge-duplicates,return=representation',
  });
  const rows = (await res.json()) as T[];
  return rows[0];
}

export async function sbUpdate<T>(
  env: SupabaseLegacyEnv,
  table: string,
  filterQuery: string,
  patch: Record<string, unknown>
): Promise<T[]> {
  const res = await sbFetch(env, `${table}?${filterQuery}`, {
    method: 'PATCH',
    body: patch,
    prefer: 'return=representation',
  });
  const rows = (await res.json()) as T[];
  return Array.isArray(rows) ? rows : [];
}

export async function sbDelete(env: SupabaseLegacyEnv, table: string, filterQuery: string): Promise<void> {
  await sbFetch(env, `${table}?${filterQuery}`, { method: 'DELETE' });
}

export interface SupabaseHealthStatus {
  connected: boolean;
  keyMode: SupabaseKeyMode;
  code?: string;
  message?: string;
}

/**
 * Performs a real, lightweight, read-only PostgREST query to verify Supabase
 * connectivity, privileged API key acceptance, and schema presence.
 * Never returns secret values, URLs, or personal data.
 */
export async function checkSupabaseConnection(env: SupabaseLegacyEnv): Promise<SupabaseHealthStatus> {
  const keyMode = getSupabaseKeyMode(env);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    await sbFetch(env, 'admin_users?select=id&limit=1', {
      method: 'GET',
      signal: controller.signal,
    });
    return { connected: true, keyMode };
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return {
        connected: false,
        keyMode,
        code: err.code,
        message: err.message,
      };
    }
    if (err instanceof SupabaseRequestError) {
      return {
        connected: false,
        keyMode,
        code: err.code || 'SUPABASE_REQUEST_FAILED',
        message: err.message,
      };
    }
    return {
      connected: false,
      keyMode,
      code: 'DATABASE_UNREACHABLE',
      message: 'Unable to reach Supabase Data API.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
