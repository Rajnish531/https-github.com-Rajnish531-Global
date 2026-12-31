import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import worker, { type WorkerEnv } from '../../src/worker.ts';
import type {
  D1Database,
  D1PreparedStatement,
  D1Result,
} from './d1.ts';
import {
  DatabaseRequestError,
  REQUIRED_D1_TABLES,
  d1Batch,
  d1Select,
  prepareInsert,
} from './d1.ts';

/**
 * Lightweight, faithful Cloudflare D1 Binding shim backed by real Node.js SQLite (node:sqlite).
 * Enforces foreign keys and executes real parameterized SQL statements and atomic batch() transactions.
 */
class SqliteD1Statement implements D1PreparedStatement {
  private readonly db: DatabaseSync;
  private readonly query: string;
  private readonly params: unknown[];

  constructor(db: DatabaseSync, query: string, params: unknown[] = []) {
    this.db = db;
    this.query = query;
    this.params = params;
  }

  bind(...values: unknown[]): D1PreparedStatement {
    return new SqliteD1Statement(this.db, this.query, values);
  }

  private execQuery<T>(): { results: T[]; changes: number } {
    const stmt = this.db.prepare(this.query);
    const trimmed = this.query.trim().toUpperCase();
    const returnsRows =
      trimmed.startsWith('SELECT') ||
      trimmed.startsWith('PRAGMA') ||
      /\bRETURNING\b/.test(trimmed);

    if (returnsRows) {
      const rows = stmt.all(...(this.params as (string | number | bigint | Uint8Array | null)[])) as T[];
      return { results: rows, changes: 0 };
    }
    const info = stmt.run(...(this.params as (string | number | bigint | Uint8Array | null)[]));
    return { results: [], changes: Number(info.changes ?? 0) };
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    const { results } = this.execQuery<Record<string, unknown>>();
    const row = results[0];
    if (!row) return null;
    if (colName) return (row[colName] ?? null) as T | null;
    return row as T;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const { results, changes } = this.execQuery<T>();
    return { results, success: true, meta: { changes } };
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const { results, changes } = this.execQuery<T>();
    return { results, success: true, meta: { changes } };
  }
}

function createSqliteD1(applyMigrations = true): { db: D1Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');

  const d1: D1Database = {
    prepare(query: string) {
      return new SqliteD1Statement(raw, query);
    },
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      raw.exec('BEGIN IMMEDIATE;');
      try {
        const out: D1Result<T>[] = [];
        for (const s of statements) {
          out.push(await s.all<T>());
        }
        raw.exec('COMMIT;');
        return out;
      } catch (err) {
        raw.exec('ROLLBACK;');
        throw err;
      }
    },
    async exec(query: string) {
      raw.exec(query);
    },
  };

  if (applyMigrations) {
    const mig1 = fs.readFileSync(path.resolve('migrations/0001_initial_schema.sql'), 'utf8');
    const mig2 = fs.readFileSync(path.resolve('migrations/0002_seed_page_visibility.sql'), 'utf8');
    raw.exec(mig1);
    raw.exec(mig2);
  }

  return { db: d1, raw };
}

function makeEnv(db?: D1Database): WorkerEnv {
  return {
    DB: db,
    ADMIN_SECURITY_MASTER_KEY: 'unit-test-master-key-value-not-real-secret',
    ADMIN_DEFAULT_TIMEZONE: 'Asia/Kolkata',
    ASSETS: {
      fetch: async () => new Response('<html><body>SPA SHELL</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }),
    },
  };
}

function extractCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie') || '';
  return setCookie.split(';')[0] || '';
}

async function call(
  env: WorkerEnv,
  urlPath: string,
  init: { method?: string; body?: unknown; cookie?: string; headers?: Record<string, string> } = {}
) {
  const headers = new Headers(init.headers || {});
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  if (init.cookie) headers.set('Cookie', init.cookie);
  const req = new Request(`https://globalinfosofts.com${urlPath}`, {
    method: init.method || 'GET',
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return worker.fetch(req, env);
}

describe('Cloudflare D1 migrations', () => {
  it('contains no manual transactions or destructive SQL statements', () => {
    const files = ['migrations/0001_initial_schema.sql', 'migrations/0002_seed_page_visibility.sql'];
    for (const file of files) {
      const sql = fs.readFileSync(path.resolve(file), 'utf8');
      assert.doesNotMatch(sql, /^\s*BEGIN\b/im, `${file} must not contain manual BEGIN`);
      assert.doesNotMatch(sql, /^\s*COMMIT\b/im, `${file} must not contain manual COMMIT`);
      assert.doesNotMatch(sql, /\bDROP\s+TABLE\b/i, `${file} must not contain DROP TABLE`);
      assert.doesNotMatch(sql, /\bTRUNCATE\b/i, `${file} must not contain TRUNCATE`);
      assert.doesNotMatch(sql, /\bDELETE\s+FROM\b/i, `${file} must not contain DELETE FROM`);
    }
  });

  it('applies cleanly and idempotently with all 16 tables and 9 page_visibility seed rows', () => {
    const { raw } = createSqliteD1(true);
    // Apply a second time to verify idempotency
    raw.exec(fs.readFileSync(path.resolve('migrations/0001_initial_schema.sql'), 'utf8'));
    raw.exec(fs.readFileSync(path.resolve('migrations/0002_seed_page_visibility.sql'), 'utf8'));

    const tables = raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
      .all() as Array<{ name: string }>;
    const names = new Set(tables.map((t) => t.name));

    for (const required of REQUIRED_D1_TABLES) {
      assert.ok(names.has(required), `Missing required table: ${required}`);
    }

    const pages = raw.prepare('SELECT COUNT(*) as cnt FROM page_visibility').get() as { cnt: number };
    assert.equal(pages.cnt, 9);

    const indexes = raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%'`)
      .all() as Array<{ name: string }>;
    assert.ok(indexes.length >= 10, `Expected D1 indexes to be created, found ${indexes.length}`);

    const fks = raw.prepare('PRAGMA foreign_key_list(admin_sessions)').all() as Array<{ table: string }>;
    assert.ok(fks.some((fk) => fk.table === 'admin_users'), 'Expected admin_sessions FK to admin_users');
    raw.close();
  });

  it('rolls back failed d1Batch transactions atomically', async () => {
    const { db, raw } = createSqliteD1(true);
    const env = makeEnv(db);

    const stmt1 = prepareInsert(db, 'newsletter_subscribers', {
      email: 'atomic-one@example.com',
      created_at: new Date().toISOString(),
    });
    // Duplicate primary key forces rollback of stmt1 as well
    const stmt2 = prepareInsert(db, 'newsletter_subscribers', {
      email: 'atomic-one@example.com',
      created_at: new Date().toISOString(),
    });

    await assert.rejects(() => d1Batch(env, [stmt1, stmt2]), DatabaseRequestError);
    const rows = await d1Select(env, 'newsletter_subscribers');
    assert.equal(rows.length, 0);
    raw.close();
  });
});

describe('Global Infosoft Cloudflare Worker + D1 end-to-end', () => {
  let db: D1Database;
  let raw: DatabaseSync;
  let env: WorkerEnv;

  beforeEach(() => {
    const setup = createSqliteD1(true);
    db = setup.db;
    raw = setup.raw;
    env = makeEnv(db);
  });

  it('reports 503 when env.DB binding is missing or unmigrated', async () => {
    const noDbRes = await call(makeEnv(undefined), '/api/health');
    assert.equal(noDbRes.status, 503);
    const noDbBody = await noDbRes.json() as Record<string, unknown>;
    assert.equal(noDbBody.databaseConfigured, false);
    assert.equal(noDbBody.databaseProvider, 'cloudflare-d1');
    assert.equal(noDbBody.databaseErrorCode, 'DATABASE_NOT_CONFIGURED');

    const emptySetup = createSqliteD1(false);
    const emptyRes = await call(makeEnv(emptySetup.db), '/api/health');
    assert.equal(emptyRes.status, 503);
    const emptyBody = await emptyRes.json() as Record<string, unknown>;
    assert.equal(emptyBody.databaseConfigured, false);
    assert.equal(emptyBody.databaseErrorCode, 'SCHEMA_MIGRATION_REQUIRED');
    assert.equal((emptyBody.missingTables as string[]).length, 16);
    emptySetup.raw.close();
  });

  it('verifies real D1 health, admin status, auth status, and SPA fallback', async () => {
    const health = await call(env, '/api/health');
    assert.equal(health.status, 200);
    const hBody = await health.json() as Record<string, unknown>;
    assert.equal(hBody.ok, true);
    assert.equal(hBody.runtime, 'cloudflare-edge');
    assert.equal(hBody.databaseProvider, 'cloudflare-d1');
    assert.equal(hBody.databaseConfigured, true);
    assert.equal(hBody.databaseStatus, 'connected');
    assert.equal(hBody.tablesVerified, 16);
    assert.equal(hBody.requiredTables, 16);

    const admin = await call(env, '/api/admin');
    assert.equal(admin.status, 200);
    const aBody = await admin.json() as Record<string, unknown>;
    assert.equal(aBody.databaseProvider, 'cloudflare-d1');
    assert.equal(aBody.databaseConfigured, true);

    const status = await call(env, '/api/admin/auth/status');
    assert.equal(status.status, 200);
    const sBody = await status.json() as Record<string, unknown>;
    assert.equal(sBody.setupRequired, true);
    assert.equal(sBody.defaultTimezone, 'Asia/Kolkata');
    assert.equal(sBody.geoIpProvider, 'disabled');
    assert.equal(sBody.masterKeyConfigured, true);

    const missingApi = await call(env, '/api/does-not-exist');
    assert.equal(missingApi.status, 404);
    const missingBody = await missingApi.json() as Record<string, unknown>;
    assert.equal(missingBody.code, 'NOT_FOUND');

    const spa = await call(env, '/services');
    assert.equal(spa.status, 200);
    assert.match(await spa.text(), /SPA SHELL/);
  });

  it('runs full auth, session persistence, RBAC user CRUD, SQLi protection, and CMS lifecycle', async () => {
    // Login before bootstrap returns 409 SETUP_REQUIRED
    const preLogin = await call(env, '/api/admin/auth/login', {
      method: 'POST',
      body: { identifier: 'master', password: 'StrongPassword#123' },
    });
    assert.equal(preLogin.status, 409);

    // Bootstrap first Master Super Admin
    const bootRes = await call(env, '/api/admin/auth/bootstrap', {
      method: 'POST',
      body: {
        name: 'Global Master',
        username: 'master_admin',
        email: 'master@globalinfosofts.com',
        password: 'StrongPassword#123',
      },
    });
    assert.equal(bootRes.status, 201);
    const bootCookie = extractCookie(bootRes);
    assert.ok(bootCookie.startsWith('gi_admin_session='));

    // Second bootstrap is blocked
    const boot2 = await call(env, '/api/admin/auth/bootstrap', {
      method: 'POST',
      body: {
        name: 'Attacker',
        username: 'attacker',
        email: 'attacker@example.com',
        password: 'StrongPassword#123',
      },
    });
    assert.equal(boot2.status, 403);

    // Session survives refresh (/me)
    const meRes = await call(env, '/api/admin/auth/me', { cookie: bootCookie });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json() as { user: { username: string; role: string } };
    assert.equal(meBody.user.username, 'master_admin');
    assert.equal(meBody.user.role, 'super_admin');

    // SQL injection attempt is safely parameterized
    const sqliRes = await call(env, '/api/admin/auth/login', {
      method: 'POST',
      body: { identifier: `' OR '1'='1`, password: 'wrong' },
    });
    assert.equal(sqliRes.status, 401);

    // Login validation & wrong password
    const valRes = await call(env, '/api/admin/auth/login', { method: 'POST', body: {} });
    assert.equal(valRes.status, 422);
    const badRes = await call(env, '/api/admin/auth/login', {
      method: 'POST',
      body: { identifier: 'master_admin', password: 'WrongPassword!' },
    });
    assert.equal(badRes.status, 401);

    // Direct login by case-insensitive User ID
    const loginRes = await call(env, '/api/admin/auth/login', {
      method: 'POST',
      body: { identifier: 'MASTER_ADMIN', password: 'StrongPassword#123' },
    });
    assert.equal(loginRes.status, 200);
    const loginCookie = extractCookie(loginRes);
    assert.ok(loginCookie.startsWith('gi_admin_session='));

    // Password change & re-login
    const pwRes = await call(env, '/api/admin/auth/password/change', {
      method: 'POST',
      cookie: loginCookie,
      body: { currentPassword: 'StrongPassword#123', newPassword: 'NewStrongPassword#456' },
    });
    assert.equal(pwRes.status, 200);

    // Admin User CRUD + atomic delete with session revocation
    const createUserRes = await call(env, '/api/admin/users', {
      method: 'POST',
      cookie: loginCookie,
      body: {
        name: 'Editor User',
        username: 'editor1',
        email: 'editor@globalinfosofts.com',
        role: 'content_editor',
        password: 'EditorPassword#123',
      },
    });
    assert.equal(createUserRes.status, 201);
    const createdUser = (await createUserRes.json() as { user: { id: string } }).user;

    const patchUserRes = await call(env, `/api/admin/users/${createdUser.id}`, {
      method: 'PATCH',
      cookie: loginCookie,
      body: { name: 'Senior Editor' },
    });
    assert.equal(patchUserRes.status, 200);

    const editorLoginRes = await call(env, '/api/admin/auth/login', {
      method: 'POST',
      body: { identifier: 'editor1', password: 'EditorPassword#123' },
    });
    assert.equal(editorLoginRes.status, 200);
    const editorCookie = extractCookie(editorLoginRes);

    const deleteUserRes = await call(env, `/api/admin/users/${createdUser.id}`, {
      method: 'DELETE',
      cookie: loginCookie,
    });
    assert.equal(deleteUserRes.status, 200);

    // Deleted user's session is revoked immediately
    const editorMeAfter = await call(env, '/api/admin/auth/me', { cookie: editorCookie });
    assert.equal(editorMeAfter.status, 401);

    // Public enquiries reject honeypot & invalid payloads before writing to D1
    const spamRes = await call(env, '/api/enquiries', {
      method: 'POST',
      body: {
        name: 'Bot',
        email: 'bot@example.com',
        message: 'Spam payload with hidden honeypot field.',
        website: 'https://spam.example.com',
      },
    });
    assert.equal(spamRes.status, 400);

    const invalidEnqRes = await call(env, '/api/enquiries', {
      method: 'POST',
      body: {
        name: 'A',
        email: 'not-an-email',
        message: 'short',
      },
    });
    assert.equal(invalidEnqRes.status, 422);

    // Public enquiries & support tickets sync to both app_cms_state and relational D1 tables
    const enqRes = await call(env, '/api/enquiries', {
      method: 'POST',
      body: {
        name: 'Jane Doe',
        contact: 'jane@example.com',
        email: 'jane@example.com',
        phone: '+91-9876543210',
        service: 'Web Development',
        channel: 'WhatsApp',
        message: 'Looking for a custom enterprise web application.',
      },
    });
    assert.equal(enqRes.status, 201);
    const enqPayload = await enqRes.json() as { ok: boolean; referenceId: string };
    assert.equal(enqPayload.ok, true);
    assert.match(enqPayload.referenceId, /^GI-\d{4}-\d{4}$/);

    const enqRow = raw
      .prepare('SELECT email, phone, channel, status FROM enquiries WHERE id = ?')
      .get(enqPayload.referenceId) as { email: string; phone: string; channel: string; status: string } | undefined;
    assert.ok(enqRow, 'Expected enquiry row in relational D1 enquiries table');
    assert.equal(enqRow.email, 'jane@example.com');
    assert.equal(enqRow.phone, '+91-9876543210');
    assert.equal(enqRow.channel, 'WhatsApp');
    assert.equal(enqRow.status, 'New');

    const tktRes = await call(env, '/api/tickets', {
      method: 'POST',
      body: {
        requester: 'Jane Doe',
        email: 'jane@example.com',
        system: 'CRM',
        description: 'Unable to export monthly invoice report.',
      },
    });
    assert.equal(tktRes.status, 201);
    const tktCount = raw.prepare('SELECT COUNT(*) as cnt FROM support_tickets').get() as { cnt: number };
    assert.equal(tktCount.cnt, 1);

    // CMS settings update + public read + optimistic concurrency conflict
    const putSettings = await call(env, '/api/admin/cms/settings', {
      method: 'PUT',
      cookie: loginCookie,
      body: { expectedVersion: 1, data: { companyName: 'Global Infosoft D1 Verified' } },
    });
    assert.equal(putSettings.status, 200);

    const conflictSettings = await call(env, '/api/admin/cms/settings', {
      method: 'PUT',
      cookie: loginCookie,
      body: { expectedVersion: 1, data: { companyName: 'Stale Write' } },
    });
    assert.equal(conflictSettings.status, 409);

    const pubCms = await call(env, '/api/cms/public');
    assert.equal(pubCms.status, 200);
    const pubBody = await pubCms.json() as { settings: { companyName: string } };
    assert.equal(pubBody.settings.companyName, 'Global Infosoft D1 Verified');

    // Audit logs & login activity
    const auditRes = await call(env, '/api/admin/audit-logs', { cookie: loginCookie });
    assert.equal(auditRes.status, 200);
    const auditBody = await auditRes.json() as { logs: unknown[] };
    assert.ok(auditBody.logs.length >= 2);

    const activityRes = await call(env, '/api/admin/login-activity', { cookie: loginCookie });
    assert.equal(activityRes.status, 200);
    const activityBody = await activityRes.json() as { events: unknown[] };
    assert.ok(activityBody.events.length >= 3);

    // Logout revokes session
    const logoutRes = await call(env, '/api/admin/auth/logout', { method: 'POST', cookie: loginCookie });
    assert.equal(logoutRes.status, 200);
    const meAfterLogout = await call(env, '/api/admin/auth/me', { cookie: loginCookie });
    assert.equal(meAfterLogout.status, 401);

    raw.close();
  });
});
