import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import { adminApi, ApiError, setAdminToken } from '../utils/adminApi';

type AuthView = 'loading' | 'login' | 'bootstrap' | 'forgot' | 'reset_confirm';

export const AdminLogin: React.FC = () => {
  const { navigate, setAdminSession } = useApp();

  const [view, setView] = useState<AuthView>('loading');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const hash = window.location.hash;
        const queryIdx = hash.indexOf('?');
        const params = new URLSearchParams(queryIdx >= 0 ? hash.slice(queryIdx + 1) : '');
        const rst = params.get('reset');

        const status = await adminApi.getAuthStatus();
        if (!active) return;

        if (rst) {
          setResetToken(rst);
          setView('reset_confirm');
          return;
        }

        setView(status.setupRequired ? 'bootstrap' : 'login');
      } catch (err) {
        if (!active) return;
        if (
          err instanceof ApiError &&
          (err.code === 'NON_JSON_RESPONSE' || err.code === 'METHOD_NOT_ALLOWED_STATIC')
        ) {
          setServerError(
            'This host is serving static files only (no API handler ran at /api/admin). Deploy with src/worker.ts + wrangler.jsonc (run_worker_first: ["/api", "/api/*"]) or Cloudflare Pages Functions enabled.'
          );
        } else if (
          err instanceof ApiError &&
          (err.code === 'DATABASE_NOT_CONFIGURED' || err.code === 'SCHEMA_MIGRATION_REQUIRED')
        ) {
          setServerError(err.message);
        } else {
          const detail = err instanceof Error ? err.message.replace(/\.+$/, '') : '';
          setServerError(
            detail
              ? `Unable to reach the admin login server: ${detail}.`
              : 'Unable to reach the admin login server.'
          );
        }
        setView('login');
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    if (!identifier.trim() || !password) {
      setServerError('Please enter your User ID / Email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.login(identifier.trim(), password);
      setAdminToken(res.token);
      setAdminSession({
        token: res.token,
        user: res.user,
        sessionRef: res.session?.sessionRef || null,
        displayTimezone: res.displayTimezone,
      });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Invalid User ID / Email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    if (fullName.trim().length < 2) {
      setServerError('Please enter your full name.');
      return;
    }
    if (!email.trim().includes('@')) {
      setServerError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setServerError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setServerError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.bootstrap(
        fullName.trim(),
        email.trim().toLowerCase(),
        password,
        username.trim() || undefined
      );
      setAdminToken(res.token);
      setAdminSession({
        token: res.token,
        user: res.user,
        sessionRef: res.session?.sessionRef || null,
        displayTimezone: res.displayTimezone,
      });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Could not create Master Super Admin account.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    if (!identifier.trim()) {
      setServerError('Enter the email address associated with your admin account.');
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.requestPasswordReset(identifier.trim().toLowerCase());
      setNotice(
        res.message ||
          'If an active account matches that email, a reset request has been logged. Please contact your Super Administrator to reset your password directly.'
      );
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Could not submit password reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setNotice('');
    if (password.length < 8) {
      setServerError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setServerError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await adminApi.confirmPasswordReset(resetToken, password);
      setPassword('');
      setConfirmPassword('');
      setResetToken('');
      setNotice('Password updated successfully. You can now sign in with your new password.');
      setView('login');
      window.history.replaceState(null, '', '#/admin');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Reset link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3EBDD] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-light-outline-variant/60 rounded-[8px] shadow-[0_14px_40px_rgba(36,35,38,0.08)] overflow-hidden">
        <div className="bg-[#43162F] text-white px-7 py-6 border-b border-[#C79A62]/30">
          <div className="flex items-center gap-3">
            <img
              src={IMAGES.logo}
              alt="Global Infosoft Logo"
              className="w-10 h-10 object-contain rounded-[4px] bg-white/95 p-1"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C79A62]">
                Global Infosoft
              </p>
              <h1 className="font-headline text-xl font-semibold text-white">
                {view === 'bootstrap'
                  ? 'Initial Master Admin Setup'
                  : view === 'forgot'
                    ? 'Forgot Password'
                    : view === 'reset_confirm'
                      ? 'Set New Password'
                      : 'Admin Panel Login'}
              </h1>
            </div>
          </div>
        </div>

        <div className="p-7 space-y-5">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-[4px] border border-red-200 bg-red-50 text-red-800 text-xs leading-relaxed"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{serverError}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-[4px] border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{notice}</span>
            </div>
          )}

          {view === 'loading' && (
            <div className="py-10 text-center text-sm text-light-on-surface-variant">
              Checking admin server status...
            </div>
          )}

          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-identifier"
                  className="block text-xs font-semibold text-[#242326]"
                >
                  User ID / Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter your User ID or email"
                    className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43] focus:ring-1 focus:ring-[#681F43]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold text-[#242326]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setServerError('');
                      setNotice('');
                      setView('forgot');
                    }}
                    className="text-xs font-semibold text-[#681F43] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-10 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43] focus:ring-1 focus:ring-[#681F43]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-on-surface-variant hover:text-[#681F43] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#681F43] hover:bg-[#43162F] text-white text-sm font-semibold rounded-[4px] transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{loading ? 'Signing In...' : 'Login'}</span>
              </button>
            </form>
          )}

          {view === 'bootstrap' && (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <p className="text-xs text-light-on-surface-variant leading-relaxed">
                Create the single initial Master Super Administrator account. Public registration is
                automatically disabled once setup completes.
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">
                  Master User ID (Optional)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., gi-master-admin"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@globalinfosofts.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#681F43] hover:bg-[#43162F] text-white text-sm font-semibold rounded-[4px] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Creating Master Admin...' : 'Create Master Admin & Login'}
              </button>
            </form>
          )}

          {view === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <p className="text-xs text-light-on-surface-variant leading-relaxed">
                Enter your registered admin email address. If you are an Admin User, your Master
                Super Administrator can also reset your password directly inside Admin Management.
              </p>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">Email Address</label>
                <input
                  type="email"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@globalinfosofts.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#681F43] hover:bg-[#43162F] text-white text-sm font-semibold rounded-[4px] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Submitting...' : 'Request Password Reset'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setServerError('');
                  setNotice('');
                  setView('login');
                }}
                className="w-full py-2 text-xs font-semibold text-[#681F43] hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Login
              </button>
            </form>
          )}

          {view === 'reset_confirm' && (
            <form onSubmit={handleResetConfirm} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#242326]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant rounded-[4px] bg-white focus:outline-none focus:border-[#681F43]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#681F43] hover:bg-[#43162F] text-white text-sm font-semibold rounded-[4px] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Saving Password...' : 'Save New Password'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-light-outline-variant/50 flex items-center justify-between text-[11px] text-light-on-surface-variant">
            <span>Authorized admins only</span>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-semibold text-[#681F43] hover:underline cursor-pointer"
            >
              ← Back to Website
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
