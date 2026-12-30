/**
 * In-memory Admin Security API Client.
 * Session bearer tokens stay strictly in JavaScript memory (never localStorage/sessionStorage).
 */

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

export interface AdminUserView {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: AdminRole;
  roleLabel: string;
  extraPermissions: AdminPermission[];
  deniedPermissions: AdminPermission[];
  effectivePermissions: AdminPermission[];
  status: 'active' | 'invited' | 'suspended' | 'deactivated';
  passwordChangedAt: string;
  mustChangePassword?: boolean;
  emailVerifiedAt: string | null;
  mfaEnabled: boolean;
  mfaEnrolledAt: string | null;
  mfaForceEnrollment: boolean;
  remainingRecoveryCodes: number;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  lastLoginIp: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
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

export interface AdminSessionView {
  sessionRef: string;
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
  isCurrent: boolean;
  userName?: string;
  userEmail?: string;
  userRole?: AdminRole;
  userRoleLabel?: string;
}

export interface LoginActivityView {
  id: string;
  timestampUtc: string;
  eventType: string;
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
  mfaStatus: string;
  failureReason: string | null;
}

export interface AuditLogView {
  id: string;
  sequence: number;
  timestampUtc: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  actorRole: string;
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

export interface AdminInvitationView {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  roleLabel: string;
  extraPermissions: AdminPermission[];
  deniedPermissions: AdminPermission[];
  expiresAt: string;
  createdAt: string;
  createdByName: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
}

export interface SecuritySettingsView {
  displayTimezone: string;
  sessionIdleMinutes: number;
  sessionAbsoluteHours: number;
  reauthWindowMinutes: number;
  maxFailedAttempts: number;
  lockoutMinutes: number;
  enforceMfaForAll: boolean;
  geoIpProvider: 'disabled' | 'ipwho' | 'ipapi' | 'ipinfo' | 'cloudflare_header';
  updatedAt: string;
  updatedBy: string;
}

export interface AuthStatusResponse {
  ok: boolean;
  setupRequired: boolean;
  defaultTimezone: string;
  geoIpProvider: string;
  geoIpKeyConfigured: boolean;
  trustedProxyMode: string;
  masterKeyConfigured: boolean;
  clientIp: string;
}

export interface SecurityOverviewResponse {
  ok: boolean;
  metrics: {
    totalUsers: number;
    activeUsers: number;
    mfaCoveragePct: number;
    activeSessions: number;
    failedLogins24h: number;
    suspicious24h: number;
    pendingInvites: number;
    totalAuditEntries: number;
    totalLoginEvents: number;
  };
  auditChain: {
    valid: boolean;
    totalEntries: number;
    brokenAtSequence: number | null;
  };
  settings: SecuritySettingsView;
  environment: {
    trustedProxyMode: string;
    geoIpKeyConfigured: boolean;
    masterKeyConfigured: boolean;
  };
}

let inMemoryToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setAdminToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryToken;
}

export function setOnAdminUnauthorized(fn: (() => void) | null): void {
  onUnauthorizedHandler = fn;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(`/api/admin${path}`, {
    ...options,
    headers,
    credentials: 'same-origin',
  });
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    const data = contentType.includes('application/json')
      ? ((await res.json().catch(() => ({}))) as { error?: string; code?: string })
      : {};
    if (res.status === 401 && requireAuth && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    if (res.status === 405 && !contentType.includes('application/json')) {
      throw new ApiError(
        'This host rejected POST /api/admin with HTTP 405 (static assets only). Deploy with src/worker.ts + wrangler.jsonc (run_worker_first: ["/api", "/api/*"]) or Cloudflare Pages Functions enabled.',
        405,
        'METHOD_NOT_ALLOWED_STATIC'
      );
    }
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data.code);
  }
  if (contentType.includes('text/csv')) {
    return (await res.text()) as unknown as T;
  }
  if (!contentType.includes('application/json')) {
    throw new ApiError(
      'Backend admin API is unavailable on this host.',
      res.status,
      'NON_JSON_RESPONSE'
    );
  }
  return (await res.json()) as T;
}

export function formatUtcTimestamp(iso: string | null | undefined, timeZone = 'Asia/Kolkata'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone,
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return d.toISOString();
  }
}

export function evaluatePasswordStrength(password: string, email?: string) {
  const checks = [
    { id: 'len', label: '12+ characters', ok: password.length >= 12 },
    { id: 'lower', label: 'Lowercase letter', ok: /[a-z]/.test(password) },
    { id: 'upper', label: 'Uppercase letter', ok: /[A-Z]/.test(password) },
    { id: 'digit', label: 'Number (0–9)', ok: /[0-9]/.test(password) },
    { id: 'special', label: 'Special character (!@#$…)', ok: /[^A-Za-z0-9]/.test(password) },
    {
      id: 'noemail',
      label: 'Does not contain email username',
      ok:
        !email ||
        !email.includes('@') ||
        email.split('@')[0].length < 4 ||
        !password.toLowerCase().includes(email.toLowerCase().split('@')[0]),
    },
  ];
  return {
    checks,
    ok: checks.every((c) => c.ok),
    score: checks.filter((c) => c.ok).length,
  };
}

export async function logAdminActionClient(payload: {
  action: string;
  module: string;
  targetType: string;
  targetId?: string | null;
  summary: string;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
}): Promise<void> {
  if (!inMemoryToken) return;
  try {
    await adminFetch('/audit-logs/event', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking audit telemetry call when preview runs without live backend restart
  }
}

export const adminApi = {
  getAuthStatus: () => adminFetch<AuthStatusResponse>('/auth/status', { method: 'GET' }, false),
  bootstrap: (name: string, email: string, password: string, username?: string) =>
    adminFetch<{
      ok: boolean;
      token: string;
      session: AdminSessionView;
      user: AdminUserView;
      displayTimezone: string;
    }>(
      '/auth/bootstrap',
      { method: 'POST', body: JSON.stringify({ name, username, email, password }) },
      false
    ),
  login: (identifier: string, password: string) =>
    adminFetch<{
      ok: boolean;
      token: string;
      session: AdminSessionView;
      user: AdminUserView;
      displayTimezone: string;
    }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ identifier, email: identifier, password }) },
      false
    ),
  updateProfile: (payload: {
    name?: string;
    username?: string;
    email?: string;
    currentPassword?: string;
  }) =>
    adminFetch<{ ok: boolean; user: AdminUserView }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  mfaEnrollBegin: (challengeToken: string) =>
    adminFetch<{
      ok: boolean;
      secretBase32: string;
      otpauthUri: string;
      issuer: string;
      account: string;
    }>('/auth/mfa/enroll/begin', { method: 'POST', body: JSON.stringify({ challengeToken }) }, false),
  mfaEnrollVerify: (challengeToken: string, code: string) =>
    adminFetch<{
      ok: boolean;
      token: string;
      session: AdminSessionView;
      user: AdminUserView;
      recoveryCodesOnce: string[];
    }>('/auth/mfa/enroll/verify', { method: 'POST', body: JSON.stringify({ challengeToken, code }) }, false),
  mfaVerify: (challengeToken: string, code: string, useRecovery = false) =>
    adminFetch<{
      ok: boolean;
      token: string;
      usedRecoveryCode: boolean;
      session: AdminSessionView;
      user: AdminUserView;
    }>('/auth/mfa/verify', { method: 'POST', body: JSON.stringify({ challengeToken, code, useRecovery }) }, false),
  inspectInvite: (token: string) =>
    adminFetch<{
      ok: boolean;
      invitation: { name: string; email: string; role: AdminRole; roleLabel: string; expiresAt: string };
    }>('/auth/invite/inspect', { method: 'POST', body: JSON.stringify({ token }) }, false),
  acceptInvite: (token: string, password: string) =>
    adminFetch<{ ok: boolean; nextStep: 'mfa_enroll'; challengeToken: string; email: string }>(
      '/auth/invite/accept',
      { method: 'POST', body: JSON.stringify({ token, password }) },
      false
    ),
  requestPasswordReset: (email: string) =>
    adminFetch<{ ok: boolean; message: string }>(
      '/auth/password-reset/request',
      { method: 'POST', body: JSON.stringify({ email }) },
      false
    ),
  confirmPasswordReset: (token: string, newPassword: string) =>
    adminFetch<{ ok: boolean; message: string }>(
      '/auth/password-reset/confirm',
      { method: 'POST', body: JSON.stringify({ token, newPassword }) },
      false
    ),
  me: () =>
    adminFetch<{
      ok: boolean;
      user: AdminUserView;
      session: AdminSessionView;
      reauthActive: boolean;
      displayTimezone: string;
    }>('/auth/me'),
  logout: () => adminFetch<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  reauth: (password: string) =>
    adminFetch<{ ok: boolean; reauthVerifiedAt: string; validMinutes: number }>('/auth/reauth', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    adminFetch<{ ok: boolean; revokedOtherSessions: number }>('/auth/password/change', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  regenerateRecoveryCodes: () =>
    adminFetch<{ ok: boolean; recoveryCodesOnce: string[] }>('/auth/mfa/recovery/regenerate', {
      method: 'POST',
    }),
  getOverview: () => adminFetch<SecurityOverviewResponse>('/security/overview'),
  getRoles: () =>
    adminFetch<{
      ok: boolean;
      roles: { key: AdminRole; label: string; defaultPermissions: AdminPermission[] }[];
      permissions: { key: AdminPermission; label: string; group: string }[];
    }>('/roles'),
  getUsers: () => adminFetch<{ ok: boolean; users: AdminUserView[] }>('/users'),
  getInvitations: () => adminFetch<{ ok: boolean; invitations: AdminInvitationView[] }>('/invitations'),
  inviteUser: (payload: {
    name: string;
    email: string;
    role: AdminRole;
    extraPermissions: AdminPermission[];
    deniedPermissions: AdminPermission[];
  }) =>
    adminFetch<{
      ok: boolean;
      invitationId: string;
      expiresAt: string;
      invitePath: string;
      note: string;
    }>('/users/invite', { method: 'POST', body: JSON.stringify(payload) }),
  revokeInvitation: (id: string) =>
    adminFetch<{ ok: boolean }>(`/invitations/${encodeURIComponent(id)}/revoke`, { method: 'POST' }),
  createUser: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    role: AdminRole;
    status?: 'active' | 'deactivated';
    extraPermissions?: AdminPermission[];
    deniedPermissions?: AdminPermission[];
  }) =>
    adminFetch<{ ok: boolean; user: AdminUserView }>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    id: string,
    payload: Partial<{
      name: string;
      username: string;
      email: string;
      role: AdminRole;
      status: 'active' | 'suspended' | 'deactivated';
      extraPermissions: AdminPermission[];
      deniedPermissions: AdminPermission[];
    }>
  ) =>
    adminFetch<{ ok: boolean; user: AdminUserView }>(`/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  resetUserPassword: (id: string, newPassword: string) =>
    adminFetch<{ ok: boolean; revokedSessions: number }>(
      `/users/${encodeURIComponent(id)}/reset-password`,
      { method: 'POST', body: JSON.stringify({ newPassword }) }
    ),
  deleteUser: (id: string) =>
    adminFetch<{ ok: boolean; deletedId: string }>(`/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  forcePasswordReset: (id: string) =>
    adminFetch<{ ok: boolean; resetPath: string; note: string }>(
      `/users/${encodeURIComponent(id)}/force-password-reset`,
      { method: 'POST' }
    ),
  forceMfaReset: (id: string) =>
    adminFetch<{ ok: boolean; user: AdminUserView }>(
      `/users/${encodeURIComponent(id)}/force-mfa-reset`,
      { method: 'POST' }
    ),
  revokeUserSessions: (id: string) =>
    adminFetch<{ ok: boolean; revokedCount: number }>(
      `/users/${encodeURIComponent(id)}/revoke-sessions`,
      { method: 'POST' }
    ),
  getSessions: () => adminFetch<{ ok: boolean; sessions: AdminSessionView[] }>('/sessions'),
  revokeSession: (sessionRef: string) =>
    adminFetch<{ ok: boolean }>(`/sessions/${encodeURIComponent(sessionRef)}`, { method: 'DELETE' }),
  getLoginActivity: (params: { q?: string; eventType?: string; status?: string; limit?: number } = {}) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.eventType && params.eventType !== 'all') sp.set('eventType', params.eventType);
    if (params.status && params.status !== 'all') sp.set('status', params.status);
    if (params.limit) sp.set('limit', String(params.limit));
    return adminFetch<{ ok: boolean; total: number; events: LoginActivityView[] }>(
      `/login-activity?${sp.toString()}`
    );
  },
  getAuditLogs: (params: { q?: string; module?: string; outcome?: string; limit?: number } = {}) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.module && params.module !== 'all') sp.set('module', params.module);
    if (params.outcome && params.outcome !== 'all') sp.set('outcome', params.outcome);
    if (params.limit) sp.set('limit', String(params.limit));
    return adminFetch<{
      ok: boolean;
      total: number;
      logs: AuditLogView[];
      integrity: { valid: boolean; totalEntries: number; brokenAtSequence: number | null };
    }>(`/audit-logs?${sp.toString()}`);
  },
  verifyAuditChain: () =>
    adminFetch<{
      ok: boolean;
      integrity: { valid: boolean; totalEntries: number; brokenAtSequence: number | null };
    }>('/audit-logs/verify'),
  exportAuditCsv: () => adminFetch<string>('/audit-logs/export'),
  updateSecuritySettings: (patch: Partial<SecuritySettingsView>) =>
    adminFetch<{ ok: boolean; settings: SecuritySettingsView }>('/security/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};
