import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Globe2,
  History,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Monitor,
  Pencil,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ApiError,
  adminApi,
  evaluatePasswordStrength,
  formatUtcTimestamp,
  type AdminInvitationView,
  type AdminPermission,
  type AdminRole,
  type AdminSessionView,
  type AdminUserView,
  type AuditLogView,
  type LoginActivityView,
  type SecurityOverviewResponse,
  type SecuritySettingsView,
} from '../../utils/adminApi';

type SecurityTab = 'overview' | 'users' | 'logins' | 'audit' | 'sessions' | 'policy';

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+5:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'America/Toronto', label: 'America/Toronto (EST/EDT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST, UTC+4)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AEST/AEDT)' },
];

const EVENT_TYPE_OPTIONS = [
  'all',
  'login_success',
  'login_failed',
  'logout',
  'mfa_success',
  'mfa_failure',
  'mfa_enrolled',
  'password_reset_requested',
  'password_changed',
  'account_activated',
  'account_deactivated',
  'account_suspended',
  'session_revoked',
  'permission_denied',
  'suspicious_login',
];

function statusBadge(status: string): string {
  switch (status) {
    case 'active':
    case 'success':
    case 'verified':
    case 'accepted':
      return 'bg-success/10 text-success border-success/25';
    case 'warning':
    case 'suspended':
    case 'pending':
    case 'required':
      return 'bg-warning/10 text-warning border-warning/30';
    case 'failed':
    case 'denied':
    case 'revoked':
    case 'deactivated':
      return 'bg-light-error-container/60 text-light-error border-light-error/30';
    default:
      return 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant/60';
  }
}

export const AdminSecurityPanel: React.FC = () => {
  const { adminUser, hasPermission, logoutAdmin } = useApp();

  const canViewSecurity = hasPermission('security.view');
  const canManageSecurity = hasPermission('security.manage');
  const canViewUsers = hasPermission('users.view');
  const canManageUsers = hasPermission('users.manage');
  const canViewAudit = hasPermission('audit.view');
  const canExportAudit = hasPermission('audit.export');
  const canManageSessions = hasPermission('sessions.manage');

  const initialTab: SecurityTab = canViewSecurity
    ? 'overview'
    : canViewUsers
      ? 'users'
      : canViewAudit
        ? 'logins'
        : 'sessions';

  const [tab, setTab] = useState<SecurityTab>(initialTab);
  const [displayTz, setDisplayTz] = useState('Asia/Kolkata');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Data state
  const [overview, setOverview] = useState<SecurityOverviewResponse | null>(null);
  const [rolesMeta, setRolesMeta] = useState<{
    roles: { key: AdminRole; label: string; defaultPermissions: AdminPermission[] }[];
    permissions: { key: AdminPermission; label: string; group: string }[];
  }>({ roles: [], permissions: [] });
  const [users, setUsers] = useState<AdminUserView[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitationView[]>([]);
  const [sessions, setSessions] = useState<AdminSessionView[]>([]);
  const [loginEvents, setLoginEvents] = useState<LoginActivityView[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogView[]>([]);
  const [policyForm, setPolicyForm] = useState<SecuritySettingsView | null>(null);

  // Filters
  const [loginSearch, setLoginSearch] = useState('');
  const [loginTypeFilter, setLoginTypeFilter] = useState('all');
  const [loginStatusFilter, setLoginStatusFilter] = useState('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditModuleFilter, setAuditModuleFilter] = useState('all');
  const [auditOutcomeFilter, setAuditOutcomeFilter] = useState('all');
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);

  // Modals
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState<AdminRole>('content_editor');
  const [invExtraPerms, setInvExtraPerms] = useState<AdminPermission[]>([]);
  const [generatedLink, setGeneratedLink] = useState<{ label: string; url: string; note: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [editUser, setEditUser] = useState<AdminUserView | null>(null);
  const [editRole, setEditRole] = useState<AdminRole>('read_only');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended' | 'deactivated'>('active');
  const [editExtra, setEditExtra] = useState<AdminPermission[]>([]);
  const [editDenied, setEditDenied] = useState<AdminPermission[]>([]);

  // Re-authentication modal (server-enforced before sensitive actions!)
  const [reauthOpen, setReauthOpen] = useState(false);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthError, setReauthError] = useState('');
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);

  // Self password & recovery codes
  const [curPw, setCurPw] = useState('');
  const [nextPw, setNextPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [regenCodes, setRegenCodes] = useState<string[] | null>(null);

  const showNotice = (kind: 'ok' | 'err', text: string) => {
    setBanner({ kind, text });
    if (kind === 'ok') {
      setTimeout(() => setBanner((prev) => (prev?.text === text ? null : prev)), 4500);
    }
  };

  const runWithReauth = useCallback(async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'REAUTH_REQUIRED') {
        setPendingAction(() => action);
        setReauthPassword('');
        setReauthError('');
        setReauthOpen(true);
        return;
      }
      showNotice('err', err instanceof Error ? err.message : 'Action failed.');
    }
  }, []);

  const handleConfirmReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    setReauthError('');
    try {
      await adminApi.reauth(reauthPassword);
      setReauthOpen(false);
      setReauthPassword('');
      const act = pendingAction;
      setPendingAction(null);
      if (act) await act();
    } catch (err) {
      setReauthError(err instanceof Error ? err.message : 'Incorrect password.');
    }
  };

  const loadDataForTab = useCallback(async () => {
    setBusy(true);
    try {
      if (rolesMeta.roles.length === 0) {
        const rm = await adminApi.getRoles();
        setRolesMeta({ roles: rm.roles, permissions: rm.permissions });
      }
      if (tab === 'overview' && canViewSecurity) {
        const ov = await adminApi.getOverview();
        setOverview(ov);
        setDisplayTz(ov.settings.displayTimezone || 'Asia/Kolkata');
        setPolicyForm(ov.settings);
      } else if (tab === 'users' && canViewUsers) {
        const [u, inv] = await Promise.all([adminApi.getUsers(), adminApi.getInvitations()]);
        setUsers(u.users);
        setInvitations(inv.invitations);
      } else if (tab === 'logins' && canViewAudit) {
        const res = await adminApi.getLoginActivity({
          q: loginSearch,
          eventType: loginTypeFilter,
          status: loginStatusFilter,
          limit: 200,
        });
        setLoginEvents(res.events);
      } else if (tab === 'audit' && canViewAudit) {
        const res = await adminApi.getAuditLogs({
          q: auditSearch,
          module: auditModuleFilter,
          outcome: auditOutcomeFilter,
          limit: 200,
        });
        setAuditLogs(res.logs);
      } else if (tab === 'sessions') {
        const res = await adminApi.getSessions();
        setSessions(res.sessions);
      } else if (tab === 'policy') {
        if (canViewSecurity) {
          const ov = await adminApi.getOverview();
          setOverview(ov);
          setPolicyForm(ov.settings);
          setDisplayTz(ov.settings.displayTimezone || 'Asia/Kolkata');
        }
      }
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Failed to load security data.');
    } finally {
      setBusy(false);
    }
  }, [
    tab,
    canViewSecurity,
    canViewUsers,
    canViewAudit,
    loginSearch,
    loginTypeFilter,
    loginStatusFilter,
    auditSearch,
    auditModuleFilter,
    auditOutcomeFilter,
    rolesMeta.roles.length,
  ]);

  useEffect(() => {
    loadDataForTab();
  }, [loadDataForTab]);

  const copyLink = (url: string) => {
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runWithReauth(async () => {
      const res = await adminApi.inviteUser({
        name: invName.trim(),
        email: invEmail.trim(),
        role: invRole,
        extraPermissions: invExtraPerms,
        deniedPermissions: [],
      });
      const fullUrl = `${window.location.origin}/${res.invitePath}`;
      setGeneratedLink({
        label: `One-Time Invitation Link for ${invEmail.trim()}`,
        url: fullUrl,
        note: res.note,
      });
      setInviteOpen(false);
      setInvName('');
      setInvEmail('');
      setInvExtraPerms([]);
      showNotice('ok', 'Invitation created. Share the single-use link securely.');
      loadDataForTab();
    });
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    await runWithReauth(async () => {
      await adminApi.updateUser(editUser.id, {
        role: editRole,
        status: editStatus,
        extraPermissions: editExtra,
        deniedPermissions: editDenied,
      });
      setEditUser(null);
      showNotice('ok', 'Administrator account updated and audited.');
      loadDataForTab();
    });
  };

  const handleForceReset = (u: AdminUserView) => {
    runWithReauth(async () => {
      const res = await adminApi.forcePasswordReset(u.id);
      setGeneratedLink({
        label: `One-Time Password Reset Link for ${u.email}`,
        url: `${window.location.origin}/${res.resetPath}`,
        note: res.note,
      });
      showNotice('ok', `Password reset issued for ${u.email}. All existing sessions revoked.`);
      loadDataForTab();
    });
  };

  const handleForceMfa = (u: AdminUserView) => {
    runWithReauth(async () => {
      await adminApi.forceMfaReset(u.id);
      showNotice('ok', `Mandatory MFA re-enrollment forced for ${u.email}. Sessions revoked.`);
      loadDataForTab();
    });
  };

  const handleRevokeAllUserSessions = async (u: AdminUserView) => {
    try {
      const res = await adminApi.revokeUserSessions(u.id);
      showNotice('ok', `Revoked ${res.revokedCount} active session(s) for ${u.email}.`);
      loadDataForTab();
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not revoke sessions.');
    }
  };

  const handleRevokeSingleSession = async (sessionRef: string, isCurrent: boolean) => {
    try {
      await adminApi.revokeSession(sessionRef);
      if (isCurrent) {
        logoutAdmin();
        return;
      }
      showNotice('ok', `Revoked session ${sessionRef}.`);
      loadDataForTab();
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Failed to revoke session.');
    }
  };

  const handleExportAudit = () => {
    runWithReauth(async () => {
      const csv = await adminApi.exportAuditCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'global-infosoft-audit-log.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice('ok', 'Audit log exported to CSV and recorded in audit trail.');
    });
  };

  const handleVerifyChain = async () => {
    try {
      const res = await adminApi.verifyAuditChain();
      if (res.integrity.valid) {
        showNotice('ok', `Audit chain intact: ${res.integrity.totalEntries} verified entries.`);
      } else {
        showNotice(
          'err',
          `Audit chain mismatch detected at sequence #${res.integrity.brokenAtSequence}!`
        );
      }
      loadDataForTab();
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Chain verification failed.');
    }
  };

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyForm) return;
    runWithReauth(async () => {
      const res = await adminApi.updateSecuritySettings(policyForm);
      setPolicyForm(res.settings);
      setDisplayTz(res.settings.displayTimezone);
      showNotice('ok', 'Security & GeoIP policy saved and audited.');
      loadDataForTab();
    });
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const strength = evaluatePasswordStrength(nextPw, adminUser?.email);
    if (!strength.ok) {
      showNotice('err', 'New password must meet all complexity rules (12+ chars, upper/lower/number/special).');
      return;
    }
    if (nextPw !== confirmPw) {
      showNotice('err', 'New passwords do not match.');
      return;
    }
    try {
      const res = await adminApi.changePassword(curPw, nextPw);
      setCurPw('');
      setNextPw('');
      setConfirmPw('');
      showNotice('ok', `Password changed. Revoked ${res.revokedOtherSessions} other active session(s).`);
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Password change failed.');
    }
  };

  const handleRegenRecovery = () => {
    runWithReauth(async () => {
      const res = await adminApi.regenerateRecoveryCodes();
      setRegenCodes(res.recoveryCodesOnce);
      showNotice('ok', 'Generated 10 new recovery codes. Save them now — shown once only.');
    });
  };

  const tabs: { id: SecurityTab; label: string; icon: React.FC<{ className?: string }>; visible: boolean }[] = [
    { id: 'overview', label: 'Security Overview', icon: ShieldCheck, visible: canViewSecurity },
    { id: 'users', label: 'Admin Users & Invites', icon: Users, visible: canViewUsers },
    { id: 'logins', label: 'Login Activity', icon: Activity, visible: canViewAudit },
    { id: 'audit', label: 'Action Audit Trail', icon: History, visible: canViewAudit },
    { id: 'sessions', label: 'Active Sessions', icon: Monitor, visible: true },
    { id: 'policy', label: 'Policy & My Security', icon: Settings, visible: true },
  ];

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-3.5 flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs
            .filter((t) => t.visible)
            .map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-bold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-light-primary text-white'
                      : 'bg-light-surface text-light-primary hover:bg-light-surface-container-low border border-light-outline-variant/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
        </div>

        <div className="flex flex-wrap items-center justify-between 2xl:justify-end gap-2 pt-2.5 2xl:pt-0 border-t 2xl:border-t-0 border-light-outline-variant/40 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-light-on-surface-variant">
            <Clock className="w-3.5 h-3.5 text-light-secondary shrink-0" />
            <select
              aria-label="Display time zone"
              value={displayTz}
              onChange={(e) => setDisplayTz(e.target.value)}
              className="rounded-[4px] text-[11px] py-1.5 px-2 bg-white border border-light-outline-variant focus:border-light-primary focus:outline-none"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={loadDataForTab}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-light-outline-variant text-[11px] font-semibold text-light-primary hover:bg-light-surface whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {banner && (
        <div
          role={banner.kind === 'err' ? 'alert' : 'status'}
          className={`px-4 py-3 rounded-[6px] border text-xs font-semibold flex items-center justify-between gap-3 ${
            banner.kind === 'ok'
              ? 'bg-success/10 border-success/30 text-success'
              : 'bg-light-error-container/60 border-light-error/30 text-light-error'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss message">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {generatedLink && (
        <div className="bg-light-secondary-container/40 border border-light-secondary/40 rounded-[8px] p-5 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-light-primary">{generatedLink.label}</div>
              <p className="text-[11px] text-light-on-surface-variant mt-0.5">
                {generatedLink.note}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGeneratedLink(null)}
              className="text-light-on-surface-variant hover:text-light-primary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              readOnly
              value={generatedLink.url}
              className="flex-1 rounded-[4px] bg-white text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => copyLink(generatedLink.url)}
              className="px-4 py-2 rounded-[4px] bg-light-primary text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied Link' : 'Copy One-Time Link'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: SECURITY OVERVIEW */}
      {tab === 'overview' && canViewSecurity && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
              <div className="text-[11px] font-semibold text-light-on-surface-variant">Active Admins</div>
              <div className="font-headline font-bold text-2xl text-light-primary tabular-nums mt-1">
                {overview.metrics.activeUsers} / {overview.metrics.totalUsers}
              </div>
            </div>
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
              <div className="text-[11px] font-semibold text-light-on-surface-variant">MFA Coverage</div>
              <div className="font-headline font-bold text-2xl text-success tabular-nums mt-1">
                {overview.metrics.mfaCoveragePct}%
              </div>
            </div>
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
              <div className="text-[11px] font-semibold text-light-on-surface-variant">Active Sessions</div>
              <div className="font-headline font-bold text-2xl text-light-secondary tabular-nums mt-1">
                {overview.metrics.activeSessions}
              </div>
            </div>
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
              <div className="text-[11px] font-semibold text-light-on-surface-variant">Alerts (24h)</div>
              <div
                className={`font-headline font-bold text-2xl tabular-nums mt-1 ${
                  overview.metrics.suspicious24h + overview.metrics.failedLogins24h > 0
                    ? 'text-warning'
                    : 'text-success'
                }`}
              >
                {overview.metrics.failedLogins24h + overview.metrics.suspicious24h}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-light-primary">Audit Chain Integrity</span>
                <span
                  className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase ${
                    overview.auditChain.valid
                      ? 'bg-success/10 text-success border-success/25'
                      : 'bg-light-error-container text-light-error border-light-error/30'
                  }`}
                >
                  {overview.auditChain.valid ? 'Verified' : 'Mismatch'}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant leading-relaxed">
                {overview.auditChain.totalEntries} SHA-256 hash-chained audit entries recorded.
                Secrets, tokens, passwords, and MFA codes are automatically redacted.
              </p>
              <button
                type="button"
                onClick={handleVerifyChain}
                className="px-3 py-1.5 rounded-[4px] bg-light-primary text-white text-xs font-bold"
              >
                Re-Verify Hash Chain
              </button>
            </div>

            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-5 space-y-2.5 text-xs">
              <div className="font-bold text-light-primary">Network &amp; Proxy Posture</div>
              <div className="flex justify-between gap-2">
                <span className="text-light-on-surface-variant">Trusted Proxy Mode</span>
                <span className="font-mono font-semibold text-light-primary">
                  {overview.environment.trustedProxyMode}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-light-on-surface-variant">GeoIP Provider</span>
                <span className="font-mono font-semibold text-light-primary">
                  {overview.settings.geoIpProvider}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-light-on-surface-variant">Server Master Key</span>
                <span
                  className={`font-semibold ${
                    overview.environment.masterKeyConfigured ? 'text-success' : 'text-warning'
                  }`}
                >
                  {overview.environment.masterKeyConfigured ? 'Configured in env' : 'Ephemeral fallback'}
                </span>
              </div>
            </div>

            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-5 space-y-2.5 text-xs">
              <div className="font-bold text-light-primary">Enforcement Highlights</div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Idle / Max Session</span>
                <span className="font-semibold text-light-primary">
                  {overview.settings.sessionIdleMinutes}m / {overview.settings.sessionAbsoluteHours}h
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Lockout Threshold</span>
                <span className="font-semibold text-light-primary">
                  {overview.settings.maxFailedAttempts} attempts ({overview.settings.lockoutMinutes}m)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Pending Invitations</span>
                <span className="font-semibold text-light-primary">{overview.metrics.pendingInvites}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ADMIN USERS & INVITATIONS */}
      {tab === 'users' && canViewUsers && (
        <div className="space-y-6">
          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-light-primary">
                  Authorized Administrator Accounts ({users.length})
                </h2>
                <p className="text-[11px] text-light-on-surface-variant">
                  Least-privilege RBAC. Passwords and MFA secrets are never viewable.
                </p>
              </div>
              {canManageUsers && (
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px]"
                >
                  <UserPlus className="w-4 h-4" />
                  Invite Admin User
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Administrator</th>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">MFA</th>
                    <th className="py-3 px-4 font-semibold">Last Login ({displayTz})</th>
                    <th className="py-3 px-4 font-semibold">Password Changed</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <div className="font-bold text-light-primary">{u.name}</div>
                        <div className="text-[11px] text-light-on-surface-variant font-mono">
                          {u.email}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-light-primary">{u.roleLabel}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase ${statusBadge(u.status)}`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold ${statusBadge(u.mfaEnabled && !u.mfaForceEnrollment ? 'verified' : 'required')}`}>
                          {u.mfaEnabled && !u.mfaForceEnrollment ? 'Enrolled' : 'Required'}
                        </span>
                        <div className="text-[10px] text-light-on-surface-variant mt-0.5">
                          {u.remainingRecoveryCodes} recovery left
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[11px] font-mono">
                        <div>{formatUtcTimestamp(u.lastLoginAt, displayTz)}</div>
                        {u.lastLoginIp && (
                          <div className="text-light-on-surface-variant">{u.lastLoginIp}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[11px] font-mono text-light-on-surface-variant">
                        {formatUtcTimestamp(u.passwordChangedAt, displayTz)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {canManageUsers && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditUser(u);
                                setEditRole(u.role);
                                setEditStatus(u.status === 'invited' ? 'active' : u.status);
                                setEditExtra(u.extraPermissions);
                                setEditDenied(u.deniedPermissions);
                              }}
                              title="Edit role & permissions"
                              className="p-1.5 rounded-[4px] border border-light-outline-variant text-light-primary hover:bg-light-surface"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleForceReset(u)}
                              title="Force password reset"
                              className="p-1.5 rounded-[4px] border border-light-outline-variant text-warning hover:bg-warning/5"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleForceMfa(u)}
                              title="Force MFA re-enrollment"
                              className="p-1.5 rounded-[4px] border border-light-outline-variant text-light-secondary hover:bg-light-surface"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {canManageSessions && (
                          <button
                            type="button"
                            onClick={() => handleRevokeAllUserSessions(u)}
                            title="Revoke all sessions"
                            className="p-1.5 rounded-[4px] border border-light-outline-variant text-light-error hover:bg-light-error-container/30"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant/50">
              <h3 className="text-sm font-bold text-light-primary">
                Invitations ({invitations.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Invitee</th>
                    <th className="py-2.5 px-4 font-semibold">Role</th>
                    <th className="py-2.5 px-4 font-semibold">Invited By</th>
                    <th className="py-2.5 px-4 font-semibold">Expires</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40">
                  {invitations.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-light-on-surface-variant">
                        No invitations issued yet.
                      </td>
                    </tr>
                  )}
                  {invitations.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-light-primary">{inv.name}</div>
                        <div className="text-[11px] font-mono text-light-on-surface-variant">{inv.email}</div>
                      </td>
                      <td className="py-3 px-4">{inv.roleLabel}</td>
                      <td className="py-3 px-4">{inv.createdByName}</td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        {formatUtcTimestamp(inv.expiresAt, displayTz)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase ${statusBadge(inv.status)}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {inv.status === 'pending' && canManageUsers && (
                          <button
                            type="button"
                            onClick={async () => {
                              await adminApi.revokeInvitation(inv.id);
                              showNotice('ok', 'Invitation revoked.');
                              loadDataForTab();
                            }}
                            className="text-xs font-bold text-light-error hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOGIN ACTIVITY MONITORING */}
      {tab === 'logins' && canViewAudit && (
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-light-primary">Login &amp; Security Event Log</h2>
              <p className="text-[11px] text-light-on-surface-variant">
                All timestamps stored in UTC; shown in <strong>{displayTz}</strong>. IP location is
                approximate only (never exact physical address or GPS).
              </p>
            </div>
            <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-light-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={loginSearch}
                  onChange={(e) => setLoginSearch(e.target.value)}
                  placeholder="Email, IP, location..."
                  className="rounded-[4px] border border-light-outline-variant text-xs bg-white pl-8 pr-2.5 py-1.5 w-48 focus:border-light-primary focus:outline-none"
                />
              </div>
              <select
                value={loginTypeFilter}
                onChange={(e) => setLoginTypeFilter(e.target.value)}
                className="rounded-[4px] border border-light-outline-variant text-xs bg-white px-2.5 py-1.5 focus:border-light-primary focus:outline-none"
              >
                {EVENT_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t === 'all' ? 'All Events' : t}
                  </option>
                ))}
              </select>
              <select
                value={loginStatusFilter}
                onChange={(e) => setLoginStatusFilter(e.target.value)}
                className="rounded-[4px] border border-light-outline-variant text-xs bg-white px-2.5 py-1.5 focus:border-light-primary focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="failed">Failed</option>
                <option value="info">Info</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                <tr>
                  <th className="py-3 px-4 font-semibold">Date &amp; Time ({displayTz})</th>
                  <th className="py-3 px-4 font-semibold">User &amp; Role</th>
                  <th className="py-3 px-4 font-semibold">Event / Status</th>
                  <th className="py-3 px-4 font-semibold">IP &amp; Approximate IP Location</th>
                  <th className="py-3 px-4 font-semibold">Device / Browser / OS</th>
                  <th className="py-3 px-4 font-semibold">MFA / Session / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {loginEvents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-light-on-surface-variant">
                      No login events match the current filter.
                    </td>
                  </tr>
                )}
                {loginEvents.map((ev) => (
                  <tr key={ev.id} className="align-top">
                    <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                      <div>{formatUtcTimestamp(ev.timestampUtc, displayTz)}</div>
                      <div className="text-[10px] text-light-on-surface-variant">
                        UTC: {ev.timestampUtc.slice(0, 19).replace('T', ' ')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-light-primary">
                        {ev.userName || 'Unknown'}
                      </div>
                      <div className="text-[11px] font-mono text-light-on-surface-variant">
                        {ev.userEmail || '—'}
                      </div>
                      {ev.userRole && (
                        <div className="text-[10px] uppercase text-light-secondary font-bold">
                          {ev.userRole}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      <span className={`inline-block px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase ${statusBadge(ev.status)}`}>
                        {ev.eventType.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      <div className="font-mono font-bold text-light-primary">{ev.ipAddress}</div>
                      <div className="flex items-start gap-1 text-light-on-surface-variant mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-light-secondary" />
                        <div>
                          <div>{ev.geo.label}</div>
                          <div className="text-[10px]">
                            {ev.geo.provider === 'local-check'
                              ? 'Approximate IP Location • Direct loopback/LAN'
                              : `Approximate IP Location • ${ev.geo.provider}${ev.geo.isp ? ` • ${ev.geo.isp}` : ''}${ev.geo.isProxyOrVpn === true ? ' • VPN/Proxy flag' : ''}`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      <div className="font-semibold text-light-primary">
                        {ev.browserName} {ev.browserVersion}
                      </div>
                      <div className="text-light-on-surface-variant">
                        {ev.os} • {ev.deviceType}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      <span className={`inline-block px-1.5 py-0.5 rounded-[4px] border text-[10px] font-bold ${statusBadge(ev.mfaStatus)}`}>
                        MFA: {ev.mfaStatus}
                      </span>
                      {ev.sessionRef && (
                        <div className="font-mono text-[10px] text-light-on-surface-variant mt-1">
                          {ev.sessionRef}
                        </div>
                      )}
                      {ev.failureReason && (
                        <div className="text-[11px] text-light-error mt-1 max-w-xs">
                          {ev.failureReason}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: DETAILED ACTION AUDIT TRAIL */}
      {tab === 'audit' && canViewAudit && (
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-light-primary">
                Centralized Admin Action Audit Trail
              </h2>
              <p className="text-[11px] text-light-on-surface-variant">
                SHA-256 hash-chained history of every configuration, user, content, and security
                change. Click a row to inspect redacted before/after payloads.
              </p>
            </div>
            <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-light-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Search actor, action, ID..."
                  className="rounded-[4px] border border-light-outline-variant text-xs bg-white pl-8 pr-2.5 py-1.5 w-48 focus:border-light-primary focus:outline-none"
                />
              </div>
              <select
                value={auditModuleFilter}
                onChange={(e) => setAuditModuleFilter(e.target.value)}
                className="rounded-[4px] border border-light-outline-variant text-xs bg-white px-2.5 py-1.5 focus:border-light-primary focus:outline-none"
              >
                <option value="all">All Modules</option>
                <option value="auth">auth</option>
                <option value="users">users</option>
                <option value="sessions">sessions</option>
                <option value="security">security</option>
                <option value="cms">cms</option>
                <option value="pages">pages</option>
                <option value="seo">seo</option>
                <option value="payments">payments</option>
                <option value="enquiries">enquiries</option>
                <option value="tickets">tickets</option>
                <option value="careers">careers</option>
              </select>
              <select
                value={auditOutcomeFilter}
                onChange={(e) => setAuditOutcomeFilter(e.target.value)}
                className="rounded-[4px] border border-light-outline-variant text-xs bg-white px-2.5 py-1.5 focus:border-light-primary focus:outline-none"
              >
                <option value="all">All Outcomes</option>
                <option value="success">Success</option>
                <option value="denied">Denied</option>
                <option value="failed">Failed</option>
              </select>
              {canExportAudit && (
                <button
                  type="button"
                  onClick={handleExportAudit}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-light-primary text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                <tr>
                  <th className="py-3 px-4 font-semibold">#</th>
                  <th className="py-3 px-4 font-semibold">Timestamp ({displayTz})</th>
                  <th className="py-3 px-4 font-semibold">Actor</th>
                  <th className="py-3 px-4 font-semibold">Module / Action</th>
                  <th className="py-3 px-4 font-semibold">Summary</th>
                  <th className="py-3 px-4 font-semibold">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {auditLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-light-on-surface-variant">
                      No audit trail entries recorded for this filter.
                    </td>
                  </tr>
                )}
                {auditLogs.map((log) => {
                  const open = expandedAuditId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        onClick={() => setExpandedAuditId(open ? null : log.id)}
                        className="cursor-pointer hover:bg-light-surface/60"
                      >
                        <td className="py-3 px-4 font-mono text-[11px] text-light-on-surface-variant">
                          {log.sequence}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                          {formatUtcTimestamp(log.timestampUtc, displayTz)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-light-primary">{log.actorName}</div>
                          <div className="text-[10px] font-mono text-light-on-surface-variant">
                            {log.actorEmail} ({log.actorRole})
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-light-secondary">
                            {log.module}
                          </span>
                          <div className="text-[11px] text-light-primary">{log.action}</div>
                        </td>
                        <td className="py-3 px-4 text-light-on-surface max-w-md">{log.summary}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase ${statusBadge(log.outcome)}`}>
                            {log.outcome}
                          </span>
                        </td>
                      </tr>
                      {open && (
                        <tr className="bg-light-surface">
                          <td colSpan={6} className="p-4 space-y-3 text-[11px]">
                            <div className="flex flex-wrap gap-4 font-mono text-light-on-surface-variant">
                              <span>IP: {log.ipAddress}</span>
                              <span>Location: {log.approxLocation}</span>
                              <span>Device: {log.browser} / {log.os} ({log.deviceType})</span>
                              <span>Session: {log.sessionRef || '—'}</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="bg-white border border-light-outline-variant/60 rounded-[4px] p-3">
                                <div className="font-bold text-light-primary mb-1">Before (Redacted)</div>
                                <pre className="font-mono text-[10px] overflow-x-auto whitespace-pre-wrap">
                                  {log.beforeState ? JSON.stringify(log.beforeState, null, 2) : 'None'}
                                </pre>
                              </div>
                              <div className="bg-white border border-light-outline-variant/60 rounded-[4px] p-3">
                                <div className="font-bold text-light-primary mb-1">After (Redacted)</div>
                                <pre className="font-mono text-[10px] overflow-x-auto whitespace-pre-wrap">
                                  {log.afterState ? JSON.stringify(log.afterState, null, 2) : 'None'}
                                </pre>
                              </div>
                            </div>
                            <div className="font-mono text-[10px] text-light-on-surface-variant break-all">
                              prevHash: {log.prevHash} | entryHash: {log.entryHash}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: ACTIVE SESSIONS */}
      {tab === 'sessions' && (
        <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
          <div className="px-6 py-4 border-b border-light-outline-variant/50">
            <h2 className="text-sm font-bold text-light-primary">
              Active Administrator Sessions ({sessions.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                <tr>
                  <th className="py-3 px-4 font-semibold">Session Ref</th>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">IP &amp; Approximate Location</th>
                  <th className="py-3 px-4 font-semibold">Device</th>
                  <th className="py-3 px-4 font-semibold">Last Active ({displayTz})</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {sessions.map((s) => (
                  <tr key={s.sessionRef}>
                    <td className="py-3 px-4 font-mono font-bold text-light-primary">
                      {s.sessionRef}
                      {s.isCurrent && (
                        <span className="ml-2 px-1.5 py-0.5 rounded-[4px] bg-success/10 text-success text-[10px]">
                          Current
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-light-primary">{s.userName || 'You'}</div>
                      <div className="text-[11px] font-mono text-light-on-surface-variant">{s.userEmail}</div>
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      <div className="font-mono font-semibold">{s.ipAddress}</div>
                      <div className="text-light-on-surface-variant">{s.geo.label}</div>
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      {s.browserName} {s.browserVersion} • {s.os} ({s.deviceType})
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {formatUtcTimestamp(s.lastSeenAt, displayTz)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRevokeSingleSession(s.sessionRef, s.isCurrent)}
                        className="px-3 py-1 rounded-[4px] border border-light-error/30 text-light-error text-xs font-bold hover:bg-light-error-container/30"
                      >
                        {s.isCurrent ? 'Sign Out' : 'Revoke'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: SECURITY POLICY, GEOIP CONFIG & PERSONAL SECURITY */}
      {tab === 'policy' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Password & Recovery Codes */}
          <div className="space-y-6">
            <form
              onSubmit={handleChangeOwnPassword}
              className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-light-secondary" />
                <h2 className="text-sm font-bold text-light-primary">Change My Password</h2>
              </div>
              <input
                type="password"
                required
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-[4px] text-xs bg-white"
              />
              <input
                type="password"
                required
                value={nextPw}
                onChange={(e) => setNextPw(e.target.value)}
                placeholder="New strong password (12+ chars)"
                className="w-full rounded-[4px] text-xs bg-white"
              />
              <input
                type="password"
                required
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-[4px] text-xs bg-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px]"
              >
                Update Password &amp; Revoke Other Sessions
              </button>
            </form>

            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-light-secondary" />
                <h2 className="text-sm font-bold text-light-primary">MFA Recovery Codes</h2>
              </div>
              <p className="text-xs text-light-on-surface-variant">
                Remaining unused codes: <strong>{adminUser?.remainingRecoveryCodes ?? '—'}</strong>.
                Regenerating invalidates all previous recovery codes immediately.
              </p>
              <button
                type="button"
                onClick={handleRegenRecovery}
                className="px-4 py-2 rounded-[4px] border border-light-outline-variant text-xs font-bold text-light-primary hover:bg-light-surface"
              >
                Regenerate 10 Recovery Codes (Re-Auth Required)
              </button>
              {regenCodes && (
                <div className="grid grid-cols-2 gap-2 pt-2 font-mono text-xs font-bold">
                  {regenCodes.map((c) => (
                    <div key={c} className="bg-light-surface border rounded-[4px] py-1.5 text-center select-all">
                      {c}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Organization Security & GeoIP Configuration */}
          {canManageSecurity && policyForm ? (
            <form
              onSubmit={handleSavePolicy}
              className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-light-secondary" />
                <h2 className="text-sm font-bold text-light-primary">
                  Security Policy &amp; GeoIP Provider Configuration
                </h2>
              </div>
              <p className="text-[11px] text-light-on-surface-variant">
                GeoIP API credentials live strictly in server environment variable{' '}
                <code>GEOIP_API_KEY</code> (never entered or displayed in the browser).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-light-primary mb-1">Default Timezone</label>
                  <select
                    value={policyForm.displayTimezone}
                    onChange={(e) => setPolicyForm({ ...policyForm, displayTimezone: e.target.value })}
                    className="w-full rounded-[4px] bg-white"
                  >
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-light-primary mb-1">GeoIP Provider</label>
                  <select
                    value={policyForm.geoIpProvider}
                    onChange={(e) =>
                      setPolicyForm({
                        ...policyForm,
                        geoIpProvider: e.target.value as SecuritySettingsView['geoIpProvider'],
                      })
                    }
                    className="w-full rounded-[4px] bg-white"
                  >
                    <option value="disabled">Disabled (Local IP check only)</option>
                    <option value="ipwho">ipwho.is (No key required)</option>
                    <option value="ipapi">ipapi.co (Public HTTPS lookup)</option>
                    <option value="ipinfo">ipinfo.io (Uses server GEOIP_API_KEY)</option>
                    <option value="cloudflare_header">Cloudflare Trusted Headers</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-light-primary mb-1">Idle Timeout (min)</label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={policyForm.sessionIdleMinutes}
                    onChange={(e) =>
                      setPolicyForm({ ...policyForm, sessionIdleMinutes: Number(e.target.value) })
                    }
                    className="w-full rounded-[4px] bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-light-primary mb-1">Max Session (hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={72}
                    value={policyForm.sessionAbsoluteHours}
                    onChange={(e) =>
                      setPolicyForm({ ...policyForm, sessionAbsoluteHours: Number(e.target.value) })
                    }
                    className="w-full rounded-[4px] bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-light-primary mb-1">Max Failed Attempts</label>
                  <input
                    type="number"
                    min={3}
                    max={15}
                    value={policyForm.maxFailedAttempts}
                    onChange={(e) =>
                      setPolicyForm({ ...policyForm, maxFailedAttempts: Number(e.target.value) })
                    }
                    className="w-full rounded-[4px] bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-light-primary mb-1">Lockout Duration (min)</label>
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    value={policyForm.lockoutMinutes}
                    onChange={(e) =>
                      setPolicyForm({ ...policyForm, lockoutMinutes: Number(e.target.value) })
                    }
                    className="w-full rounded-[4px] bg-white"
                  />
                </div>
              </div>

              {overview && (
                <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/60 p-3 text-[11px] space-y-1">
                  <div>
                    <strong>Trusted Proxy Mode:</strong>{' '}
                    <code>{overview.environment.trustedProxyMode}</code>
                  </div>
                  <div>
                    <strong>Server GEOIP_API_KEY:</strong>{' '}
                    {overview.environment.geoIpKeyConfigured ? 'Configured' : 'Not set'}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px]"
              >
                Save Security Policy (Re-Auth Required)
              </button>
            </form>
          ) : (
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div className="text-xs text-light-on-surface-variant leading-relaxed">
                Organization security policies and GeoIP provider configuration are restricted to
                Super Administrators holding <code>security.manage</code> privilege.
              </div>
            </div>
          )}
        </div>
      )}

      {/* INVITE USER MODAL */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 bg-light-primary/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-light-primary">Invite Authorized Admin User</h3>
              <button type="button" onClick={() => setInviteOpen(false)}>
                <X className="w-5 h-5 text-light-on-surface-variant" />
              </button>
            </div>
            <p className="text-xs text-light-on-surface-variant">
              Generates a single-use 24-hour link. The invitee sets their own strong password and
              enrolls mandatory TOTP MFA before access is granted.
            </p>
            <form onSubmit={handleInviteSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-light-primary mb-1">Full Name</label>
                <input
                  required
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full rounded-[4px] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-light-primary mb-1">Email Address</label>
                <input
                  required
                  type="email"
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  placeholder="user@globalinfosofts.com"
                  className="w-full rounded-[4px] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-light-primary mb-1">Assigned Role</label>
                <select
                  value={invRole}
                  onChange={(e) => setInvRole(e.target.value as AdminRole)}
                  className="w-full rounded-[4px] bg-white"
                >
                  {rolesMeta.roles
                    .filter((r) => r.key !== 'super_admin' || adminUser?.role === 'super_admin')
                    .map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-light-primary mb-1.5">
                  Optional Extra Individual Permissions
                </label>
                <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 rounded-[4px] bg-light-surface border border-light-outline-variant/60">
                  {rolesMeta.permissions.map((p) => {
                    const checked = invExtraPerms.includes(p.key);
                    return (
                      <label key={p.key} className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setInvExtraPerms((prev) =>
                              checked ? prev.filter((x) => x !== p.key) : [...prev, p.key]
                            )
                          }
                        />
                        <span>{p.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2 font-semibold text-light-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-[4px] bg-light-primary text-white font-bold"
                >
                  Create Secure Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editUser && (
        <div className="fixed inset-0 z-50 bg-light-primary/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-light-primary">Edit Administrator</h3>
                <p className="text-xs font-mono text-light-on-surface-variant">{editUser.email}</p>
              </div>
              <button type="button" onClick={() => setEditUser(null)}>
                <X className="w-5 h-5 text-light-on-surface-variant" />
              </button>
            </div>
            <form onSubmit={handleSaveUserEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-light-primary mb-1">Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as AdminRole)}
                    className="w-full rounded-[4px] bg-white"
                  >
                    {rolesMeta.roles
                      .filter((r) => r.key !== 'super_admin' || adminUser?.role === 'super_admin')
                      .map((r) => (
                        <option key={r.key} value={r.key}>
                          {r.label}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-light-primary mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as 'active' | 'suspended' | 'deactivated')
                    }
                    className="w-full rounded-[4px] bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-light-primary mb-1.5">
                  Extra Permissions (Grant)
                </label>
                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 rounded-[4px] bg-light-surface border border-light-outline-variant/60">
                  {rolesMeta.permissions.map((p) => (
                    <label key={p.key} className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editExtra.includes(p.key)}
                        onChange={() =>
                          setEditExtra((prev) =>
                            prev.includes(p.key) ? prev.filter((x) => x !== p.key) : [...prev, p.key]
                          )
                        }
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-semibold text-light-primary mb-1.5">
                  Denied Permissions (Explicit Block)
                </label>
                <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 rounded-[4px] bg-light-surface border border-light-outline-variant/60">
                  {rolesMeta.permissions.map((p) => (
                    <label key={p.key} className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editDenied.includes(p.key)}
                        onChange={() =>
                          setEditDenied((prev) =>
                            prev.includes(p.key) ? prev.filter((x) => x !== p.key) : [...prev, p.key]
                          )
                        }
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditUser(null)}
                  className="px-4 py-2 font-semibold text-light-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-[4px] bg-light-primary text-white font-bold"
                >
                  Save Changes (Re-Auth Required)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RE-AUTHENTICATION MODAL */}
      {reauthOpen && (
        <div className="fixed inset-0 z-[60] bg-light-primary/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReauth}
            className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-sm p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-light-primary">
              <CheckCircle2 className="w-5 h-5 text-light-secondary" />
              <h3 className="text-base font-bold">Confirm Your Password</h3>
            </div>
            <p className="text-xs text-light-on-surface-variant">
              Re-authentication is required before performing sensitive security, user permission,
              or audit export actions.
            </p>
            {reauthError && (
              <div className="text-xs font-semibold text-light-error bg-light-error-container/50 rounded-[4px] px-3 py-2">
                {reauthError}
              </div>
            )}
            <input
              required
              autoFocus
              type="password"
              value={reauthPassword}
              onChange={(e) => setReauthPassword(e.target.value)}
              placeholder="Enter your administrator password"
              className="w-full rounded-[4px] text-sm bg-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReauthOpen(false);
                  setPendingAction(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-light-on-surface-variant"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-[4px] bg-light-primary text-white text-xs font-bold"
              >
                Confirm &amp; Proceed
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
