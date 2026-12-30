/**
 * Cloudflare D1 (SQLite) Workers Binding Data Access Layer.
 *
 * Uses env.DB exclusively with parameterized prepared statements,
 * JSON/boolean serialization matching the existing TypeScript models,
 * and D1 batch() for atomic multi-statement writes (no manual BEGIN/COMMIT).
 */
import type { CfEnv } from './env.ts';

export interface D1Meta {
  changes?: number;
  last_row_id?: number;
  duration?: number;
  rows_read?: number;
  rows_written?: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  meta?: D1Meta;
  error?: string;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec?(query: string): Promise<unknown>;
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

export class DatabaseRequestError extends Error {
  status: number;
  details: string;
  code?: string;
  constructor(message: string, status = 500, details = '', code?: string) {
    super(message);
    this.name = 'DatabaseRequestError';
    this.status = status;
    this.details = details;
    this.code = code;
  }
}

export const REQUIRED_D1_TABLES = [
  'admin_users',
  'admin_invitations',
  'admin_sessions',
  'admin_password_resets',
  'admin_login_activity',
  'admin_audit_logs',
  'app_cms_state',
  'site_settings',
  'seo_settings',
  'page_visibility',
  'portfolio_items',
  'blog_articles',
  'enquiries',
  'support_tickets',
  'payment_records',
  'newsletter_subscribers',
] as const;

export type D1TableName = (typeof REQUIRED_D1_TABLES)[number];

const ALLOWED_TABLES = new Set<string>(REQUIRED_D1_TABLES);
const IDENT_PATTERN = /^[a-z_][a-z0-9_]*$/;

const JSON_COLUMNS: Partial<Record<D1TableName, Set<string>>> = {
  admin_users: new Set(['extra_permissions', 'denied_permissions']),
  admin_invitations: new Set(['extra_permissions', 'denied_permissions']),
  admin_login_activity: new Set(['geo_json']),
  admin_audit_logs: new Set(['before_state', 'after_state']),
  app_cms_state: new Set(['data', 'meta']),
  seo_settings: new Set(['target_countries']),
};

const BOOL_COLUMNS: Partial<Record<D1TableName, Set<string>>> = {
  admin_users: new Set(['must_change_password', 'mfa_enabled', 'mfa_force_enrollment']),
  admin_sessions: new Set(['mfa_verified']),
  page_visibility: new Set(['published']),
  blog_articles: new Set(['featured']),
};

function assertValidTable(table: string): asserts table is D1TableName {
  if (!ALLOWED_TABLES.has(table)) {
    throw new DatabaseRequestError(`Invalid database table: ${table}`, 500, '', 'INVALID_TABLE');
  }
}

function assertValidIdent(name: string): string {
  if (!IDENT_PATTERN.test(name)) {
    throw new DatabaseRequestError(`Invalid SQL identifier: ${name}`, 500, '', 'INVALID_IDENTIFIER');
  }
  return name;
}

function serializeValue(table: D1TableName, col: string, value: unknown): unknown {
  if (value === undefined || value === null) return null;
  if (JSON_COLUMNS[table]?.has(col)) {
    return typeof value === 'string' ? value : JSON.stringify(value);
  }
  if (BOOL_COLUMNS[table]?.has(col)) {
    return value ? 1 : 0;
  }
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'object') return JSON.stringify(value);
  return value;
}

function deserializeRow<T>(table: D1TableName, row: Record<string, unknown>): T {
  const jsonCols = JSON_COLUMNS[table];
  const boolCols = BOOL_COLUMNS[table];
  const out: Record<string, unknown> = {};

  for (const [k, v] of Object.entries(row)) {
    if (v === null || v === undefined) {
      out[k] = v;
      continue;
    }
    if (jsonCols?.has(k) && typeof v === 'string') {
      try {
        out[k] = JSON.parse(v);
      } catch {
        out[k] = v;
      }
      continue;
    }
    if (boolCols?.has(k)) {
      out[k] = Boolean(v);
      continue;
    }
    out[k] = v;
  }
  return out as T;
}

function mapD1Error(err: unknown): Error {
  if (err instanceof DatabaseConfigError || err instanceof DatabaseRequestError) {
    return err;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  if (/no such table/i.test(msg) || /has no column named/i.test(msg)) {
    return new DatabaseConfigError(
      'Database schema needs D1 migrations applied. Run: npx wrangler d1 migrations apply global-infosoft-db --remote',
      'SCHEMA_MIGRATION_REQUIRED',
      503
    );
  }
  if (/UNIQUE constraint failed/i.test(msg)) {
    return new DatabaseRequestError('A record with that unique value already exists.', 409, msg.slice(0, 200), 'UNIQUE_VIOLATION');
  }
  return new DatabaseRequestError(
    msg ? `Database query failed: ${msg.slice(0, 180)}` : 'Database query failed.',
    500,
    msg.slice(0, 300),
    'D1_ERROR'
  );
}

export function isD1BindingPresent(env: CfEnv): boolean {
  return Boolean(env.DB && typeof env.DB.prepare === 'function');
}

export function getD1(env: CfEnv): D1Database {
  if (!isD1BindingPresent(env) || !env.DB) {
    throw new DatabaseConfigError(
      'Cloudflare D1 binding (env.DB) is not configured. Add d1_databases binding "DB" for global-infosoft-db in wrangler.jsonc and redeploy.',
      'DATABASE_NOT_CONFIGURED',
      503
    );
  }
  return env.DB;
}

export type WhereCondition =
  | { column: string; op: 'eq' | 'neq' | 'ilike'; value: unknown }
  | { column: string; op: 'isNull' };

export interface SelectOptions {
  columns?: string[];
  where?: WhereCondition[];
  orderBy?: { column: string; dir?: 'ASC' | 'DESC' };
  limit?: number;
}

function buildWhereClause(table: D1TableName, where?: WhereCondition[]): { sql: string; params: unknown[] } {
  if (!where || where.length === 0) return { sql: '', params: [] };
  const parts: string[] = [];
  const params: unknown[] = [];

  for (const cond of where) {
    const col = assertValidIdent(cond.column);
    if (cond.op === 'isNull') {
      parts.push(`${col} IS NULL`);
    } else if (cond.op === 'eq') {
      parts.push(`${col} = ?`);
      params.push(serializeValue(table, col, cond.value));
    } else if (cond.op === 'neq') {
      parts.push(`${col} != ?`);
      params.push(serializeValue(table, col, cond.value));
    } else if (cond.op === 'ilike') {
      parts.push(`lower(${col}) = lower(?)`);
      params.push(String(cond.value ?? ''));
    }
  }
  return { sql: ` WHERE ${parts.join(' AND ')}`, params };
}

export async function d1Select<T>(
  env: CfEnv,
  table: D1TableName,
  opts: SelectOptions = {}
): Promise<T[]> {
  assertValidTable(table);
  const db = getD1(env);
  const colsSql =
    opts.columns && opts.columns.length > 0
      ? opts.columns.map(assertValidIdent).join(', ')
      : '*';
  const { sql: whereSql, params } = buildWhereClause(table, opts.where);
  const orderSql = opts.orderBy
    ? ` ORDER BY ${assertValidIdent(opts.orderBy.column)} ${opts.orderBy.dir === 'DESC' ? 'DESC' : 'ASC'}`
    : '';
  const limitSql =
    opts.limit !== undefined && Number.isFinite(opts.limit) && opts.limit >= 0
      ? ` LIMIT ${Math.floor(opts.limit)}`
      : '';

  try {
    const stmt = db.prepare(`SELECT ${colsSql} FROM ${table}${whereSql}${orderSql}${limitSql}`);
    const bound = params.length > 0 ? stmt.bind(...params) : stmt;
    const res = await bound.all<Record<string, unknown>>();
    const rows = Array.isArray(res.results) ? res.results : [];
    return rows.map((r) => deserializeRow<T>(table, r));
  } catch (err) {
    throw mapD1Error(err);
  }
}

export function prepareInsert(
  db: D1Database,
  table: D1TableName,
  row: Record<string, unknown>
): D1PreparedStatement {
  assertValidTable(table);
  const cols = Object.keys(row).map(assertValidIdent);
  const placeholders = cols.map(() => '?').join(', ');
  const values = cols.map((c) => serializeValue(table, c, row[c]));
  return db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`).bind(...values);
}

export async function d1Insert<T>(
  env: CfEnv,
  table: D1TableName,
  row: Record<string, unknown>
): Promise<T> {
  assertValidTable(table);
  const db = getD1(env);
  const cols = Object.keys(row).map(assertValidIdent);
  const placeholders = cols.map(() => '?').join(', ');
  const values = cols.map((c) => serializeValue(table, c, row[c]));

  try {
    const res = await db
      .prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`)
      .bind(...values)
      .all<Record<string, unknown>>();
    const inserted = res.results?.[0];
    return inserted ? deserializeRow<T>(table, inserted) : deserializeRow<T>(table, row);
  } catch (err) {
    throw mapD1Error(err);
  }
}

export async function d1Upsert<T>(
  env: CfEnv,
  table: D1TableName,
  row: Record<string, unknown>,
  conflictColumn = 'id'
): Promise<T> {
  assertValidTable(table);
  const conflictCol = assertValidIdent(conflictColumn);
  const db = getD1(env);
  const cols = Object.keys(row).map(assertValidIdent);
  const placeholders = cols.map(() => '?').join(', ');
  const values = cols.map((c) => serializeValue(table, c, row[c]));
  const updates = cols
    .filter((c) => c !== conflictCol)
    .map((c) => `${c} = excluded.${c}`)
    .join(', ');
  const conflictClause = updates
    ? `ON CONFLICT (${conflictCol}) DO UPDATE SET ${updates}`
    : `ON CONFLICT (${conflictCol}) DO NOTHING`;

  try {
    const res = await db
      .prepare(
        `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) ${conflictClause} RETURNING *`
      )
      .bind(...values)
      .all<Record<string, unknown>>();
    const saved = res.results?.[0];
    return saved ? deserializeRow<T>(table, saved) : deserializeRow<T>(table, row);
  } catch (err) {
    throw mapD1Error(err);
  }
}

export function prepareUpdate(
  db: D1Database,
  table: D1TableName,
  where: WhereCondition[],
  patch: Record<string, unknown>
): D1PreparedStatement {
  assertValidTable(table);
  const cols = Object.keys(patch).map(assertValidIdent);
  const setSql = cols.map((c) => `${c} = ?`).join(', ');
  const setValues = cols.map((c) => serializeValue(table, c, patch[c]));
  const { sql: whereSql, params: whereValues } = buildWhereClause(table, where);
  return db
    .prepare(`UPDATE ${table} SET ${setSql}${whereSql}`)
    .bind(...setValues, ...whereValues);
}

export async function d1Update<T>(
  env: CfEnv,
  table: D1TableName,
  where: WhereCondition[],
  patch: Record<string, unknown>
): Promise<T[]> {
  assertValidTable(table);
  const db = getD1(env);
  const cols = Object.keys(patch).map(assertValidIdent);
  if (cols.length === 0) return [];
  const setSql = cols.map((c) => `${c} = ?`).join(', ');
  const setValues = cols.map((c) => serializeValue(table, c, patch[c]));
  const { sql: whereSql, params: whereValues } = buildWhereClause(table, where);

  try {
    const res = await db
      .prepare(`UPDATE ${table} SET ${setSql}${whereSql} RETURNING *`)
      .bind(...setValues, ...whereValues)
      .all<Record<string, unknown>>();
    const rows = Array.isArray(res.results) ? res.results : [];
    return rows.map((r) => deserializeRow<T>(table, r));
  } catch (err) {
    throw mapD1Error(err);
  }
}

export function prepareDelete(
  db: D1Database,
  table: D1TableName,
  where: WhereCondition[]
): D1PreparedStatement {
  assertValidTable(table);
  const { sql: whereSql, params } = buildWhereClause(table, where);
  return db.prepare(`DELETE FROM ${table}${whereSql}`).bind(...params);
}

export async function d1Delete(
  env: CfEnv,
  table: D1TableName,
  where: WhereCondition[]
): Promise<void> {
  assertValidTable(table);
  const db = getD1(env);
  const { sql: whereSql, params } = buildWhereClause(table, where);

  try {
    await db.prepare(`DELETE FROM ${table}${whereSql}`).bind(...params).run();
  } catch (err) {
    throw mapD1Error(err);
  }
}

/**
 * Executes multiple prepared statements atomically via Cloudflare D1 batch().
 * Never issues manual BEGIN/COMMIT statements (unsupported by D1 binding).
 */
export async function d1Batch(
  env: CfEnv,
  statements: D1PreparedStatement[]
): Promise<D1Result[]> {
  const db = getD1(env);
  try {
    return await db.batch(statements);
  } catch (err) {
    throw mapD1Error(err);
  }
}

export interface D1HealthStatus {
  connected: boolean;
  provider: 'cloudflare-d1';
  tablesVerified: number;
  requiredTables: number;
  missingTables?: string[];
  code?: string;
  message?: string;
}

/**
 * Performs a real, lightweight, read-only query against Cloudflare D1:
 *  1. Checks env.DB binding exists.
 *  2. Queries sqlite_master to verify all 16 required tables exist.
 *  3. Runs a real read-only SELECT on admin_users (LIMIT 1).
 * Never reports connected: true merely because env.DB exists.
 */
export async function checkD1Connection(env: CfEnv): Promise<D1HealthStatus> {
  const requiredCount = REQUIRED_D1_TABLES.length;
  if (!isD1BindingPresent(env) || !env.DB) {
    return {
      connected: false,
      provider: 'cloudflare-d1',
      tablesVerified: 0,
      requiredTables: requiredCount,
      code: 'DATABASE_NOT_CONFIGURED',
      message:
        'Cloudflare D1 binding (env.DB) is not configured. Add d1_databases binding "DB" for global-infosoft-db in wrangler.jsonc and redeploy.',
    };
  }

  try {
    const db = env.DB;
    const tableRes = await db
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'`)
      .all<{ name: string }>();
    const existingNames = new Set((tableRes.results || []).map((r) => String(r.name)));
    const missingTables = REQUIRED_D1_TABLES.filter((t) => !existingNames.has(t));

    if (missingTables.length > 0) {
      return {
        connected: false,
        provider: 'cloudflare-d1',
        tablesVerified: requiredCount - missingTables.length,
        requiredTables: requiredCount,
        missingTables: [...missingTables],
        code: 'SCHEMA_MIGRATION_REQUIRED',
        message: `D1 database is missing ${missingTables.length} required table(s). Run: npx wrangler d1 migrations apply global-infosoft-db --remote`,
      };
    }

    // Real read-only query confirming admin_users is readable (no rows returned/exposed)
    await db.prepare('SELECT id FROM admin_users LIMIT 1').all<{ id: string }>();

    return {
      connected: true,
      provider: 'cloudflare-d1',
      tablesVerified: requiredCount,
      requiredTables: requiredCount,
    };
  } catch (err) {
    const mapped = mapD1Error(err);
    const code = mapped instanceof DatabaseConfigError || mapped instanceof DatabaseRequestError
      ? mapped.code || 'D1_ERROR'
      : 'D1_ERROR';
    return {
      connected: false,
      provider: 'cloudflare-d1',
      tablesVerified: 0,
      requiredTables: requiredCount,
      code,
      message: mapped.message,
    };
  }
}
