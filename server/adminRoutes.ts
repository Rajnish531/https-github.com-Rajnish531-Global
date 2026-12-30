import crypto from 'node:crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import {
  ALL_PERMISSIONS,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_LABELS,
  SecurityDataStore,
  VALID_ROLES,
  buildTotpUri,
  decryptSecret,
  encryptSecret,
  generateId,
  generateOpaqueToken,
  generateRecoveryCodes,
  generateTotpSecret,
  getEffectivePermissions,
  getTrustedClientIp,
  getTrustedProxyMode,
  hashPassword,
  hashRecoveryCode,
  isMasterKeyConfigured,
  isValidRole,
  isValidUsername,
  normalizeUsername,
  parseUserAgent,
  redactSensitiveData,
  resolveApproximateGeoLocation,
  sanitizeCsvCell,
  sanitizePermissionList,
  sanitizeSessionForClient,
  sanitizeUserForClient,
  sha256Hex,
  userHasPermission,
  validateStrongPassword,
  verifyAuditChain,
  verifyPassword,
  verifyTotpCode,
  type AdminPermission,
  type AdminRole,
  type AdminSessionRecord,
  type AdminUserRecord,
  type GeoIpProvider,
} from './security.ts';

export interface AuthenticatedAdminContext {
  user: AdminUserRecord;
  session: AdminSessionRecord;
  ip: string;
  ua: ReturnType<typeof parseUserAgent>;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      adminAuth?: AuthenticatedAdminContext;
    }
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_GEO_PROVIDERS = new Set<GeoIpProvider>([
  'disabled',
  'ipwho',
  'ipapi',
  'ipinfo',
  'cloudflare_header',
]);

// Progressive per-IP auth rate limiter (in-memory sliding window)
const authIpHits = new Map<string, { count: number; resetAt: number }>();

function checkAuthIpLimit(ip: string, maxRequests = 25, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const bucket = authIpHits.get(ip);
  if (!bucket || now > bucket.resetAt) {
    authIpHits.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

function constantTimeStrEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

const SESSION_COOKIE_NAME = 'gi_admin_session';

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(res: Response, req: Request, token: string, expiresAtIso: string): void {
  const maxAgeSec = Math.max(60, Math.floor((Date.parse(expiresAtIso) - Date.now()) / 1000));
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttpsRequest(req)) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res: Response, req: Request): void {
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function extractBearerToken(req: Request): string | null {
  const header = String(req.headers.authorization || '').trim();
  if (header.toLowerCase().startsWith('bearer ')) {
    const token = header.slice(7).trim();
    if (token.length >= 20) return token;
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = String(cookies[SESSION_COOKIE_NAME] || '').trim();
  return cookieToken.length >= 20 ? cookieToken : null;
}

function isReauthFresh(session: AdminSessionRecord, windowMinutes: number): boolean {
  if (!session.reauthVerifiedAt) return false;
  const ageMs = Date.now() - Date.parse(session.reauthVerifiedAt);
  return ageMs >= 0 && ageMs <= windowMinutes * 60 * 1000;
}

function pruneExpiredArtifacts(store: ReturnType<SecurityDataStore['load']>) {
  const now = Date.now();
  store.mfaChallenges = store.mfaChallenges.filter((c) => Date.parse(c.expiresAt) > now);
  if (store.sessions.length > 500) {
    store.sessions = store.sessions.filter(
      (s) => !s.revokedAt && Date.parse(s.expiresAt) > now
    );
  }
}

export function createAdminSecurityRouter(securityStore: SecurityDataStore) {
  const router = express.Router();

  const issueSession = async (
    store: ReturnType<SecurityDataStore['load']>,
    user: AdminUserRecord,
    req: Request,
    markReauth = false
  ): Promise<{ token: string; session: AdminSessionRecord }> => {
    const ip = getTrustedClientIp(req);
    const ua = parseUserAgent(req.headers['user-agent']);
    const geo = await resolveApproximateGeoLocation(ip, store.settings.geoIpProvider, req);
    const token = generateOpaqueToken(32);
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(
      Date.now() + store.settings.sessionAbsoluteHours * 60 * 60 * 1000
    ).toISOString();

    const session: AdminSessionRecord = {
      sessionRef: generateId('SES'),
      tokenHash: sha256Hex(token),
      userId: user.id,
      createdAt: nowIso,
      lastSeenAt: nowIso,
      expiresAt,
      reauthVerifiedAt: markReauth ? nowIso : null,
      revokedAt: null,
      revokeReason: null,
      ipAddress: ip,
      geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      mfaVerified: true,
    };

    store.sessions.unshift(session);
    return { token, session };
  };

  const requireAdminAuth = (req: Request, res: Response, next: NextFunction): void => {
    const store = securityStore.load();
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }

    const tokenHash = sha256Hex(token);
    const session = store.sessions.find((s) => constantTimeStrEqual(s.tokenHash, tokenHash));
    if (!session || session.revokedAt) {
      res.status(401).json({ ok: false, error: 'Session expired or revoked. Please sign in again.' });
      return;
    }

    const now = Date.now();
    if (Date.parse(session.expiresAt) <= now) {
      session.revokedAt = new Date().toISOString();
      session.revokeReason = 'Absolute session timeout';
      securityStore.save(store);
      res.status(401).json({ ok: false, error: 'Session expired. Please sign in again.' });
      return;
    }

    const idleLimitMs = store.settings.sessionIdleMinutes * 60 * 1000;
    if (now - Date.parse(session.lastSeenAt) > idleLimitMs) {
      session.revokedAt = new Date().toISOString();
      session.revokeReason = 'Idle session timeout';
      securityStore.save(store);
      res.status(401).json({ ok: false, error: 'Session timed out due to inactivity.' });
      return;
    }

    const user = store.users.find((u) => u.id === session.userId);
    if (!user || user.status !== 'active') {
      session.revokedAt = new Date().toISOString();
      session.revokeReason = 'Account inactive or suspended';
      securityStore.save(store);
      res.status(403).json({ ok: false, error: 'Account is no longer active.' });
      return;
    }

    session.lastSeenAt = new Date().toISOString();
    req.adminAuth = {
      user,
      session,
      ip: getTrustedClientIp(req),
      ua: parseUserAgent(req.headers['user-agent']),
    };
    next();
  };

  const requirePermission =
    (perm: AdminPermission) => (req: Request, res: Response, next: NextFunction): void => {
      const ctx = req.adminAuth;
      if (!ctx) {
        res.status(401).json({ ok: false, error: 'Authentication required.' });
        return;
      }
      if (!userHasPermission(ctx.user, perm)) {
        const store = securityStore.load();
        securityStore.appendLoginEvent(store, {
          eventType: 'permission_denied',
          userId: ctx.user.id,
          userName: ctx.user.name,
          userEmail: ctx.user.email,
          userRole: ctx.user.role,
          ipAddress: ctx.ip,
          geo: ctx.session.geo,
          browserName: ctx.ua.browserName,
          browserVersion: ctx.ua.browserVersion,
          os: ctx.ua.os,
          deviceType: ctx.ua.deviceType,
          userAgent: ctx.ua.sanitizedUa,
          sessionRef: ctx.session.sessionRef,
          status: 'warning',
          mfaStatus: 'verified',
          failureReason: `Missing permission: ${perm}`,
        });
        securityStore.appendAuditLog(store, {
          actor: ctx.user,
          action: 'permission_denied',
          module: 'security',
          targetType: 'route',
          targetId: `${req.method} ${req.path}`,
          summary: `Blocked access requiring permission "${perm}"`,
          ipAddress: ctx.ip,
          approxLocation: ctx.session.geo.label,
          browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
          os: ctx.ua.os,
          deviceType: ctx.ua.deviceType,
          sessionRef: ctx.session.sessionRef,
          outcome: 'denied',
        });
        securityStore.save(store);
        res.status(403).json({
          ok: false,
          error: `Permission denied. Required privilege: ${perm}.`,
        });
        return;
      }
      next();
    };

  const requireReauth = (req: Request, res: Response, next: NextFunction): void => {
    const ctx = req.adminAuth;
    if (!ctx) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    const store = securityStore.load();
    if (!isReauthFresh(ctx.session, store.settings.reauthWindowMinutes)) {
      res.status(403).json({
        ok: false,
        code: 'REAUTH_REQUIRED',
        error: 'Please re-authenticate your password before performing this sensitive action.',
      });
      return;
    }
    next();
  };

  // Strict no-cache for all admin API responses
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // ---------------------------------------------------------------------------
  // PUBLIC AUTH ENDPOINTS (Rate-limited, anti-enumeration)
  // ---------------------------------------------------------------------------

  router.get('/auth/status', (req, res) => {
    const store = securityStore.load();
    pruneExpiredArtifacts(store);
    res.json({
      ok: true,
      simpleAuth: true,
      setupRequired: store.users.length === 0,
      defaultTimezone: store.settings.displayTimezone || 'Asia/Kolkata',
      geoIpProvider: store.settings.geoIpProvider,
      geoIpKeyConfigured: Boolean(process.env.GEOIP_API_KEY && process.env.GEOIP_API_KEY.trim().length > 0),
      trustedProxyMode: getTrustedProxyMode(),
      masterKeyConfigured: isMasterKeyConfigured(),
      clientIp: getTrustedClientIp(req),
    });
  });

  // One-time atomic Super Administrator first-run bootstrap (disabled once any user exists)
  router.post('/auth/bootstrap', async (req, res) => {
    const ip = getTrustedClientIp(req);
    if (!checkAuthIpLimit(ip, 15)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait before trying again.' });
      return;
    }

    const store = securityStore.load();
    if (store.users.length > 0) {
      res.status(403).json({ ok: false, error: 'Initial setup is already completed. Public registration is disabled.' });
      return;
    }

    const name = String(req.body?.name || '').trim().slice(0, 120);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
    const usernameInput = req.body?.username ? normalizeUsername(req.body.username) : normalizeUsername(email.split('@')[0]);
    const password = String(req.body?.password || '');

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter the Super Administrator full name.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid administrator email address.' });
      return;
    }
    if (!isValidUsername(usernameInput)) {
      res.status(400).json({ ok: false, error: 'User ID must be 3–40 characters (letters, numbers, dot, dash, underscore).' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ ok: false, error: 'Password must be at least 8 characters long.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const { hash, salt, algo } = hashPassword(password);
    const userId = generateId('USR');
    const newUser: AdminUserRecord = {
      id: userId,
      name,
      username: usernameInput,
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
      lastLoginAt: nowIso,
      lastLoginIp: ip,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: 'bootstrap',
    };

    const ua = parseUserAgent(req.headers['user-agent']);
    const geo = await resolveApproximateGeoLocation(ip, store.settings.geoIpProvider, req);
    store.users.push(newUser);
    const { token, session } = await issueSession(store, newUser, req, true);

    securityStore.appendLoginEvent(store, {
      eventType: 'login_success',
      userId: newUser.id,
      userName: newUser.name,
      userEmail: newUser.email,
      userRole: newUser.role,
      ipAddress: ip,
      geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      sessionRef: session.sessionRef,
      status: 'success',
      mfaStatus: 'not_applicable',
      failureReason: null,
    });

    securityStore.appendAuditLog(store, {
      actor: newUser,
      action: 'super_admin_bootstrapped',
      module: 'auth',
      targetType: 'admin_user',
      targetId: newUser.id,
      summary: `Initial Master Super Administrator account created (${newUser.username} / ${newUser.email}).`,
      afterState: { username: newUser.username, email: newUser.email, role: newUser.role, status: newUser.status },
      ipAddress: ip,
      approxLocation: geo.label,
      browser: `${ua.browserName} ${ua.browserVersion}`.trim(),
      os: ua.os,
      deviceType: ua.deviceType,
      sessionRef: session.sessionRef,
      outcome: 'success',
    });

    securityStore.save(store);
    setSessionCookie(res, req, token, session.expiresAt);

    res.status(201).json({
      ok: true,
      token,
      session: sanitizeSessionForClient(session, session.sessionRef),
      user: sanitizeUserForClient(newUser),
      displayTimezone: store.settings.displayTimezone || 'Asia/Kolkata',
    });
  });

  // Simple direct login: User ID / Email + Password -> Admin Dashboard (5 attempts / 10-min throttle, no MFA)
  router.post('/auth/login', async (req, res) => {
    const ip = getTrustedClientIp(req);
    const ua = parseUserAgent(req.headers['user-agent']);

    if (!checkAuthIpLimit(ip, 30, 10 * 60 * 1000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many login attempts from this network. Please wait 10 minutes before retrying.',
      });
      return;
    }

    const store = securityStore.load();
    pruneExpiredArtifacts(store);

    if (store.users.length === 0) {
      res.status(409).json({
        ok: false,
        setupRequired: true,
        error: 'No administrator account exists yet. Complete initial setup first.',
      });
      return;
    }

    const identifier = String(req.body?.identifier || req.body?.username || req.body?.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 160);
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      res.status(422).json({
        ok: false,
        error: 'User ID / Email and password are required.',
      });
      return;
    }

    const geo = await resolveApproximateGeoLocation(ip, store.settings.geoIpProvider, req);

    const genericError = 'Invalid User ID / Email or password.';
    const user = store.users.find(
      (u) =>
        u.email.toLowerCase() === identifier ||
        (u.username && u.username.toLowerCase() === identifier) ||
        u.id.toLowerCase() === identifier
    );

    if (!user) {
      hashPassword('dummy-timing-equalizer-value');
      securityStore.appendLoginEvent(store, {
        eventType: 'login_failed',
        userId: null,
        userName: null,
        userEmail: identifier || null,
        userRole: null,
        ipAddress: ip,
        geo,
        browserName: ua.browserName,
        browserVersion: ua.browserVersion,
        os: ua.os,
        deviceType: ua.deviceType,
        userAgent: ua.sanitizedUa,
        sessionRef: null,
        status: 'failed',
        mfaStatus: 'not_applicable',
        failureReason: 'Unrecognized account',
      });
      securityStore.save(store);
      res.status(401).json({ ok: false, error: genericError });
      return;
    }

    const maxAttempts = 5;
    const throttleMinutes = 10;

    if (user.lockedUntil && Date.parse(user.lockedUntil) > Date.now()) {
      const waitMin = Math.max(1, Math.ceil((Date.parse(user.lockedUntil) - Date.now()) / 60000));
      securityStore.save(store);
      res.status(429).json({
        ok: false,
        error: `Too many failed attempts. Please wait ${waitMin} minute(s) before trying again.`,
      });
      return;
    }

    if (user.status !== 'active') {
      securityStore.appendLoginEvent(store, {
        eventType: 'login_failed',
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        ipAddress: ip,
        geo,
        browserName: ua.browserName,
        browserVersion: ua.browserVersion,
        os: ua.os,
        deviceType: ua.deviceType,
        userAgent: ua.sanitizedUa,
        sessionRef: null,
        status: 'failed',
        mfaStatus: 'not_applicable',
        failureReason: `Account status: ${user.status}`,
      });
      securityStore.save(store);
      res.status(403).json({ ok: false, error: 'This administrator account has been deactivated.' });
      return;
    }

    const passwordOk = verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!passwordOk) {
      user.failedLoginAttempts += 1;
      const reachedLimit = user.failedLoginAttempts >= maxAttempts;
      if (reachedLimit) {
        user.lockedUntil = new Date(Date.now() + throttleMinutes * 60 * 1000).toISOString();
        user.failedLoginAttempts = 0;
      }
      user.updatedAt = new Date().toISOString();

      securityStore.appendLoginEvent(store, {
        eventType: reachedLimit ? 'suspicious_login' : 'login_failed',
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        ipAddress: ip,
        geo,
        browserName: ua.browserName,
        browserVersion: ua.browserVersion,
        os: ua.os,
        deviceType: ua.deviceType,
        userAgent: ua.sanitizedUa,
        sessionRef: null,
        status: reachedLimit ? 'warning' : 'failed',
        mfaStatus: 'not_applicable',
        failureReason: reachedLimit
          ? `Temporary ${throttleMinutes}-minute throttle after ${maxAttempts} failed attempts`
          : `Invalid password (attempt ${user.failedLoginAttempts}/${maxAttempts})`,
      });
      securityStore.save(store);

      res.status(reachedLimit ? 429 : 401).json({
        ok: false,
        error: reachedLimit
          ? `Too many failed attempts. Login paused for ${throttleMinutes} minutes.`
          : genericError,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = nowIso;
    user.lastLoginIp = ip;
    user.updatedAt = nowIso;

    const { token, session } = await issueSession(store, user, req, true);

    securityStore.appendLoginEvent(store, {
      eventType: 'login_success',
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      ipAddress: ip,
      geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      sessionRef: session.sessionRef,
      status: 'success',
      mfaStatus: 'not_applicable',
      failureReason: null,
    });
    securityStore.save(store);

    setSessionCookie(res, req, token, session.expiresAt);
    res.json({
      ok: true,
      token,
      session: sanitizeSessionForClient(session, session.sessionRef),
      user: sanitizeUserForClient(user),
      displayTimezone: store.settings.displayTimezone || 'Asia/Kolkata',
    });
  });

  // Step 2a: Begin TOTP MFA Enrollment
  router.post('/auth/mfa/enroll/begin', (req, res) => {
    const store = securityStore.load();
    pruneExpiredArtifacts(store);
    const challengeToken = String(req.body?.challengeToken || '');
    const challengeHash = sha256Hex(challengeToken);
    const challenge = store.mfaChallenges.find(
      (c) => constantTimeStrEqual(c.challengeHash, challengeHash) && c.mode === 'enroll'
    );
    if (!challenge) {
      res.status(401).json({ ok: false, error: 'MFA enrollment session expired. Please sign in again.' });
      return;
    }

    const user = store.users.find((u) => u.id === challenge.userId);
    if (!user) {
      res.status(404).json({ ok: false, error: 'Account not found.' });
      return;
    }

    const secret = generateTotpSecret();
    user.mfaPendingSecretEnc = encryptSecret(secret);
    user.updatedAt = new Date().toISOString();
    securityStore.save(store);

    res.json({
      ok: true,
      secretBase32: secret,
      otpauthUri: buildTotpUri(user.email, secret),
      issuer: 'Global Infosoft Admin',
      account: user.email,
    });
  });

  // Step 2b: Verify TOTP Enrollment -> Activate MFA + Issue Recovery Codes ONCE + Regenerate Session
  router.post('/auth/mfa/enroll/verify', async (req, res) => {
    const ip = getTrustedClientIp(req);
    const ua = parseUserAgent(req.headers['user-agent']);
    const store = securityStore.load();
    pruneExpiredArtifacts(store);

    const challengeToken = String(req.body?.challengeToken || '');
    const code = String(req.body?.code || '');
    const challengeHash = sha256Hex(challengeToken);
    const idx = store.mfaChallenges.findIndex(
      (c) => constantTimeStrEqual(c.challengeHash, challengeHash) && c.mode === 'enroll'
    );
    if (idx === -1) {
      res.status(401).json({ ok: false, error: 'Enrollment challenge expired. Please sign in again.' });
      return;
    }

    const challenge = store.mfaChallenges[idx];
    const user = store.users.find((u) => u.id === challenge.userId);
    if (!user || !user.mfaPendingSecretEnc) {
      res.status(400).json({ ok: false, error: 'Start MFA enrollment first.' });
      return;
    }

    const secret = decryptSecret(user.mfaPendingSecretEnc);
    if (!secret) {
      res.status(500).json({ ok: false, error: 'Could not read pending MFA setup. Restart enrollment.' });
      return;
    }

    const check = verifyTotpCode(secret, code, null);
    if (!check.valid || check.step === null) {
      challenge.attempts += 1;
      if (challenge.attempts >= 5) {
        store.mfaChallenges.splice(idx, 1);
      }
      securityStore.save(store);
      res.status(400).json({ ok: false, error: 'Invalid 6-digit authenticator code. Check your device time and retry.' });
      return;
    }

    const recovery = generateRecoveryCodes(user.id, 10);
    const nowIso = new Date().toISOString();
    user.mfaSecretEnc = user.mfaPendingSecretEnc;
    user.mfaPendingSecretEnc = null;
    user.mfaEnabled = true;
    user.mfaForceEnrollment = false;
    user.mfaEnrolledAt = nowIso;
    user.mfaLastStep = check.step;
    user.recoveryCodes = recovery.hashed;
    user.lastLoginAt = nowIso;
    user.lastLoginIp = ip;
    user.updatedAt = nowIso;

    store.mfaChallenges.splice(idx, 1);
    const { token, session } = await issueSession(store, user, req, true);

    securityStore.appendLoginEvent(store, {
      eventType: 'mfa_enrolled',
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      ipAddress: ip,
      geo: session.geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      sessionRef: session.sessionRef,
      status: 'success',
      mfaStatus: 'verified',
      failureReason: null,
    });
    securityStore.appendLoginEvent(store, {
      eventType: 'login_success',
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      ipAddress: ip,
      geo: session.geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      sessionRef: session.sessionRef,
      status: 'success',
      mfaStatus: 'verified',
      failureReason: null,
    });
    securityStore.appendAuditLog(store, {
      actor: user,
      action: 'mfa_enrolled',
      module: 'auth',
      targetType: 'admin_user',
      targetId: user.id,
      summary: `Enrolled mandatory TOTP MFA and issued 10 one-time recovery codes.`,
      ipAddress: ip,
      approxLocation: session.geo.label,
      browser: `${ua.browserName} ${ua.browserVersion}`.trim(),
      os: ua.os,
      deviceType: ua.deviceType,
      sessionRef: session.sessionRef,
      outcome: 'success',
    });

    securityStore.save(store);

    res.json({
      ok: true,
      token,
      session: sanitizeSessionForClient(session, session.sessionRef),
      user: sanitizeUserForClient(user),
      recoveryCodesOnce: recovery.plain,
    });
  });

  // Step 2c: Verify existing TOTP OR One-Time Recovery Code -> Regenerate Session
  router.post('/auth/mfa/verify', async (req, res) => {
    const ip = getTrustedClientIp(req);
    const ua = parseUserAgent(req.headers['user-agent']);
    const store = securityStore.load();
    pruneExpiredArtifacts(store);

    const challengeToken = String(req.body?.challengeToken || '');
    const code = String(req.body?.code || '').trim();
    const useRecovery = Boolean(req.body?.useRecovery);

    const challengeHash = sha256Hex(challengeToken);
    const idx = store.mfaChallenges.findIndex(
      (c) => constantTimeStrEqual(c.challengeHash, challengeHash) && c.mode === 'verify'
    );
    if (idx === -1) {
      res.status(401).json({ ok: false, error: 'MFA session expired. Please sign in again.' });
      return;
    }

    const challenge = store.mfaChallenges[idx];
    const user = store.users.find((u) => u.id === challenge.userId);
    const geo = await resolveApproximateGeoLocation(ip, store.settings.geoIpProvider, req);
    if (!user || !user.mfaSecretEnc || user.status !== 'active') {
      store.mfaChallenges.splice(idx, 1);
      securityStore.save(store);
      res.status(401).json({ ok: false, error: 'Invalid MFA state. Please sign in again.' });
      return;
    }

    let verified = false;
    let usedRecoveryCode = false;

    if (useRecovery) {
      const candidateHash = hashRecoveryCode(user.id, code);
      const rc = user.recoveryCodes.find(
        (r) => !r.usedAt && constantTimeStrEqual(r.hash, candidateHash)
      );
      if (rc) {
        rc.usedAt = new Date().toISOString();
        verified = true;
        usedRecoveryCode = true;
      }
    } else {
      const secret = decryptSecret(user.mfaSecretEnc);
      if (secret) {
        const check = verifyTotpCode(secret, code, user.mfaLastStep);
        if (check.valid && check.step !== null) {
          user.mfaLastStep = check.step;
          verified = true;
        }
      }
    }

    if (!verified) {
      challenge.attempts += 1;
      securityStore.appendLoginEvent(store, {
        eventType: 'mfa_failure',
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        ipAddress: ip,
        geo,
        browserName: ua.browserName,
        browserVersion: ua.browserVersion,
        os: ua.os,
        deviceType: ua.deviceType,
        userAgent: ua.sanitizedUa,
        sessionRef: null,
        status: 'failed',
        mfaStatus: 'failed',
        failureReason: useRecovery ? 'Invalid or used recovery code' : 'Invalid or replayed TOTP code',
      });
      if (challenge.attempts >= 5) {
        store.mfaChallenges.splice(idx, 1);
      }
      securityStore.save(store);
      res.status(401).json({
        ok: false,
        error: useRecovery
          ? 'Invalid or already used recovery code.'
          : 'Invalid 6-digit verification code.',
      });
      return;
    }

    const previousLoginIp = user.lastLoginIp;
    const suspiciousNewIp = Boolean(previousLoginIp && previousLoginIp !== ip);
    const nowIso = new Date().toISOString();
    user.lastLoginAt = nowIso;
    user.lastLoginIp = ip;
    user.updatedAt = nowIso;
    store.mfaChallenges.splice(idx, 1);

    const { token, session } = await issueSession(store, user, req, true);

    securityStore.appendLoginEvent(store, {
      eventType: 'mfa_success',
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      ipAddress: ip,
      geo: session.geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      sessionRef: session.sessionRef,
      status: 'success',
      mfaStatus: 'verified',
      failureReason: usedRecoveryCode ? 'Authenticated with one-time recovery code' : null,
    });

    securityStore.appendLoginEvent(store, {
      eventType: suspiciousNewIp ? 'suspicious_login' : 'login_success',
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      ipAddress: ip,
      geo: session.geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      sessionRef: session.sessionRef,
      status: suspiciousNewIp ? 'warning' : 'success',
      mfaStatus: 'verified',
      failureReason: suspiciousNewIp ? `New IP address detected (previous: ${previousLoginIp})` : null,
    });

    securityStore.save(store);

    res.json({
      ok: true,
      token,
      usedRecoveryCode,
      session: sanitizeSessionForClient(session, session.sessionRef),
      user: sanitizeUserForClient(user),
    });
  });

  // Invitation inspection & acceptance
  router.post('/auth/invite/inspect', (req, res) => {
    const store = securityStore.load();
    const token = String(req.body?.token || '').trim();
    const tokenHash = sha256Hex(token);
    const inv = store.invitations.find(
      (i) => constantTimeStrEqual(i.tokenHash, tokenHash) && !i.usedAt && !i.revokedAt
    );
    if (!inv || Date.parse(inv.expiresAt) <= Date.now()) {
      res.status(404).json({ ok: false, error: 'Invitation link is invalid, revoked, or expired.' });
      return;
    }
    res.json({
      ok: true,
      invitation: {
        name: inv.name,
        email: inv.email,
        role: inv.role,
        roleLabel: ROLE_LABELS[inv.role],
        expiresAt: inv.expiresAt,
      },
    });
  });

  router.post('/auth/invite/accept', async (req, res) => {
    const ip = getTrustedClientIp(req);
    const ua = parseUserAgent(req.headers['user-agent']);
    const store = securityStore.load();
    const token = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');

    const tokenHash = sha256Hex(token);
    const inv = store.invitations.find(
      (i) => constantTimeStrEqual(i.tokenHash, tokenHash) && !i.usedAt && !i.revokedAt
    );
    if (!inv || Date.parse(inv.expiresAt) <= Date.now()) {
      res.status(400).json({ ok: false, error: 'Invitation link is invalid or expired.' });
      return;
    }

    const pwCheck = validateStrongPassword(password, inv.email);
    if (!pwCheck.ok) {
      res.status(400).json({ ok: false, error: pwCheck.errors[0], errors: pwCheck.errors });
      return;
    }

    const existing = store.users.find((u) => u.email === inv.email);
    if (existing) {
      res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const { hash, salt, algo } = hashPassword(password);
    const newUser: AdminUserRecord = {
      id: generateId('USR'),
      name: inv.name,
      email: inv.email,
      role: inv.role,
      extraPermissions: inv.extraPermissions,
      deniedPermissions: inv.deniedPermissions,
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
      createdBy: inv.createdBy,
    };

    inv.usedAt = nowIso;
    store.users.push(newUser);

    const challengeToken = generateOpaqueToken(32);
    store.mfaChallenges.push({
      challengeHash: sha256Hex(challengeToken),
      userId: newUser.id,
      mode: 'enroll',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      createdAt: nowIso,
      ipAddress: ip,
      userAgent: ua.sanitizedUa,
      attempts: 0,
    });

    const geo = await resolveApproximateGeoLocation(ip, store.settings.geoIpProvider, req);
    securityStore.appendAuditLog(store, {
      actor: newUser,
      action: 'invitation_accepted',
      module: 'users',
      targetType: 'admin_user',
      targetId: newUser.id,
      summary: `Accepted secure invitation, verified email, set password, and began mandatory MFA enrollment.`,
      afterState: { email: newUser.email, role: newUser.role },
      ipAddress: ip,
      approxLocation: geo.label,
      browser: `${ua.browserName} ${ua.browserVersion}`.trim(),
      os: ua.os,
      deviceType: ua.deviceType,
      outcome: 'success',
    });

    securityStore.save(store);

    res.status(201).json({
      ok: true,
      nextStep: 'mfa_enroll',
      challengeToken,
      email: newUser.email,
    });
  });

  // Password reset request (strictly anti-enumeration!)
  router.post('/auth/password-reset/request', async (req, res) => {
    const ip = getTrustedClientIp(req);
    const ua = parseUserAgent(req.headers['user-agent']);
    if (!checkAuthIpLimit(ip, 10)) {
      res.status(429).json({ ok: false, error: 'Too many password reset requests. Wait and retry.' });
      return;
    }

    const store = securityStore.load();
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
    const user = store.users.find((u) => u.email === email && u.status === 'active');

    if (user) {
      const geo = await resolveApproximateGeoLocation(ip, store.settings.geoIpProvider, req);
      const token = generateOpaqueToken(32);
      store.passwordResets.unshift({
        id: generateId('RST'),
        userId: user.id,
        email: user.email,
        tokenHash: sha256Hex(token),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        requestedBy: 'self',
        usedAt: null,
      });
      securityStore.appendLoginEvent(store, {
        eventType: 'password_reset_requested',
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        ipAddress: ip,
        geo,
        browserName: ua.browserName,
        browserVersion: ua.browserVersion,
        os: ua.os,
        deviceType: ua.deviceType,
        userAgent: ua.sanitizedUa,
        sessionRef: null,
        status: 'info',
        mfaStatus: user.mfaEnabled ? 'required' : 'not_applicable',
        failureReason: null,
      });
      securityStore.save(store);
    }

    res.json({
      ok: true,
      message:
        'If an active administrator account matches that email, a reset request has been logged. For security, contact your Super Administrator to issue a verified one-time reset link if email delivery is not configured.',
    });
  });

  // Password reset confirmation using single-use token
  router.post('/auth/password-reset/confirm', async (req, res) => {
    const ip = getTrustedClientIp(req);
    const ua = parseUserAgent(req.headers['user-agent']);
    const store = securityStore.load();
    const token = String(req.body?.token || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    const tokenHash = sha256Hex(token);
    const rst = store.passwordResets.find(
      (r) => constantTimeStrEqual(r.tokenHash, tokenHash) && !r.usedAt
    );
    if (!rst || Date.parse(rst.expiresAt) <= Date.now()) {
      res.status(400).json({ ok: false, error: 'Reset link is invalid or expired.' });
      return;
    }

    const user = store.users.find((u) => u.id === rst.userId);
    if (!user) {
      res.status(404).json({ ok: false, error: 'Account not found.' });
      return;
    }

    const pwCheck = validateStrongPassword(newPassword, user.email);
    if (!pwCheck.ok) {
      res.status(400).json({ ok: false, error: pwCheck.errors[0], errors: pwCheck.errors });
      return;
    }

    const nowIso = new Date().toISOString();
    const { hash, salt, algo } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.passwordAlgo = algo;
    user.passwordChangedAt = nowIso;
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.updatedAt = nowIso;
    rst.usedAt = nowIso;

    // Revoke all existing sessions on password reset
    for (const s of store.sessions) {
      if (s.userId === user.id && !s.revokedAt) {
        s.revokedAt = nowIso;
        s.revokeReason = 'Password reset completed';
      }
    }

    const geo = await resolveApproximateGeoLocation(ip, store.settings.geoIpProvider, req);
    securityStore.appendLoginEvent(store, {
      eventType: 'password_changed',
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      ipAddress: ip,
      geo,
      browserName: ua.browserName,
      browserVersion: ua.browserVersion,
      os: ua.os,
      deviceType: ua.deviceType,
      userAgent: ua.sanitizedUa,
      sessionRef: null,
      status: 'info',
      mfaStatus: user.mfaEnabled ? 'required' : 'not_applicable',
      failureReason: null,
    });
    securityStore.appendAuditLog(store, {
      actor: user,
      action: 'password_reset_completed',
      module: 'auth',
      targetType: 'admin_user',
      targetId: user.id,
      summary: 'Completed one-time password reset. All previous sessions revoked.',
      ipAddress: ip,
      approxLocation: geo.label,
      browser: `${ua.browserName} ${ua.browserVersion}`.trim(),
      os: ua.os,
      deviceType: ua.deviceType,
      outcome: 'success',
    });

    securityStore.save(store);
    res.json({ ok: true, message: 'Password updated. Please sign in with your new password.' });
  });

  // ---------------------------------------------------------------------------
  // AUTHENTICATED ADMIN ROUTES
  // ---------------------------------------------------------------------------

  router.get('/auth/me', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    res.json({
      ok: true,
      user: sanitizeUserForClient(ctx.user),
      session: sanitizeSessionForClient(ctx.session, ctx.session.sessionRef),
      reauthActive: isReauthFresh(ctx.session, store.settings.reauthWindowMinutes),
      displayTimezone: store.settings.displayTimezone,
    });
  });

  router.post('/auth/logout', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    ctx.session.revokedAt = new Date().toISOString();
    ctx.session.revokeReason = 'User signed out';

    securityStore.appendLoginEvent(store, {
      eventType: 'logout',
      userId: ctx.user.id,
      userName: ctx.user.name,
      userEmail: ctx.user.email,
      userRole: ctx.user.role,
      ipAddress: ctx.ip,
      geo: ctx.session.geo,
      browserName: ctx.ua.browserName,
      browserVersion: ctx.ua.browserVersion,
      os: ctx.ua.os,
      deviceType: ctx.ua.deviceType,
      userAgent: ctx.ua.sanitizedUa,
      sessionRef: ctx.session.sessionRef,
      status: 'info',
      mfaStatus: 'verified',
      failureReason: null,
    });
    securityStore.save(store);
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  // Update own profile (Full Name, Master User ID, Email) — requires current password when changing ID/Email
  router.patch('/auth/profile', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;

    const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 120) : ctx.user.name;
    const username = req.body?.username !== undefined
      ? normalizeUsername(req.body.username)
      : normalizeUsername(ctx.user.username || ctx.user.email.split('@')[0]);
    const email = req.body?.email !== undefined
      ? String(req.body.email).trim().toLowerCase().slice(0, 160)
      : ctx.user.email;
    const currentPassword = String(req.body?.currentPassword || '');

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidUsername(username)) {
      res.status(400).json({ ok: false, error: 'User ID must be 3–40 characters (letters, numbers, dot, dash, underscore).' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
      return;
    }

    const changingIdentity =
      username !== normalizeUsername(ctx.user.username || ctx.user.email.split('@')[0]) ||
      email !== ctx.user.email.toLowerCase();

    if (changingIdentity && !verifyPassword(currentPassword, ctx.user.passwordSalt, ctx.user.passwordHash)) {
      res.status(401).json({ ok: false, error: 'Enter your current password to change User ID or email.' });
      return;
    }

    if (store.users.some((u) => u.id !== ctx.user.id && u.username && u.username.toLowerCase() === username)) {
      res.status(409).json({ ok: false, error: 'That User ID is already in use.' });
      return;
    }
    if (store.users.some((u) => u.id !== ctx.user.id && u.email.toLowerCase() === email)) {
      res.status(409).json({ ok: false, error: 'That email address is already in use.' });
      return;
    }

    const before = { name: ctx.user.name, username: ctx.user.username, email: ctx.user.email };
    ctx.user.name = name;
    ctx.user.username = username;
    ctx.user.email = email;
    ctx.user.updatedAt = new Date().toISOString();

    securityStore.appendAuditLog(store, {
      actor: ctx.user,
      action: 'profile_updated',
      module: 'auth',
      targetType: 'admin_user',
      targetId: ctx.user.id,
      summary: `Updated own account details (${username} / ${email}).`,
      beforeState: before,
      afterState: { name, username, email },
      ipAddress: ctx.ip,
      approxLocation: ctx.session.geo.label,
      browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
      os: ctx.ua.os,
      deviceType: ctx.ua.deviceType,
      sessionRef: ctx.session.sessionRef,
      outcome: 'success',
    });
    securityStore.save(store);

    res.json({ ok: true, user: sanitizeUserForClient(ctx.user) });
  });

  router.post('/auth/reauth', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    const password = String(req.body?.password || '');
    const ok = verifyPassword(password, ctx.user.passwordSalt, ctx.user.passwordHash);
    if (!ok) {
      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'reauth_failed',
        module: 'security',
        targetType: 'session',
        targetId: ctx.session.sessionRef,
        summary: 'Failed re-authentication check for sensitive operation.',
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'failed',
      });
      securityStore.save(store);
      res.status(401).json({ ok: false, error: 'Incorrect password.' });
      return;
    }
    ctx.session.reauthVerifiedAt = new Date().toISOString();
    securityStore.save(store);
    res.json({
      ok: true,
      reauthVerifiedAt: ctx.session.reauthVerifiedAt,
      validMinutes: store.settings.reauthWindowMinutes,
    });
  });

  router.post('/auth/password/change', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!verifyPassword(currentPassword, ctx.user.passwordSalt, ctx.user.passwordHash)) {
      res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ ok: false, error: 'New password must be at least 8 characters long.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const { hash, salt, algo } = hashPassword(newPassword);
    ctx.user.passwordHash = hash;
    ctx.user.passwordSalt = salt;
    ctx.user.passwordAlgo = algo;
    ctx.user.passwordChangedAt = nowIso;
    ctx.user.updatedAt = nowIso;

    // Revoke other active sessions
    let revokedCount = 0;
    for (const s of store.sessions) {
      if (s.userId === ctx.user.id && s.sessionRef !== ctx.session.sessionRef && !s.revokedAt) {
        s.revokedAt = nowIso;
        s.revokeReason = 'Password changed by user';
        revokedCount += 1;
      }
    }

    securityStore.appendLoginEvent(store, {
      eventType: 'password_changed',
      userId: ctx.user.id,
      userName: ctx.user.name,
      userEmail: ctx.user.email,
      userRole: ctx.user.role,
      ipAddress: ctx.ip,
      geo: ctx.session.geo,
      browserName: ctx.ua.browserName,
      browserVersion: ctx.ua.browserVersion,
      os: ctx.ua.os,
      deviceType: ctx.ua.deviceType,
      userAgent: ctx.ua.sanitizedUa,
      sessionRef: ctx.session.sessionRef,
      status: 'info',
      mfaStatus: 'verified',
      failureReason: null,
    });
    securityStore.appendAuditLog(store, {
      actor: ctx.user,
      action: 'password_changed',
      module: 'auth',
      targetType: 'admin_user',
      targetId: ctx.user.id,
      summary: `Changed account password and revoked ${revokedCount} other session(s).`,
      ipAddress: ctx.ip,
      approxLocation: ctx.session.geo.label,
      browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
      os: ctx.ua.os,
      deviceType: ctx.ua.deviceType,
      sessionRef: ctx.session.sessionRef,
      outcome: 'success',
    });
    securityStore.save(store);

    res.json({ ok: true, revokedOtherSessions: revokedCount });
  });

  router.post('/auth/mfa/recovery/regenerate', requireAdminAuth, requireReauth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    const recovery = generateRecoveryCodes(ctx.user.id, 10);
    ctx.user.recoveryCodes = recovery.hashed;
    ctx.user.updatedAt = new Date().toISOString();

    securityStore.appendAuditLog(store, {
      actor: ctx.user,
      action: 'recovery_codes_regenerated',
      module: 'auth',
      targetType: 'admin_user',
      targetId: ctx.user.id,
      summary: 'Regenerated 10 one-time MFA recovery codes (previous codes invalidated).',
      ipAddress: ctx.ip,
      approxLocation: ctx.session.geo.label,
      browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
      os: ctx.ua.os,
      deviceType: ctx.ua.deviceType,
      sessionRef: ctx.session.sessionRef,
      outcome: 'success',
    });
    securityStore.save(store);

    res.json({ ok: true, recoveryCodesOnce: recovery.plain });
  });

  // ---------------------------------------------------------------------------
  // SECURITY OVERVIEW & METRICS
  // ---------------------------------------------------------------------------

  router.get('/security/overview', requireAdminAuth, requirePermission('security.view'), (_req, res) => {
    const store = securityStore.load();
    const now = Date.now();
    const last24h = now - 24 * 60 * 60 * 1000;

    const activeSessions = store.sessions.filter(
      (s) => !s.revokedAt && Date.parse(s.expiresAt) > now
    );
    const activeUsers = store.users.filter((u) => u.status === 'active');
    const mfaEnrolledCount = activeUsers.filter((u) => u.mfaEnabled && !u.mfaForceEnrollment).length;
    const recentEvents = store.loginActivity.filter((e) => Date.parse(e.timestampUtc) >= last24h);
    const failedLogins24h = recentEvents.filter((e) => e.eventType === 'login_failed' || e.eventType === 'mfa_failure').length;
    const suspicious24h = recentEvents.filter((e) => e.eventType === 'suspicious_login' || e.eventType === 'permission_denied').length;
    const pendingInvites = store.invitations.filter((i) => !i.usedAt && !i.revokedAt && Date.parse(i.expiresAt) > now).length;
    const chain = verifyAuditChain(store.auditLogs);

    res.json({
      ok: true,
      metrics: {
        totalUsers: store.users.length,
        activeUsers: activeUsers.length,
        mfaCoveragePct: activeUsers.length ? Math.round((mfaEnrolledCount / activeUsers.length) * 100) : 100,
        activeSessions: activeSessions.length,
        failedLogins24h,
        suspicious24h,
        pendingInvites,
        totalAuditEntries: store.auditLogs.length,
        totalLoginEvents: store.loginActivity.length,
      },
      auditChain: chain,
      settings: store.settings,
      environment: {
        trustedProxyMode: getTrustedProxyMode(),
        geoIpKeyConfigured: Boolean(process.env.GEOIP_API_KEY && process.env.GEOIP_API_KEY.trim().length > 0),
        masterKeyConfigured: isMasterKeyConfigured(),
      },
    });
  });

  // ---------------------------------------------------------------------------
  // RBAC META & ADMIN USER MANAGEMENT
  // ---------------------------------------------------------------------------

  router.get('/roles', requireAdminAuth, (_req, res) => {
    res.json({
      ok: true,
      roles: VALID_ROLES.map((r) => ({
        key: r,
        label: ROLE_LABELS[r],
        defaultPermissions: ROLE_DEFAULT_PERMISSIONS[r],
      })),
      permissions: ALL_PERMISSIONS,
    });
  });

  router.get('/users', requireAdminAuth, requirePermission('users.view'), (_req, res) => {
    const store = securityStore.load();
    res.json({
      ok: true,
      users: store.users.map(sanitizeUserForClient),
    });
  });

  router.get('/invitations', requireAdminAuth, requirePermission('users.view'), (_req, res) => {
    const store = securityStore.load();
    const now = Date.now();
    res.json({
      ok: true,
      invitations: store.invitations.map((i) => ({
        id: i.id,
        name: i.name,
        email: i.email,
        role: i.role,
        roleLabel: ROLE_LABELS[i.role],
        extraPermissions: i.extraPermissions,
        deniedPermissions: i.deniedPermissions,
        expiresAt: i.expiresAt,
        createdAt: i.createdAt,
        createdByName: i.createdByName,
        status: i.usedAt
          ? 'accepted'
          : i.revokedAt
            ? 'revoked'
            : Date.parse(i.expiresAt) <= now
              ? 'expired'
              : 'pending',
      })),
    });
  });

  router.post(
    '/users/invite',
    requireAdminAuth,
    requirePermission('users.manage'),
    requireReauth,
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;

      const name = String(req.body?.name || '').trim().slice(0, 120);
      const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
      const role = req.body?.role;
      const extraPermissions = sanitizePermissionList(req.body?.extraPermissions);
      const deniedPermissions = sanitizePermissionList(req.body?.deniedPermissions);

      if (name.length < 2) {
        res.status(400).json({ ok: false, error: 'Enter the user full name.' });
        return;
      }
      if (!EMAIL_RE.test(email)) {
        res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
        return;
      }
      if (!isValidRole(role)) {
        res.status(400).json({ ok: false, error: 'Select a valid administrator role.' });
        return;
      }
      if (role === 'super_admin' && ctx.user.role !== 'super_admin') {
        res.status(403).json({ ok: false, error: 'Only a Super Administrator can invite another Super Administrator.' });
        return;
      }
      if (store.users.some((u) => u.email === email)) {
        res.status(409).json({ ok: false, error: 'An administrator account with this email already exists.' });
        return;
      }

      const token = generateOpaqueToken(32);
      const inv = {
        id: generateId('INV'),
        name,
        email,
        role: role as AdminRole,
        extraPermissions,
        deniedPermissions,
        tokenHash: sha256Hex(token),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        createdBy: ctx.user.id,
        createdByName: ctx.user.name,
        usedAt: null,
        revokedAt: null,
      };
      store.invitations.unshift(inv);

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'user_invited',
        module: 'users',
        targetType: 'invitation',
        targetId: inv.id,
        summary: `Invited ${email} as ${ROLE_LABELS[inv.role]} (24h single-use link, mandatory MFA).`,
        afterState: { name, email, role, extraPermissions, deniedPermissions },
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.status(201).json({
        ok: true,
        invitationId: inv.id,
        expiresAt: inv.expiresAt,
        invitePath: `#/admin?invite=${encodeURIComponent(token)}`,
        note: 'Share this single-use link securely with the user. SMTP email delivery is not configured in this environment.',
      });
    }
  );

  router.post(
    '/invitations/:id/revoke',
    requireAdminAuth,
    requirePermission('users.manage'),
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const inv = store.invitations.find((i) => i.id === req.params.id);
      if (!inv) {
        res.status(404).json({ ok: false, error: 'Invitation not found.' });
        return;
      }
      inv.revokedAt = new Date().toISOString();
      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'invitation_revoked',
        module: 'users',
        targetType: 'invitation',
        targetId: inv.id,
        summary: `Revoked pending invitation for ${inv.email}.`,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);
      res.json({ ok: true });
    }
  );

  // Direct Create Admin User (Super Administrator only — no invite link or MFA required)
  router.post(
    '/users',
    requireAdminAuth,
    requirePermission('users.manage'),
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;

      const name = String(req.body?.name || '').trim().slice(0, 120);
      const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
      const username = req.body?.username
        ? normalizeUsername(req.body.username)
        : normalizeUsername(email.split('@')[0]);
      const password = String(req.body?.password || '');
      const role = req.body?.role || 'admin';
      const statusInput = req.body?.status === 'deactivated' ? 'deactivated' : 'active';
      const extraPermissions = sanitizePermissionList(req.body?.extraPermissions);
      const deniedPermissions = sanitizePermissionList(req.body?.deniedPermissions);

      if (name.length < 2) {
        res.status(400).json({ ok: false, error: 'Enter the user full name.' });
        return;
      }
      if (!isValidUsername(username)) {
        res.status(400).json({ ok: false, error: 'User ID must be 3–40 characters (letters, numbers, dot, dash, underscore).' });
        return;
      }
      if (!EMAIL_RE.test(email)) {
        res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ ok: false, error: 'Password must be at least 8 characters long.' });
        return;
      }
      if (!isValidRole(role)) {
        res.status(400).json({ ok: false, error: 'Select a valid administrator role.' });
        return;
      }
      if (role === 'super_admin' && ctx.user.role !== 'super_admin') {
        res.status(403).json({ ok: false, error: 'Only a Super Administrator can create another Super Administrator.' });
        return;
      }
      if (store.users.some((u) => u.username && u.username.toLowerCase() === username)) {
        res.status(409).json({ ok: false, error: 'An account with this User ID already exists.' });
        return;
      }
      if (store.users.some((u) => u.email.toLowerCase() === email)) {
        res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
        return;
      }

      const nowIso = new Date().toISOString();
      const { hash, salt, algo } = hashPassword(password);
      const newUser: AdminUserRecord = {
        id: generateId('USR'),
        name,
        username,
        email,
        role: role as AdminRole,
        extraPermissions,
        deniedPermissions,
        status: statusInput,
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
        createdBy: ctx.user.email,
      };
      store.users.push(newUser);

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'user_created',
        module: 'users',
        targetType: 'admin_user',
        targetId: newUser.id,
        summary: `Created admin account ${newUser.username} (${newUser.email}) as ${ROLE_LABELS[newUser.role]}.`,
        afterState: { username: newUser.username, email: newUser.email, role: newUser.role, status: newUser.status },
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.status(201).json({ ok: true, user: sanitizeUserForClient(newUser) });
    }
  );

  // Direct Reset Password for any authorized user (revokes their active sessions immediately)
  router.post(
    '/users/:id/reset-password',
    requireAdminAuth,
    requirePermission('users.manage'),
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const target = store.users.find((u) => u.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'User not found.' });
        return;
      }
      if (target.role === 'super_admin' && ctx.user.role !== 'super_admin') {
        res.status(403).json({ ok: false, error: 'Only a Super Administrator can reset a Super Administrator password.' });
        return;
      }
      const newPassword = String(req.body?.newPassword || '');
      if (newPassword.length < 8) {
        res.status(400).json({ ok: false, error: 'Password must be at least 8 characters long.' });
        return;
      }

      const nowIso = new Date().toISOString();
      const { hash, salt, algo } = hashPassword(newPassword);
      target.passwordHash = hash;
      target.passwordSalt = salt;
      target.passwordAlgo = algo;
      target.passwordChangedAt = nowIso;
      target.failedLoginAttempts = 0;
      target.lockedUntil = null;
      target.updatedAt = nowIso;

      let revokedCount = 0;
      for (const s of store.sessions) {
        if (s.userId === target.id && s.sessionRef !== ctx.session.sessionRef && !s.revokedAt) {
          s.revokedAt = nowIso;
          s.revokeReason = `Password reset by ${ctx.user.email}`;
          revokedCount += 1;
        }
      }

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'password_reset_by_admin',
        module: 'users',
        targetType: 'admin_user',
        targetId: target.id,
        summary: `Reset password for ${target.username || target.email} and revoked ${revokedCount} active session(s).`,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.json({ ok: true, revokedSessions: revokedCount });
    }
  );

  // Permanently delete an admin user (revokes sessions, prevents deleting last active Super Admin)
  router.delete(
    '/users/:id',
    requireAdminAuth,
    requirePermission('users.manage'),
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const idx = store.users.findIndex((u) => u.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'User not found.' });
        return;
      }
      const target = store.users[idx];
      if (target.role === 'super_admin' && ctx.user.role !== 'super_admin') {
        res.status(403).json({ ok: false, error: 'Only a Super Administrator can delete a Super Administrator.' });
        return;
      }
      const activeSuperAdmins = store.users.filter((u) => u.role === 'super_admin' && u.status === 'active');
      if (target.role === 'super_admin' && target.status === 'active' && activeSuperAdmins.length <= 1) {
        res.status(400).json({ ok: false, error: 'Cannot delete the last active Super Administrator. Create and verify another Super Administrator first.' });
        return;
      }

      const nowIso = new Date().toISOString();
      for (const s of store.sessions) {
        if (s.userId === target.id && !s.revokedAt) {
          s.revokedAt = nowIso;
          s.revokeReason = `Account deleted by ${ctx.user.email}`;
        }
      }
      store.users.splice(idx, 1);

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'user_deleted',
        module: 'users',
        targetType: 'admin_user',
        targetId: target.id,
        summary: `Deleted administrator account ${target.username || target.email}.`,
        beforeState: { username: target.username, email: target.email, role: target.role },
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      if (target.id === ctx.user.id) {
        clearSessionCookie(res, req);
      }
      res.json({ ok: true, deletedId: target.id });
    }
  );

  router.patch(
    '/users/:id',
    requireAdminAuth,
    requirePermission('users.manage'),
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const target = store.users.find((u) => u.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'User not found.' });
        return;
      }
      if (target.role === 'super_admin' && ctx.user.role !== 'super_admin') {
        res.status(403).json({ ok: false, error: 'Only a Super Administrator can modify a Super Administrator.' });
        return;
      }

      const before = {
        name: target.name,
        username: target.username,
        email: target.email,
        role: target.role,
        status: target.status,
        extraPermissions: target.extraPermissions,
        deniedPermissions: target.deniedPermissions,
      };

      if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
        target.name = req.body.name.trim().slice(0, 120);
      }

      if (req.body?.username !== undefined) {
        const nextUsername = normalizeUsername(req.body.username);
        if (!isValidUsername(nextUsername)) {
          res.status(400).json({ ok: false, error: 'User ID must be 3–40 characters (letters, numbers, dot, dash, underscore).' });
          return;
        }
        if (store.users.some((u) => u.id !== target.id && u.username && u.username.toLowerCase() === nextUsername)) {
          res.status(409).json({ ok: false, error: 'That User ID is already in use.' });
          return;
        }
        target.username = nextUsername;
      }

      if (req.body?.email !== undefined) {
        const nextEmail = String(req.body.email).trim().toLowerCase().slice(0, 160);
        if (!EMAIL_RE.test(nextEmail)) {
          res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
          return;
        }
        if (store.users.some((u) => u.id !== target.id && u.email.toLowerCase() === nextEmail)) {
          res.status(409).json({ ok: false, error: 'That email address is already in use.' });
          return;
        }
        target.email = nextEmail;
      }

      if (req.body?.role !== undefined) {
        if (!isValidRole(req.body.role)) {
          res.status(400).json({ ok: false, error: 'Invalid role.' });
          return;
        }
        if (req.body.role === 'super_admin' && ctx.user.role !== 'super_admin') {
          res.status(403).json({ ok: false, error: 'Only a Super Administrator can assign the Super Administrator role.' });
          return;
        }
        // Prevent locking out the last active Super Admin
        if (
          target.role === 'super_admin' &&
          req.body.role !== 'super_admin' &&
          store.users.filter((u) => u.role === 'super_admin' && u.status === 'active').length <= 1
        ) {
          res.status(400).json({ ok: false, error: 'Cannot downgrade the last active Super Administrator.' });
          return;
        }
        target.role = req.body.role;
      }

      if (req.body?.extraPermissions !== undefined) {
        target.extraPermissions = sanitizePermissionList(req.body.extraPermissions);
      }
      if (req.body?.deniedPermissions !== undefined) {
        target.deniedPermissions = sanitizePermissionList(req.body.deniedPermissions);
      }

      let statusEvent: 'account_activated' | 'account_deactivated' | 'account_suspended' | null = null;
      if (req.body?.status !== undefined) {
        const nextStatus = String(req.body.status);
        if (!['active', 'suspended', 'deactivated'].includes(nextStatus)) {
          res.status(400).json({ ok: false, error: 'Invalid account status.' });
          return;
        }
        if (target.id === ctx.user.id && nextStatus !== 'active') {
          res.status(400).json({ ok: false, error: 'You cannot deactivate or suspend your own active account.' });
          return;
        }
        if (
          target.role === 'super_admin' &&
          nextStatus !== 'active' &&
          store.users.filter((u) => u.role === 'super_admin' && u.status === 'active').length <= 1
        ) {
          res.status(400).json({ ok: false, error: 'Cannot deactivate the last active Super Administrator.' });
          return;
        }
        if (nextStatus !== target.status) {
          target.status = nextStatus as AdminUserRecord['status'];
          statusEvent =
            nextStatus === 'active'
              ? 'account_activated'
              : nextStatus === 'suspended'
                ? 'account_suspended'
                : 'account_deactivated';
          if (nextStatus !== 'active') {
            const nowIso = new Date().toISOString();
            for (const s of store.sessions) {
              if (s.userId === target.id && !s.revokedAt) {
                s.revokedAt = nowIso;
                s.revokeReason = `Account ${nextStatus} by ${ctx.user.email}`;
              }
            }
          }
        }
      }

      target.updatedAt = new Date().toISOString();

      if (statusEvent) {
        securityStore.appendLoginEvent(store, {
          eventType: statusEvent,
          userId: target.id,
          userName: target.name,
          userEmail: target.email,
          userRole: target.role,
          ipAddress: ctx.ip,
          geo: ctx.session.geo,
          browserName: ctx.ua.browserName,
          browserVersion: ctx.ua.browserVersion,
          os: ctx.ua.os,
          deviceType: ctx.ua.deviceType,
          userAgent: ctx.ua.sanitizedUa,
          sessionRef: ctx.session.sessionRef,
          status: statusEvent === 'account_activated' ? 'info' : 'warning',
          mfaStatus: target.mfaEnabled ? 'verified' : 'required',
          failureReason: `Changed by ${ctx.user.email}`,
        });
      }

      const after = {
        name: target.name,
        role: target.role,
        status: target.status,
        extraPermissions: target.extraPermissions,
        deniedPermissions: target.deniedPermissions,
      };
      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'user_updated',
        module: 'users',
        targetType: 'admin_user',
        targetId: target.id,
        summary: `Updated administrator account ${target.email} (${ROLE_LABELS[target.role]}, ${target.status}).`,
        beforeState: before,
        afterState: after,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.json({ ok: true, user: sanitizeUserForClient(target) });
    }
  );

  router.post(
    '/users/:id/force-password-reset',
    requireAdminAuth,
    requirePermission('users.manage'),
    requireReauth,
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const target = store.users.find((u) => u.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'User not found.' });
        return;
      }

      const token = generateOpaqueToken(32);
      const nowIso = new Date().toISOString();
      store.passwordResets.unshift({
        id: generateId('RST'),
        userId: target.id,
        email: target.email,
        tokenHash: sha256Hex(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        createdAt: nowIso,
        requestedBy: ctx.user.email,
        usedAt: null,
      });

      for (const s of store.sessions) {
        if (s.userId === target.id && !s.revokedAt) {
          s.revokedAt = nowIso;
          s.revokeReason = 'Forced password reset';
        }
      }

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'force_password_reset',
        module: 'users',
        targetType: 'admin_user',
        targetId: target.id,
        summary: `Forced password reset and revoked sessions for ${target.email}.`,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.json({
        ok: true,
        resetPath: `#/admin?reset=${encodeURIComponent(token)}`,
        note: 'Share this single-use 1-hour reset link securely with the administrator.',
      });
    }
  );

  router.post(
    '/users/:id/force-mfa-reset',
    requireAdminAuth,
    requirePermission('users.manage'),
    requireReauth,
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const target = store.users.find((u) => u.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'User not found.' });
        return;
      }

      const nowIso = new Date().toISOString();
      target.mfaEnabled = false;
      target.mfaForceEnrollment = true;
      target.mfaSecretEnc = null;
      target.mfaPendingSecretEnc = null;
      target.mfaLastStep = null;
      target.recoveryCodes = [];
      target.updatedAt = nowIso;

      for (const s of store.sessions) {
        if (s.userId === target.id && !s.revokedAt) {
          s.revokedAt = nowIso;
          s.revokeReason = 'Forced MFA re-enrollment';
        }
      }

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'force_mfa_reset',
        module: 'users',
        targetType: 'admin_user',
        targetId: target.id,
        summary: `Forced MFA re-enrollment and revoked all active sessions for ${target.email}.`,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.json({ ok: true, user: sanitizeUserForClient(target) });
    }
  );

  router.post(
    '/users/:id/revoke-sessions',
    requireAdminAuth,
    requirePermission('sessions.manage'),
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const target = store.users.find((u) => u.id === req.params.id);
      if (!target) {
        res.status(404).json({ ok: false, error: 'User not found.' });
        return;
      }

      const nowIso = new Date().toISOString();
      let count = 0;
      for (const s of store.sessions) {
        if (s.userId === target.id && !s.revokedAt) {
          s.revokedAt = nowIso;
          s.revokeReason = `Revoked by ${ctx.user.email}`;
          count += 1;
        }
      }

      securityStore.appendLoginEvent(store, {
        eventType: 'session_revoked',
        userId: target.id,
        userName: target.name,
        userEmail: target.email,
        userRole: target.role,
        ipAddress: ctx.ip,
        geo: ctx.session.geo,
        browserName: ctx.ua.browserName,
        browserVersion: ctx.ua.browserVersion,
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        userAgent: ctx.ua.sanitizedUa,
        sessionRef: ctx.session.sessionRef,
        status: 'warning',
        mfaStatus: 'verified',
        failureReason: `Revoked ${count} session(s) by ${ctx.user.email}`,
      });
      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'sessions_revoked_all',
        module: 'sessions',
        targetType: 'admin_user',
        targetId: target.id,
        summary: `Revoked ${count} active session(s) for ${target.email}.`,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.json({ ok: true, revokedCount: count });
    }
  );

  // ---------------------------------------------------------------------------
  // ACTIVE SESSIONS
  // ---------------------------------------------------------------------------

  router.get('/sessions', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    const canViewAll = userHasPermission(ctx.user, 'sessions.view');
    const now = Date.now();
    const usersById = new Map(store.users.map((u) => [u.id, u]));

    const rows = store.sessions
      .filter((s) => !s.revokedAt && Date.parse(s.expiresAt) > now)
      .filter((s) => canViewAll || s.userId === ctx.user.id)
      .map((s) => {
        const owner = usersById.get(s.userId);
        return {
          ...sanitizeSessionForClient(s, ctx.session.sessionRef),
          userName: owner?.name || 'Unknown',
          userEmail: owner?.email || 'unknown',
          userRole: owner?.role || 'read_only',
          userRoleLabel: owner ? ROLE_LABELS[owner.role] : 'Unknown',
        };
      });

    res.json({ ok: true, sessions: rows });
  });

  router.delete('/sessions/:sessionRef', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    const target = store.sessions.find((s) => s.sessionRef === req.params.sessionRef && !s.revokedAt);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Active session not found.' });
      return;
    }

    const isOwn = target.userId === ctx.user.id;
    if (!isOwn && !userHasPermission(ctx.user, 'sessions.manage')) {
      res.status(403).json({ ok: false, error: 'Permission denied to revoke another user session.' });
      return;
    }

    target.revokedAt = new Date().toISOString();
    target.revokeReason = `Revoked by ${ctx.user.email}`;

    const owner = store.users.find((u) => u.id === target.userId);
    securityStore.appendAuditLog(store, {
      actor: ctx.user,
      action: 'session_revoked',
      module: 'sessions',
      targetType: 'session',
      targetId: target.sessionRef,
      summary: `Revoked session ${target.sessionRef} belonging to ${owner?.email || target.userId}.`,
      ipAddress: ctx.ip,
      approxLocation: ctx.session.geo.label,
      browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
      os: ctx.ua.os,
      deviceType: ctx.ua.deviceType,
      sessionRef: ctx.session.sessionRef,
      outcome: 'success',
    });
    securityStore.save(store);

    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // LOGIN ACTIVITY MONITORING
  // ---------------------------------------------------------------------------

  router.get('/login-activity', requireAdminAuth, requirePermission('audit.view'), (req, res) => {
    const store = securityStore.load();
    const q = String(req.query.q || '').trim().toLowerCase();
    const eventType = String(req.query.eventType || '').trim();
    const status = String(req.query.status || '').trim();
    const limit = Math.min(500, Math.max(10, Number(req.query.limit) || 150));

    const filtered = store.loginActivity.filter((ev) => {
      if (eventType && eventType !== 'all' && ev.eventType !== eventType) return false;
      if (status && status !== 'all' && ev.status !== status) return false;
      if (!q) return true;
      return (
        (ev.userEmail || '').toLowerCase().includes(q) ||
        (ev.userName || '').toLowerCase().includes(q) ||
        ev.ipAddress.toLowerCase().includes(q) ||
        ev.geo.label.toLowerCase().includes(q) ||
        ev.browserName.toLowerCase().includes(q) ||
        ev.os.toLowerCase().includes(q) ||
        ev.eventType.toLowerCase().includes(q)
      );
    });

    res.json({
      ok: true,
      total: filtered.length,
      events: filtered.slice(0, limit),
    });
  });

  // ---------------------------------------------------------------------------
  // DETAILED AUDIT LOG TRAIL (Immutable Hash Chain)
  // ---------------------------------------------------------------------------

  router.get('/audit-logs', requireAdminAuth, requirePermission('audit.view'), (req, res) => {
    const store = securityStore.load();
    const q = String(req.query.q || '').trim().toLowerCase();
    const moduleFilter = String(req.query.module || '').trim();
    const outcome = String(req.query.outcome || '').trim();
    const limit = Math.min(500, Math.max(10, Number(req.query.limit) || 200));

    const filtered = store.auditLogs.filter((entry) => {
      if (moduleFilter && moduleFilter !== 'all' && entry.module !== moduleFilter) return false;
      if (outcome && outcome !== 'all' && entry.outcome !== outcome) return false;
      if (!q) return true;
      return (
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.module.toLowerCase().includes(q) ||
        (entry.targetId || '').toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.ipAddress.toLowerCase().includes(q)
      );
    });

    res.json({
      ok: true,
      total: filtered.length,
      logs: filtered.slice(0, limit),
      integrity: verifyAuditChain(store.auditLogs),
    });
  });

  router.get('/audit-logs/verify', requireAdminAuth, requirePermission('security.view'), (_req, res) => {
    const store = securityStore.load();
    res.json({
      ok: true,
      integrity: verifyAuditChain(store.auditLogs),
    });
  });

  // Record authenticated client-driven CMS/Admin panel mutations with server-trusted actor/IP/time
  router.post('/audit-logs/event', requireAdminAuth, (req, res) => {
    const store = securityStore.load();
    const ctx = req.adminAuth!;
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    const action = String(body.action || '').trim().slice(0, 80);
    const moduleName = String(body.module || 'cms').trim().slice(0, 60);
    const targetType = String(body.targetType || 'record').trim().slice(0, 60);
    const targetId = body.targetId ? String(body.targetId).trim().slice(0, 80) : null;
    const summary = String(body.summary || '').trim().slice(0, 400);

    if (!action || !summary) {
      res.status(400).json({ ok: false, error: 'Action and summary are required.' });
      return;
    }

    const entry = securityStore.appendAuditLog(store, {
      actor: ctx.user,
      action,
      module: moduleName,
      targetType,
      targetId,
      summary,
      beforeState:
        body.beforeState && typeof body.beforeState === 'object'
          ? (redactSensitiveData(body.beforeState) as Record<string, unknown>)
          : null,
      afterState:
        body.afterState && typeof body.afterState === 'object'
          ? (redactSensitiveData(body.afterState) as Record<string, unknown>)
          : null,
      ipAddress: ctx.ip,
      approxLocation: ctx.session.geo.label,
      browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
      os: ctx.ua.os,
      deviceType: ctx.ua.deviceType,
      sessionRef: ctx.session.sessionRef,
      outcome: 'success',
    });
    securityStore.save(store);

    res.status(201).json({ ok: true, id: entry.id, sequence: entry.sequence });
  });

  router.get(
    '/audit-logs/export',
    requireAdminAuth,
    requirePermission('audit.export'),
    requireReauth,
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;

      const headers = [
        'Seq',
        'Timestamp UTC',
        'Actor Name',
        'Actor Email',
        'Role',
        'Module',
        'Action',
        'Target Type',
        'Target ID',
        'Outcome',
        'IP Address',
        'Approx Location',
        'Browser',
        'OS',
        'Session Ref',
        'Summary',
        'Entry Hash',
      ];
      const rows = store.auditLogs.map((l) => [
        l.sequence,
        l.timestampUtc,
        l.actorName,
        l.actorEmail,
        l.actorRole,
        l.module,
        l.action,
        l.targetType,
        l.targetId || '',
        l.outcome,
        l.ipAddress,
        l.approxLocation,
        l.browser,
        l.os,
        l.sessionRef || '',
        l.summary,
        l.entryHash,
      ]);

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'audit_logs_exported',
        module: 'security',
        targetType: 'audit_export',
        targetId: `${rows.length}-rows`,
        summary: `Exported ${rows.length} audit log records to CSV.`,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      const csv = [
        headers.map(sanitizeCsvCell).join(','),
        ...rows.map((r) => r.map(sanitizeCsvCell).join(',')),
      ].join('\r\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="global-infosoft-audit-log.csv"');
      res.send(csv);
    }
  );

  // ---------------------------------------------------------------------------
  // SECURITY SETTINGS & GEOIP PROVIDER CONFIGURATION (Zero API keys exposed!)
  // ---------------------------------------------------------------------------

  router.get('/security/settings', requireAdminAuth, requirePermission('security.view'), (_req, res) => {
    const store = securityStore.load();
    res.json({
      ok: true,
      settings: store.settings,
      environment: {
        trustedProxyMode: getTrustedProxyMode(),
        geoIpKeyConfigured: Boolean(process.env.GEOIP_API_KEY && process.env.GEOIP_API_KEY.trim().length > 0),
        masterKeyConfigured: isMasterKeyConfigured(),
      },
    });
  });

  router.patch(
    '/security/settings',
    requireAdminAuth,
    requirePermission('security.manage'),
    requireReauth,
    (req, res) => {
      const store = securityStore.load();
      const ctx = req.adminAuth!;
      const before = { ...store.settings };
      const body = req.body && typeof req.body === 'object' ? req.body : {};

      if (typeof body.displayTimezone === 'string') {
        try {
          new Intl.DateTimeFormat('en-US', { timeZone: body.displayTimezone }).format();
          store.settings.displayTimezone = body.displayTimezone;
        } catch {
          res.status(400).json({ ok: false, error: 'Invalid IANA time zone.' });
          return;
        }
      }
      if (body.sessionIdleMinutes !== undefined) {
        const val = Number(body.sessionIdleMinutes);
        if (!Number.isFinite(val) || val < 5 || val > 240) {
          res.status(400).json({ ok: false, error: 'Idle timeout must be between 5 and 240 minutes.' });
          return;
        }
        store.settings.sessionIdleMinutes = Math.round(val);
      }
      if (body.sessionAbsoluteHours !== undefined) {
        const val = Number(body.sessionAbsoluteHours);
        if (!Number.isFinite(val) || val < 1 || val > 72) {
          res.status(400).json({ ok: false, error: 'Max session length must be between 1 and 72 hours.' });
          return;
        }
        store.settings.sessionAbsoluteHours = Math.round(val);
      }
      if (body.reauthWindowMinutes !== undefined) {
        const val = Number(body.reauthWindowMinutes);
        if (!Number.isFinite(val) || val < 2 || val > 60) {
          res.status(400).json({ ok: false, error: 'Re-auth window must be between 2 and 60 minutes.' });
          return;
        }
        store.settings.reauthWindowMinutes = Math.round(val);
      }
      if (body.maxFailedAttempts !== undefined) {
        const val = Number(body.maxFailedAttempts);
        if (!Number.isFinite(val) || val < 3 || val > 15) {
          res.status(400).json({ ok: false, error: 'Lockout threshold must be between 3 and 15 attempts.' });
          return;
        }
        store.settings.maxFailedAttempts = Math.round(val);
      }
      if (body.lockoutMinutes !== undefined) {
        const val = Number(body.lockoutMinutes);
        if (!Number.isFinite(val) || val < 5 || val > 1440) {
          res.status(400).json({ ok: false, error: 'Lockout duration must be between 5 and 1440 minutes.' });
          return;
        }
        store.settings.lockoutMinutes = Math.round(val);
      }
      if (body.geoIpProvider !== undefined) {
        if (!VALID_GEO_PROVIDERS.has(body.geoIpProvider as GeoIpProvider)) {
          res.status(400).json({ ok: false, error: 'Unsupported GeoIP provider selection.' });
          return;
        }
        store.settings.geoIpProvider = body.geoIpProvider as GeoIpProvider;
      }

      store.settings.updatedAt = new Date().toISOString();
      store.settings.updatedBy = ctx.user.email;

      securityStore.appendAuditLog(store, {
        actor: ctx.user,
        action: 'security_settings_updated',
        module: 'security',
        targetType: 'security_policy',
        targetId: 'global',
        summary: `Updated security policy settings (GeoIP: ${store.settings.geoIpProvider}, TZ: ${store.settings.displayTimezone}).`,
        beforeState: before as unknown as Record<string, unknown>,
        afterState: { ...store.settings } as unknown as Record<string, unknown>,
        ipAddress: ctx.ip,
        approxLocation: ctx.session.geo.label,
        browser: `${ctx.ua.browserName} ${ctx.ua.browserVersion}`.trim(),
        os: ctx.ua.os,
        deviceType: ctx.ua.deviceType,
        sessionRef: ctx.session.sessionRef,
        outcome: 'success',
      });
      securityStore.save(store);

      res.json({ ok: true, settings: store.settings });
    }
  );

  return {
    router,
    requireAdminAuth,
    requirePermission,
  };
}
