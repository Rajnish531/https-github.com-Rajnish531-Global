/**
 * Shared Authentication, RBAC, Session, and Audit helpers for Cloudflare Workers.
 * Uses Cloudflare D1 (env.DB) tables: admin_users, admin_sessions, admin_login_activity,
 * and admin_audit_logs.
 */
import {
  MAX_FAILED_LOGIN_ATTEMPTS,
  SESSION_TTL_HOURS,
  THROTTLE_MINUTES,
  buildSessionCookie,
  extractSessionToken,
  getClientIp,
  getDefaultTimezone,
  isGeoIpConfigured,
  jsonError,
  jsonResponse,
  type CfEnv,
} from './env.ts';
import {
  generateId,
  generateSessionToken,
  hashPasswordPbkdf2,
  sha256Hex,
  verifyPasswordHash,
} from './crypto.ts';
import { d1Insert, d1Select, d1Update } from './d1.ts';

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
  { key: 'overview.view', label: 'View Admin Overview', group: 'General' },
  { key: 'content.edit', label: 'Edit Pages, Portfolio, Blog & Reviews', group: 'Content' },
  { key: 'content.media', label: 'Upload & Manage Media Library', group: 'Content' },
  { key: 'content.ai', label: 'Use AI Content Studio', group: 'Content' },
  { key: 'pages.manage', label: 'Publish / Hide Website Pages', group: 'Content' },
  { key: 'seo.manage', label: 'Edit Global SEO Metadata', group: 'Content' },
  { key: 'enquiries.view', label: 'View Enquiries & Leads', group: 'Operations' },
  { key: 'enquiries.manage', label: 'Update & Delete Enquiries', group: 'Operations' },
  { key: 'tickets.view', label: 'View Support Tickets', group: 'Operations' },
  { key: 'tickets.manage', label: 'Create, Resolve & Delete Tickets', group: 'Operations' },
  { key: 'careers.view', label: 'View Jobs & Applications', group: 'Operations' },
  { key: 'careers.manage', label: 'Manage Jobs & Applications', group: 'Operations' },
  { key: 'payments.view', label: 'View Payments & Subscribers', group: 'Finance' },
  { key: 'payments.manage', label: 'Manage Payments, Gateway & Subscribers', group: 'Finance' },
  { key: 'settings.manage', label: 'Edit Site Contact & Settings', group: 'Configuration' },
  { key: 'users.view', label: 'View Admin Users', group: 'Admin Management' },
  { key: 'users.manage', label: 'Create, Edit, Reset & Delete Admin Users', group: 'Admin Management' },
  { key: 'sessions.view', label: 'View Active Sessions', group: 'Admin Management' },
  { key: 'sessions.manage', label: 'Revoke Active Sessions', group: 'Admin Management' },
  { key: 'audit.view', label: 'View Activity & Audit Logs', group: 'Admin Management' },
  { key: 'audit.export', label: 'Export Audit Logs', group: 'Admin Management' },
  { key: 'security.view', label: 'View Security Overview', group: 'Admin Management' },
  { key: 'security.manage', label: 'Manage Security Settings', group: 'Admin Management' },
];

const VALID_PERM_SET = new Set<string>(ALL_PERMISSIONS.map((p) => p.key));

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
  support_agent: ['overview.view', 'enquiries.view', 'tickets.view', 'tickets.manage'],
  read_only: ['overview.view', 'enquiries.view', 'tickets.view', 'careers.view', 'payments.view'],
};

export function isValidRole(role: unknown): role is AdminRole {
  return typeof role === 'string' && role in ROLE_LABELS;
}

export function sanitizePermissions(list: unknown): AdminPermission[] {
  if (!Array.isArray(list)) return [];
  const out = new Set<AdminPermission>();
  for (const item of list) {
    if (typeof item === 'string' && VALID_PERM_SET.has(item)) {
      out.add(item as AdminPermission);
    }
  }
  return Array.from(out);
}

export interface DbAdminUser {
  id: string;
  name: string;
  username: string | null;
  email: string;
  role: AdminRole;
  extra_permissions: string[];
  denied_permissions: string[];
  status: 'active' | 'invited' | 'suspended' | 'deactivated';
  password_hash: string;
  password_salt: string;
  password_algo: string;
  password_changed_at: string;
  must_change_password?: boolean;
  email_verified_at: string | null;
  mfa_enabled: boolean;
  mfa_enrolled_at: string | null;
  mfa_force_enrollment: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  last_login_at: string | null;
  last_login_ip: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface DbAdminSession {
  session_ref: string;
  token_hash: string;
  user_id: string;
  ip_address: string;
  geo_label: string | null;
  geo_country: string | null;
  geo_region: string | null;
  geo_city: string | null;
  geo_isp: string | null;
  geo_provider: string | null;
  browser_name: string | null;
  browser_version: string | null;
  os: string | null;
  device_type: string | null;
  user_agent: string | null;
  mfa_verified: boolean;
  reauth_verified_at: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  revoked_at: string | null;
  revoke_reason: string | null;
}

export function getEffectivePermissions(user: DbAdminUser): AdminPermission[] {
  if (user.role === 'super_admin') {
    return ALL_PERMISSIONS.map((p) => p.key);
  }
  const perms = new Set<AdminPermission>(ROLE_DEFAULT_PERMISSIONS[user.role] || []);
  for (const extra of user.extra_permissions || []) {
    if (VALID_PERM_SET.has(extra)) perms.add(extra as AdminPermission);
  }
  for (const denied of user.denied_permissions || []) {
    perms.delete(denied as AdminPermission);
  }
  return Array.from(perms);
}

export function userHasPermission(user: DbAdminUser, perm: AdminPermission): boolean {
  if (user.role === 'super_admin') return true;
  return getEffectivePermissions(user).includes(perm);
}

export function sanitizeUser(user: DbAdminUser) {
  return {
    id: user.id,
    name: user.name,
    username: user.username || user.email.split('@')[0],
    email: user.email,
    role: user.role,
    roleLabel: ROLE_LABELS[user.role] || user.role,
    extraPermissions: user.extra_permissions || [],
    deniedPermissions: user.denied_permissions || [],
    effectivePermissions: getEffectivePermissions(user),
    status: user.status,
    passwordChangedAt: user.password_changed_at,
    mustChangePassword: Boolean(user.must_change_password),
    emailVerifiedAt: user.email_verified_at,
    mfaEnabled: false,
    mfaEnrolledAt: null,
    mfaForceEnrollment: false,
    remainingRecoveryCodes: 0,
    failedLoginAttempts: user.failed_login_attempts || 0,
    lockedUntil: user.locked_until,
    lastLoginAt: user.last_login_at,
    lastLoginIp: user.last_login_ip,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    createdBy: user.created_by || 'system',
  };
}

export function sanitizeSession(session: DbAdminSession, currentRef?: string | null) {
  return {
    sessionRef: session.session_ref,
    userId: session.user_id,
    createdAt: session.created_at,
    lastSeenAt: session.last_seen_at,
    expiresAt: session.expires_at,
    reauthVerifiedAt: session.reauth_verified_at,
    revokedAt: session.revoked_at,
    revokeReason: session.revoke_reason,
    ipAddress: session.ip_address || '127.0.0.1',
    geo: {
      status: session.geo_country ? 'ok' : 'disabled',
      approximate: true as const,
      label: session.geo_label || 'Cloudflare Edge',
      country: session.geo_country,
      region: session.geo_region,
      city: session.geo_city,
      timezone: null,
      isp: session.geo_isp,
      isProxyOrVpn: null,
      provider: session.geo_provider || 'cloudflare',
      lookupAt: session.created_at,
    },
    browserName: session.browser_name || 'Browser',
    browserVersion: session.browser_version || '',
    os: session.os || 'Unknown OS',
    deviceType: session.device_type || 'Desktop',
    userAgent: session.user_agent || '',
    mfaVerified: false,
    isCurrent: currentRef ? session.session_ref === currentRef : false,
  };
}

export function parseUserAgent(uaHeader: string | null) {
  const ua = (uaHeader || '').slice(0, 300);
  let browserName = 'Browser';
  let browserVersion = '';
  if (/Edg\/(\d+)/.test(ua)) {
    browserName = 'Edge';
    browserVersion = RegExp.$1;
  } else if (/Chrome\/(\d+)/.test(ua)) {
    browserName = 'Chrome';
    browserVersion = RegExp.$1;
  } else if (/Firefox\/(\d+)/.test(ua)) {
    browserName = 'Firefox';
    browserVersion = RegExp.$1;
  } else if (/Version\/(\d+).*Safari/.test(ua)) {
    browserName = 'Safari';
    browserVersion = RegExp.$1;
  }

  let os = 'Unknown OS';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad/i.test(ua)) os = 'iOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  const deviceType = /Mobile|Android|iPhone/i.test(ua)
    ? 'Mobile'
    : /iPad|Tablet/i.test(ua)
      ? 'Tablet'
      : 'Desktop';

  return { browserName, browserVersion, os, deviceType, sanitizedUa: ua };
}

export function geoFromRequest(request: Request, env?: CfEnv) {
  if (!env || !isGeoIpConfigured(env)) {
    return {
      status: 'disabled' as const,
      approximate: true as const,
      label: 'GeoIP disabled (GEOIP_API_KEY not configured)',
      country: null,
      region: null,
      city: null,
      isp: null,
      provider: 'disabled',
    };
  }
  const cf = (request as Request & { cf?: { country?: string; region?: string; city?: string; asOrganization?: string } }).cf;
  const country = cf?.country || request.headers.get('cf-ipcountry') || null;
  const region = cf?.region || null;
  const city = cf?.city || null;
  const isp = cf?.asOrganization || null;
  const label = [city, region, country].filter(Boolean).join(', ') || 'Unknown Location';
  return {
    status: country ? ('ok' as const) : ('disabled' as const),
    approximate: true as const,
    label,
    country,
    region,
    city,
    isp,
    provider: 'cloudflare',
  };
}

export async function logLoginEvent(
  env: CfEnv,
  request: Request,
  data: {
    eventType: string;
    user: DbAdminUser | null;
    emailAttempt?: string | null;
    sessionRef?: string | null;
    status: 'success' | 'failed' | 'warning' | 'info';
    failureReason?: string | null;
  }
): Promise<void> {
  try {
    const ip = getClientIp(request, env);
    const ua = parseUserAgent(request.headers.get('user-agent'));
    const geo = geoFromRequest(request, env);
    await d1Insert(env, 'admin_login_activity', {
      id: generateId('LOG'),
      timestamp_utc: new Date().toISOString(),
      event_type: data.eventType,
      user_id: data.user?.id || null,
      user_name: data.user?.name || null,
      user_email: data.user?.email || data.emailAttempt || null,
      user_role: data.user?.role || null,
      ip_address: ip,
      geo_json: geo,
      browser_name: ua.browserName,
      browser_version: ua.browserVersion,
      os: ua.os,
      device_type: ua.deviceType,
      user_agent: ua.sanitizedUa,
      session_ref: data.sessionRef || null,
      status: data.status,
      mfa_status: 'not_applicable',
      failure_reason: data.failureReason ? data.failureReason.slice(0, 200) : null,
    });
  } catch {
    // Non-blocking audit telemetry
  }
}

export async function appendAuditLog(
  env: CfEnv,
  request: Request,
  actor: DbAdminUser,
  entry: {
    action: string;
    module: string;
    targetType: string;
    targetId?: string | null;
    summary: string;
    outcome?: 'success' | 'denied' | 'failed';
    sessionRef?: string | null;
  }
): Promise<void> {
  try {
    const ip = getClientIp(request, env);
    const ua = parseUserAgent(request.headers.get('user-agent'));
    const geo = geoFromRequest(request, env);
    const lastRows = await d1Select<{ sequence: number; entry_hash: string }>(
      env,
      'admin_audit_logs',
      { columns: ['sequence', 'entry_hash'], orderBy: { column: 'sequence', dir: 'DESC' }, limit: 1 }
    );
    const prevSeq = lastRows[0]?.sequence || 0;
    const prevHash = lastRows[0]?.entry_hash || 'GENESIS';
    const sequence = Number(prevSeq) + 1;
    const nowIso = new Date().toISOString();
    const id = generateId('AUD');
    const entryHash = await sha256Hex(
      `${sequence}|${prevHash}|${nowIso}|${actor.id}|${entry.action}|${entry.module}|${entry.summary}`
    );
    await d1Insert(env, 'admin_audit_logs', {
      id,
      sequence,
      timestamp_utc: nowIso,
      actor_id: actor.id,
      actor_name: actor.name,
      actor_email: actor.email,
      actor_role: actor.role,
      action: entry.action,
      module: entry.module,
      target_type: entry.targetType,
      target_id: entry.targetId || null,
      summary: entry.summary.slice(0, 500),
      before_state: null,
      after_state: null,
      ip_address: ip,
      approx_location: geo.label,
      browser: `${ua.browserName} ${ua.browserVersion}`.trim(),
      os: ua.os,
      device_type: ua.deviceType,
      session_ref: entry.sessionRef || null,
      outcome: entry.outcome || 'success',
      prev_hash: prevHash,
      entry_hash: entryHash,
    });
  } catch {
    // Non-blocking audit write
  }
}

export async function createAdminSession(
  env: CfEnv,
  request: Request,
  user: DbAdminUser
): Promise<{ token: string; session: DbAdminSession }> {
  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
  const ua = parseUserAgent(request.headers.get('user-agent'));
  const geo = geoFromRequest(request, env);
  const ip = getClientIp(request, env);

  const session = await d1Insert<DbAdminSession>(env, 'admin_sessions', {
    session_ref: generateId('SES'),
    token_hash: tokenHash,
    user_id: user.id,
    ip_address: ip,
    geo_label: geo.label,
    geo_country: geo.country,
    geo_region: geo.region,
    geo_city: geo.city,
    geo_isp: geo.isp,
    geo_provider: geo.provider,
    browser_name: ua.browserName,
    browser_version: ua.browserVersion,
    os: ua.os,
    device_type: ua.deviceType,
    user_agent: ua.sanitizedUa,
    mfa_verified: false,
    reauth_verified_at: nowIso,
    created_at: nowIso,
    last_seen_at: nowIso,
    expires_at: expiresAt,
    revoked_at: null,
    revoke_reason: null,
  });

  return { token, session };
}

export async function revokeAllUserSessions(
  env: CfEnv,
  userId: string,
  reason: string
): Promise<void> {
  await d1Update(
    env,
    'admin_sessions',
    [
      { column: 'user_id', op: 'eq', value: userId },
      { column: 'revoked_at', op: 'isNull' },
    ],
    { revoked_at: new Date().toISOString(), revoke_reason: reason }
  );
}

export async function findAdminUserByIdentifier(
  env: CfEnv,
  identifier: string
): Promise<DbAdminUser | null> {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return null;

  const byEmail = await d1Select<DbAdminUser>(env, 'admin_users', {
    where: [{ column: 'email', op: 'eq', value: clean }],
    limit: 1,
  });
  if (byEmail[0]) return byEmail[0];

  const byUsername = await d1Select<DbAdminUser>(env, 'admin_users', {
    where: [{ column: 'username', op: 'ilike', value: clean }],
    limit: 1,
  });
  if (byUsername[0]) return byUsername[0];

  const byId = await d1Select<DbAdminUser>(env, 'admin_users', {
    where: [{ column: 'id', op: 'ilike', value: clean }],
    limit: 1,
  });
  return byId[0] || null;
}

export interface AuthResult {
  user: DbAdminUser;
  session: DbAdminSession;
}

export async function requireAdminAuth(
  env: CfEnv,
  request: Request
): Promise<{ ok: true; auth: AuthResult } | { ok: false; response: Response }> {
  const token = extractSessionToken(request);
  if (!token) {
    return { ok: false, response: jsonError(401, 'Authentication required.', 'UNAUTHENTICATED') };
  }
  const tokenHash = await sha256Hex(token);
  const sessions = await d1Select<DbAdminSession>(env, 'admin_sessions', {
    where: [{ column: 'token_hash', op: 'eq', value: tokenHash }],
    limit: 1,
  });
  const session = sessions[0];
  if (!session || session.revoked_at || Date.parse(session.expires_at) <= Date.now()) {
    return { ok: false, response: jsonError(401, 'Session expired. Please sign in again.', 'SESSION_INVALID') };
  }
  const users = await d1Select<DbAdminUser>(env, 'admin_users', {
    where: [{ column: 'id', op: 'eq', value: session.user_id }],
    limit: 1,
  });
  const user = users[0];
  if (!user || user.status !== 'active') {
    return { ok: false, response: jsonError(401, 'Administrator account is inactive.', 'ACCOUNT_INACTIVE') };
  }

  // Opportunistic last_seen_at refresh (throttled to >5 minutes)
  if (Date.now() - Date.parse(session.last_seen_at) > 5 * 60 * 1000) {
    const nowIso = new Date().toISOString();
    session.last_seen_at = nowIso;
    void d1Update(
      env,
      'admin_sessions',
      [{ column: 'session_ref', op: 'eq', value: session.session_ref }],
      { last_seen_at: nowIso }
    ).catch(() => {});
  }

  return { ok: true, auth: { user, session } };
}

export function requirePermissionResponse(user: DbAdminUser, perm: AdminPermission): Response | null {
  if (!userHasPermission(user, perm)) {
    return jsonError(403, 'You do not have permission to perform this action.', 'FORBIDDEN');
  }
  return null;
}

export async function performDirectLogin(
  env: CfEnv,
  request: Request,
  body: Record<string, unknown>
): Promise<Response> {
  const identifier = String(body.identifier || body.username || body.email || '')
    .trim()
    .toLowerCase()
    .slice(0, 160);
  const password = String(body.password || '');

  if (!identifier || !password) {
    return jsonError(422, 'User ID / Email and password are required.', 'VALIDATION_ERROR');
  }

  const allUsersCountRows = await d1Select<{ id: string }>(env, 'admin_users', {
    columns: ['id'],
    limit: 1,
  });
  if (allUsersCountRows.length === 0) {
    return jsonError(
      409,
      'No administrator account exists yet. Complete initial setup first.',
      'SETUP_REQUIRED',
      { setupRequired: true }
    );
  }

  const genericError = 'Invalid User ID / Email or password.';
  const user = await findAdminUserByIdentifier(env, identifier);

  if (!user) {
    // Timing equalizer
    await hashPasswordPbkdf2('dummy-timing-equalizer');
    await logLoginEvent(env, request, {
      eventType: 'login_failed',
      user: null,
      emailAttempt: identifier,
      status: 'failed',
      failureReason: 'Unrecognized account',
    });
    return jsonError(401, genericError, 'INVALID_CREDENTIALS');
  }

  if (user.locked_until && Date.parse(user.locked_until) > Date.now()) {
    const waitMin = Math.max(1, Math.ceil((Date.parse(user.locked_until) - Date.now()) / 60000));
    return jsonError(
      429,
      `Too many failed attempts. Please wait ${waitMin} minute(s) before trying again.`,
      'RATE_LIMITED'
    );
  }

  if (user.status !== 'active') {
    await logLoginEvent(env, request, {
      eventType: 'login_failed',
      user,
      status: 'failed',
      failureReason: `Account status: ${user.status}`,
    });
    return jsonError(403, 'This administrator account has been deactivated.', 'ACCOUNT_DEACTIVATED');
  }

  const ok = await verifyPasswordHash(password, user.password_salt, user.password_hash, user.password_algo);
  if (!ok) {
    const attempts = (user.failed_login_attempts || 0) + 1;
    const reachedLimit = attempts >= MAX_FAILED_LOGIN_ATTEMPTS;
    const lockedUntil = reachedLimit
      ? new Date(Date.now() + THROTTLE_MINUTES * 60 * 1000).toISOString()
      : null;

    await d1Update(env, 'admin_users', [{ column: 'id', op: 'eq', value: user.id }], {
      failed_login_attempts: reachedLimit ? 0 : attempts,
      locked_until: lockedUntil,
      updated_at: new Date().toISOString(),
    });

    await logLoginEvent(env, request, {
      eventType: reachedLimit ? 'suspicious_login' : 'login_failed',
      user,
      status: reachedLimit ? 'warning' : 'failed',
      failureReason: reachedLimit
        ? `Temporary ${THROTTLE_MINUTES}-minute throttle after ${MAX_FAILED_LOGIN_ATTEMPTS} failed attempts`
        : `Invalid password (attempt ${attempts}/${MAX_FAILED_LOGIN_ATTEMPTS})`,
    });

    if (reachedLimit) {
      return jsonError(
        429,
        `Too many failed attempts. Login paused for ${THROTTLE_MINUTES} minutes.`,
        'RATE_LIMITED'
      );
    }
    return jsonError(401, genericError, 'INVALID_CREDENTIALS');
  }

  const nowIso = new Date().toISOString();
  const ip = getClientIp(request, env);
  const updatedUsers = await d1Update<DbAdminUser>(
    env,
    'admin_users',
    [{ column: 'id', op: 'eq', value: user.id }],
    {
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: nowIso,
      last_login_ip: ip,
      updated_at: nowIso,
    }
  );
  const freshUser = updatedUsers[0] || { ...user, last_login_at: nowIso, last_login_ip: ip };

  const { token, session } = await createAdminSession(env, request, freshUser);
  await logLoginEvent(env, request, {
    eventType: 'login_success',
    user: freshUser,
    sessionRef: session.session_ref,
    status: 'success',
  });

  const cookie = buildSessionCookie(request, token, session.expires_at);
  return jsonResponse(
    {
      ok: true,
      token,
      session: sanitizeSession(session, session.session_ref),
      user: sanitizeUser(freshUser),
      displayTimezone: getDefaultTimezone(env),
    },
    200,
    { 'Set-Cookie': cookie }
  );
}
