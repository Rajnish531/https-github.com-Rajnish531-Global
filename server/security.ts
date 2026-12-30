import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { Request } from 'express';

// =============================================================================
// 1. RBAC ROLES & GRANULAR PERMISSIONS
// =============================================================================

export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'manager'
  | 'content_editor'
  | 'support_agent'
  | 'read_only';

export type AdminPermission =
  | 'overview.view'
  | 'content.edit'
  | 'content.media'
  | 'content.ai'
  | 'pages.manage'
  | 'seo.manage'
  | 'enquiries.view'
  | 'enquiries.manage'
  | 'tickets.view'
  | 'tickets.manage'
  | 'careers.view'
  | 'careers.manage'
  | 'payments.view'
  | 'payments.manage'
  | 'settings.manage'
  | 'users.view'
  | 'users.manage'
  | 'sessions.view'
  | 'sessions.manage'
  | 'audit.view'
  | 'audit.export'
  | 'security.view'
  | 'security.manage';

export const ALL_PERMISSIONS: { key: AdminPermission; label: string; group: string }[] = [
  { key: 'overview.view', label: 'View Dashboard Overview', group: 'General' },
  { key: 'content.edit', label: 'Edit Pages, Portfolio & Blog', group: 'Content' },
  { key: 'content.media', label: 'Manage Media Library', group: 'Content' },
  { key: 'content.ai', label: 'Use AI Content Studio', group: 'Content' },
  { key: 'pages.manage', label: 'Publish / Draft Website Pages', group: 'Content' },
  { key: 'seo.manage', label: 'Manage SEO Settings', group: 'Content' },
  { key: 'enquiries.view', label: 'View Enquiries & Leads', group: 'Operations' },
  { key: 'enquiries.manage', label: 'Update / Delete Enquiries', group: 'Operations' },
  { key: 'tickets.view', label: 'View Support Tickets', group: 'Support' },
  { key: 'tickets.manage', label: 'Resolve / Manage Tickets', group: 'Support' },
  { key: 'careers.view', label: 'View Job Openings & Applicants', group: 'Careers' },
  { key: 'careers.manage', label: 'Manage Jobs & Applications', group: 'Careers' },
  { key: 'payments.view', label: 'View Payments & Subscribers', group: 'Billing' },
  { key: 'payments.manage', label: 'Manage Payments & Gateway', group: 'Billing' },
  { key: 'settings.manage', label: 'Manage Contact & Site Settings', group: 'System' },
  { key: 'users.view', label: 'View Admin Users & Invites', group: 'Security' },
  { key: 'users.manage', label: 'Invite / Edit / Suspend Users', group: 'Security' },
  { key: 'sessions.view', label: 'View Active Sessions', group: 'Security' },
  { key: 'sessions.manage', label: 'Revoke Active Sessions', group: 'Security' },
  { key: 'audit.view', label: 'View Login & Action Audit Logs', group: 'Security' },
  { key: 'audit.export', label: 'Export Audit Logs (CSV)', group: 'Security' },
  { key: 'security.view', label: 'View Security Dashboard', group: 'Security' },
  { key: 'security.manage', label: 'Manage Security & GeoIP Policy', group: 'Security' },
];

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Administrator',
  admin: 'Administrator',
  manager: 'Manager',
  content_editor: 'Content Editor',
  support_agent: 'Technical Support Agent',
  read_only: 'Read Only User',
};

export const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  super_admin: ALL_PERMISSIONS.map((p) => p.key),
  admin: [
    'overview.view',
    'content.edit',
    'content.media',
    'content.ai',
    'pages.manage',
    'seo.manage',
    'enquiries.view',
    'enquiries.manage',
    'tickets.view',
    'tickets.manage',
    'careers.view',
    'careers.manage',
    'payments.view',
    'payments.manage',
    'settings.manage',
  ],
  manager: [
    'overview.view',
    'content.edit',
    'content.media',
    'content.ai',
    'seo.manage',
    'enquiries.view',
    'enquiries.manage',
    'tickets.view',
    'careers.view',
    'careers.manage',
  ],
  content_editor: [
    'overview.view',
    'content.edit',
    'content.media',
    'content.ai',
    'pages.manage',
    'seo.manage',
  ],
  support_agent: [
    'overview.view',
    'enquiries.view',
    'tickets.view',
    'tickets.manage',
  ],
  read_only: [
    'overview.view',
    'enquiries.view',
    'tickets.view',
    'careers.view',
  ],
};

export const VALID_ROLES = Object.keys(ROLE_LABELS) as AdminRole[];
const VALID_PERMISSION_SET = new Set<string>(ALL_PERMISSIONS.map((p) => p.key));

export function isValidRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && value in ROLE_LABELS;
}

export function sanitizePermissionList(value: unknown): AdminPermission[] {
  if (!Array.isArray(value)) return [];
  const out = new Set<AdminPermission>();
  for (const item of value) {
    if (typeof item === 'string' && VALID_PERMISSION_SET.has(item)) {
      out.add(item as AdminPermission);
    }
  }
  return Array.from(out);
}

export interface AdminUserRecord {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: AdminRole;
  extraPermissions: AdminPermission[];
  deniedPermissions: AdminPermission[];
  status: 'active' | 'invited' | 'suspended' | 'deactivated';
  passwordHash: string;
  passwordSalt: string;
  passwordAlgo: 'scrypt';
  passwordChangedAt: string;
  emailVerifiedAt: string | null;
  mfaEnabled: boolean;
  mfaEnrolledAt: string | null;
  mfaForceEnrollment: boolean;
  /** AES-256-GCM encrypted Base32 TOTP secret (iv:tag:ciphertext) */
  mfaSecretEnc: string | null;
  /** Last accepted TOTP 30-second window counter (prevents replay) */
  mfaLastStep: number | null;
  /** Pending enrollment secret before first successful 6-digit verify */
  mfaPendingSecretEnc: string | null;
  recoveryCodes: { hash: string; usedAt: string | null }[];
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  lastLoginIp: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface AdminInvitationRecord {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  extraPermissions: AdminPermission[];
  deniedPermissions: AdminPermission[];
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
  createdBy: string;
  createdByName: string;
  usedAt: string | null;
  revokedAt: string | null;
}

export interface PasswordResetRecord {
  id: string;
  userId: string;
  email: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
  requestedBy: string;
  usedAt: string | null;
}

export interface AdminSessionRecord {
  sessionRef: string;
  tokenHash: string;
  userId: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  reauthVerifiedAt: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
  ipAddress: string;
  geo: GeoLocationInfo;
  browserName: string;
  browserVersion: string;
  os: string;
  deviceType: string;
  userAgent: string;
  mfaVerified: boolean;
}

export interface MfaChallengeRecord {
  challengeHash: string;
  userId: string;
  mode: 'verify' | 'enroll';
  expiresAt: string;
  createdAt: string;
  ipAddress: string;
  userAgent: string;
  attempts: number;
}

export interface GeoLocationInfo {
  status: 'ok' | 'private' | 'disabled' | 'unavailable';
  approximate: true;
  label: string;
  country: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
  isp: string | null;
  isProxyOrVpn: boolean | null;
  provider: string;
  lookupAt: string;
}

export type LoginEventType =
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'mfa_success'
  | 'mfa_failure'
  | 'mfa_enrolled'
  | 'password_reset_requested'
  | 'password_changed'
  | 'account_activated'
  | 'account_deactivated'
  | 'account_suspended'
  | 'session_revoked'
  | 'permission_denied'
  | 'suspicious_login';

export interface LoginActivityRecord {
  id: string;
  timestampUtc: string;
  eventType: LoginEventType;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  userRole: AdminRole | null;
  ipAddress: string;
  geo: GeoLocationInfo;
  browserName: string;
  browserVersion: string;
  os: string;
  deviceType: string;
  userAgent: string;
  sessionRef: string | null;
  status: 'success' | 'failed' | 'warning' | 'info';
  mfaStatus: 'verified' | 'failed' | 'pending' | 'required' | 'not_applicable';
  failureReason: string | null;
}

export interface AuditLogRecord {
  id: string;
  sequence: number;
  timestampUtc: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  actorRole: AdminRole | 'system';
  action: string;
  module: string;
  targetType: string;
  targetId: string | null;
  summary: string;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  ipAddress: string;
  approxLocation: string;
  browser: string;
  os: string;
  deviceType: string;
  sessionRef: string | null;
  outcome: 'success' | 'denied' | 'failed';
  prevHash: string;
  entryHash: string;
}

export type GeoIpProvider = 'disabled' | 'ipwho' | 'ipapi' | 'ipinfo' | 'cloudflare_header';

export interface SecuritySettingsRecord {
  displayTimezone: string;
  sessionIdleMinutes: number;
  sessionAbsoluteHours: number;
  reauthWindowMinutes: number;
  maxFailedAttempts: number;
  lockoutMinutes: number;
  enforceMfaForAll: boolean;
  geoIpProvider: GeoIpProvider;
  updatedAt: string;
  updatedBy: string;
}

export interface SecurityStore {
  version: 1;
  users: AdminUserRecord[];
  invitations: AdminInvitationRecord[];
  passwordResets: PasswordResetRecord[];
  sessions: AdminSessionRecord[];
  mfaChallenges: MfaChallengeRecord[];
  loginActivity: LoginActivityRecord[];
  auditLogs: AuditLogRecord[];
  settings: SecuritySettingsRecord;
}

export const DEFAULT_SECURITY_SETTINGS: SecuritySettingsRecord = {
  displayTimezone: 'Asia/Kolkata',
  sessionIdleMinutes: 480,
  sessionAbsoluteHours: 168,
  reauthWindowMinutes: 60,
  maxFailedAttempts: 5,
  lockoutMinutes: 10,
  enforceMfaForAll: false,
  geoIpProvider: 'disabled',
  updatedAt: new Date().toISOString(),
  updatedBy: 'system',
};

export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,39}$/;

export function normalizeUsername(value: unknown): string {
  return String(value || '').trim().toLowerCase().slice(0, 40);
}

export function isValidUsername(value: string): boolean {
  return USERNAME_RE.test(value);
}

export function getEffectivePermissions(user: Pick<AdminUserRecord, 'role' | 'extraPermissions' | 'deniedPermissions'>): AdminPermission[] {
  if (user.role === 'super_admin') {
    return ALL_PERMISSIONS.map((p) => p.key);
  }
  const set = new Set<AdminPermission>(ROLE_DEFAULT_PERMISSIONS[user.role] || []);
  for (const extra of user.extraPermissions || []) {
    if (VALID_PERMISSION_SET.has(extra)) set.add(extra);
  }
  for (const denied of user.deniedPermissions || []) {
    set.delete(denied);
  }
  return Array.from(set);
}

export function userHasPermission(user: AdminUserRecord, perm: AdminPermission): boolean {
  return getEffectivePermissions(user).includes(perm);
}

// =============================================================================
// 2. STRONG PASSWORD POLICY & SCRYPT HASHING
// =============================================================================

const COMMON_WEAK_PASSWORDS = new Set([
  'password123!',
  'admin123456!',
  'qwerty12345!',
  'welcome1234!',
  'globalinfosoft1!',
  'letmein1234!',
  'changeme123!',
  'iloveyou123!',
  '123456789012',
]);

export function validateStrongPassword(password: string, email?: string): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (typeof password !== 'string' || password.length < 12) {
    errors.push('Password must be at least 12 characters long.');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Include at least one lowercase letter.');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Include at least one uppercase letter.');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Include at least one number.');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push('Include at least one special character (e.g. !@#$%^&*).');
  }
  if (password.length > 128) {
    errors.push('Password must be 128 characters or fewer.');
  }
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    errors.push('Choose a less common password.');
  }
  if (email) {
    const local = email.toLowerCase().split('@')[0];
    if (local && local.length >= 4 && password.toLowerCase().includes(local)) {
      errors.push('Password must not contain your email username.');
    }
  }
  return { ok: errors.length === 0, errors };
}

export function hashPassword(password: string): { hash: string; salt: string; algo: 'scrypt' } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return { hash: derived.toString('hex'), salt, algo: 'scrypt' };
}

export function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

// =============================================================================
// 3. ENCRYPTION AT REST FOR TOTP SECRETS (AES-256-GCM)
// =============================================================================

// In-memory fallback key when ADMIN_SECURITY_MASTER_KEY is unset in preview.
// Never hardcoded, never persisted to disk, never exposed in API responses.
const EPHEMERAL_RUNTIME_KEY = crypto.randomBytes(32);

export function isMasterKeyConfigured(): boolean {
  return Boolean(process.env.ADMIN_SECURITY_MASTER_KEY && process.env.ADMIN_SECURITY_MASTER_KEY.trim().length >= 16);
}

function getEncryptionKey(): Buffer {
  const raw = process.env.ADMIN_SECURITY_MASTER_KEY?.trim();
  if (raw && raw.length >= 16) {
    return crypto.createHash('sha256').update(raw).digest();
  }
  return EPHEMERAL_RUNTIME_KEY;
}

export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string): string | null {
  try {
    const parts = payload.split(':');
    if (parts.length !== 3) return null;
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const ciphertext = Buffer.from(parts[2], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

// =============================================================================
// 4. TOTP (RFC 6238) + ONE-TIME RECOVERY CODES
// =============================================================================

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function buildTotpUri(email: string, secretBase32: string, issuer = 'Global Infosoft Admin'): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secretBase32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function computeTotpCode(secretBase32: string, stepCounter: number): string {
  const key = base32Decode(secretBase32);
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(stepCounter / 0x100000000);
  const low = stepCounter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binCode % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(
  secretBase32: string,
  submittedCode: string,
  lastAcceptedStep: number | null,
  windowSteps = 1,
  nowMs = Date.now()
): { valid: boolean; step: number | null } {
  const clean = String(submittedCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return { valid: false, step: null };
  const currentStep = Math.floor(nowMs / 1000 / 30);

  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const candidateStep = currentStep + delta;
    if (lastAcceptedStep !== null && candidateStep <= lastAcceptedStep) {
      continue;
    }
    const expected = computeTotpCode(secretBase32, candidateStep);
    const a = Buffer.from(clean, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { valid: true, step: candidateStep };
    }
  }
  return { valid: false, step: null };
}

export function generateRecoveryCodes(userId: string, count = 10): {
  plain: string[];
  hashed: { hash: string; usedAt: string | null }[];
} {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const plain: string[] = [];
  const hashed: { hash: string; usedAt: string | null }[] = [];

  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(8);
    let code = '';
    for (let j = 0; j < 8; j++) {
      code += chars[bytes[j] % chars.length];
      if (j === 3) code += '-';
    }
    plain.push(code);
    hashed.push({ hash: hashRecoveryCode(userId, code), usedAt: null });
  }
  return { plain, hashed };
}

export function hashRecoveryCode(userId: string, code: string): string {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return sha256Hex(`${userId}:recovery:${normalized}`);
}

// =============================================================================
// 5. TRUSTED PROXY IP RESOLUTION & USER-AGENT PARSER
// =============================================================================

export function getTrustedProxyMode(): string {
  const envVal = (process.env.TRUSTED_PROXY_IPS || process.env.TRUST_PROXY || '').trim();
  if (!envVal || envVal === 'false' || envVal === '0') return 'direct-socket';
  if (envVal.toLowerCase() === 'cloudflare') return 'cloudflare';
  return `trusted-proxy (${envVal.slice(0, 32)})`;
}

function normalizeIpCandidate(raw: string): string | null {
  let clean = raw.trim();
  if (!clean) return null;
  if (clean.startsWith('::ffff:') && net.isIPv4(clean.slice(7))) {
    clean = clean.slice(7);
  }
  return net.isIP(clean) ? clean : null;
}

export function getTrustedClientIp(req: Request): string {
  const socketIp = normalizeIpCandidate(req.socket?.remoteAddress || '') || '0.0.0.0';
  const proxyCfg = (process.env.TRUSTED_PROXY_IPS || process.env.TRUST_PROXY || '').trim();

  if (!proxyCfg || proxyCfg === 'false' || proxyCfg === '0') {
    return socketIp;
  }

  // Only accept forwarding headers when explicit proxy configuration is present
  const allowedProxies = proxyCfg
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const trustAllExplicit = allowedProxies.includes('true') || allowedProxies.includes('1') || allowedProxies.includes('cloudflare');
  const trustedPeer = trustAllExplicit || allowedProxies.includes(socketIp);

  if (!trustedPeer) {
    return socketIp;
  }

  if (allowedProxies.includes('cloudflare')) {
    const cfIp = String(req.headers['cf-connecting-ip'] || '');
    const parsedCf = normalizeIpCandidate(cfIp);
    if (parsedCf) return parsedCf;
  }

  const hopsNum = Number.isInteger(Number(proxyCfg)) && Number(proxyCfg) > 0 ? Number(proxyCfg) : 1;
  const xff = String(req.headers['x-forwarded-for'] || '');
  if (xff) {
    const chain = xff
      .split(',')
      .map((part) => normalizeIpCandidate(part))
      .filter((v): v is string => v !== null);
    if (chain.length > 0) {
      const idx = Math.max(0, chain.length - hopsNum);
      return chain[idx];
    }
  }

  return socketIp;
}

export interface ParsedUserAgent {
  browserName: string;
  browserVersion: string;
  os: string;
  deviceType: 'Desktop' | 'Mobile' | 'Tablet' | 'Bot' | 'Unknown';
  sanitizedUa: string;
}

export function parseUserAgent(rawUa: string | undefined): ParsedUserAgent {
  const ua = String(rawUa || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 320);
  if (!ua) {
    return { browserName: 'Unknown', browserVersion: '', os: 'Unknown', deviceType: 'Unknown', sanitizedUa: '' };
  }

  let browserName = 'Unknown';
  let browserVersion = '';
  const edge = ua.match(/Edg(?:A|iOS)?\/([\d.]+)/);
  const opr = ua.match(/OPR\/([\d.]+)/);
  const chrome = ua.match(/Chrome\/([\d.]+)/);
  const firefox = ua.match(/Firefox\/([\d.]+)/);
  const safari = ua.match(/Version\/([\d.]+).*Safari\//);
  const curl = ua.match(/curl\/([\d.]+)/i);

  if (edge) {
    browserName = 'Microsoft Edge';
    browserVersion = edge[1];
  } else if (opr) {
    browserName = 'Opera';
    browserVersion = opr[1];
  } else if (chrome && !/Chromium/.test(ua)) {
    browserName = 'Google Chrome';
    browserVersion = chrome[1];
  } else if (firefox) {
    browserName = 'Mozilla Firefox';
    browserVersion = firefox[1];
  } else if (safari) {
    browserName = 'Safari';
    browserVersion = safari[1];
  } else if (curl) {
    browserName = 'curl';
    browserVersion = curl[1];
  }

  let os = 'Unknown';
  if (/Windows NT 10\.0/.test(ua)) os = 'Windows 10/11';
  else if (/Windows NT/.test(ua)) os = 'Windows';
  else if (/Mac OS X ([\d_]+)/.test(ua)) {
    const m = ua.match(/Mac OS X ([\d_]+)/);
    os = m ? `macOS ${m[1].replace(/_/g, '.')}` : 'macOS';
  } else if (/Android ([\d.]+)/.test(ua)) {
    const m = ua.match(/Android ([\d.]+)/);
    os = m ? `Android ${m[1]}` : 'Android';
  } else if (/iPhone OS ([\d_]+)/.test(ua)) {
    const m = ua.match(/iPhone OS ([\d_]+)/);
    os = m ? `iOS ${m[1].replace(/_/g, '.')}` : 'iOS';
  } else if (/iPad.*OS ([\d_]+)/.test(ua)) {
    const m = ua.match(/iPad.*OS ([\d_]+)/);
    os = m ? `iPadOS ${m[1].replace(/_/g, '.')}` : 'iPadOS';
  } else if (/Linux/.test(ua)) os = 'Linux';
  else if (/CrOS/.test(ua)) os = 'ChromeOS';

  let deviceType: ParsedUserAgent['deviceType'] = 'Desktop';
  if (/bot|crawler|spider|headless|curl|postman/i.test(ua)) deviceType = 'Bot';
  else if (/iPad|Tablet/i.test(ua)) deviceType = 'Tablet';
  else if (/Mobile|iPhone|Android/i.test(ua)) deviceType = 'Mobile';

  return { browserName, browserVersion, os, deviceType, sanitizedUa: ua };
}

// =============================================================================
// 6. SSRF-SAFE APPROXIMATE GEOIP LOOKUP
// =============================================================================

export function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip || ip === '0.0.0.0' || ip === '::1') return true;
  if (ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (/^(fc|fd|fe80):/i.test(ip)) return true;
  return false;
}

export async function resolveApproximateGeoLocation(
  ip: string,
  provider: GeoIpProvider,
  req?: Request
): Promise<GeoLocationInfo> {
  const nowIso = new Date().toISOString();

  if (isPrivateOrLoopbackIp(ip)) {
    return {
      status: 'private',
      approximate: true,
      label: 'Local / Private Network',
      country: null,
      region: null,
      city: null,
      timezone: null,
      isp: 'Private Network',
      isProxyOrVpn: null,
      provider: 'local-check',
      lookupAt: nowIso,
    };
  }

  if (provider === 'cloudflare_header' && req) {
    const country = String(req.headers['cf-ipcountry'] || '').trim().slice(0, 60) || null;
    const region = String(req.headers['cf-region'] || '').trim().slice(0, 80) || null;
    const city = String(req.headers['cf-ipcity'] || '').trim().slice(0, 80) || null;
    const tz = String(req.headers['cf-timezone'] || '').trim().slice(0, 60) || null;
    if (country || city) {
      return {
        status: 'ok',
        approximate: true,
        label: [city, region, country].filter(Boolean).join(', ') + ' (Approximate IP Location)',
        country,
        region,
        city,
        timezone: tz,
        isp: null,
        isProxyOrVpn: null,
        provider: 'cloudflare_header',
        lookupAt: nowIso,
      };
    }
  }

  if (provider === 'disabled' || provider === 'cloudflare_header') {
    return {
      status: 'disabled',
      approximate: true,
      label: 'Location unavailable (GeoIP lookup disabled)',
      country: null,
      region: null,
      city: null,
      timezone: null,
      isp: null,
      isProxyOrVpn: null,
      provider,
      lookupAt: nowIso,
    };
  }

  // Strictly validate IP before outbound lookup (prevents SSRF / path manipulation)
  if (!net.isIP(ip)) {
    return {
      status: 'unavailable',
      approximate: true,
      label: 'Location unavailable',
      country: null,
      region: null,
      city: null,
      timezone: null,
      isp: null,
      isProxyOrVpn: null,
      provider,
      lookupAt: nowIso,
    };
  }

  const encodedIp = encodeURIComponent(ip);
  const apiKey = (process.env.GEOIP_API_KEY || '').trim();
  if (!apiKey) {
    return {
      status: 'disabled',
      approximate: true,
      label: 'GeoIP disabled (GEOIP_API_KEY not configured)',
      country: null,
      region: null,
      city: null,
      timezone: null,
      isp: null,
      isProxyOrVpn: null,
      provider: 'disabled',
      lookupAt: nowIso,
    };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    let url = '';
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (provider === 'ipwho') {
      url = `https://ipwho.is/${encodedIp}`;
    } else if (provider === 'ipapi') {
      url = `https://ipapi.co/${encodedIp}/json/`;
    } else if (provider === 'ipinfo') {
      url = `https://ipinfo.io/${encodedIp}/json`;
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    }

    const res = await fetch(url, { signal: controller.signal, headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Record<string, unknown>;

    const country = String(data.country || data.country_name || '').trim() || null;
    const region = String(data.region || '').trim() || null;
    const city = String(data.city || '').trim() || null;
    const timezone =
      typeof data.timezone === 'object' && data.timezone !== null && 'id' in data.timezone
        ? String((data.timezone as { id?: unknown }).id || '').trim() || null
        : String(data.timezone || '').trim() || null;
    const isp =
      typeof data.connection === 'object' && data.connection !== null && 'isp' in data.connection
        ? String((data.connection as { isp?: unknown }).isp || '').trim() || null
        : String(data.org || '').trim() || null;
    const securityObj = typeof data.security === 'object' && data.security !== null ? (data.security as Record<string, unknown>) : null;
    const isProxyOrVpn =
      securityObj && (typeof securityObj.vpn === 'boolean' || typeof securityObj.proxy === 'boolean')
        ? Boolean(securityObj.vpn || securityObj.proxy)
        : null;

    if (!country && !city) {
      throw new Error('Empty GeoIP result');
    }

    return {
      status: 'ok',
      approximate: true,
      label: `${[city, region, country].filter(Boolean).join(', ')}`,
      country,
      region,
      city,
      timezone,
      isp,
      isProxyOrVpn,
      provider,
      lookupAt: nowIso,
    };
  } catch {
    return {
      status: 'unavailable',
      approximate: true,
      label: 'Location unavailable',
      country: null,
      region: null,
      city: null,
      timezone: null,
      isp: null,
      isProxyOrVpn: null,
      provider,
      lookupAt: nowIso,
    };
  } finally {
    clearTimeout(timeout);
  }
}

// =============================================================================
// 7. SECRET REDACTION & SHA-256 HASH-CHAINED AUDIT LOGGING
// =============================================================================

const SENSITIVE_KEY_PATTERN =
  /password|passcode|secret|totp|recovery|mfa.?code|token|cookie|authorization|api.?key|salt|hash|credential/i;

export function redactSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 5) return '[Truncated]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return value.length > 500 ? `${value.slice(0, 500)}…` : value;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 40).map((item) => redactSensitiveData(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitiveData(v, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

export function computeAuditEntryHash(entry: Omit<AuditLogRecord, 'entryHash'>): string {
  const canonical = JSON.stringify({
    sequence: entry.sequence,
    timestampUtc: entry.timestampUtc,
    actorId: entry.actorId,
    actorEmail: entry.actorEmail,
    actorRole: entry.actorRole,
    action: entry.action,
    module: entry.module,
    targetType: entry.targetType,
    targetId: entry.targetId,
    summary: entry.summary,
    beforeState: entry.beforeState,
    afterState: entry.afterState,
    ipAddress: entry.ipAddress,
    outcome: entry.outcome,
    prevHash: entry.prevHash,
  });
  return sha256Hex(canonical);
}

export function verifyAuditChain(logs: AuditLogRecord[]): {
  valid: boolean;
  totalEntries: number;
  brokenAtSequence: number | null;
} {
  // Logs are stored newest-first in the array; verify oldest-to-newest
  const chronological = [...logs].sort((a, b) => a.sequence - b.sequence);
  let expectedPrev = 'GENESIS';
  for (const entry of chronological) {
    if (entry.prevHash !== expectedPrev) {
      return { valid: false, totalEntries: chronological.length, brokenAtSequence: entry.sequence };
    }
    const { entryHash, ...rest } = entry;
    const recomputed = computeAuditEntryHash(rest);
    if (recomputed !== entryHash) {
      return { valid: false, totalEntries: chronological.length, brokenAtSequence: entry.sequence };
    }
    expectedPrev = entryHash;
  }
  return { valid: true, totalEntries: chronological.length, brokenAtSequence: null };
}

// =============================================================================
// 8. ATOMIC SERVER-SIDE JSON PERSISTENCE
// =============================================================================

export class SecurityDataStore {
  private readonly filePath: string;
  private readonly dirPath: string;
  private cache: SecurityStore | null = null;
  private cacheMtimeMs: number | null = null;
  private cacheSize: number | null = null;

  constructor(dataDir?: string) {
    this.dirPath = dataDir || path.resolve(import.meta.dirname, '..', 'data');
    this.filePath = path.join(this.dirPath, 'admin-security.json');
  }

  public load(): SecurityStore {
    let stat: fs.Stats | null = null;
    try {
      if (fs.existsSync(this.filePath)) {
        stat = fs.statSync(this.filePath);
      }
    } catch {
      stat = null;
    }

    if (
      this.cache &&
      stat &&
      this.cacheMtimeMs === stat.mtimeMs &&
      this.cacheSize === stat.size
    ) {
      return this.cache;
    }

    try {
      if (stat) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as Partial<SecurityStore>;
        this.cache = {
          version: 1,
          users: Array.isArray(parsed.users) ? parsed.users : [],
          invitations: Array.isArray(parsed.invitations) ? parsed.invitations : [],
          passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
          mfaChallenges: Array.isArray(parsed.mfaChallenges) ? parsed.mfaChallenges : [],
          loginActivity: Array.isArray(parsed.loginActivity) ? parsed.loginActivity : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          settings: { ...DEFAULT_SECURITY_SETTINGS, ...(parsed.settings || {}) },
        };
        this.cacheMtimeMs = stat.mtimeMs;
        this.cacheSize = stat.size;
        return this.cache;
      }
    } catch (err) {
      console.error('[SecurityStore] Failed to load security store:', err instanceof Error ? err.message : err);
    }
    this.cache = {
      version: 1,
      users: [],
      invitations: [],
      passwordResets: [],
      sessions: [],
      mfaChallenges: [],
      loginActivity: [],
      auditLogs: [],
      settings: { ...DEFAULT_SECURITY_SETTINGS },
    };
    this.cacheMtimeMs = null;
    this.cacheSize = null;
    return this.cache;
  }

  public save(store: SecurityStore): void {
    this.cache = store;
    if (!fs.existsSync(this.dirPath)) {
      fs.mkdirSync(this.dirPath, { recursive: true, mode: 0o700 });
    }
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, this.filePath);
    try {
      const stat = fs.statSync(this.filePath);
      this.cacheMtimeMs = stat.mtimeMs;
      this.cacheSize = stat.size;
    } catch {
      this.cacheMtimeMs = null;
      this.cacheSize = null;
    }
  }

  public appendLoginEvent(
    store: SecurityStore,
    event: Omit<LoginActivityRecord, 'id' | 'timestampUtc'>
  ): LoginActivityRecord {
    const record: LoginActivityRecord = {
      id: generateId('LOG'),
      timestampUtc: new Date().toISOString(),
      ...event,
      failureReason: event.failureReason ? String(event.failureReason).slice(0, 200) : null,
    };
    store.loginActivity.unshift(record);
    if (store.loginActivity.length > 2000) {
      store.loginActivity.length = 2000;
    }
    return record;
  }

  public appendAuditLog(
    store: SecurityStore,
    input: {
      actor: Pick<AdminUserRecord, 'id' | 'name' | 'email' | 'role'> | null;
      action: string;
      module: string;
      targetType: string;
      targetId?: string | null;
      summary: string;
      beforeState?: Record<string, unknown> | null;
      afterState?: Record<string, unknown> | null;
      ipAddress: string;
      approxLocation: string;
      browser: string;
      os: string;
      deviceType: string;
      sessionRef?: string | null;
      outcome: 'success' | 'denied' | 'failed';
    }
  ): AuditLogRecord {
    const prev = store.auditLogs[0];
    const sequence = prev ? prev.sequence + 1 : 1;
    const prevHash = prev ? prev.entryHash : 'GENESIS';

    const base: Omit<AuditLogRecord, 'entryHash'> = {
      id: generateId('AUD'),
      sequence,
      timestampUtc: new Date().toISOString(),
      actorId: input.actor?.id || null,
      actorName: input.actor?.name || 'System',
      actorEmail: input.actor?.email || 'system@globalinfosofts.com',
      actorRole: input.actor?.role || 'system',
      action: input.action.slice(0, 80),
      module: input.module.slice(0, 60),
      targetType: input.targetType.slice(0, 60),
      targetId: input.targetId ? String(input.targetId).slice(0, 80) : null,
      summary: String(input.summary).slice(0, 400),
      beforeState: input.beforeState ? (redactSensitiveData(input.beforeState) as Record<string, unknown>) : null,
      afterState: input.afterState ? (redactSensitiveData(input.afterState) as Record<string, unknown>) : null,
      ipAddress: input.ipAddress,
      approxLocation: input.approxLocation,
      browser: input.browser,
      os: input.os,
      deviceType: input.deviceType,
      sessionRef: input.sessionRef || null,
      outcome: input.outcome,
      prevHash,
    };

    const record: AuditLogRecord = { ...base, entryHash: computeAuditEntryHash(base) };
    store.auditLogs.unshift(record);
    if (store.auditLogs.length > 5000) {
      // Keep genesis continuity note if pruning is ever triggered
      store.auditLogs.length = 5000;
    }
    return record;
  }
}

export function sanitizeUserForClient(user: AdminUserRecord) {
  return {
    id: user.id,
    name: user.name,
    username: user.username || user.email.split('@')[0],
    email: user.email,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role],
    extraPermissions: user.extraPermissions,
    deniedPermissions: user.deniedPermissions,
    effectivePermissions: getEffectivePermissions(user),
    status: user.status,
    passwordChangedAt: user.passwordChangedAt,
    emailVerifiedAt: user.emailVerifiedAt,
    mfaEnabled: user.mfaEnabled,
    mfaEnrolledAt: user.mfaEnrolledAt,
    mfaForceEnrollment: user.mfaForceEnrollment,
    remainingRecoveryCodes: user.recoveryCodes.filter((r) => !r.usedAt).length,
    failedLoginAttempts: user.failedLoginAttempts,
    lockedUntil: user.lockedUntil,
    lastLoginAt: user.lastLoginAt,
    lastLoginIp: user.lastLoginIp,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    createdBy: user.createdBy,
  };
}

export function sanitizeSessionForClient(session: AdminSessionRecord, currentSessionRef?: string) {
  return {
    sessionRef: session.sessionRef,
    userId: session.userId,
    createdAt: session.createdAt,
    lastSeenAt: session.lastSeenAt,
    expiresAt: session.expiresAt,
    reauthVerifiedAt: session.reauthVerifiedAt,
    revokedAt: session.revokedAt,
    revokeReason: session.revokeReason,
    ipAddress: session.ipAddress,
    geo: session.geo,
    browserName: session.browserName,
    browserVersion: session.browserVersion,
    os: session.os,
    deviceType: session.deviceType,
    userAgent: session.userAgent,
    mfaVerified: session.mfaVerified,
    isCurrent: currentSessionRef ? session.sessionRef === currentSessionRef : false,
  };
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
