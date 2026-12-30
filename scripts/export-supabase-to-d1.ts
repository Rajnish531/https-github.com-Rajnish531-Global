/**
 * Read-only Supabase -> Cloudflare D1 SQLite Export Helper.
 *
 * Exports existing records from the backup Supabase project (xyzjncbzyzqcquhsmdni)
 * into idempotent SQLite INSERT OR IGNORE statements suitable for:
 *   npx wrangler d1 execute global-infosoft-db --remote --file=supabase-export-d1.sql
 *
 * SAFETY GUARANTEES:
 * - Read-only against Supabase (GET only; never modifies or deletes Supabase data).
 * - Never prints or embeds any API keys, passwords, or secret tokens in output SQL.
 * - Uses INSERT OR IGNORE (no DROP, TRUNCATE, DELETE, BEGIN, or COMMIT statements).
 *
 * Usage:
 *   SUPABASE_URL="https://xyzjncbzyzqcquhsmdni.supabase.co" \
 *   SUPABASE_SECRET_KEY="sb_secret_YOUR_KEY" \
 *   npx tsx scripts/export-supabase-to-d1.ts > supabase-export-d1.sql
 */
import { REQUIRED_D1_TABLES, type D1TableName } from '../functions/_lib/d1.ts';
import {
  DatabaseConfigError,
  getSupabaseKeyMode,
  isSupabaseConfigured,
  sbSelect,
} from '../functions/_lib/supabase.ts';

const BOOL_COLS: Partial<Record<D1TableName, Set<string>>> = {
  admin_users: new Set(['must_change_password', 'mfa_enabled', 'mfa_force_enrollment']),
  admin_sessions: new Set(['mfa_verified']),
  page_visibility: new Set(['published']),
  blog_articles: new Set(['featured']),
};

// Export in foreign-key dependency order so parent rows precede child rows.
const EXPORT_ORDER: readonly D1TableName[] = [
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
];

function sqlLiteral(table: D1TableName, col: string, value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (BOOL_COLS[table]?.has(col)) {
    return value ? '1' : '0';
  }
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : 'NULL';
  }
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `'${str.replace(/'/g, "''")}'`;
}

function assertIdent(name: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
    throw new Error(`Unexpected column identifier: ${name}`);
  }
  return name;
}

async function main() {
  const env = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };

  if (!isSupabaseConfigured(env)) {
    console.error(
      'ERROR: Set SUPABASE_URL and SUPABASE_SECRET_KEY (sb_secret_...) to run a read-only export.'
    );
    process.exit(1);
  }

  const keyMode = getSupabaseKeyMode(env);
  console.log('-- Global Infosoft read-only export from Supabase to Cloudflare D1 (SQLite)');
  console.log(`-- Generated at: ${new Date().toISOString()}`);
  console.log(`-- Supabase Auth Mode: ${keyMode}`);
  console.log('-- Safety: INSERT OR IGNORE only. Zero DROP/TRUNCATE/DELETE/BEGIN/COMMIT.');
  console.log('');

  let totalRows = 0;

  for (const table of EXPORT_ORDER) {
    if (!REQUIRED_D1_TABLES.includes(table)) continue;
    try {
      const rows = await sbSelect<Record<string, unknown>>(env, table, 'select=*');
      console.log(`-- Table: ${table} (${rows.length} row(s))`);
      for (const row of rows) {
        const cols = Object.keys(row).map(assertIdent);
        if (cols.length === 0) continue;
        const vals = cols.map((c) => sqlLiteral(table, c, row[c]));
        console.log(`INSERT OR IGNORE INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')});`);
        totalRows += 1;
      }
      console.log('');
    } catch (err) {
      if (err instanceof DatabaseConfigError && err.code === 'SCHEMA_MIGRATION_REQUIRED') {
        console.log(`-- Table: ${table} (not present in Supabase source, skipped)`);
        console.log('');
        continue;
      }
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`ERROR exporting ${table}: ${msg}`);
      process.exit(1);
    }
  }

  console.error(`Export complete: ${totalRows} row(s) written across ${EXPORT_ORDER.length} table(s).`);
  console.error('Next step (after reviewing the SQL file):');
  console.error('  npx wrangler d1 execute global-infosoft-db --remote --file=supabase-export-d1.sql');
}

main().catch((err) => {
  console.error('Export failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
