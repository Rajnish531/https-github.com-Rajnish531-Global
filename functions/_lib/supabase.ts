/**
 * Lightweight HTTPS Supabase PostgREST client for Cloudflare Pages Functions.
 * Uses server-side SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY secrets exclusively.
 */
import type { CfEnv } from './env.ts';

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

function getSupabaseConfig(env: CfEnv): { url: string; key: string } {
  const url = (env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) {
    throw new DatabaseConfigError(
      'Database credentials are not configured in Cloudflare Pages. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Cloudflare Pages > Settings > Environment variables (as Secrets), then redeploy.',
      'DATABASE_NOT_CONFIGURED',
      503
    );
  }
  return { url, key };
}

export function isSupabaseConfigured(env: CfEnv): boolean {
  return Boolean((env.SUPABASE_URL || '').trim() && (env.SUPABASE_SERVICE_ROLE_KEY || '').trim());
}

async function sbFetch(
  env: CfEnv,
  pathWithQuery: string,
  init: {
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    prefer?: string;
  }
): Promise<Response> {
  const { url, key } = getSupabaseConfig(env);
  const headers = new Headers({
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
  });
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
        'Database schema needs the latest migration. Run supabase/cloudflare_pages_migration.sql in Supabase Dashboard > SQL Editor.',
        'SCHEMA_MIGRATION_REQUIRED',
        503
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

export async function sbSelect<T>(env: CfEnv, table: string, query = 'select=*'): Promise<T[]> {
  const res = await sbFetch(env, `${table}?${query}`, { method: 'GET' });
  const data = (await res.json()) as T[];
  return Array.isArray(data) ? data : [];
}

export async function sbInsert<T>(env: CfEnv, table: string, row: Record<string, unknown>): Promise<T> {
  const res = await sbFetch(env, table, {
    method: 'POST',
    body: row,
    prefer: 'return=representation',
  });
  const rows = (await res.json()) as T[];
  return rows[0];
}

export async function sbUpsert<T>(
  env: CfEnv,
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
  env: CfEnv,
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

export async function sbDelete(env: CfEnv, table: string, filterQuery: string): Promise<void> {
  await sbFetch(env, `${table}?${filterQuery}`, { method: 'DELETE' });
}
