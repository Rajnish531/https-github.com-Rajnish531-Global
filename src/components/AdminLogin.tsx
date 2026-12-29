import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Globe2,
  Lock,
  Mail,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import {
  clearAdminCredential,
  loadAdminCredential,
  saveAdminCredential,
  verifyAdminCredential,
} from '../utils/adminAuth';

export const AdminLogin: React.FC = () => {
  const { navigate, setAdminSession } = useApp();
  const [hasAccount, setHasAccount] = useState<boolean>(() => Boolean(loadAdminCredential()));
  const [email, setEmail] = useState(() => loadAdminCredential()?.email || 'kumarrajnish531@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid admin email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setBusy(true);
    try {
      const record = await saveAdminCredential(cleanEmail, password);
      setHasAccount(true);
      setPassword('');
      setConfirmPassword('');
      setAdminSession(record.email);
    } catch {
      setError('Could not initialize admin credentials in this browser.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your admin email and password.');
      return;
    }

    setBusy(true);
    try {
      const res = await verifyAdminCredential(email, password);
      if (!res.ok) {
        setError('Invalid email or password. Please try again.');
        return;
      }
      setPassword('');
      setAdminSession(res.record?.email || email);
    } catch {
      setError('Unable to verify login right now. Please retry.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetCredential = () => {
    clearAdminCredential();
    setHasAccount(false);
    setPassword('');
    setConfirmPassword('');
    setError('');
    setResetConfirmOpen(false);
  };

  return (
    <div className="min-h-screen bg-light-surface flex flex-col lg:flex-row">
      {/* Left Branded Visual Panel */}
      <div className="relative overflow-hidden lg:w-1/2 bg-light-primary text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <img
          src={IMAGES.heroOverviewBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-light-primary/90 via-light-primary-container/75 to-[#003544]/85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-16 -right-16 w-80 h-80 opacity-[0.09] mix-blend-screen"
        >
          <img src={IMAGES.logo} alt="" className="w-full h-full object-contain" draggable={false} />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={IMAGES.logo}
              alt="Global Infosoft"
              className="w-11 h-11 object-contain drop-shadow"
              draggable={false}
            />
            <div>
              <div className="font-headline font-bold text-xl text-white leading-tight">
                Global Infosoft
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-dark-secondary">
                Admin Console
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Website
          </button>
        </div>

        <div className="relative z-10 py-10 lg:py-0 max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-dark-secondary">
            <ShieldCheck className="w-3.5 h-3.5" />
            Protected Administration
          </div>
          <h1 className="font-headline font-semibold text-3xl sm:text-4xl text-white leading-tight">
            Manage Global Operations From One Console.
          </h1>
          <p className="text-sm text-light-on-primary-container/85 leading-relaxed">
            Control published pages, customer enquiries, support tickets, portfolio case studies,
            blog insights, payment logs, contact channels, and international SEO settings.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-light-on-primary-container/80">
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5 text-dark-secondary" />
              India • USA • Canada • UK • UAE
            </span>
          </div>
        </div>

        <div className="relative z-10 text-[11px] font-mono text-white/55">
          Salted PBKDF2-SHA256 verification • In-memory session
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white border border-light-outline-variant/80 rounded-[10px] shadow-md p-7 sm:p-9 space-y-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
              {hasAccount ? 'Administrator Sign In' : 'First-Time Admin Setup'}
            </p>
            <h2 className="font-headline font-semibold text-2xl text-light-primary">
              {hasAccount ? 'Sign in to Admin Panel' : 'Create your Admin Password'}
            </h2>
            <p className="text-xs text-light-on-surface-variant mt-1.5 leading-relaxed">
              {hasAccount
                ? 'Enter your administrator email and password to unlock full dashboard controls.'
                : 'No admin password has been set yet. Choose a strong password (8+ characters) to protect your Admin Panel.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[6px] border border-light-error/30 bg-light-error-container/50 px-3.5 py-2.5 text-xs font-semibold text-light-error"
            >
              {error}
            </div>
          )}

          <form onSubmit={hasAccount ? handleLogin : handleSetup} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-light-primary mb-1.5"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@globalinfosofts.com"
                  className="w-full rounded-[6px] text-sm bg-white !pl-9"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-light-primary mb-1.5"
              >
                {hasAccount ? 'Password' : 'New Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={hasAccount ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={hasAccount ? 'Enter your password' : 'Minimum 8 characters'}
                  className="w-full rounded-[6px] text-sm bg-white !pl-9 !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-primary p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!hasAccount && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-semibold text-light-primary mb-1.5"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-[6px] text-sm bg-white !pl-9"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-[6px] bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-60"
            >
              {busy
                ? 'Verifying...'
                : hasAccount
                  ? 'Sign In to Admin Panel'
                  : 'Create Admin Account & Enter'}
            </button>
          </form>

          {hasAccount && (
            <div className="pt-2 border-t border-light-outline-variant/50 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setResetConfirmOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-light-on-surface-variant hover:text-light-primary font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => navigate('home')}
                className="font-semibold text-light-secondary hover:text-light-primary"
              >
                Return to site
              </button>
            </div>
          )}

          {resetConfirmOpen && (
            <div className="rounded-[6px] border border-warning/40 bg-warning/5 p-3.5 space-y-2.5 text-xs">
              <p className="text-light-on-surface font-medium leading-relaxed">
                Resetting clears your saved browser admin credential so you can create a new
                password immediately. Your website data will remain safe.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetCredential}
                  className="px-3 py-1.5 rounded-[4px] bg-light-primary text-white font-bold"
                >
                  Reset Admin Password
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="px-3 py-1.5 rounded-[4px] text-light-on-surface-variant font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
