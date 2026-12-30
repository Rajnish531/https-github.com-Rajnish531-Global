/**
 * Exact Cloudflare Worker / Pages Function route for:
 *   GET /api/admin
 *
 * Returns a safe JSON API status response backed by a real read-only D1 check.
 */
import { checkD1Connection } from '../../_lib/d1.ts';
import { jsonResponse, type CfContext } from '../../_lib/env.ts';

export async function onRequestGet(context: CfContext): Promise<Response> {
  const dbHealth = await checkD1Connection(context.env);
  return jsonResponse({
    ok: true,
    service: 'global-infosoft-admin-api',
    runtime: 'cloudflare-edge',
    databaseProvider: 'cloudflare-d1',
    databaseConfigured: dbHealth.connected,
    databaseStatus: dbHealth.connected ? 'connected' : 'error',
    tablesVerified: dbHealth.tablesVerified,
    requiredTables: dbHealth.requiredTables,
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
