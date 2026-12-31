/**
 * Global Infosoft — Cloudflare Workers (with Static Assets) Entrypoint.
 *
 * Routes /api and /api/* first (via wrangler.jsonc run_worker_first) directly to
 * the shared edge handlers in functions/ backed by Cloudflare D1 (env.DB) + Web Crypto
 * PBKDF2-SHA256 (zero nodejs_compat required). Returns JSON 404 for unknown /api/*
 * routes and delegates all non-API requests to the ASSETS binding (SPA fallback).
 */
import {
  onRequest as handleAdminIndexOther,
  onRequestGet as handleAdminIndexGet,
} from '../functions/api/admin/index.ts';
import {
  onRequest as handleAdminLoginOther,
  onRequestPost as handleAdminLoginPost,
} from '../functions/api/admin/auth/login.ts';
import { onRequest as handleApiCatchAll } from '../functions/api/[[path]].ts';
import { jsonError, type CfEnv } from '../functions/_lib/env.ts';

export interface AssetFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv extends CfEnv {
  ASSETS: AssetFetcher;
}

function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/');
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();

    if (isApiPath(pathname)) {
      if (pathname === '/api/admin') {
        return method === 'GET'
          ? handleAdminIndexGet({ request, env })
          : handleAdminIndexOther();
      }

      if (pathname === '/api/admin/auth/login') {
        return method === 'POST'
          ? handleAdminLoginPost({ request, env })
          : handleAdminLoginOther();
      }

      try {
        return await handleApiCatchAll({ request, env });
      } catch (err) {
        console.error('[CF Worker] Unhandled API error:', err instanceof Error ? err.message : err);
        return jsonError(500, 'Unable to complete the request right now.', 'INTERNAL_ERROR');
      }
    }

    if (env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      const contentType = assetResponse.headers.get('content-type') || '';
      if (contentType.toLowerCase().includes('text/html')) {
        const headers = new Headers(assetResponse.headers);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        return new Response(assetResponse.body, {
          status: assetResponse.status,
          statusText: assetResponse.statusText,
          headers,
        });
      }
      return assetResponse;
    }
    return new Response('Static assets binding (ASSETS) is not configured.', { status: 500 });
  },
};
