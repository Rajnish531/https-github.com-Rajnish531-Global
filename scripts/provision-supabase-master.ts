/**
 * One-time secure CLI provisioning for the Master Super Admin account in Supabase
 * (compatible with Cloudflare Pages Functions Web Crypto PBKDF2-SHA256 verification).
 *
 * Usage:
 *   SUPABASE_URL="https://khmyqdtmepkrtojhouhg.supabase.co" \
 *   SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" \
 *   npx tsx scripts/provision-supabase-master.ts
 *
 * To rotate an existing Master Super Admin account:
 *   ... npx tsx scripts/provision-supabase-master.ts --reset-master
 *
 * Optional overrides:
 *   MASTER_ADMIN_USER_ID   Custom initial User ID (3–40 chars: a-z, 0-9, ., -, _)
 *   MASTER_ADMIN_EMAIL     Custom initial email address
 *   MASTER_ADMIN_NAME      Full display name
 */
import crypto from 'node:crypto';
import { generateId, hashPasswordPbkdf2 } from '../functions/_lib/crypto.ts';
import { isValidEmail, isValidUsername, normalizeUsername } from '../functions/_lib/env.ts';
import { sbInsert, sbSelect, sbUpdate } from '../functions/_lib/supabase.ts';

function generateStrongPassword(length = 20): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-_';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

async function main() {
  const env = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
    process.exit(1);
  }

  const resetMaster = process.argv.includes('--reset-master');
  const existing = await sbSelect<{
    id: string;
    name: string;
    username: string | null;
    email: string;
    role: string;
    status: string;
  }>(env, 'admin_users', 'select=id,name,username,email,role,status&role=eq.super_admin&status=eq.active');

  if (existing[0] && !resetMaster) {
    console.log('SUPER_ADMIN_ALREADY_EXISTS');
    console.log(`Account ID: ${existing[0].id}`);
    console.log(`Name:       ${existing[0].name}`);
    console.log(`User ID:    ${existing[0].username || existing[0].email.split('@')[0]}`);
    console.log(`Email:      ${existing[0].email}`);
    console.log('No duplicate account created. Pass --reset-master to rotate credentials.');
    return;
  }

  const password = generateStrongPassword(20);
  const { hash, salt, algo } = await hashPasswordPbkdf2(password);
  const nowIso = new Date().toISOString();
  const desiredUserId = process.env.MASTER_ADMIN_USER_ID
    ? normalizeUsername(process.env.MASTER_ADMIN_USER_ID)
    : existing[0]?.username || `gi-master-${crypto.randomBytes(2).toString('hex')}`;

  if (!isValidUsername(desiredUserId)) {
    console.error('Invalid MASTER_ADMIN_USER_ID (3–40 chars: letters, numbers, dot, dash, underscore).');
    process.exit(1);
  }

  if (existing[0] && resetMaster) {
    await sbUpdate(env, 'admin_users', `id=eq.${encodeURIComponent(existing[0].id)}`, {
      username: desiredUserId,
      ...(process.env.MASTER_ADMIN_EMAIL ? { email: process.env.MASTER_ADMIN_EMAIL.trim().toLowerCase() } : {}),
      ...(process.env.MASTER_ADMIN_NAME ? { name: process.env.MASTER_ADMIN_NAME.trim() } : {}),
      password_hash: hash,
      password_salt: salt,
      password_algo: algo,
      password_changed_at: nowIso,
      mfa_enabled: false,
      mfa_force_enrollment: false,
      failed_login_attempts: 0,
      locked_until: null,
      status: 'active',
      updated_at: nowIso,
    });
    await sbUpdate(
      env,
      'admin_sessions',
      `user_id=eq.${encodeURIComponent(existing[0].id)}&revoked_at=is.null`,
      { revoked_at: nowIso, revoke_reason: 'Master admin credentials rotated via CLI' }
    );
    console.log('=== MASTER SUPER ADMIN ROTATED IN SUPABASE (SHOWN ONCE) ===');
    console.log(`User ID:  ${desiredUserId}`);
    console.log(`Email:    ${process.env.MASTER_ADMIN_EMAIL?.trim().toLowerCase() || existing[0].email}`);
    console.log(`Password: ${password}`);
    console.log('Algo:     pbkdf2-sha256 (Cloudflare Pages native)');
    return;
  }

  const name = (process.env.MASTER_ADMIN_NAME || 'Global Infosoft Master Admin').trim();
  const email = (process.env.MASTER_ADMIN_EMAIL || 'admin@globalinfosofts.com').trim().toLowerCase();
  if (!isValidEmail(email)) {
    console.error('Invalid MASTER_ADMIN_EMAIL address.');
    process.exit(1);
  }

  await sbInsert(env, 'admin_users', {
    id: generateId('USR'),
    name,
    username: desiredUserId,
    email,
    role: 'super_admin',
    extra_permissions: [],
    denied_permissions: [],
    status: 'active',
    password_hash: hash,
    password_salt: salt,
    password_algo: algo,
    password_changed_at: nowIso,
    email_verified_at: nowIso,
    mfa_enabled: false,
    mfa_force_enrollment: false,
    failed_login_attempts: 0,
    locked_until: null,
    created_by: 'cli-bootstrap',
    created_at: nowIso,
    updated_at: nowIso,
  });

  console.log('=== INITIAL MASTER SUPER ADMIN CREATED IN SUPABASE (SHOWN ONCE) ===');
  console.log(`User ID:  ${desiredUserId}`);
  console.log(`Email:    ${email}`);
  console.log(`Password: ${password}`);
  console.log('Algo:     pbkdf2-sha256 (Cloudflare Pages native)');
}

main().catch((err) => {
  console.error('Provisioning failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
