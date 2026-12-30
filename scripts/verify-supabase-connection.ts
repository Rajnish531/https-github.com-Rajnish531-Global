/**
 * Safe read-only Supabase connection and schema verification script.
 * Does NOT expose secret values, credentials, or personal data.
 *
 * Usage:
 *   SUPABASE_URL="https://xyzjncbzyzqcquhsmdni.supabase.co" \
 *   SUPABASE_SECRET_KEY="sb_secret_YOUR_KEY" \
 *   npx tsx scripts/verify-supabase-connection.ts
 */
import {
  getSupabaseKeyMode,
  isSupabaseConfigured,
  isValidSupabaseBaseUrl,
  normalizeSupabaseUrl,
  sbSelect,
} from '../functions/_lib/supabase.ts';

const REQUIRED_TABLES = [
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

async function main() {
  const env = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };

  const normalizedUrl = normalizeSupabaseUrl(env.SUPABASE_URL);
  const keyMode = getSupabaseKeyMode(env);

  console.log('=== Global Infosoft Supabase Connection Verification ===');
  console.log(`URL Format Valid: ${isValidSupabaseBaseUrl(normalizedUrl) ? 'YES' : 'NO'}`);
  console.log(`Key Mode:         ${keyMode}`);

  if (!isSupabaseConfigured(env)) {
    console.error('FAIL: Set SUPABASE_URL and SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY).');
    process.exit(1);
  }

  let projectHost = 'invalid';
  try {
    projectHost = new URL(normalizedUrl).hostname;
  } catch {
    // keep invalid
  }
  console.log(`Target Host:      ${projectHost}`);

  let missingCount = 0;
  for (const table of REQUIRED_TABLES) {
    try {
      await sbSelect<Record<string, unknown>>(env, table, 'select=*&limit=0');
      console.log(`  [PASS] public.${table}`);
    } catch (err) {
      missingCount += 1;
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`  [FAIL] public.${table} — ${msg}`);
    }
  }

  if (missingCount > 0) {
    console.error(`\nResult: ${missingCount} required table(s) failed verification.`);
    console.error('Run supabase/production_setup.sql in Supabase Dashboard > SQL Editor.');
    process.exit(1);
  }

  const adminRows = await sbSelect<{ id: string; role: string; status: string }>(
    env,
    'admin_users',
    'select=id,role,status'
  );
  const activeSuperAdmins = adminRows.filter((u) => u.role === 'super_admin' && u.status === 'active').length;
  const cmsRows = await sbSelect<{ id: number }>(env, 'app_cms_state', 'select=id&id=eq.1&limit=1');

  console.log('\n=== State Summary (No PII / No Secrets) ===');
  console.log(`Admin Accounts:       ${adminRows.length}`);
  console.log(`Active Super Admins:  ${activeSuperAdmins}`);
  console.log(`Bootstrap Needed:     ${adminRows.length === 0 ? 'YES (empty admin_users)' : 'NO'}`);
  console.log(`CMS State Row (id=1): ${cmsRows.length > 0 ? 'PRESENT' : 'NOT YET INITIALIZED (auto-seeds on first load)'}`);
  console.log('\nAll 16 required tables verified successfully.');
}

main().catch((err) => {
  console.error('Verification failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
