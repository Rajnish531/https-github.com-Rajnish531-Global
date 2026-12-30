import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogOut,
  Pencil,
  Power,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  adminApi,
  formatUtcTimestamp,
  type AdminPermission,
  type AdminRole,
  type AdminUserView,
} from '../../utils/adminApi';

type PanelTab = 'master' | 'create' | 'users';

const MODULE_OPTIONS: { label: string; perms: AdminPermission[] }[] = [
  { label: 'Dashboard Overview', perms: ['overview.view'] },
  { label: 'Pages, Portfolio, Blog & Reviews', perms: ['content.edit', 'pages.manage'] },
  { label: 'Media & Images', perms: ['content.media'] },
  { label: 'AI Content Studio', perms: ['content.ai'] },
  { label: 'SEO Manager', perms: ['seo.manage'] },
  { label: 'Enquiries & Leads', perms: ['enquiries.view', 'enquiries.manage'] },
  { label: 'Online Technical Support', perms: ['tickets.view', 'tickets.manage'] },
  { label: 'Careers & Hiring', perms: ['careers.view', 'careers.manage'] },
  { label: 'Payments & Subscribers', perms: ['payments.view', 'payments.manage'] },
  { label: 'Site Contact & Settings', perms: ['settings.manage'] },
];

const ALL_NON_SECURITY_PERMS: AdminPermission[] = MODULE_OPTIONS.flatMap((m) => m.perms);

function generateRandomPassword(length = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*-';
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => chars[b % chars.length]).join('');
}

export const AdminManagementPanel: React.FC = () => {
  const { adminUser, setAdminSession, adminSessionRef, logoutAdmin } = useApp();
  const isSuperAdmin = adminUser?.role === 'super_admin';

  const [tab, setTab] = useState<PanelTab>('master');
  const [users, setUsers] = useState<AdminUserView[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Master profile form
  const [myName, setMyName] = useState(adminUser?.name || '');
  const [myUsername, setMyUsername] = useState(adminUser?.username || '');
  const [myEmail, setMyEmail] = useState(adminUser?.email || '');
  const [myProfilePassword, setMyProfilePassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change own password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Create new admin form
  const [createName, setCreateName] = useState('');
  const [createUsername, setCreateUsername] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState<'super_admin' | 'admin'>('admin');
  const [createStatus, setCreateStatus] = useState<'active' | 'deactivated'>('active');
  const [selectedModules, setSelectedModules] = useState<string[]>(
    MODULE_OPTIONS.filter((m) => m.label !== 'Site Contact & Settings').map((m) => m.label)
  );
  const [creatingUser, setCreatingUser] = useState(false);

  // Edit user modal
  const [editUser, setEditUser] = useState<AdminUserView | null>(null);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<AdminRole>('admin');
  const [editModules, setEditModules] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<AdminUserView | null>(null);
  const [resetPw, setResetPw] = useState('');
  const [savingReset, setSavingReset] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<AdminUserView | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!adminUser) return;
    setMyName(adminUser.name);
    setMyUsername(adminUser.username || adminUser.email.split('@')[0]);
    setMyEmail(adminUser.email);
  }, [adminUser]);

  const fetchUsers = useCallback(async () => {
    if (!isSuperAdmin && !adminUser?.effectivePermissions.includes('users.view')) return;
    setLoadingUsers(true);
    try {
      const res = await adminApi.getUsers();
      setUsers(res.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin users.');
    } finally {
      setLoadingUsers(false);
    }
  }, [isSuperAdmin, adminUser]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const clearFeedback = () => {
    setError('');
    setNotice('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setSavingProfile(true);
    try {
      const res = await adminApi.updateProfile({
        name: myName.trim(),
        username: myUsername.trim(),
        email: myEmail.trim(),
        currentPassword: myProfilePassword || undefined,
      });
      setMyProfilePassword('');
      setAdminSession({
        token: '',
        user: res.user,
        sessionRef: adminSessionRef,
      });
      setNotice('Master account details updated successfully.');
      void fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update account details.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await adminApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setNotice(
        res.revokedOtherSessions > 0
          ? `Password changed successfully (${res.revokedOtherSessions} other active session(s) signed out).`
          : 'Password changed successfully.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const buildPermissionsFromModules = (labels: string[]) => {
    const allowed = new Set<AdminPermission>();
    for (const mod of MODULE_OPTIONS) {
      if (labels.includes(mod.label)) {
        for (const p of mod.perms) allowed.add(p);
      }
    }
    const deniedPermissions = ALL_NON_SECURITY_PERMS.filter((p) => !allowed.has(p));
    // Never grant security/user-management to basic Admin User role
    deniedPermissions.push(
      'users.view',
      'users.manage',
      'sessions.view',
      'sessions.manage',
      'audit.view',
      'audit.export',
      'security.view',
      'security.manage'
    );
    return {
      extraPermissions: Array.from(allowed),
      deniedPermissions: Array.from(new Set(deniedPermissions)),
    };
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (createPassword.length < 8) {
      setError('Initial password must be at least 8 characters long.');
      return;
    }
    setCreatingUser(true);
    try {
      const permPatch =
        createRole === 'super_admin'
          ? { extraPermissions: [], deniedPermissions: [] }
          : buildPermissionsFromModules(selectedModules);

      const res = await adminApi.createUser({
        name: createName.trim(),
        username: createUsername.trim(),
        email: createEmail.trim(),
        password: createPassword,
        role: createRole,
        status: createStatus,
        ...permPatch,
      });

      setNotice(
        `Created ${res.user.roleLabel} account "${res.user.username}" (${res.user.email}). Share the password securely with them — it is never displayed again.`
      );
      setCreateName('');
      setCreateUsername('');
      setCreateEmail('');
      setCreatePassword('');
      setCreateRole('admin');
      setCreateStatus('active');
      await fetchUsers();
      setTab('users');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create admin user.');
    } finally {
      setCreatingUser(false);
    }
  };

  const openEditModal = (u: AdminUserView) => {
    clearFeedback();
    setEditUser(u);
    setEditName(u.name);
    setEditUsername(u.username || u.email.split('@')[0]);
    setEditEmail(u.email);
    setEditRole(u.role === 'super_admin' ? 'super_admin' : 'admin');
    setEditModules(
      MODULE_OPTIONS.filter((m) => m.perms.every((p) => u.effectivePermissions.includes(p))).map(
        (m) => m.label
      )
    );
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    clearFeedback();
    setSavingEdit(true);
    try {
      const permPatch =
        editRole === 'super_admin'
          ? { extraPermissions: [], deniedPermissions: [] }
          : buildPermissionsFromModules(editModules);
      const res = await adminApi.updateUser(editUser.id, {
        name: editName.trim(),
        username: editUsername.trim(),
        email: editEmail.trim(),
        role: editRole,
        ...permPatch,
      });
      if (adminUser && res.user.id === adminUser.id) {
        setAdminSession({ token: '', user: res.user, sessionRef: adminSessionRef });
      }
      setEditUser(null);
      setNotice(`Updated account "${res.user.username}".`);
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update user.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (u: AdminUserView) => {
    clearFeedback();
    const nextStatus = u.status === 'active' ? 'deactivated' : 'active';
    try {
      await adminApi.updateUser(u.id, { status: nextStatus });
      setNotice(
        nextStatus === 'active'
          ? `Account "${u.username || u.email}" activated.`
          : `Account "${u.username || u.email}" deactivated and all active sessions signed out.`
      );
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change account status.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    clearFeedback();
    if (resetPw.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    setSavingReset(true);
    try {
      const res = await adminApi.resetUserPassword(resetTarget.id, resetPw);
      setNotice(
        `Password reset for "${resetTarget.username || resetTarget.email}" (${res.revokedSessions} active session(s) signed out).`
      );
      setResetTarget(null);
      setResetPw('');
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setSavingReset(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    clearFeedback();
    setDeleting(true);
    try {
      const deletedSelf = adminUser?.id === deleteTarget.id;
      await adminApi.deleteUser(deleteTarget.id);
      setDeleteTarget(null);
      if (deletedSelf) {
        logoutAdmin();
        return;
      }
      setNotice(`Deleted account "${deleteTarget.username || deleteTarget.email}".`);
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete user.');
    } finally {
      setDeleting(false);
    }
  };

  const activeSuperAdminCount = users.filter(
    (u) => u.role === 'super_admin' && u.status === 'active'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-light-outline-variant/60 rounded-[8px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C79A62]">
            Admin Management
          </p>
          <h2 className="font-headline text-2xl font-semibold text-[#43162F]">
            Master Account & Authorized Admin Users
          </h2>
          <p className="text-xs text-light-on-surface-variant mt-1">
            Signed in as <strong>{adminUser?.username || adminUser?.email}</strong> ({adminUser?.roleLabel}).
            Public registration is disabled.
          </p>
        </div>
        <button
          type="button"
          onClick={logoutAdmin}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-light-outline-variant rounded-[4px] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-light-outline-variant/60 pb-3">
        <button
          type="button"
          onClick={() => {
            clearFeedback();
            setTab('master');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
            tab === 'master'
              ? 'bg-[#681F43] text-white'
              : 'bg-white border border-light-outline-variant text-[#242326] hover:bg-[#F3EBDD]/50'
          }`}
        >
          <UserCog className="w-4 h-4" />
          Master Account Settings
        </button>

        {isSuperAdmin && (
          <>
            <button
              type="button"
              onClick={() => {
                clearFeedback();
                setTab('create');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
                tab === 'create'
                  ? 'bg-[#681F43] text-white'
                  : 'bg-white border border-light-outline-variant text-[#242326] hover:bg-[#F3EBDD]/50'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Create New Admin
            </button>

            <button
              type="button"
              onClick={() => {
                clearFeedback();
                setTab('users');
                void fetchUsers();
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
                tab === 'users'
                  ? 'bg-[#681F43] text-white'
                  : 'bg-white border border-light-outline-variant text-[#242326] hover:bg-[#F3EBDD]/50'
              }`}
            >
              <Users className="w-4 h-4" />
              Manage Admin Users ({users.length})
            </button>
          </>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-[4px] border border-red-200 bg-red-50 text-red-800 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-[4px] border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: MASTER ACCOUNT SETTINGS */}
      {tab === 'master' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-light-outline-variant/60 rounded-[8px] p-6 space-y-4"
          >
            <div className="flex items-center gap-2 pb-2 border-b border-light-outline-variant/40">
              <UserCog className="w-4 h-4 text-[#681F43]" />
              <h3 className="text-base font-semibold text-[#43162F]">
                Change User ID, Email & Details
              </h3>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">Full Name</label>
              <input
                type="text"
                required
                value={myName}
                onChange={(e) => setMyName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">
                Master User ID (used to sign in)
              </label>
              <input
                type="text"
                required
                value={myUsername}
                onChange={(e) => setMyUsername(e.target.value)}
                placeholder="e.g., gi-master-admin"
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
              <p className="text-[11px] text-light-on-surface-variant">
                3–40 characters: lowercase letters, numbers, dots, dashes, or underscores.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">Email Address</label>
              <input
                type="email"
                required
                value={myEmail}
                onChange={(e) => setMyEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">
                Current Password (required when changing User ID or Email)
              </label>
              <input
                type="password"
                value={myProfilePassword}
                onChange={(e) => setMyProfilePassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-[#681F43] hover:bg-[#43162F] text-white text-xs font-semibold rounded-[4px] cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Account Details'}
            </button>
          </form>

          <div className="space-y-6">
            <form
              onSubmit={handleChangeOwnPassword}
              className="bg-white border border-light-outline-variant/60 rounded-[8px] p-6 space-y-4"
            >
              <div className="flex items-center gap-2 pb-2 border-b border-light-outline-variant/40">
                <KeyRound className="w-4 h-4 text-[#681F43]" />
                <h3 className="text-base font-semibold text-[#43162F]">Change Password</h3>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#242326]">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#242326]">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#242326]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="px-5 py-2.5 bg-[#681F43] hover:bg-[#43162F] text-white text-xs font-semibold rounded-[4px] cursor-pointer disabled:opacity-60"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>

            {isSuperAdmin && (
              <div className="bg-[#F3EBDD]/60 border border-[#C79A62]/40 rounded-[8px] p-5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#681F43]" />
                  <h4 className="text-sm font-semibold text-[#43162F]">
                    Replace Master Account / Transfer Ownership
                  </h4>
                </div>
                <ol className="text-xs text-[#242326]/85 list-decimal list-inside space-y-1 leading-relaxed">
                  <li>Open <strong>Create New Admin</strong> and create a replacement Super Administrator.</li>
                  <li>Log out and sign in with the new Super Administrator account to verify access.</li>
                  <li>Return to <strong>Manage Admin Users</strong> to deactivate or delete the old account.</li>
                </ol>
                <p className="text-[11px] text-light-on-surface-variant">
                  The last active Super Administrator can never be deactivated or deleted, preventing accidental lockout.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CREATE NEW ADMIN */}
      {tab === 'create' && isSuperAdmin && (
        <form
          onSubmit={handleCreateUser}
          className="bg-white border border-light-outline-variant/60 rounded-[8px] p-6 space-y-5 max-w-3xl"
        >
          <div className="pb-2 border-b border-light-outline-variant/40">
            <h3 className="text-base font-semibold text-[#43162F]">Create Authorized Admin User</h3>
            <p className="text-xs text-light-on-surface-variant mt-0.5">
              Each person should have an individual account. Only accounts created here can sign in.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">Full Name *</label>
              <input
                type="text"
                required
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g., Priya Sharma"
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">User ID *</label>
              <input
                type="text"
                required
                value={createUsername}
                onChange={(e) => setCreateUsername(e.target.value)}
                placeholder="e.g., priya.admin"
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">Email *</label>
              <input
                type="email"
                required
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
                placeholder="priya@globalinfosofts.com"
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#242326]">Password *</label>
                <button
                  type="button"
                  onClick={() => setCreatePassword(generateRandomPassword(16))}
                  className="text-[11px] font-semibold text-[#681F43] hover:underline cursor-pointer"
                >
                  Generate Strong
                </button>
              </div>
              <input
                type="text"
                required
                minLength={8}
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3 py-2 text-sm font-mono border border-light-outline-variant rounded-[4px] focus:outline-none focus:border-[#681F43]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">Role</label>
              <select
                value={createRole}
                onChange={(e) => setCreateRole(e.target.value as 'super_admin' | 'admin')}
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
              >
                <option value="admin">Admin User (Assigned Modules Only)</option>
                <option value="super_admin">Super Administrator (Full Access)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#242326]">Account Status</label>
              <select
                value={createStatus}
                onChange={(e) => setCreateStatus(e.target.value as 'active' | 'deactivated')}
                className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
              >
                <option value="active">Active</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </div>
          </div>

          {createRole === 'admin' && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-[#242326]">
                Allowed Admin Modules (Admin Users cannot manage users or Super Admin accounts)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MODULE_OPTIONS.map((mod) => {
                  const checked = selectedModules.includes(mod.label);
                  return (
                    <label
                      key={mod.label}
                      className="flex items-center gap-2 px-3 py-2 border border-light-outline-variant/60 rounded-[4px] text-xs cursor-pointer hover:bg-[#F3EBDD]/40"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedModules((prev) =>
                            checked ? prev.filter((l) => l !== mod.label) : [...prev, mod.label]
                          )
                        }
                      />
                      <span>{mod.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={creatingUser}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#681F43] hover:bg-[#43162F] text-white text-xs font-semibold rounded-[4px] cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            {creatingUser ? 'Creating User...' : 'Create Admin Account'}
          </button>
        </form>
      )}

      {/* TAB 3: MANAGE ADMIN USERS */}
      {tab === 'users' && isSuperAdmin && (
        <div className="bg-white border border-light-outline-variant/60 rounded-[8px] overflow-hidden">
          <div className="px-5 py-4 border-b border-light-outline-variant/50 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#43162F]">Authorized Admin Accounts</h3>
              <p className="text-xs text-light-on-surface-variant">
                Deactivating or deleting a user immediately revokes all of their active sessions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-light-outline-variant rounded-[4px] hover:bg-[#F3EBDD]/50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3EBDD]/60 text-[#43162F] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Full Name</th>
                  <th className="px-4 py-3 font-bold">User ID</th>
                  <th className="px-4 py-3 font-bold">Email</th>
                  <th className="px-4 py-3 font-bold">Role</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Last Login</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {users.map((u) => {
                  const isLastActiveSuper =
                    u.role === 'super_admin' && u.status === 'active' && activeSuperAdminCount <= 1;
                  return (
                    <tr key={u.id} className="hover:bg-[#F3EBDD]/20">
                      <td className="px-4 py-3 font-semibold text-[#242326]">
                        {u.name}
                        {u.id === adminUser?.id && (
                          <span className="ml-1.5 text-[10px] font-bold text-[#681F43]">(You)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#242326]">
                        {u.username || u.email.split('@')[0]}
                      </td>
                      <td className="px-4 py-3 text-light-on-surface-variant">{u.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase ${
                            u.role === 'super_admin'
                              ? 'bg-[#681F43] text-white'
                              : 'bg-[#F3EBDD] text-[#43162F]'
                          }`}
                        >
                          {u.role === 'super_admin' ? 'Super Admin' : 'Admin User'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase ${
                            u.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-light-on-surface-variant whitespace-nowrap">
                        {u.lastLoginAt ? formatUtcTimestamp(u.lastLoginAt) : 'Never'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title="Edit user / Change User ID"
                            className="p-1.5 border border-light-outline-variant rounded-[4px] hover:bg-[#F3EBDD] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              clearFeedback();
                              setResetTarget(u);
                              setResetPw(generateRandomPassword(14));
                            }}
                            title="Reset Password"
                            className="p-1.5 border border-light-outline-variant rounded-[4px] hover:bg-[#F3EBDD] cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isLastActiveSuper || u.id === adminUser?.id}
                            onClick={() => void handleToggleStatus(u)}
                            title={
                              u.status === 'active' ? 'Deactivate User' : 'Activate User'
                            }
                            className="p-1.5 border border-light-outline-variant rounded-[4px] hover:bg-amber-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isLastActiveSuper}
                            onClick={() => {
                              clearFeedback();
                              setDeleteTarget(u);
                            }}
                            title="Delete User"
                            className="p-1.5 border border-light-outline-variant rounded-[4px] hover:bg-red-50 hover:text-red-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {users.length === 0 && !loadingUsers && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-light-on-surface-variant">
                      No admin users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg bg-white rounded-[8px] border border-light-outline-variant p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant/50 pb-3">
              <h3 className="text-base font-semibold text-[#43162F]">Edit Admin User</h3>
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="p-1 hover:bg-[#F3EBDD] rounded-[4px] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">User ID</label>
                <input
                  type="text"
                  required
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-light-outline-variant rounded-[4px]"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold">Email</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px]"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold">Role</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as AdminRole)}
                  className="w-full px-3 py-2 text-sm border border-light-outline-variant rounded-[4px] bg-white"
                >
                  <option value="admin">Admin User</option>
                  <option value="super_admin">Super Administrator</option>
                </select>
              </div>
            </div>
            {editRole !== 'super_admin' && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold">Allowed Modules</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {MODULE_OPTIONS.map((mod) => {
                    const checked = editModules.includes(mod.label);
                    return (
                      <label key={mod.label} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditModules((prev) =>
                              checked ? prev.filter((l) => l !== mod.label) : [...prev, mod.label]
                            )
                          }
                        />
                        <span>{mod.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="px-4 py-2 text-xs font-semibold border border-light-outline-variant rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 text-xs font-semibold bg-[#681F43] text-white rounded-[4px] cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPasswordSubmit}
            className="w-full max-w-md bg-white rounded-[8px] border border-light-outline-variant p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-[#43162F]">
              Reset Password — {resetTarget.username || resetTarget.email}
            </h3>
            <p className="text-xs text-light-on-surface-variant">
              Existing passwords are never shown. Setting a new password immediately signs out this
              user&apos;s active sessions.
            </p>
            <div className="space-y-1">
              <div className="flex justify-between">
                <label className="text-xs font-semibold">New Password</label>
                <button
                  type="button"
                  onClick={() => setResetPw(generateRandomPassword(14))}
                  className="text-[11px] font-semibold text-[#681F43] hover:underline cursor-pointer"
                >
                  Generate New
                </button>
              </div>
              <input
                type="text"
                required
                minLength={8}
                value={resetPw}
                onChange={(e) => setResetPw(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-light-outline-variant rounded-[4px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 text-xs font-semibold border border-light-outline-variant rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingReset}
                className="px-4 py-2 text-xs font-semibold bg-[#681F43] text-white rounded-[4px] cursor-pointer disabled:opacity-60"
              >
                {savingReset ? 'Resetting...' : 'Reset Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE USER MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-[8px] border border-light-outline-variant p-6 space-y-4">
            <h3 className="text-base font-semibold text-red-700">Delete Admin Account?</h3>
            <p className="text-xs text-light-on-surface-variant leading-relaxed">
              Permanently delete <strong>{deleteTarget.name}</strong> (
              <span className="font-mono">{deleteTarget.username || deleteTarget.email}</span>)? All
              of their active sessions will be revoked immediately.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold border border-light-outline-variant rounded-[4px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-[4px] cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
