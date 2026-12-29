import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import {
  adminApi,
  evaluatePasswordStrength,
  setAdminToken,
  type AdminUserView,
} from '../utils/adminApi';

type AuthView =
  | 'loading'
  | 'bootstrap'
  | 'login'
  | 'mfa_enroll'
  | 'mfa_verify'
  | 'recovery_display'
  | 'invite_accept'
  | 'forgot_request'
  | 'reset_confirm';

function extractQueryParamFromHashOrSearch(param: string): string | null {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get(param)) return searchParams.get(param);
    const hash = window.location.hash;
    const qIndex = hash.indexOf('?');
    if (qIndex >= 0) {
      const hashParams = new URLSearchParams(hash.slice(qIndex + 1));
      return hashParams.get(param);
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}

export const AdminLogin: React.FC = () => {
  const { navigate, setAdminSession } = useApp();

  const [view, setView] = useState<AuthView>('loading');
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Common identity fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // MFA flow state
  const [challengeToken, setChallengeToken] = useState('');
  const [mfaSecret, setMfaSecret] = useState('');
  const [mfaUri, setMfaUri] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [pendingSession, setPendingSession] = useState<{
    token: string;
    user: AdminUserView;
    timezone: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Invite & Reset token state
  const [inviteToken, setInviteToken] = useState('');
  const [inviteMeta, setInviteMeta] = useState<{ name: string; email: string; roleLabel: string } | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [defaultTimezone, setDefaultTimezone] = useState('Asia/Kolkata');
  const [masterKeyConfigured, setMasterKeyConfigured] = useState(true);

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 2000);
    });
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      const inv = extractQueryParamFromHashOrSearch('invite');
      const rst = extractQueryParamFromHashOrSearch('reset');

      try {
        const status = await adminApi.getAuthStatus();
        if (!active) return;
        setDefaultTimezone(status.defaultTimezone || 'Asia/Kolkata');
        setMasterKeyConfigured(status.masterKeyConfigured);

        if (inv) {
          setInviteToken(inv);
          try {
            const inspected = await adminApi.inspectInvite(inv);
            if (!active) return;
            setInviteMeta({
              name: inspected.invitation.name,
              email: inspected.invitation.email,
              roleLabel: inspected.invitation.roleLabel,
            });
            setEmail(inspected.invitation.email);
            setName(inspected.invitation.name);
            setView('invite_accept');
            return;
          } catch (err) {
            setServerError(err instanceof Error ? err.message : 'Invitation link is invalid or expired.');
          }
        }

        if (rst) {
          setResetToken(rst);
          setView('reset_confirm');
          return;
        }

        setView(status.setupRequired ? 'bootstrap' : 'login');
      } catch (err) {
        if (!active) return;
        setServerError(
          err instanceof Error
            ? `Security server unreachable: ${err.message}. Ensure the Express server is running.`
            : 'Unable to reach the admin authentication server.'
        );
        setView('login');
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const startMfaEnrollment = async (token: string) => {
    const enroll = await adminApi.mfaEnrollBegin(token);
    setMfaSecret(enroll.secretBase32);
    setMfaUri(enroll.otpauthUri);
    setMfaCode('');
    setView('mfa_enroll');
  };

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    const strength = evaluatePasswordStrength(password, email);
    if (!strength.ok) {
      setServerError('Please satisfy every password strength requirement before continuing.');
      return;
    }
    if (password !== confirmPassword) {
      setServerError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await adminApi.bootstrap(name.trim(), email.trim(), password);
      setChallengeToken(res.challengeToken);
      setPassword('');
      setConfirmPassword('');
      await startMfaEnrollment(res.challengeToken);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Bootstrap setup failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await adminApi.login(email.trim(), password);
      setChallengeToken(res.challengeToken);
      setPassword('');
      if (res.mfaReenrollNotice) {
        setNotice(res.mfaReenrollNotice);
      }
      if (res.nextStep === 'mfa_enroll') {
        await startMfaEnrollment(res.challengeToken);
      } else {
        setMfaCode('');
        setUseRecovery(false);
        setView('mfa_verify');
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  const handleMfaEnrollVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setBusy(true);
    try {
      const res = await adminApi.mfaEnrollVerify(challengeToken, mfaCode.trim());
      setAdminToken(res.token);
      setRecoveryCodes(res.recoveryCodesOnce);
      setPendingSession({
        token: res.token,
        user: res.user,
        timezone: defaultTimezone,
      });
      setMfaCode('');
      setMfaSecret('');
      setView('recovery_display');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Invalid 6-digit authenticator code.');
    } finally {
      setBusy(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setBusy(true);
    try {
      const res = await adminApi.mfaVerify(challengeToken, mfaCode.trim(), useRecovery);
      setAdminToken(res.token);
      setMfaCode('');
      setAdminSession({
        token: res.token,
        user: res.user,
        sessionRef: res.session.sessionRef,
        displayTimezone: defaultTimezone,
      });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    const strength = evaluatePasswordStrength(password, email);
    if (!strength.ok) {
      setServerError('Please satisfy every password strength requirement.');
      return;
    }
    if (password !== confirmPassword) {
      setServerError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await adminApi.acceptInvite(inviteToken, password);
      setChallengeToken(res.challengeToken);
      setPassword('');
      setConfirmPassword('');
      await startMfaEnrollment(res.challengeToken);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Could not accept invitation.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await adminApi.requestPasswordReset(email.trim());
      setNotice(res.message);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Could not submit reset request.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    const strength = evaluatePasswordStrength(password, email);
    if (!strength.ok) {
      setServerError('Please satisfy every password strength requirement.');
      return;
    }
    if (password !== confirmPassword) {
      setServerError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await adminApi.confirmPasswordReset(resetToken, password);
      setPassword('');
      setConfirmPassword('');
      setNotice(res.message);
      setView('login');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setBusy(false);
    }
  };

  const finishRecoveryAndEnter = () => {
    if (!pendingSession) return;
    setAdminSession({
      token: pendingSession.token,
      user: pendingSession.user,
      sessionRef: null,
      displayTimezone: pendingSession.timezone,
    });
  };

  const pwStrength = evaluatePasswordStrength(password, email);

  return (
    <div className="min-h-screen bg-light-surface flex flex-col lg:flex-row">
      {/* Left Branded Security Panel */}
      <div className="relative overflow-hidden lg:w-5/12 bg-light-primary text-white p-8 sm:p-12 flex flex-col justify-between">
        <img
          src={IMAGES.heroOverviewBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-light-primary/95 via-light-primary-container/85 to-[#242326]/95"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={IMAGES.logo}
              alt="Global Infosoft"
              className="w-10 h-10 object-contain drop-shadow"
              draggable={false}
            />
            <div>
              <div className="font-headline font-bold text-lg text-white leading-tight">
                Global Infosoft
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-dark-secondary">
                Enterprise Admin Security
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Site
          </button>
        </div>

        <div className="relative z-10 py-10 lg:py-0 max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-dark-secondary">
            <ShieldCheck className="w-3.5 h-3.5" />
            Zero-Trust Admin Access
          </div>
          <h1 className="font-headline font-semibold text-3xl text-white leading-tight">
            Protected Operations, Mandatory MFA &amp; Audit Trail.
          </h1>
          <p className="text-sm text-light-on-primary-container/85 leading-relaxed">
            Every administrator login, device signature, approximate IP location, role check, and
            configuration change is verified on the server and recorded in a tamper-evident audit
            chain.
          </p>
          <div className="pt-2 space-y-2 text-xs text-light-on-primary-container/80">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-dark-secondary shrink-0" />
              <span>Server-side scrypt hashing &amp; progressive brute-force throttling</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-dark-secondary shrink-0" />
              <span>Mandatory RFC 6238 TOTP MFA + one-time recovery codes</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-dark-secondary shrink-0" />
              <span>6-role least-privilege RBAC &amp; in-memory session tokens</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe2 className="w-3.5 h-3.5 text-dark-secondary shrink-0" />
              <span>UTC storage • {defaultTimezone} display default</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-[11px] font-mono text-white/60">
          Public registration disabled • Invite-only administrators
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="lg:w-7/12 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white border border-light-outline-variant/80 rounded-[10px] shadow-md p-7 sm:p-8 space-y-5">
          {view === 'loading' && (
            <div className="py-12 text-center space-y-3">
              <ShieldCheck className="w-8 h-8 text-light-secondary mx-auto animate-pulse" />
              <p className="text-sm font-semibold text-light-primary">
                Connecting to secure authentication server...
              </p>
            </div>
          )}

          {!masterKeyConfigured && view !== 'loading' && (
            <div className="rounded-[6px] border border-warning/40 bg-warning/5 px-3.5 py-2.5 text-[11px] text-light-on-surface flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <span>
                <strong>Production tip:</strong> Set <code>ADMIN_SECURITY_MASTER_KEY</code> in
                server environment secrets so encrypted MFA secrets persist across server restarts.
              </span>
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="rounded-[6px] border border-light-error/30 bg-light-error-container/50 px-3.5 py-2.5 text-xs font-semibold text-light-error"
            >
              {serverError}
            </div>
          )}

          {notice && (
            <div className="rounded-[6px] border border-light-secondary/30 bg-light-secondary-container/50 px-3.5 py-2.5 text-xs font-medium text-light-primary">
              {notice}
            </div>
          )}

          {/* FIRST-RUN SUPER ADMIN SETUP */}
          {view === 'bootstrap' && (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                  One-Time Initial Setup
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary">
                  Claim Super Administrator
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1 leading-relaxed">
                  No admin accounts exist yet. Create the first Super Administrator account — this
                  setup route locks permanently once claimed. Mandatory MFA enrollment follows next.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Primary Administrator"
                    className="w-full rounded-[6px] text-sm bg-white !pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">Admin Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@globalinfosofts.com"
                    className="w-full rounded-[6px] text-sm bg-white !pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">Strong Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 12 characters"
                    className="w-full rounded-[6px] text-sm bg-white !pl-9 !pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">Confirm Password</label>
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter strong password"
                  className="w-full rounded-[6px] text-sm bg-white"
                />
              </div>

              <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/60 p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                {pwStrength.checks.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center gap-1.5 ${c.ok ? 'text-success font-semibold' : 'text-light-on-surface-variant'}`}
                  >
                    <Check className={`w-3.5 h-3.5 ${c.ok ? 'opacity-100' : 'opacity-25'}`} />
                    <span>{c.label}</span>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                {busy ? 'Creating Account...' : 'Create Super Admin & Setup MFA'}
              </button>
            </form>
          )}

          {/* STANDARD LOGIN */}
          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                  Administrator Sign In
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary">
                  Sign in to Admin Console
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1">
                  Step 1 of 2: Verify your email and password. MFA verification is required next.
                </p>
              </div>

              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-light-primary mb-1">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@globalinfosofts.com"
                    className="w-full rounded-[6px] text-sm bg-white !pl-9"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-light-primary mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-[6px] text-sm bg-white !pl-9 !pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                {busy ? 'Verifying...' : 'Continue to MFA Verification'}
              </button>

              <div className="pt-2 border-t border-light-outline-variant/50 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setServerError('');
                    setNotice('');
                    setView('forgot_request');
                  }}
                  className="text-light-on-surface-variant hover:text-light-primary font-medium"
                >
                  Forgot password?
                </button>
                <span className="text-[11px] text-light-on-surface-variant">Invite-only access</span>
              </div>
            </form>
          )}

          {/* MANDATORY TOTP MFA ENROLLMENT */}
          {view === 'mfa_enroll' && (
            <form onSubmit={handleMfaEnrollVerify} className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                  Mandatory MFA Setup
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-light-secondary" />
                  Connect Authenticator App
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1 leading-relaxed">
                  Add this key manually to Google Authenticator, Microsoft Authenticator, Authy, or
                  1Password (never sent to any external QR service).
                </p>
              </div>

              <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/70 p-3.5 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                  Manual Setup Key (Base32)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs font-mono font-bold text-light-primary break-all select-all">
                    {mfaSecret}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(mfaSecret, 'secret')}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] bg-white border border-light-outline-variant text-[11px] font-semibold text-light-primary"
                  >
                    {copiedKey === 'secret' ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'secret' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="text-[10px] text-light-on-surface-variant break-all font-mono pt-1 border-t border-light-outline-variant/40">
                  URI: {mfaUri}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">
                  Enter 6-Digit Verification Code
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full rounded-[6px] text-center font-mono text-xl tracking-[0.35em] bg-white py-2.5"
                />
              </div>

              <button
                type="submit"
                disabled={busy || mfaCode.length !== 6}
                className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                {busy ? 'Activating MFA...' : 'Verify & Enable Mandatory MFA'}
              </button>
            </form>
          )}

          {/* ONE-TIME RECOVERY CODES DISPLAY */}
          {view === 'recovery_display' && (
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-success mb-1">
                  MFA Enabled Successfully
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary">
                  Save Your Recovery Codes
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1 leading-relaxed">
                  These 10 one-time codes are shown <strong>only once</strong> and stored hashed on
                  the server. Save them in a password manager before entering the console.
                </p>
              </div>

              <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/70 p-4 grid grid-cols-2 gap-2 font-mono text-xs font-bold text-light-primary">
                {recoveryCodes.map((c) => (
                  <div key={c} className="bg-white border border-light-outline-variant/50 rounded-[4px] py-1.5 text-center select-all">
                    {c}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => copyText(recoveryCodes.join('\n'), 'codes')}
                  className="flex-1 py-2.5 rounded-[6px] border border-light-outline-variant text-xs font-bold text-light-primary inline-flex items-center justify-center gap-1.5"
                >
                  {copiedKey === 'codes' ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                  {copiedKey === 'codes' ? 'Copied All' : 'Copy Codes'}
                </button>
                <button
                  type="button"
                  onClick={finishRecoveryAndEnter}
                  className="flex-1 py-2.5 rounded-[6px] bg-light-primary text-white text-xs font-bold hover:bg-light-primary-container"
                >
                  I Saved Them — Enter Panel
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: MFA VERIFICATION */}
          {view === 'mfa_verify' && (
            <form onSubmit={handleMfaVerify} className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                  Step 2 of 2 • Multi-Factor Verification
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-light-secondary" />
                  {useRecovery ? 'Enter Recovery Code' : 'Enter Authenticator Code'}
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1">
                  {useRecovery
                    ? 'Enter one unused recovery code (XXXX-XXXX). It will be consumed permanently.'
                    : 'Open your authenticator app and enter the current 6-digit TOTP code.'}
                </p>
              </div>

              <div>
                <input
                  required
                  type="text"
                  autoComplete="one-time-code"
                  value={mfaCode}
                  onChange={(e) =>
                    setMfaCode(
                      useRecovery
                        ? e.target.value.toUpperCase().slice(0, 12)
                        : e.target.value.replace(/\D/g, '').slice(0, 6)
                    )
                  }
                  placeholder={useRecovery ? 'ABCD-1234' : '000000'}
                  className="w-full rounded-[6px] text-center font-mono text-xl tracking-[0.25em] bg-white py-2.5"
                />
              </div>

              <button
                type="submit"
                disabled={busy || (useRecovery ? mfaCode.length < 8 : mfaCode.length !== 6)}
                className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                {busy ? 'Verifying...' : 'Verify & Open Admin Console'}
              </button>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-light-outline-variant/50">
                <button
                  type="button"
                  onClick={() => {
                    setUseRecovery((v) => !v);
                    setMfaCode('');
                    setServerError('');
                  }}
                  className="text-light-secondary font-semibold hover:text-light-primary"
                >
                  {useRecovery ? 'Use authenticator app instead' : 'Use one-time recovery code'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('login');
                    setMfaCode('');
                    setChallengeToken('');
                    setServerError('');
                  }}
                  className="text-light-on-surface-variant hover:text-light-primary"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* INVITATION ACCEPTANCE */}
          {view === 'invite_accept' && (
            <form onSubmit={handleAcceptInvite} className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                  Secure Administrator Invitation
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary">
                  Activate Your Account
                </h2>
                {inviteMeta && (
                  <p className="text-xs text-light-on-surface-variant mt-1">
                    Welcome, <strong>{inviteMeta.name}</strong> ({inviteMeta.email}) — assigned role:{' '}
                    <strong>{inviteMeta.roleLabel}</strong>.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">Create Strong Password</label>
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 12 characters"
                  className="w-full rounded-[6px] text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">Confirm Password</label>
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-[6px] text-sm bg-white"
                />
              </div>

              <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/60 p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                {pwStrength.checks.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center gap-1.5 ${c.ok ? 'text-success font-semibold' : 'text-light-on-surface-variant'}`}
                  >
                    <Check className={`w-3.5 h-3.5 ${c.ok ? 'opacity-100' : 'opacity-25'}`} />
                    <span>{c.label}</span>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container disabled:opacity-60"
              >
                {busy ? 'Activating...' : 'Set Password & Setup MFA'}
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD REQUEST (Anti-Enumeration) */}
          {view === 'forgot_request' && (
            <form onSubmit={handleForgotRequest} className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                  Account Recovery
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary">
                  Request Password Reset
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1">
                  Password reset requests are logged for security review. Browser-side password
                  takeover is permanently disabled.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1">Admin Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@globalinfosofts.com"
                  className="w-full rounded-[6px] text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold disabled:opacity-60"
              >
                {busy ? 'Submitting...' : 'Submit Reset Request'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setView('login');
                  setServerError('');
                  setNotice('');
                }}
                className="w-full py-2 text-xs font-semibold text-light-secondary hover:text-light-primary"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {/* PASSWORD RESET TOKEN CONFIRMATION */}
          {view === 'reset_confirm' && (
            <form onSubmit={handleResetConfirm} className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                  One-Time Reset Link
                </p>
                <h2 className="font-headline font-semibold text-2xl text-light-primary">
                  Set New Strong Password
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1">
                  Completing this reset revokes all existing sessions immediately.
                </p>
              </div>
              <input
                required
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New strong password (12+ chars)"
                className="w-full rounded-[6px] text-sm bg-white"
              />
              <input
                required
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-[6px] text-sm bg-white"
              />
              <div className="rounded-[6px] bg-light-surface border border-light-outline-variant/60 p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                {pwStrength.checks.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center gap-1.5 ${c.ok ? 'text-success font-semibold' : 'text-light-on-surface-variant'}`}
                  >
                    <Check className={`w-3.5 h-3.5 ${c.ok ? 'opacity-100' : 'opacity-25'}`} />
                    <span>{c.label}</span>
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold disabled:opacity-60"
              >
                {busy ? 'Updating...' : 'Update Password & Revoke Sessions'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
