/**
 * One-time secure CLI bootstrap for the Global Infosoft Master Super Admin account.
 *
 * Usage:
 *   npx tsx scripts/bootstrap-master-admin.ts                 # Creates initial Master Super Admin ONLY if none exists
 *   npx tsx scripts/bootstrap-master-admin.ts --reset-master  # Resets password & disables MFA on the existing Super Admin
 *
 * Optional environment overrides (never commit secrets):
 *   MASTER_ADMIN_USER_ID  Custom initial User ID (3–40 chars: a-z, 0-9, ., -, _)
 *   MASTER_ADMIN_EMAIL    Custom initial email address
 *   MASTER_ADMIN_NAME     Full display name
 *
 * Prints generated credentials ONCE to stdout and NEVER writes plaintext passwords to disk.
 */
import crypto from 'node:crypto';
import {
  SecurityDataStore,
  generateId,
  hashPassword,
  isValidUsername,
  normalizeUsername,
  type AdminUserRecord,
} from '../server/security.ts';

function generateStrongPassword(length = 20): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-_';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

const resetMaster = process.argv.includes('--reset-master');
const storeInstance = new SecurityDataStore();
const store = storeInstance.load();

// Relax policy defaults for simple login (5 attempts / 10-min throttle, no mandatory MFA)
store.settings.enforceMfaForAll = false;
store.settings.maxFailedAttempts = 5;
store.settings.lockoutMinutes = 10;
store.settings.sessionIdleMinutes = Math.max(store.settings.sessionIdleMinutes || 0, 480);
store.settings.sessionAbsoluteHours = Math.max(store.settings.sessionAbsoluteHours || 0, 168);

const existingSuperAdmin = store.users.find((u) => u.role === 'super_admin' && u.status === 'active');

if (existingSuperAdmin && !resetMaster) {
  storeInstance.save(store);
  console.log('SUPER_ADMIN_ALREADY_EXISTS');
  console.log(`Account ID: ${existingSuperAdmin.id}`);
  console.log(`Name:       ${existingSuperAdmin.name}`);
  console.log(`User ID:    ${existingSuperAdmin.username || existingSuperAdmin.email.split('@')[0]}`);
  console.log(`Email:      ${existingSuperAdmin.email}`);
  console.log('No duplicate account was created. Pass --reset-master only if you explicitly want to rotate its credentials and clear MFA.');
  process.exit(0);
}

const nowIso = new Date().toISOString();
const generatedPassword = generateStrongPassword(20);
const { hash, salt, algo } = hashPassword(generatedPassword);

const desiredUserId = process.env.MASTER_ADMIN_USER_ID
  ? normalizeUsername(process.env.MASTER_ADMIN_USER_ID)
  : existingSuperAdmin?.username || `gi-master-${crypto.randomBytes(2).toString('hex')}`;

if (!isValidUsername(desiredUserId)) {
  console.error('Invalid MASTER_ADMIN_USER_ID (use 3–40 chars: letters, numbers, dot, dash, underscore).');
  process.exit(1);
}

if (existingSuperAdmin && resetMaster) {
  existingSuperAdmin.username = desiredUserId;
  if (process.env.MASTER_ADMIN_EMAIL?.trim()) {
    existingSuperAdmin.email = process.env.MASTER_ADMIN_EMAIL.trim().toLowerCase();
  }
  if (process.env.MASTER_ADMIN_NAME?.trim()) {
    existingSuperAdmin.name = process.env.MASTER_ADMIN_NAME.trim();
  }
  existingSuperAdmin.passwordHash = hash;
  existingSuperAdmin.passwordSalt = salt;
  existingSuperAdmin.passwordAlgo = algo;
  existingSuperAdmin.passwordChangedAt = nowIso;
  existingSuperAdmin.mfaEnabled = false;
  existingSuperAdmin.mfaForceEnrollment = false;
  existingSuperAdmin.mfaSecretEnc = null;
  existingSuperAdmin.mfaPendingSecretEnc = null;
  existingSuperAdmin.mfaLastStep = null;
  existingSuperAdmin.recoveryCodes = [];
  existingSuperAdmin.failedLoginAttempts = 0;
  existingSuperAdmin.lockedUntil = null;
  existingSuperAdmin.status = 'active';
  existingSuperAdmin.updatedAt = nowIso;

  // Revoke prior sessions cleanly
  for (const s of store.sessions) {
    if (s.userId === existingSuperAdmin.id && !s.revokedAt) {
      s.revokedAt = nowIso;
      s.revokeReason = 'Master admin credentials rotated via CLI bootstrap';
    }
  }

  storeInstance.save(store);
  console.log('=== MASTER SUPER ADMIN ROTATED (SHOWN ONCE) ===');
  console.log(`User ID:  ${existingSuperAdmin.username}`);
  console.log(`Email:    ${existingSuperAdmin.email}`);
  console.log(`Password: ${generatedPassword}`);
  console.log('MFA:      Disabled (direct User ID / Email + Password login)');
  process.exit(0);
}

const name = (process.env.MASTER_ADMIN_NAME || 'Global Infosoft Master Admin').trim();
const email = (process.env.MASTER_ADMIN_EMAIL || 'admin@globalinfosofts.com').trim().toLowerCase();

const newUser: AdminUserRecord = {
  id: generateId('USR'),
  name,
  username: desiredUserId,
  email,
  role: 'super_admin',
  extraPermissions: [],
  deniedPermissions: [],
  status: 'active',
  passwordHash: hash,
  passwordSalt: salt,
  passwordAlgo: algo,
  passwordChangedAt: nowIso,
  emailVerifiedAt: nowIso,
  mfaEnabled: false,
  mfaEnrolledAt: null,
  mfaForceEnrollment: false,
  mfaSecretEnc: null,
  mfaLastStep: null,
  mfaPendingSecretEnc: null,
  recoveryCodes: [],
  failedLoginAttempts: 0,
  lockedUntil: null,
  lastLoginAt: null,
  lastLoginIp: null,
  createdAt: nowIso,
  updatedAt: nowIso,
  createdBy: 'cli-bootstrap',
};

store.users.push(newUser);
storeInstance.save(store);

console.log('=== INITIAL MASTER SUPER ADMIN CREATED (SHOWN ONCE) ===');
console.log(`User ID:  ${newUser.username}`);
console.log(`Email:    ${newUser.email}`);
console.log(`Password: ${generatedPassword}`);
console.log('MFA:      Disabled (direct User ID / Email + Password login)');
