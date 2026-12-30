/**
 * Exact Cloudflare Pages Function route for:
 *   GET /api/admin
 *
 * Returns a safe JSON API status response (no secrets, no sensitive data).
 */
import { jsonResponse, type CfContext } from '../../_lib/env.ts';
import { checkSupabaseConnection } from '../../_lib/supabase.ts';

export async function onRequestGet(context: CfContext): Promise<Response> {
  const dbHealth = await checkSupabaseConnection(context.env);
  return jsonResponse({
    ok: true,
    service: 'global-infosoft-admin-api',
    runtime: 'cloudflare-edge',
    databaseConfigured: dbHealth.connected,
    databaseStatus: dbHealth.connected ? 'connected' : 'error',
    keyMode: dbHealth.keyMode,
    ...(dbHealth.connected
      ? {}
      : {
          databaseErrorCode: dbHealth.code,
          databaseError: dbHealth.message,
        }),
    endpoints: {
      health: 'GET /api/health',
      authStatus: 'GET /api/admin/auth/status',
      login: 'POST /api/admin/auth/login',
    },
  });
}

export async function onRequest(): Promise<Response> {
  return new Response(
    JSON.stringify({ ok: false, error: 'Method not allowed. Use GET /api/admin.' }),
    {
      status: 405,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Allow': 'GET',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    }
  );
}
