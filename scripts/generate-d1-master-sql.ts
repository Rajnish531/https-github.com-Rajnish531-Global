/**
 * Optional CLI helper to generate a one-time PBKDF2-SHA256 Master Super Admin
 * INSERT statement for Cloudflare D1 (`global-infosoft-db`).
 *
 * NOTE: You only need this if you prefer CLI seeding over completing initial setup
 * at https://globalinfosofts.com/#/admin (bootstrap works automatically when
 * admin_users is empty).
 *
 * Does NOT execute SQL or expose any hardcoded credentials.
 *
 * Usage:
 *   MASTER_ADMIN_USER_ID="your-admin-id" \
 *   MASTER_ADMIN_EMAIL="admin@globalinfosofts.com" \
 *   MASTER_ADMIN_NAME="Global Infosoft Master Admin" \
 *   npx tsx scripts/generate-d1-master-sql.ts
 */
import crypto from 'node:crypto';
import { generateId, hashPasswordPbkdf2 } from '../functions/_lib/crypto.ts';
import { isValidEmail, isValidUsername, normalizeUsername } from '../functions/_lib/env.ts';

function generateStrongPassword(length = 20): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-_';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function sqlStr(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

async function main() {
  const username = process.env.MASTER_ADMIN_USER_ID
    ? normalizeUsername(process.env.MASTER_ADMIN_USER_ID)
    : `gi-master-${crypto.randomBytes(2).toString('hex')}`;
  const email = (process.env.MASTER_ADMIN_EMAIL || 'admin@globalinfosofts.com').trim().toLowerCase();
  const name = (process.env.MASTER_ADMIN_NAME || 'Global Infosoft Master Admin').trim();
  const password = process.env.MASTER_ADMIN_PASSWORD || generateStrongPassword(20);

  if (!isValidUsername(username)) {
    console.error('Invalid MASTER_ADMIN_USER_ID (3-40 chars: letters, numbers, dot, dash, underscore).');
    process.exit(1);
  }
  if (!isValidEmail(email)) {
    console.error('Invalid MASTER_ADMIN_EMAIL address.');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('MASTER_ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  const { hash, salt, algo } = await hashPasswordPbkdf2(password);
  const nowIso = new Date().toISOString();
  const id = generateId('USR');

  const sql = `INSERT OR IGNORE INTO admin_users (
  id, name, username, email, role, extra_permissions, denied_permissions, status,
  password_hash, password_salt, password_algo, password_changed_at, must_change_password,
  email_verified_at, mfa_enabled, mfa_force_enrollment, failed_login_attempts,
  locked_until, created_by, created_at, updated_at
) VALUES (
  ${sqlStr(id)}, ${sqlStr(name)}, ${sqlStr(username)}, ${sqlStr(email)}, 'super_admin', '[]', '[]', 'active',
  ${sqlStr(hash)}, ${sqlStr(salt)}, ${sqlStr(algo)}, ${sqlStr(nowIso)}, 1,
  ${sqlStr(nowIso)}, 0, 0, 0,
  NULL, 'cli-d1-bootstrap', ${sqlStr(nowIso)}, ${sqlStr(nowIso)}
);`;

  console.error('=== ONE-TIME D1 MASTER ADMIN CREDENTIALS (STORE SAFELY, SHOWN ONCE) ===');
  console.error(`User ID:  ${username}`);
  console.error(`Email:    ${email}`);
  if (!process.env.MASTER_ADMIN_PASSWORD) {
    console.error(`Password: ${password}`);
  } else {
    console.error('Password: (provided via MASTER_ADMIN_PASSWORD)');
  }
  console.error(`Algo:     ${algo}`);
  console.error('Reminder: Change this password immediately after first login.');
  console.error('');
  console.log(sql);
}

main().catch((err) => {
  console.error('Generation failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
