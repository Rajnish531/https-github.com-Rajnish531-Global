import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DatabaseConfigError,
  SupabaseRequestError,
  getSupabaseKeyMode,
  isJwtApiKey,
  isSupabaseConfigured,
  normalizeSupabaseUrl,
  sbSelect,
} from './supabase.ts';
import { hashPasswordPbkdf2, verifyPasswordHash } from './crypto.ts';

test('normalizeSupabaseUrl strips trailing slashes and accidental /rest/v1 suffix', () => {
  assert.equal(
    normalizeSupabaseUrl('https://example.supabase.co/'),
    'https://example.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://example.supabase.co/rest/v1/'),
    'https://example.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('  https://example.supabase.co/REST/V1  '),
    'https://example.supabase.co'
  );
});

test('isJwtApiKey distinguishes sb_secret_ keys from legacy JWT keys', () => {
  assert.equal(isJwtApiKey('sb_secret_abc123_example'), false);
  assert.equal(isJwtApiKey('eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig123'), true);
});

const SERVICE_ROLE_JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig123';
const ANON_JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.sig123';

test('getSupabaseKeyMode prefers SUPABASE_SECRET_KEY over legacy SUPABASE_SERVICE_ROLE_KEY', () => {
  assert.equal(getSupabaseKeyMode({}), 'none');
  assert.equal(
    getSupabaseKeyMode({ SUPABASE_SERVICE_ROLE_KEY: SERVICE_ROLE_JWT }),
    'legacy_service_role'
  );
  assert.equal(
    getSupabaseKeyMode({ SUPABASE_SERVICE_ROLE_KEY: ANON_JWT }),
    'none'
  );
  assert.equal(
    getSupabaseKeyMode({
      SUPABASE_SECRET_KEY: 'sb_secret_new',
      SUPABASE_SERVICE_ROLE_KEY: ANON_JWT,
    }),
    'secret_key'
  );
});

test('isSupabaseConfigured validates HTTPS URL and rejects plain HTTP non-local URLs', () => {
  assert.equal(
    isSupabaseConfigured({
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_test',
    }),
    true
  );
  assert.equal(
    isSupabaseConfigured({
      SUPABASE_URL: 'http://example.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_test',
    }),
    false
  );
  assert.equal(
    isSupabaseConfigured({
      SUPABASE_URL: 'https://example.supabase.co',
    }),
    false
  );
});

test('sbSelect sends apikey only (no Authorization Bearer) for sb_secret_ keys', async () => {
  const originalFetch = globalThis.fetch;
  const captured = { url: '', headers: new Headers() };

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    captured.url = String(input);
    captured.headers = new Headers(init?.headers);
    return new Response(JSON.stringify([{ id: 'USR-1' }]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const rows = await sbSelect<{ id: string }>(
      {
        SUPABASE_URL: 'https://prod-ref.supabase.co/rest/v1/',
        SUPABASE_SECRET_KEY: 'sb_secret_dummy_test_value',
      },
      'admin_users',
      'select=id&limit=1'
    );
    assert.deepEqual(rows, [{ id: 'USR-1' }]);
    assert.equal(captured.url, 'https://prod-ref.supabase.co/rest/v1/admin_users?select=id&limit=1');
    assert.equal(captured.headers.get('apikey'), 'sb_secret_dummy_test_value');
    assert.equal(captured.headers.get('authorization'), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sbSelect sends both apikey and Authorization Bearer for legacy JWT service_role keys', async () => {
  const originalFetch = globalThis.fetch;
  const captured = { headers: new Headers() };
  const fakeJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.fakesig';

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    captured.headers = new Headers(init?.headers);
    return new Response(JSON.stringify([]), { status: 200 });
  }) as typeof fetch;

  try {
    await sbSelect(
      {
        SUPABASE_URL: 'https://prod-ref.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: fakeJwt,
      },
      'admin_users',
      'select=id&limit=1'
    );
    assert.equal(captured.headers.get('apikey'), fakeJwt);
    assert.equal(captured.headers.get('authorization'), `Bearer ${fakeJwt}`);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sbSelect throws SCHEMA_MIGRATION_REQUIRED on missing table errors', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ code: 'PGRST205', message: 'table not found' }), {
      status: 404,
    })) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        sbSelect(
          { SUPABASE_URL: 'https://prod-ref.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_test' },
          'admin_users'
        ),
      (err: unknown) => {
        assert.ok(err instanceof DatabaseConfigError);
        assert.equal(err.code, 'SCHEMA_MIGRATION_REQUIRED');
        assert.equal(err.status, 503);
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sbSelect surfaces clear auth error on 401 without echoing secret key', async () => {
  const originalFetch = globalThis.fetch;
  const secret = 'sb_secret_SUPER_SENSITIVE_MARKER';
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ message: 'Invalid API key' }), { status: 401 })) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        sbSelect(
          { SUPABASE_URL: 'https://prod-ref.supabase.co', SUPABASE_SECRET_KEY: secret },
          'admin_users'
        ),
      (err: unknown) => {
        assert.ok(err instanceof SupabaseRequestError);
        assert.equal(err.status, 401);
        assert.equal(err.message.includes(secret), false);
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('PBKDF2-SHA256 hash and verify roundtrip succeeds and rejects wrong password', async () => {
  const { hash, salt, algo } = await hashPasswordPbkdf2('CorrectHorseBattery99!');
  assert.equal(algo, 'pbkdf2-sha256');
  assert.ok(hash.startsWith('pbkdf2$100000$'));
  assert.equal(await verifyPasswordHash('CorrectHorseBattery99!', salt, hash, algo), true);
  assert.equal(await verifyPasswordHash('WrongPassword!', salt, hash, algo), false);
});

test('simplified env helpers default cleanly when optional vars are missing', async () => {
  const {
    getClientIp,
    getDefaultTimezone,
    getTrustedProxyMode,
    isGeoIpConfigured,
    isMasterKeyConfigured,
  } = await import('./env.ts');
  const { geoFromRequest } = await import('./auth.ts');

  // Optional timezone defaults to Asia/Kolkata
  assert.equal(getDefaultTimezone({}), 'Asia/Kolkata');
  assert.equal(getDefaultTimezone({ ADMIN_DEFAULT_TIMEZONE: '   ' }), 'Asia/Kolkata');
  assert.equal(getDefaultTimezone({ ADMIN_DEFAULT_TIMEZONE: 'UTC' }), 'UTC');

  // Optional TRUSTED_PROXY_IPS defaults to Cloudflare mode and uses CF-Connecting-IP
  assert.equal(getTrustedProxyMode({}), 'cloudflare');
  const reqWithCf = new Request('https://globalinfosofts.com/api/admin/auth/login', {
    headers: { 'CF-Connecting-IP': '203.0.113.10', 'X-Forwarded-For': '198.51.100.5' },
  });
  assert.equal(getClientIp(reqWithCf, {}), '203.0.113.10');

  // Optional GEOIP_API_KEY disables GeoIP cleanly without blocking
  assert.equal(isGeoIpConfigured({}), false);
  const disabledGeo = geoFromRequest(reqWithCf, {});
  assert.equal(disabledGeo.status, 'disabled');
  assert.equal(disabledGeo.provider, 'disabled');
  assert.equal(disabledGeo.country, null);

  // ADMIN_SECURITY_MASTER_KEY status reflects actual presence (>= 16 chars)
  assert.equal(isMasterKeyConfigured({}), false);
  assert.equal(isMasterKeyConfigured({ ADMIN_SECURITY_MASTER_KEY: 'short' }), false);
  assert.equal(isMasterKeyConfigured({ ADMIN_SECURITY_MASTER_KEY: '1234567890abcdef' }), true);
});

test('rejects role=anon JWT and sb_publishable_ keys as unconfigured for backend access', async () => {
  const { decodeJwtRoleClaim, isPrivilegedSupabaseKey } = await import('./supabase.ts');
  assert.equal(decodeJwtRoleClaim(ANON_JWT), 'anon');
  assert.equal(decodeJwtRoleClaim(SERVICE_ROLE_JWT), 'service_role');
  assert.equal(isPrivilegedSupabaseKey(ANON_JWT), false);
  assert.equal(isPrivilegedSupabaseKey('sb_publishable_demo123'), false);
  assert.equal(isPrivilegedSupabaseKey('sb_secret_demo123'), true);
  assert.equal(isPrivilegedSupabaseKey(SERVICE_ROLE_JWT), true);

  assert.equal(
    isSupabaseConfigured({
      SUPABASE_URL: 'https://xyzjncbzyzqcquhsmdni.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: ANON_JWT,
    }),
    false
  );
  assert.equal(
    isSupabaseConfigured({
      SUPABASE_URL: 'https://xyzjncbzyzqcquhsmdni.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_publishable_wrong',
    }),
    false
  );
  await assert.rejects(
    () =>
      sbSelect(
        {
          SUPABASE_URL: 'https://xyzjncbzyzqcquhsmdni.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: ANON_JWT,
        },
        'admin_users'
      ),
    (err: unknown) => {
      assert.ok(err instanceof DatabaseConfigError);
      assert.equal(err.code, 'INVALID_PRIVILEGED_KEY');
      assert.equal(err.status, 503);
      return true;
    }
  );
});

test('checkSupabaseConnection executes a real read-only query and reports honest status', async () => {
  const { checkSupabaseConnection } = await import('./supabase.ts');
  const originalFetch = globalThis.fetch;

  try {
    // Missing env -> false without making network call
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response('[]', { status: 200 });
    }) as typeof fetch;
    const missing = await checkSupabaseConnection({});
    assert.equal(missing.connected, false);
    assert.equal(missing.code, 'DATABASE_NOT_CONFIGURED');
    assert.equal(called, false);

    // Valid sb_secret_ key + 200 -> true, apikey only (no Authorization Bearer)
    const captured = { url: '', headers: new Headers() };
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      captured.url = String(input);
      captured.headers = new Headers(init?.headers);
      return new Response('[]', { status: 200 });
    }) as typeof fetch;
    const ok = await checkSupabaseConnection({
      SUPABASE_URL: 'https://xyzjncbzyzqcquhsmdni.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_health_check',
    });
    assert.deepEqual(ok, { connected: true, keyMode: 'secret_key' });
    assert.equal(
      captured.url,
      'https://xyzjncbzyzqcquhsmdni.supabase.co/rest/v1/admin_users?select=id&limit=1'
    );
    assert.equal(captured.headers.get('apikey'), 'sb_secret_health_check');
    assert.equal(captured.headers.get('authorization'), null);

    // Invalid key (401 from Supabase) -> connected: false (does NOT lie based on env presence!)
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Invalid API key' }), { status: 401 })) as typeof fetch;
    const badKey = await checkSupabaseConnection({
      SUPABASE_URL: 'https://xyzjncbzyzqcquhsmdni.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_invalid',
    });
    assert.equal(badKey.connected, false);
    assert.equal(badKey.code, 'SUPABASE_AUTH_FAILED');

    // Missing schema table (PGRST205) -> connected: false with SCHEMA_MIGRATION_REQUIRED
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ code: 'PGRST205', message: 'table not found' }), {
        status: 404,
      })) as typeof fetch;
    const noTable = await checkSupabaseConnection({
      SUPABASE_URL: 'https://xyzjncbzyzqcquhsmdni.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_valid_no_schema',
    });
    assert.equal(noTable.connected, false);
    assert.equal(noTable.code, 'SCHEMA_MIGRATION_REQUIRED');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
