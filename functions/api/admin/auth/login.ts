/**
 * Exact Cloudflare Pages Function route for:
 *   POST /api/admin/auth/login
 *
 * Authenticates authorized administrator accounts directly against Supabase
 * (public.admin_users + public.admin_sessions) using Web Crypto PBKDF2-SHA256
 * with 5-attempt / 10-minute temporary throttling and HttpOnly session cookies.
 * Zero separate Express or Node.js server required.
 */
import { performDirectLogin } from '../../../_lib/auth.ts';
import { jsonError, readJsonBody, type CfContext } from '../../../_lib/env.ts';
import { DatabaseConfigError, SupabaseRequestError } from '../../../_lib/supabase.ts';

export async function onRequestPost(context: CfContext): Promise<Response> {
  const parsed = await readJsonBody<Record<string, unknown>>(context.request);
  if (!parsed.ok) return parsed.response;

  try {
    return await performDirectLogin(context.env, context.request, parsed.data);
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return jsonError(err.status, err.message, err.code);
    }
    if (err instanceof SupabaseRequestError) {
      console.error('[CF Login] Supabase error:', err.status, err.code || '', err.message);
      return jsonError(500, 'Authentication service encountered a database error.', 'DB_ERROR');
    }
    console.error('[CF Login] Unexpected error:', err instanceof Error ? err.message : err);
    return jsonError(500, 'Unable to process login right now.', 'INTERNAL_ERROR');
  }
}

export async function onRequest(): Promise<Response> {
  return new Response(
    JSON.stringify({ ok: false, error: 'Method not allowed. Use POST /api/admin/auth/login.' }),
    {
      status: 405,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Allow': 'POST',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    }
  );
}
