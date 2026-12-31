/**
 * Global Infosoft — Complete Native Cloudflare Worker API Router.
 *
 * Handles ALL /api/* endpoints directly inside Cloudflare Workers backed by Cloudflare D1
 * (SQLite binding env.DB -> global-infosoft-db) — zero separate Express or Node.js hosting server required.
 *
 * Note: POST /api/admin/auth/login is handled directly by functions/api/admin/auth/login.ts
 * (exact route precedence). Unknown /api/* endpoints always return genuine JSON 404.
 */
import {
  ALL_PERMISSIONS,
  ROLE_LABELS,
  appendAuditLog,
  createAdminSession,
  isValidRole,
  logLoginEvent,
  performDirectLogin,
  requireAdminAuth,
  requirePermissionResponse,
  revokeAllUserSessions,
  sanitizePermissions,
  sanitizeSession,
  sanitizeUser,
  userHasPermission,
  type AdminRole,
  type DbAdminSession,
  type DbAdminUser,
} from '../_lib/auth.ts';
import {
  buildAdminCmsPayload,
  buildBaselineCmsData,
  buildBaselineCmsMeta,
  buildPublicCmsPayload,
  commitCmsMutation,
  loadCmsState,
  syncRelationalBestEffort,
} from '../_lib/cms.ts';
import {
  generateId,
  hashPasswordPbkdf2,
  sha256Hex,
  verifyPasswordHash,
} from '../_lib/crypto.ts';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  cleanStr,
  getClientIp,
  getDefaultTimezone,
  getTrustedProxyMode,
  isGeoIpConfigured,
  isMasterKeyConfigured,
  isValidEmail,
  isValidUsername,
  jsonError,
  jsonResponse,
  normalizeUsername,
  readJsonBody,
  sanitizeRichHtml,
  slugifyText,
  type CfContext,
  type CfEnv,
} from '../_lib/env.ts';
import {
  DatabaseConfigError,
  DatabaseRequestError,
  checkD1Connection,
  d1Batch,
  d1Insert,
  d1Select,
  d1Update,
  d1Upsert,
  getD1,
  isD1BindingPresent,
  prepareDelete,
  prepareUpdate,
} from '../_lib/d1.ts';
import {
  CUSTOMER_TYPES,
  FEEDBACK_SERVICE_CATEGORIES,
  TESTIMONIAL_STATUSES,
  VERIFICATION_STATUSES,
  formatPublicDisplayName,
} from '../../src/data/feedbackOptions.ts';
import type {
  ApplicationStatus,
  BlogArticle,
  ContactChannel,
  CustomerType,
  DisplayNamePreference,
  EnquiryItem,
  FeedbackServiceCategory,
  HomeSectionConfig,
  JobApplication,
  JobOpening,
  MediaAsset,
  PageContentOverride,
  PageRoute,
  PaymentGatewayConfig,
  PaymentRecord,
  PaymentStatus,
  PortfolioItem,
  SupportTicket,
  TestimonialItem,
  TestimonialStatus,
  TestimonialVerificationStatus,
} from '../../src/types.ts';

const VALID_CUSTOMER_TYPES = new Set<string>(CUSTOMER_TYPES);
const VALID_DISPLAY_PREFS = new Set<string>(['full_name', 'first_name', 'first_name_initial', 'anonymous']);
const VALID_FEEDBACK_CATS = new Set<string>(FEEDBACK_SERVICE_CATEGORIES.map((c) => c.id));
const VALID_TESTIMONIAL_STATUSES = new Set<string>(TESTIMONIAL_STATUSES);
const VALID_VERIFICATION_STATUSES = new Set<string>(VERIFICATION_STATUSES);
const VALID_CHANNELS = new Set<string>(['Email', 'WhatsApp', 'Video Call']);
const VALID_ENQUIRY_STATUSES = new Set<string>(['New', 'Scheduled', 'Call Booked', 'Replied']);
const VALID_APP_STATUSES = new Set<string>(['New', 'Shortlisted', 'Interview', 'Hired', 'Rejected']);
const VALID_PAYMENT_STATUSES = new Set<string>(['Paid', 'Pending', 'Failed', 'Refunded']);

function decodeSeg(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

function mapCmsError(err: unknown): Response {
  const status = typeof err === 'object' && err !== null && 'status' in err ? Number((err as { status?: number }).status) : 0;
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: string }).code) : '';
  const currentVersion =
    typeof err === 'object' && err !== null && 'currentVersion' in err
      ? (err as { currentVersion?: number }).currentVersion
      : undefined;

  if (err instanceof DatabaseConfigError) {
    return jsonError(err.status, err.message, err.code);
  }
  if (status === 409 && code === 'VERSION_CONFLICT') {
    return jsonError(409, (err as Error).message, 'VERSION_CONFLICT', { currentVersion });
  }
  if (err instanceof DatabaseRequestError) {
    console.error('[CF API] D1 error:', err.status, err.code || '', err.message);
    return jsonError(err.status >= 400 && err.status < 500 ? err.status : 500, err.status === 409 ? err.message : 'Database operation failed. Please try again.', err.code || 'DB_ERROR');
  }
  console.error('[CF API] Error:', err instanceof Error ? err.message : err);
  return jsonError(500, 'Unable to complete the request right now.', 'INTERNAL_ERROR');
}

async function callGeminiJson(
  env: CfEnv,
  systemInstruction: string,
  prompt: string,
  expectJson: boolean
): Promise<Response> {
  const apiKey = (env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return jsonError(
      503,
      'AI writing is not configured yet. Add GEMINI_API_KEY in Cloudflare Workers & Pages > Settings > Variables and Secrets.',
      'AI_NOT_CONFIGURED'
    );
  }
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: expectJson ? { responseMimeType: 'application/json' } : undefined,
      }),
    }
  );
  if (!resp.ok) {
    return jsonError(resp.status === 429 ? 429 : 502, 'AI content service could not complete this request right now.');
  }
  const payload = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  if (expectJson) {
    try {
      return jsonResponse(JSON.parse(text));
    } catch {
      return jsonError(502, 'AI returned an unexpected format. Please retry.');
    }
  }
  return jsonResponse({ result: text, alt: text.replace(/^["']|["']$/g, '').trim() });
}

async function routeApi(context: CfContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  // -------------------------------------------------------------------------
  // 1. Health & Payment Status
  // -------------------------------------------------------------------------
  if (pathname === '/api/health' && method === 'GET') {
    const dbHealth = await checkD1Connection(env);
    return jsonResponse(
      {
        ok: dbHealth.connected,
        runtime: 'cloudflare-edge',
        databaseProvider: dbHealth.provider,
        databaseConfigured: dbHealth.connected,
        databaseStatus: dbHealth.connected ? 'connected' : 'error',
        tablesVerified: dbHealth.tablesVerified,
        requiredTables: dbHealth.requiredTables,
        ...(dbHealth.missingTables && dbHealth.missingTables.length > 0
          ? { missingTables: dbHealth.missingTables }
          : {}),
        ...(dbHealth.connected
          ? {}
          : {
              databaseErrorCode: dbHealth.code,
              databaseError: dbHealth.message,
            }),
        aiReady: Boolean((env.GEMINI_API_KEY || '').trim()),
      },
      dbHealth.connected ? 200 : 503
    );
  }

  if (pathname === '/api/payments/status' && method === 'GET') {
    return jsonResponse({
      cashfreeConfigured: Boolean(env.CASHFREE_APP_ID && env.CASHFREE_SECRET_KEY),
      payuConfigured: Boolean(env.PAYU_MERCHANT_KEY && env.PAYU_MERCHANT_SALT),
      paypalConfigured: Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET),
    });
  }

  // -------------------------------------------------------------------------
  // 2. Public CMS Read & Form Submissions
  // -------------------------------------------------------------------------
  if (pathname === '/api/cms/public' && method === 'GET') {
    if (!isD1BindingPresent(env)) {
      return jsonError(
        503,
        'Cloudflare D1 binding (env.DB) is not configured yet. Bind global-infosoft-db as "DB" in wrangler.jsonc and redeploy.',
        'DATABASE_NOT_CONFIGURED'
      );
    }
    const { data, meta } = await loadCmsState(env);
    return jsonResponse(buildPublicCmsPayload(data, meta), 200, {
      'Cache-Control': 'no-cache, must-revalidate',
    });
  }

  if (pathname === '/api/enquiries' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    if (cleanStr(body.website, 100)) return jsonError(400, 'Submission rejected.');

    const name = cleanStr(body.name, 120);
    const rawEmail = cleanStr(body.email, 160);
    const rawPhone = cleanStr(body.phone, 40);
    const contact = cleanStr(body.contact || rawEmail || rawPhone, 160);
    const company = cleanStr(body.company, 120);
    const service = cleanStr(body.service || 'General Enquiry', 120);
    const channel: ContactChannel = VALID_CHANNELS.has(String(body.channel || ''))
      ? (String(body.channel) as ContactChannel)
      : 'Email';
    const message = cleanStr(body.message, 2000);
    const sourcePage = cleanStr(body.sourcePage, 160);

    if (name.length < 2) return jsonError(422, 'Please enter your full name.');
    const resolvedEmail = isValidEmail(rawEmail)
      ? rawEmail
      : isValidEmail(contact)
        ? contact
        : '';
    const phoneCandidate = rawPhone || (resolvedEmail ? '' : contact);
    const resolvedPhone = /[0-9]{7,}/.test(phoneCandidate.replace(/[\s()+-]/g, ''))
      ? phoneCandidate
      : '';
    if (!resolvedEmail && !resolvedPhone) {
      return jsonError(422, 'Please enter a valid email address or WhatsApp phone number.');
    }
    if (message.length < 10) {
      return jsonError(422, 'Please share a brief description of your project (at least 10 characters).');
    }

    const referenceId = `GI-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const entry: EnquiryItem = {
      id: referenceId,
      contact: name,
      company: company || undefined,
      email: resolvedEmail || undefined,
      phone: resolvedPhone || undefined,
      interest: service,
      channel,
      status: 'New',
      details: sourcePage ? `[${sourcePage}] ${message}` : message,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const committed = await commitCmsMutation(
      env,
      'enquiries',
      { email: resolvedEmail || 'public-visitor', name },
      { targetId: referenceId, summary: `New enquiry from ${name} (${service}).` },
      (draft) => {
        draft.enquiries.unshift(entry);
        return entry;
      }
    );

    await syncRelationalBestEffort(env, async () => {
      await d1Upsert(
        env,
        'enquiries',
        {
          id: entry.id,
          contact: entry.contact,
          company: entry.company || null,
          email: entry.email || null,
          phone: entry.phone || null,
          interest: entry.interest,
          channel: entry.channel,
          status: entry.status,
          details: entry.details || null,
          created_at: entry.createdAt,
        },
        'id'
      );
    });

    return jsonResponse({ ok: true, referenceId, data: committed.result }, 201);
  }

  if (pathname === '/api/tickets' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    if (cleanStr(body.website, 100)) return jsonError(400, 'Submission rejected.');

    const requester = cleanStr(body.requester, 120);
    const email = cleanStr(body.email, 160).toLowerCase();
    const company = cleanStr(body.company, 120);
    const system = cleanStr(body.system || 'General System', 120);
    const urgency = cleanStr(body.urgency || 'Normal', 80);
    const channel: ContactChannel = VALID_CHANNELS.has(String(body.channel || ''))
      ? (String(body.channel) as ContactChannel)
      : 'Email';
    const description = cleanStr(body.description, 2000);

    if (requester.length < 2) return jsonError(422, 'Please enter your name.');
    if (!isValidEmail(email)) return jsonError(422, 'Please enter a valid email address.');
    if (description.length < 10) return jsonError(422, 'Please describe the issue (at least 10 characters).');

    const referenceId = `SUP-${Math.floor(1000 + Math.random() * 9000)}`;
    const ticket: SupportTicket = {
      id: `#${referenceId}`,
      system,
      channel,
      status: 'Open',
      requester,
      company: company || undefined,
      email,
      urgency,
      description,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const committed = await commitCmsMutation(
      env,
      'tickets',
      { email, name: requester },
      { targetId: ticket.id, summary: `New support ticket ${ticket.id} from ${requester}.` },
      (draft) => {
        draft.tickets.unshift(ticket);
        return ticket;
      }
    );

    await syncRelationalBestEffort(env, async () => {
      await d1Upsert(
        env,
        'support_tickets',
        {
          id: ticket.id,
          system: ticket.system,
          channel: ticket.channel,
          status: ticket.status,
          requester: ticket.requester || null,
          company: ticket.company || null,
          email: ticket.email || null,
          urgency: ticket.urgency || null,
          description: ticket.description || null,
          created_at: ticket.createdAt,
        },
        'id'
      );
    });

    return jsonResponse({ ok: true, referenceId, data: committed.result }, 201);
  }

  if (pathname === '/api/cms/subscribers' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const email = cleanStr(parsed.data.email, 160).toLowerCase();
    if (!isValidEmail(email)) return jsonError(422, 'Please enter a valid email address.');
    const committed = await commitCmsMutation(
      env,
      'subscribers',
      { email, name: 'Subscriber' },
      { targetId: email, summary: `Newsletter subscription: ${email}` },
      (draft) => {
        if (!draft.subscribers.includes(email)) draft.subscribers.unshift(email);
        return email;
      }
    );
    return jsonResponse({ ok: true, email, version: committed.version }, 201);
  }

  if (pathname === '/api/cms/payments' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = parsed.data;
    const record: PaymentRecord = {
      id: generateId('PAY'),
      purpose: b.purpose === 'product' || b.purpose === 'support' ? b.purpose : 'invoice',
      item: cleanStr(b.item || 'Software Service', 180),
      tier: cleanStr(b.tier || 'Standard', 120),
      method: b.method === 'upi' || b.method === 'netbanking' || b.method === 'transfer' ? b.method : 'card',
      billingName: cleanStr(b.billingName, 140),
      billingEmail: cleanStr(b.billingEmail, 160).toLowerCase(),
      amount: cleanStr(b.amount, 60),
      status: 'Pending',
      reference: cleanStr(b.reference, 120) || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    if (!record.billingName || !isValidEmail(record.billingEmail)) {
      return jsonError(422, 'Valid billing name and email are required.');
    }
    const committed = await commitCmsMutation(
      env,
      'payments',
      { email: record.billingEmail, name: record.billingName },
      { targetId: record.id, summary: `Payment recorded: ${record.item} (${record.amount})` },
      (draft) => {
        draft.payments.unshift(record);
        return record;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version }, 201);
  }

  if (pathname === '/api/cms/careers/applications' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = parsed.data;
    const applicantName = cleanStr(b.applicantName, 140);
    const email = cleanStr(b.email, 160).toLowerCase();
    if (applicantName.length < 2 || !isValidEmail(email)) {
      return jsonError(422, 'Valid full name and email address are required.');
    }
    const app: JobApplication = {
      id: generateId('APP'),
      jobId: cleanStr(b.jobId, 80),
      jobTitle: cleanStr(b.jobTitle || 'General Application', 140),
      applicantName,
      email,
      phone: cleanStr(b.phone, 40),
      location: cleanStr(b.location, 120),
      portfolioUrl: cleanStr(b.portfolioUrl, 300) || undefined,
      resumeName: cleanStr(b.resumeName || b.resumeFileName, 160) || undefined,
      resumeType: cleanStr(b.resumeType, 80) || undefined,
      coverNote: cleanStr(b.coverNote, 2000),
      status: 'New',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    const committed = await commitCmsMutation(
      env,
      'jobApplications',
      { email, name: applicantName },
      { targetId: app.id, summary: `Application received from ${applicantName} for ${app.jobTitle}` },
      (draft) => {
        draft.jobApplications.unshift(app);
        return app;
      }
    );
    return jsonResponse(
      {
        ok: true,
        data: { id: app.id, jobTitle: app.jobTitle, status: app.status, submittedAt: app.submittedAt },
        version: committed.version,
      },
      201
    );
  }

  if (pathname === '/api/cms/feedback' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = parsed.data;
    const customerName = cleanStr(b.customerName, 120);
    const email = cleanStr(b.email, 160).toLowerCase();
    const country = cleanStr(b.country, 80);
    const message = cleanStr(b.message, 2500);
    const rating = Math.min(5, Math.max(1, Math.round(Number(b.rating || 5))));
    const customerType = (VALID_CUSTOMER_TYPES.has(String(b.customerType))
      ? String(b.customerType)
      : 'Individual / Personal Customer') as CustomerType;
    const displayPreference = (VALID_DISPLAY_PREFS.has(String(b.displayPreference))
      ? String(b.displayPreference)
      : 'first_name_initial') as DisplayNamePreference;
    const serviceCategory = (VALID_FEEDBACK_CATS.has(String(b.serviceCategory))
      ? String(b.serviceCategory)
      : 'technical_support') as FeedbackServiceCategory;

    if (customerName.length < 2) return jsonError(422, 'Please enter your name.');
    if (!isValidEmail(email)) return jsonError(422, 'Please enter a valid email address.');
    if (!country) return jsonError(422, 'Please select your country.');
    if (message.length < 10) return jsonError(422, 'Please share your feedback (at least 10 characters).');

    const nowIso = new Date().toISOString();
    const item: TestimonialItem = {
      id: generateId('FDB'),
      customerName,
      publicDisplayName: cleanStr(b.publicDisplayName, 100) || undefined,
      displayPreference,
      customerType,
      designation: cleanStr(b.designation, 100) || undefined,
      companyName: cleanStr(b.companyName, 120) || undefined,
      country,
      city: cleanStr(b.city, 80) || undefined,
      email,
      serviceCategory,
      serviceReceived: cleanStr(b.serviceReceived || 'General Service', 140),
      contextDetails:
        b.contextDetails && typeof b.contextDetails === 'object'
          ? (b.contextDetails as TestimonialItem['contextDetails'])
          : undefined,
      rating,
      message,
      publicationConsent: Boolean(b.publicationConsent),
      consentTimestamp: b.publicationConsent ? nowIso : undefined,
      verificationStatus: 'Unverified',
      status: 'Pending Review',
      submittedAt: nowIso.slice(0, 10),
    };

    const committed = await commitCmsMutation(
      env,
      'testimonials',
      { email, name: customerName },
      { targetId: item.id, summary: `Feedback submitted by ${customerName} (${rating}/5)` },
      (draft) => {
        if (displayPreference === 'anonymous' && !draft.feedbackSettings.allowAnonymous) {
          item.displayPreference = 'first_name_initial';
        }
        draft.testimonials.unshift(item);
        return item;
      }
    );

    return jsonResponse(
      {
        ok: true,
        data: {
          id: item.id,
          status: item.status,
          displayPreview: formatPublicDisplayName(item.customerName, item.displayPreference, item.publicDisplayName),
          publicationConsent: item.publicationConsent,
          submittedAt: item.submittedAt,
        },
        version: committed.version,
      },
      201
    );
  }

  // -------------------------------------------------------------------------
  // 3. Public Admin Auth Routes
  // -------------------------------------------------------------------------
  if (pathname === '/api/admin/auth/status' && method === 'GET') {
    if (!isD1BindingPresent(env)) {
      return jsonError(
        503,
        'Cloudflare D1 binding (env.DB) is not configured yet. Bind global-infosoft-db as "DB" in wrangler.jsonc and redeploy.',
        'DATABASE_NOT_CONFIGURED'
      );
    }
    const existing = await d1Select<{ id: string }>(env, 'admin_users', {
      columns: ['id'],
      limit: 1,
    });
    return jsonResponse({
      ok: true,
      simpleAuth: true,
      runtime: 'cloudflare-edge',
      databaseProvider: 'cloudflare-d1',
      setupRequired: existing.length === 0,
      defaultTimezone: getDefaultTimezone(env),
      geoIpProvider: isGeoIpConfigured(env) ? 'cloudflare' : 'disabled',
      geoIpKeyConfigured: isGeoIpConfigured(env),
      trustedProxyMode: getTrustedProxyMode(env),
      masterKeyConfigured: isMasterKeyConfigured(env),
      clientIp: getClientIp(request, env),
    });
  }

  if (pathname === '/api/admin/auth/login' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    return performDirectLogin(env, request, parsed.data);
  }

  if (pathname === '/api/admin/auth/bootstrap' && method === 'POST') {
    const existing = await d1Select<{ id: string }>(env, 'admin_users', {
      columns: ['id'],
      limit: 1,
    });
    if (existing.length > 0) {
      return jsonError(403, 'Initial setup is already complete. Public registration is disabled.', 'BOOTSTRAP_DISABLED');
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const name = cleanStr(parsed.data.name, 120);
    const email = cleanStr(parsed.data.email, 160).toLowerCase();
    const username = parsed.data.username
      ? normalizeUsername(parsed.data.username)
      : normalizeUsername(email.split('@')[0]);
    const password = String(parsed.data.password || '');

    if (name.length < 2) return jsonError(422, 'Enter your full name.');
    if (!isValidUsername(username)) {
      return jsonError(422, 'User ID must be 3–40 characters (letters, numbers, dot, dash, underscore).');
    }
    if (!isValidEmail(email)) return jsonError(422, 'Enter a valid email address.');
    if (password.length < 8) return jsonError(422, 'Password must be at least 8 characters long.');

    const nowIso = new Date().toISOString();
    const { hash, salt, algo } = await hashPasswordPbkdf2(password);
    const newUser = await d1Insert<DbAdminUser>(env, 'admin_users', {
      id: generateId('USR'),
      name,
      username,
      email,
      role: 'super_admin',
      extra_permissions: [],
      denied_permissions: [],
      status: 'active',
      password_hash: hash,
      password_salt: salt,
      password_algo: algo,
      password_changed_at: nowIso,
      email_verified_at: nowIso,
      mfa_enabled: false,
      mfa_force_enrollment: false,
      failed_login_attempts: 0,
      locked_until: null,
      created_by: 'initial-setup',
      created_at: nowIso,
      updated_at: nowIso,
    });

    const { token, session } = await createAdminSession(env, request, newUser);
    await logLoginEvent(env, request, {
      eventType: 'bootstrap_created',
      user: newUser,
      sessionRef: session.session_ref,
      status: 'success',
    });

    return jsonResponse(
      {
        ok: true,
        token,
        session: sanitizeSession(session, session.session_ref),
        user: sanitizeUser(newUser),
        displayTimezone: getDefaultTimezone(env),
      },
      201,
      { 'Set-Cookie': buildSessionCookie(request, token, session.expires_at) }
    );
  }

  if (pathname === '/api/admin/auth/password-reset/request' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const email = cleanStr(parsed.data.email, 160).toLowerCase();
    await logLoginEvent(env, request, {
      eventType: 'password_reset_requested',
      user: null,
      emailAttempt: email || null,
      status: 'info',
      failureReason: 'Password reset requested from login screen',
    });
    return jsonResponse({
      ok: true,
      message:
        'If an active administrator account matches that email, the request has been logged. Please contact your Super Administrator to reset your password from Admin Management.',
    });
  }

  if (pathname === '/api/admin/auth/password-reset/confirm' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const token = cleanStr(parsed.data.token, 200);
    const newPassword = String(parsed.data.newPassword || '');
    if (!token || newPassword.length < 8) {
      return jsonError(422, 'Valid reset token and password (8+ characters) are required.');
    }
    const tokenHash = await sha256Hex(token);
    const resets = await d1Select<{ id: string; user_id: string; expires_at: string; used_at: string | null }>(
      env,
      'admin_password_resets',
      {
        where: [{ column: 'token_hash', op: 'eq', value: tokenHash }],
        limit: 1,
      }
    );
    const rst = resets[0];
    if (!rst || rst.used_at || Date.parse(rst.expires_at) <= Date.now()) {
      return jsonError(400, 'Reset link is invalid or expired.');
    }
    const { hash, salt, algo } = await hashPasswordPbkdf2(newPassword);
    const nowIso = new Date().toISOString();
    const db = getD1(env);
    await d1Batch(env, [
      prepareUpdate(db, 'admin_users', [{ column: 'id', op: 'eq', value: rst.user_id }], {
        password_hash: hash,
        password_salt: salt,
        password_algo: algo,
        password_changed_at: nowIso,
        failed_login_attempts: 0,
        locked_until: null,
        updated_at: nowIso,
      }),
      prepareUpdate(db, 'admin_password_resets', [{ column: 'id', op: 'eq', value: rst.id }], {
        used_at: nowIso,
      }),
      prepareUpdate(
        db,
        'admin_sessions',
        [
          { column: 'user_id', op: 'eq', value: rst.user_id },
          { column: 'revoked_at', op: 'isNull' },
        ],
        { revoked_at: nowIso, revoke_reason: 'Password reset completed' }
      ),
    ]);
    return jsonResponse({ ok: true, message: 'Password updated. Please sign in with your new password.' });
  }

  // -------------------------------------------------------------------------
  // 4. All Remaining /api/admin/* and /api/ai/* Routes Require Valid Session
  // -------------------------------------------------------------------------
  const isProtected = pathname.startsWith('/api/admin/') || pathname.startsWith('/api/ai/');
  if (!isProtected) {
    return jsonError(404, 'API endpoint not found.', 'NOT_FOUND');
  }

  const authCheck = await requireAdminAuth(env, request);
  if (!authCheck.ok) return authCheck.response;
  const { user, session } = authCheck.auth;
  const actor = { email: user.email, name: user.name };

  // Auth Session Management
  if (pathname === '/api/admin/auth/me' && method === 'GET') {
    return jsonResponse({
      ok: true,
      user: sanitizeUser(user),
      session: sanitizeSession(session, session.session_ref),
      displayTimezone: getDefaultTimezone(env),
    });
  }

  if (pathname === '/api/admin/auth/logout' && method === 'POST') {
    await d1Update(env, 'admin_sessions', [{ column: 'session_ref', op: 'eq', value: session.session_ref }], {
      revoked_at: new Date().toISOString(),
      revoke_reason: 'User signed out',
    });
    await logLoginEvent(env, request, {
      eventType: 'logout',
      user,
      sessionRef: session.session_ref,
      status: 'info',
    });
    return jsonResponse(
      { ok: true },
      200,
      { 'Set-Cookie': buildClearSessionCookie(request) }
    );
  }

  if (pathname === '/api/admin/auth/reauth' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const pw = String(parsed.data.password || '');
    const valid = await verifyPasswordHash(pw, user.password_salt, user.password_hash, user.password_algo);
    if (!valid) return jsonError(401, 'Current password is incorrect.');
    const nowIso = new Date().toISOString();
    await d1Update(env, 'admin_sessions', [{ column: 'session_ref', op: 'eq', value: session.session_ref }], {
      reauth_verified_at: nowIso,
    });
    return jsonResponse({ ok: true, reauthVerifiedAt: nowIso });
  }

  if (pathname === '/api/admin/auth/profile' && method === 'PATCH') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = parsed.data;
    const nextName = b.name !== undefined ? cleanStr(b.name, 120) : user.name;
    const nextUsername = b.username !== undefined ? normalizeUsername(b.username) : user.username || user.email.split('@')[0];
    const nextEmail = b.email !== undefined ? cleanStr(b.email, 160).toLowerCase() : user.email;
    const currentPassword = String(b.currentPassword || '');

    if (nextName.length < 2) return jsonError(422, 'Full name must be at least 2 characters.');
    if (!isValidUsername(nextUsername)) {
      return jsonError(422, 'User ID must be 3–40 characters (letters, numbers, dot, dash, underscore).');
    }
    if (!isValidEmail(nextEmail)) return jsonError(422, 'Enter a valid email address.');

    const changingIdentity =
      nextUsername.toLowerCase() !== (user.username || '').toLowerCase() ||
      nextEmail.toLowerCase() !== user.email.toLowerCase();

    if (changingIdentity) {
      const ok = await verifyPasswordHash(currentPassword, user.password_salt, user.password_hash, user.password_algo);
      if (!ok) return jsonError(401, 'Confirm your current password to change your User ID or email.');
    }

    const dupEmail = await d1Select<{ id: string }>(env, 'admin_users', {
      columns: ['id'],
      where: [
        { column: 'email', op: 'eq', value: nextEmail },
        { column: 'id', op: 'neq', value: user.id },
      ],
      limit: 1,
    });
    if (dupEmail.length > 0) return jsonError(409, 'Another account already uses this email address.');

    const dupUser = await d1Select<{ id: string }>(env, 'admin_users', {
      columns: ['id'],
      where: [
        { column: 'username', op: 'ilike', value: nextUsername },
        { column: 'id', op: 'neq', value: user.id },
      ],
      limit: 1,
    });
    if (dupUser.length > 0) return jsonError(409, 'Another account already uses this User ID.');

    const updated = await d1Update<DbAdminUser>(env, 'admin_users', [{ column: 'id', op: 'eq', value: user.id }], {
      name: nextName,
      username: nextUsername,
      email: nextEmail,
      updated_at: new Date().toISOString(),
    });
    const fresh = updated[0] || { ...user, name: nextName, username: nextUsername, email: nextEmail };
    await appendAuditLog(env, request, fresh, {
      action: 'profile_updated',
      module: 'auth',
      targetType: 'admin_user',
      targetId: user.id,
      summary: `Updated own account details (${nextUsername}).`,
      sessionRef: session.session_ref,
    });
    return jsonResponse({ ok: true, user: sanitizeUser(fresh) });
  }

  if (pathname === '/api/admin/auth/password/change' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const currentPassword = String(parsed.data.currentPassword || '');
    const newPassword = String(parsed.data.newPassword || '');
    if (newPassword.length < 8) return jsonError(422, 'New password must be at least 8 characters long.');
    const ok = await verifyPasswordHash(currentPassword, user.password_salt, user.password_hash, user.password_algo);
    if (!ok) return jsonError(401, 'Current password is incorrect.');
    const { hash, salt, algo } = await hashPasswordPbkdf2(newPassword);
    const nowIso = new Date().toISOString();
    await d1Update(env, 'admin_users', [{ column: 'id', op: 'eq', value: user.id }], {
      password_hash: hash,
      password_salt: salt,
      password_algo: algo,
      password_changed_at: nowIso,
      ...(user.must_change_password ? { must_change_password: false } : {}),
      failed_login_attempts: 0,
      locked_until: null,
      updated_at: nowIso,
    });
    await appendAuditLog(env, request, user, {
      action: 'password_changed',
      module: 'auth',
      targetType: 'admin_user',
      targetId: user.id,
      summary: 'Changed own administrator password.',
      sessionRef: session.session_ref,
    });
    return jsonResponse({ ok: true, message: 'Password changed successfully.' });
  }

  // Roles & Admin User Management
  if (pathname === '/api/admin/roles' && method === 'GET') {
    return jsonResponse({
      ok: true,
      roles: Object.entries(ROLE_LABELS).map(([key, label]) => ({ key, label })),
      permissions: ALL_PERMISSIONS,
    });
  }

  if (pathname === '/api/admin/users' && method === 'GET') {
    const denied = requirePermissionResponse(user, 'users.view');
    if (denied) return denied;
    const rows = await d1Select<DbAdminUser>(env, 'admin_users', {
      orderBy: { column: 'created_at', dir: 'ASC' },
    });
    return jsonResponse({ ok: true, users: rows.map(sanitizeUser) });
  }

  if (pathname === '/api/admin/users' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'users.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = parsed.data;
    const name = cleanStr(b.name, 120);
    const email = cleanStr(b.email, 160).toLowerCase();
    const username = b.username ? normalizeUsername(b.username) : normalizeUsername(email.split('@')[0]);
    const password = String(b.password || '');
    const role = isValidRole(b.role) ? (b.role as AdminRole) : 'admin';
    const status = b.status === 'deactivated' ? 'deactivated' : 'active';
    const extraPermissions = sanitizePermissions(b.extraPermissions);
    const deniedPermissions = sanitizePermissions(b.deniedPermissions);

    if (name.length < 2) return jsonError(422, 'Enter the user full name.');
    if (!isValidUsername(username)) {
      return jsonError(422, 'User ID must be 3–40 characters (letters, numbers, dot, dash, underscore).');
    }
    if (!isValidEmail(email)) return jsonError(422, 'Enter a valid email address.');
    if (password.length < 8) return jsonError(422, 'Password must be at least 8 characters long.');
    if (role === 'super_admin' && user.role !== 'super_admin') {
      return jsonError(403, 'Only a Super Administrator can create another Super Administrator.');
    }

    const dupEmail = await d1Select<{ id: string }>(env, 'admin_users', {
      columns: ['id'],
      where: [{ column: 'email', op: 'eq', value: email }],
      limit: 1,
    });
    if (dupEmail.length > 0) return jsonError(409, 'An account with this email already exists.');
    const dupUser = await d1Select<{ id: string }>(env, 'admin_users', {
      columns: ['id'],
      where: [{ column: 'username', op: 'ilike', value: username }],
      limit: 1,
    });
    if (dupUser.length > 0) return jsonError(409, 'An account with this User ID already exists.');

    const nowIso = new Date().toISOString();
    const { hash, salt, algo } = await hashPasswordPbkdf2(password);
    const created = await d1Insert<DbAdminUser>(env, 'admin_users', {
      id: generateId('USR'),
      name,
      username,
      email,
      role,
      extra_permissions: extraPermissions,
      denied_permissions: deniedPermissions,
      status,
      password_hash: hash,
      password_salt: salt,
      password_algo: algo,
      password_changed_at: nowIso,
      email_verified_at: nowIso,
      mfa_enabled: false,
      mfa_force_enrollment: false,
      failed_login_attempts: 0,
      locked_until: null,
      created_by: user.id,
      created_at: nowIso,
      updated_at: nowIso,
    });
    await appendAuditLog(env, request, user, {
      action: 'admin_user_created',
      module: 'users',
      targetType: 'admin_user',
      targetId: created.id,
      summary: `Created admin account ${username} (${role}).`,
      sessionRef: session.session_ref,
    });
    return jsonResponse({ ok: true, user: sanitizeUser(created) }, 201);
  }

  // /api/admin/users/:id/reset-password
  const resetMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/reset-password$/);
  if (resetMatch && method === 'POST') {
    const denied = requirePermissionResponse(user, 'users.manage');
    if (denied) return denied;
    const targetId = decodeSeg(resetMatch[1]);
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const newPassword = String(parsed.data.newPassword || '');
    if (newPassword.length < 8) return jsonError(422, 'New password must be at least 8 characters long.');

    const rows = await d1Select<DbAdminUser>(env, 'admin_users', {
      where: [{ column: 'id', op: 'eq', value: targetId }],
      limit: 1,
    });
    const target = rows[0];
    if (!target) return jsonError(404, 'Administrator account not found.');
    if (target.role === 'super_admin' && user.role !== 'super_admin') {
      return jsonError(403, 'Only a Super Administrator can reset a Super Administrator password.');
    }

    const { hash, salt, algo } = await hashPasswordPbkdf2(newPassword);
    const nowIso = new Date().toISOString();
    const db = getD1(env);
    await d1Batch(env, [
      prepareUpdate(db, 'admin_users', [{ column: 'id', op: 'eq', value: target.id }], {
        password_hash: hash,
        password_salt: salt,
        password_algo: algo,
        password_changed_at: nowIso,
        failed_login_attempts: 0,
        locked_until: null,
        updated_at: nowIso,
      }),
      prepareUpdate(
        db,
        'admin_sessions',
        [
          { column: 'user_id', op: 'eq', value: target.id },
          { column: 'revoked_at', op: 'isNull' },
        ],
        { revoked_at: nowIso, revoke_reason: 'Password reset by administrator' }
      ),
    ]);
    return jsonResponse({ ok: true, message: 'Password reset successfully. Previous sessions have been signed out.' });
  }

  // /api/admin/users/:id (PATCH / DELETE)
  const userMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (userMatch && (method === 'PATCH' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'users.manage');
    if (denied) return denied;
    const targetId = decodeSeg(userMatch[1]);
    const rows = await d1Select<DbAdminUser>(env, 'admin_users', {
      where: [{ column: 'id', op: 'eq', value: targetId }],
      limit: 1,
    });
    const target = rows[0];
    if (!target) return jsonError(404, 'Administrator account not found.');

    const activeSuperAdmins = await d1Select<{ id: string }>(env, 'admin_users', {
      columns: ['id'],
      where: [
        { column: 'role', op: 'eq', value: 'super_admin' },
        { column: 'status', op: 'eq', value: 'active' },
      ],
    });
    const isLastSuperAdmin = target.role === 'super_admin' && target.status === 'active' && activeSuperAdmins.length <= 1;

    if (method === 'DELETE') {
      if (isLastSuperAdmin) {
        return jsonError(400, 'Cannot delete the last active Super Administrator account.');
      }
      if (target.role === 'super_admin' && user.role !== 'super_admin') {
        return jsonError(403, 'Only a Super Administrator can delete a Super Administrator.');
      }
      const db = getD1(env);
      const nowIso = new Date().toISOString();
      await d1Batch(env, [
        prepareUpdate(
          db,
          'admin_sessions',
          [
            { column: 'user_id', op: 'eq', value: target.id },
            { column: 'revoked_at', op: 'isNull' },
          ],
          { revoked_at: nowIso, revoke_reason: 'Account deleted' }
        ),
        prepareDelete(db, 'admin_sessions', [{ column: 'user_id', op: 'eq', value: target.id }]),
        prepareDelete(db, 'admin_users', [{ column: 'id', op: 'eq', value: target.id }]),
      ]);
      await appendAuditLog(env, request, user, {
        action: 'admin_user_deleted',
        module: 'users',
        targetType: 'admin_user',
        targetId: target.id,
        summary: `Deleted admin account ${target.username || target.email}.`,
        sessionRef: session.session_ref,
      });
      const headers: Record<string, string> = {};
      if (target.id === user.id) headers['Set-Cookie'] = buildClearSessionCookie(request);
      return jsonResponse({ ok: true, id: target.id }, 200, headers);
    }

    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = parsed.data;
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (b.name !== undefined) {
      const n = cleanStr(b.name, 120);
      if (n.length < 2) return jsonError(422, 'Name must be at least 2 characters.');
      patch.name = n;
    }
    if (b.username !== undefined) {
      const u = normalizeUsername(b.username);
      if (!isValidUsername(u)) return jsonError(422, 'Invalid User ID format.');
      const dup = await d1Select<{ id: string }>(env, 'admin_users', {
        columns: ['id'],
        where: [
          { column: 'username', op: 'ilike', value: u },
          { column: 'id', op: 'neq', value: target.id },
        ],
        limit: 1,
      });
      if (dup.length > 0) return jsonError(409, 'Another account already uses this User ID.');
      patch.username = u;
    }
    if (b.email !== undefined) {
      const em = cleanStr(b.email, 160).toLowerCase();
      if (!isValidEmail(em)) return jsonError(422, 'Enter a valid email address.');
      const dup = await d1Select<{ id: string }>(env, 'admin_users', {
        columns: ['id'],
        where: [
          { column: 'email', op: 'eq', value: em },
          { column: 'id', op: 'neq', value: target.id },
        ],
        limit: 1,
      });
      if (dup.length > 0) return jsonError(409, 'Another account already uses this email address.');
      patch.email = em;
    }
    if (b.role !== undefined && isValidRole(b.role)) {
      if (isLastSuperAdmin && b.role !== 'super_admin') {
        return jsonError(400, 'Cannot demote the last active Super Administrator.');
      }
      if (b.role === 'super_admin' && user.role !== 'super_admin') {
        return jsonError(403, 'Only a Super Administrator can assign the Super Administrator role.');
      }
      patch.role = b.role;
    }
    if (b.status !== undefined) {
      const st = String(b.status);
      if (!['active', 'suspended', 'deactivated'].includes(st)) return jsonError(422, 'Invalid account status.');
      if (isLastSuperAdmin && st !== 'active') {
        return jsonError(400, 'Cannot deactivate the last active Super Administrator.');
      }
      patch.status = st;
      if (st !== 'active') {
        await revokeAllUserSessions(env, target.id, `Account ${st}`);
      }
    }
    if (b.extraPermissions !== undefined) patch.extra_permissions = sanitizePermissions(b.extraPermissions);
    if (b.deniedPermissions !== undefined) patch.denied_permissions = sanitizePermissions(b.deniedPermissions);

    const updated = await d1Update<DbAdminUser>(env, 'admin_users', [{ column: 'id', op: 'eq', value: target.id }], patch);
    return jsonResponse({ ok: true, user: sanitizeUser(updated[0] || target) });
  }

  // Sessions & Activity Logs
  if (pathname === '/api/admin/sessions' && method === 'GET') {
    const canViewAll = userHasPermission(user, 'sessions.view');
    const rows = await d1Select<DbAdminSession>(env, 'admin_sessions', {
      where: canViewAll ? undefined : [{ column: 'user_id', op: 'eq', value: user.id }],
      orderBy: { column: 'last_seen_at', dir: 'DESC' },
      limit: canViewAll ? 100 : 50,
    });
    return jsonResponse({ ok: true, sessions: rows.map((s) => sanitizeSession(s, session.session_ref)) });
  }

  if (pathname === '/api/admin/login-activity' && method === 'GET') {
    const denied = requirePermissionResponse(user, 'audit.view');
    if (denied) return denied;
    const rows = await d1Select<Record<string, unknown>>(env, 'admin_login_activity', {
      orderBy: { column: 'timestamp_utc', dir: 'DESC' },
      limit: 100,
    });
    return jsonResponse({ ok: true, events: rows });
  }

  if (pathname === '/api/admin/audit-logs' && method === 'GET') {
    const denied = requirePermissionResponse(user, 'audit.view');
    if (denied) return denied;
    const rows = await d1Select<Record<string, unknown>>(env, 'admin_audit_logs', {
      orderBy: { column: 'sequence', dir: 'DESC' },
      limit: 150,
    });
    return jsonResponse({ ok: true, logs: rows });
  }

  if (pathname === '/api/admin/audit-logs/event' && method === 'POST') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    await appendAuditLog(env, request, user, {
      action: cleanStr(parsed.data.action || 'admin_event', 80),
      module: cleanStr(parsed.data.module || 'admin', 60),
      targetType: cleanStr(parsed.data.targetType || 'resource', 60),
      targetId: cleanStr(parsed.data.targetId, 120) || null,
      summary: cleanStr(parsed.data.summary || 'Admin action', 300),
      sessionRef: session.session_ref,
    });
    return jsonResponse({ ok: true });
  }

  if (pathname === '/api/admin/submissions' && method === 'GET') {
    const canEnq = userHasPermission(user, 'enquiries.view');
    const canTkt = userHasPermission(user, 'tickets.view');
    if (!canEnq && !canTkt) return jsonError(403, 'Permission denied.');
    const { data } = await loadCmsState(env);
    return jsonResponse({
      ok: true,
      enquiries: canEnq ? data.enquiries : [],
      tickets: canTkt ? data.tickets : [],
    });
  }

  // -------------------------------------------------------------------------
  // 5. Protected Admin CMS Routes (/api/admin/cms/*)
  // -------------------------------------------------------------------------
  if (pathname === '/api/admin/cms/state' && method === 'GET') {
    const { data, meta } = await loadCmsState(env);
    return jsonResponse(buildAdminCmsPayload(data, meta));
  }

  if (pathname === '/api/admin/cms/history' && method === 'GET') {
    const limit = Math.min(150, Math.max(1, Number(url.searchParams.get('limit') || 60)));
    const { meta } = await loadCmsState(env);
    return jsonResponse({ ok: true, history: meta.history.slice(0, limit) });
  }

  if (pathname === '/api/admin/cms/settings' && method === 'PUT') {
    const denied = requirePermissionResponse(user, 'settings.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const incoming = (parsed.data.data || {}) as Record<string, unknown>;
    const committed = await commitCmsMutation(
      env,
      'settings',
      actor,
      {
        summary: 'Updated site contact details & settings.',
        expectedVersion: parsed.data.expectedVersion !== undefined ? Number(parsed.data.expectedVersion) : undefined,
      },
      (draft) => {
        draft.settings = { ...draft.settings, ...incoming };
        return draft.settings;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  if (pathname === '/api/admin/cms/seo' && method === 'PUT') {
    const denied = requirePermissionResponse(user, 'seo.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const incoming = (parsed.data.data || {}) as Record<string, unknown>;
    const committed = await commitCmsMutation(
      env,
      'seo',
      actor,
      {
        summary: 'Updated global SEO metadata.',
        expectedVersion: parsed.data.expectedVersion !== undefined ? Number(parsed.data.expectedVersion) : undefined,
      },
      (draft) => {
        draft.seo = { ...draft.seo, ...incoming };
        return draft.seo;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  const poMatch = pathname.match(/^\/api\/admin\/cms\/page-overrides\/(.+)$/);
  if (poMatch && (method === 'PUT' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const routeId = decodeSeg(poMatch[1]) as PageRoute;
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'pageOverrides',
        actor,
        { targetId: routeId, summary: `Reset page overrides for ${routeId}.` },
        (draft) => {
          delete draft.pageOverrides[routeId];
          return draft.pageOverrides;
        }
      );
      return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const incoming = (parsed.data.data || {}) as PageContentOverride;
    const committed = await commitCmsMutation(
      env,
      'pageOverrides',
      actor,
      { targetId: routeId, summary: `Updated visual page content for ${routeId}.` },
      (draft) => {
        draft.pageOverrides[routeId] = { ...(draft.pageOverrides[routeId] || {}), ...incoming };
        return draft.pageOverrides[routeId]!;
      }
    );
    return jsonResponse({
      ok: true,
      data: committed.data.pageOverrides,
      savedOverride: committed.result,
      version: committed.version,
      updatedAt: committed.updatedAt,
    });
  }

  if (pathname === '/api/admin/cms/home-sections' && method === 'PUT') {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const list = parsed.data.data as HomeSectionConfig[];
    if (!Array.isArray(list)) return jsonError(422, 'Home sections must be an array.');
    const committed = await commitCmsMutation(
      env,
      'homeSections',
      actor,
      { summary: 'Updated homepage section order/visibility.' },
      (draft) => {
        draft.homeSections = list;
        return draft.homeSections;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  const pageMatch = pathname.match(/^\/api\/admin\/cms\/pages\/(.+)$/);
  if (pageMatch && method === 'PATCH') {
    const denied = requirePermissionResponse(user, 'pages.manage');
    if (denied) return denied;
    const routeId = decodeSeg(pageMatch[1]) as PageRoute;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const published = Boolean(parsed.data.published);
    const committed = await commitCmsMutation(
      env,
      'pages',
      actor,
      { targetId: routeId, summary: `${published ? 'Published' : 'Unpublished'} page ${routeId}.` },
      (draft) => {
        draft.pages = draft.pages.map((p) => (p.id === routeId ? { ...p, published } : p));
        return draft.pages;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Portfolio CRUD
  if (pathname === '/api/admin/cms/portfolio' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = (parsed.data.data || {}) as Partial<PortfolioItem>;
    const item: PortfolioItem = {
      id: generateId('pf'),
      category: b.category === 'web' || b.category === 'custom' ? b.category : 'apps',
      kicker: cleanStr(b.kicker, 100),
      title: cleanStr(b.title, 180),
      description: cleanStr(b.description, 1500),
      tag: cleanStr(b.tag, 60),
      image: cleanStr(b.image, 500) || '/assets/images/hero_workplace.jpg',
      imageAlt: cleanStr(b.imageAlt || b.title, 180),
    };
    const committed = await commitCmsMutation(
      env,
      'portfolio',
      actor,
      { targetId: item.id, summary: `Added portfolio item: ${item.title}` },
      (draft) => {
        draft.portfolio.unshift(item);
        return item;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt }, 201);
  }

  const pfMatch = pathname.match(/^\/api\/admin\/cms\/portfolio\/([^/]+)$/);
  if (pfMatch && (method === 'PUT' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const id = decodeSeg(pfMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'portfolio',
        actor,
        { targetId: id, summary: `Deleted portfolio item ${id}` },
        (draft) => {
          draft.portfolio = draft.portfolio.filter((p) => p.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const patch = (parsed.data.data || {}) as Partial<PortfolioItem>;
    const committed = await commitCmsMutation(
      env,
      'portfolio',
      actor,
      { targetId: id, summary: `Updated portfolio item ${id}` },
      (draft) => {
        const idx = draft.portfolio.findIndex((p) => p.id === id);
        if (idx < 0) return null;
        draft.portfolio[idx] = { ...draft.portfolio[idx], ...patch, id };
        return draft.portfolio[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Portfolio item not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Blog Articles CRUD
  if (pathname === '/api/admin/cms/articles' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = (parsed.data.data || {}) as Partial<BlogArticle>;
    const title = cleanStr(b.title, 220);
    const article: BlogArticle = {
      id: generateId('blog'),
      topic: b.topic === 'hrm' || b.topic === 'software' || b.topic === 'digital' ? b.topic : 'support',
      date: cleanStr(b.date, 40) || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      categoryLabel: cleanStr(b.categoryLabel || 'Insights', 60),
      title,
      excerpt: cleanStr(b.excerpt, 600),
      contentHtml: b.contentHtml ? sanitizeRichHtml(String(b.contentHtml)) : undefined,
      status: b.status === 'Draft' ? 'Draft' : 'Published',
      slug: cleanStr(b.slug || slugifyText(title), 140),
      metaTitle: cleanStr(b.metaTitle, 160) || undefined,
      metaDescription: cleanStr(b.metaDescription, 260) || undefined,
      image: cleanStr(b.image, 500) || '/assets/images/blog_technology.jpg',
      imageAlt: cleanStr(b.imageAlt || title, 180),
      ctaLabel: cleanStr(b.ctaLabel || 'Read More →', 60),
      targetRoute: (b.targetRoute || 'blog') as PageRoute,
      targetAnchor: cleanStr(b.targetAnchor, 80) || undefined,
      featured: Boolean(b.featured),
    };
    const committed = await commitCmsMutation(
      env,
      'articles',
      actor,
      { targetId: article.id, summary: `Created blog article: ${article.title}` },
      (draft) => {
        draft.articles.unshift(article);
        return article;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt }, 201);
  }

  const artMatch = pathname.match(/^\/api\/admin\/cms\/articles\/([^/]+)$/);
  if (artMatch && (method === 'PUT' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const id = decodeSeg(artMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'articles',
        actor,
        { targetId: id, summary: `Deleted blog article ${id}` },
        (draft) => {
          draft.articles = draft.articles.filter((a) => a.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const patch = (parsed.data.data || {}) as Partial<BlogArticle>;
    if (patch.contentHtml !== undefined) patch.contentHtml = sanitizeRichHtml(String(patch.contentHtml));
    const committed = await commitCmsMutation(
      env,
      'articles',
      actor,
      { targetId: id, summary: `Updated blog article ${id}` },
      (draft) => {
        const idx = draft.articles.findIndex((a) => a.id === id);
        if (idx < 0) return null;
        draft.articles[idx] = { ...draft.articles[idx], ...patch, id };
        return draft.articles[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Article not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Media Library
  if (pathname === '/api/admin/cms/media/upload' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'content.media');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const dataUrl = String(parsed.data.dataUrl || '');
    if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(dataUrl)) {
      return jsonError(422, 'Upload a valid PNG, JPG, WebP, or GIF image.');
    }
    if (dataUrl.length > 1_800_000) {
      return jsonError(422, 'Image is too large for serverless storage. Keep images under 1.2 MB.');
    }
    const mimeMatch = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/i);
    const mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/png';
    const asset: MediaAsset = {
      id: generateId('med'),
      name: cleanStr(parsed.data.name || 'Uploaded Image', 120),
      url: dataUrl,
      alt: cleanStr(parsed.data.alt || parsed.data.name || 'Image', 180),
      category: 'uploaded',
      mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    const committed = await commitCmsMutation(
      env,
      'mediaLibrary',
      actor,
      { targetId: asset.id, summary: `Uploaded media: ${asset.name}` },
      (draft) => {
        draft.mediaLibrary.unshift(asset);
        return asset;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt }, 201);
  }

  const mediaReplaceMatch = pathname.match(/^\/api\/admin\/cms\/media\/([^/]+)\/replace$/);
  if (mediaReplaceMatch && method === 'PUT') {
    const denied = requirePermissionResponse(user, 'content.media');
    if (denied) return denied;
    const id = decodeSeg(mediaReplaceMatch[1]);
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const dataUrl = String(parsed.data.dataUrl || '');
    if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(dataUrl)) {
      return jsonError(422, 'Upload a valid PNG, JPG, WebP, or GIF image.');
    }
    const committed = await commitCmsMutation(
      env,
      'mediaLibrary',
      actor,
      { targetId: id, summary: `Replaced media asset ${id}` },
      (draft) => {
        const idx = draft.mediaLibrary.findIndex((m) => m.id === id);
        if (idx < 0) return null;
        draft.mediaLibrary[idx] = {
          ...draft.mediaLibrary[idx],
          url: dataUrl,
          name: parsed.data.name ? cleanStr(parsed.data.name, 120) : draft.mediaLibrary[idx].name,
        };
        return draft.mediaLibrary[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Media asset not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  const mediaMatch = pathname.match(/^\/api\/admin\/cms\/media\/([^/]+)$/);
  if (mediaMatch && (method === 'PATCH' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'content.media');
    if (denied) return denied;
    const id = decodeSeg(mediaMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'mediaLibrary',
        actor,
        { targetId: id, summary: `Deleted media asset ${id}` },
        (draft) => {
          draft.mediaLibrary = draft.mediaLibrary.filter((m) => m.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const patch = (parsed.data.data || {}) as Partial<MediaAsset>;
    const committed = await commitCmsMutation(
      env,
      'mediaLibrary',
      actor,
      { targetId: id, summary: `Updated media asset ${id}` },
      (draft) => {
        const idx = draft.mediaLibrary.findIndex((m) => m.id === id);
        if (idx < 0) return null;
        draft.mediaLibrary[idx] = { ...draft.mediaLibrary[idx], ...patch, id };
        return draft.mediaLibrary[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Media asset not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Enquiries Admin
  const enqMatch = pathname.match(/^\/api\/admin\/cms\/enquiries\/([^/]+)$/);
  if (enqMatch && (method === 'PATCH' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'enquiries.manage');
    if (denied) return denied;
    const id = decodeSeg(enqMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'enquiries',
        actor,
        { targetId: id, summary: `Deleted enquiry ${id}` },
        (draft) => {
          draft.enquiries = draft.enquiries.filter((e) => e.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const status = String(parsed.data.status || '');
    if (!VALID_ENQUIRY_STATUSES.has(status)) return jsonError(422, 'Invalid enquiry status.');
    const committed = await commitCmsMutation(
      env,
      'enquiries',
      actor,
      { targetId: id, summary: `Updated enquiry ${id} to ${status}` },
      (draft) => {
        const idx = draft.enquiries.findIndex((e) => e.id === id);
        if (idx < 0) return null;
        draft.enquiries[idx] = { ...draft.enquiries[idx], status: status as EnquiryItem['status'] };
        return draft.enquiries[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Enquiry not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Tickets Admin
  if (pathname === '/api/admin/cms/tickets' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'tickets.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = (parsed.data.data || {}) as Partial<SupportTicket>;
    const ticket: SupportTicket = {
      id: `#SUP-${Math.floor(1000 + Math.random() * 9000)}`,
      system: cleanStr(b.system || 'General Support', 120),
      channel: VALID_CHANNELS.has(String(b.channel)) ? (b.channel as ContactChannel) : 'Email',
      status: 'Open',
      requester: cleanStr(b.requester, 120) || undefined,
      company: cleanStr(b.company, 120) || undefined,
      email: cleanStr(b.email, 160) || undefined,
      urgency: cleanStr(b.urgency, 80) || undefined,
      description: cleanStr(b.description, 2000) || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const committed = await commitCmsMutation(
      env,
      'tickets',
      actor,
      { targetId: ticket.id, summary: `Created support ticket ${ticket.id}` },
      (draft) => {
        draft.tickets.unshift(ticket);
        return ticket;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt }, 201);
  }

  const tktMatch = pathname.match(/^\/api\/admin\/cms\/tickets\/([^/]+)$/);
  if (tktMatch && (method === 'PATCH' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'tickets.manage');
    if (denied) return denied;
    const id = decodeSeg(tktMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'tickets',
        actor,
        { targetId: id, summary: `Deleted support ticket ${id}` },
        (draft) => {
          draft.tickets = draft.tickets.filter((t) => t.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const status = parsed.data.status === 'Resolved' ? 'Resolved' : 'Open';
    const committed = await commitCmsMutation(
      env,
      'tickets',
      actor,
      { targetId: id, summary: `Marked ticket ${id} as ${status}` },
      (draft) => {
        const idx = draft.tickets.findIndex((t) => t.id === id);
        if (idx < 0) return null;
        draft.tickets[idx] = { ...draft.tickets[idx], status };
        return draft.tickets[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Support ticket not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Payments & Gateway Admin
  if (pathname === '/api/admin/cms/payments' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'payments.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = (parsed.data.data || {}) as Partial<PaymentRecord>;
    const rec: PaymentRecord = {
      id: generateId('PAY'),
      purpose: b.purpose === 'product' || b.purpose === 'support' ? b.purpose : 'invoice',
      item: cleanStr(b.item || 'Invoice', 180),
      tier: cleanStr(b.tier || 'Standard', 120),
      method: b.method === 'upi' || b.method === 'netbanking' || b.method === 'transfer' ? b.method : 'card',
      billingName: cleanStr(b.billingName, 140),
      billingEmail: cleanStr(b.billingEmail, 160).toLowerCase(),
      amount: cleanStr(b.amount, 60),
      status: VALID_PAYMENT_STATUSES.has(String(b.status)) ? (b.status as PaymentStatus) : 'Pending',
      reference: cleanStr(b.reference, 120) || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const committed = await commitCmsMutation(
      env,
      'payments',
      actor,
      { targetId: rec.id, summary: `Logged payment ${rec.id}` },
      (draft) => {
        draft.payments.unshift(rec);
        return rec;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt }, 201);
  }

  const payMatch = pathname.match(/^\/api\/admin\/cms\/payments\/([^/]+)$/);
  if (payMatch && (method === 'PATCH' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'payments.manage');
    if (denied) return denied;
    const id = decodeSeg(payMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'payments',
        actor,
        { targetId: id, summary: `Deleted payment ${id}` },
        (draft) => {
          draft.payments = draft.payments.filter((p) => p.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const status = String(parsed.data.status || '');
    if (!VALID_PAYMENT_STATUSES.has(status)) return jsonError(422, 'Invalid payment status.');
    const committed = await commitCmsMutation(
      env,
      'payments',
      actor,
      { targetId: id, summary: `Updated payment ${id} status to ${status}` },
      (draft) => {
        const idx = draft.payments.findIndex((p) => p.id === id);
        if (idx < 0) return null;
        draft.payments[idx] = { ...draft.payments[idx], status: status as PaymentStatus };
        return draft.payments[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Payment record not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  if (pathname === '/api/admin/cms/payment-gateway' && method === 'PUT') {
    const denied = requirePermissionResponse(user, 'payments.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const incoming = (parsed.data.data || {}) as Partial<PaymentGatewayConfig>;
    const committed = await commitCmsMutation(
      env,
      'paymentGateway',
      actor,
      { summary: 'Updated payment gateway configuration.' },
      (draft) => {
        draft.paymentGateway = { ...draft.paymentGateway, ...incoming };
        return draft.paymentGateway;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Subscribers Admin
  if (pathname === '/api/admin/cms/subscribers' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'payments.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const email = cleanStr(parsed.data.email, 160).toLowerCase();
    if (!isValidEmail(email)) return jsonError(422, 'Enter a valid email address.');
    const committed = await commitCmsMutation(
      env,
      'subscribers',
      actor,
      { targetId: email, summary: `Added subscriber ${email}` },
      (draft) => {
        if (!draft.subscribers.includes(email)) draft.subscribers.unshift(email);
        return email;
      }
    );
    return jsonResponse({ ok: true, email, version: committed.version, updatedAt: committed.updatedAt }, 201);
  }

  const subMatch = pathname.match(/^\/api\/admin\/cms\/subscribers\/(.+)$/);
  if (subMatch && method === 'DELETE') {
    const denied = requirePermissionResponse(user, 'payments.manage');
    if (denied) return denied;
    const email = decodeSeg(subMatch[1]).toLowerCase();
    const committed = await commitCmsMutation(
      env,
      'subscribers',
      actor,
      { targetId: email, summary: `Removed subscriber ${email}` },
      (draft) => {
        draft.subscribers = draft.subscribers.filter((s) => s.toLowerCase() !== email);
        return email;
      }
    );
    return jsonResponse({ ok: true, email, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Careers Admin
  if (pathname === '/api/admin/cms/careers/openings' && method === 'POST') {
    const denied = requirePermissionResponse(user, 'careers.manage');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = (parsed.data.data || {}) as Partial<JobOpening>;
    const job: JobOpening = {
      id: generateId('JOB'),
      title: cleanStr(b.title, 140),
      department: b.department || 'Engineering',
      location: cleanStr(b.location || 'Remote / Jamshedpur', 120),
      workMode: b.workMode || 'Remote',
      employmentType: b.employmentType || 'Full-Time',
      experience: cleanStr(b.experience || '1–3 years', 60),
      summary: cleanStr(b.summary, 1000),
      requirements: Array.isArray(b.requirements) ? b.requirements.map((x) => cleanStr(x, 200)) : [],
      active: b.active !== false,
      postedAt: new Date().toISOString().slice(0, 10),
    };
    const committed = await commitCmsMutation(
      env,
      'jobOpenings',
      actor,
      { targetId: job.id, summary: `Added job opening: ${job.title}` },
      (draft) => {
        draft.jobOpenings.unshift(job);
        return job;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt }, 201);
  }

  const jobMatch = pathname.match(/^\/api\/admin\/cms\/careers\/openings\/([^/]+)$/);
  if (jobMatch && (method === 'PUT' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'careers.manage');
    if (denied) return denied;
    const id = decodeSeg(jobMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'jobOpenings',
        actor,
        { targetId: id, summary: `Deleted job opening ${id}` },
        (draft) => {
          draft.jobOpenings = draft.jobOpenings.filter((j) => j.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const patch = (parsed.data.data || {}) as Partial<JobOpening>;
    const committed = await commitCmsMutation(
      env,
      'jobOpenings',
      actor,
      { targetId: id, summary: `Updated job opening ${id}` },
      (draft) => {
        const idx = draft.jobOpenings.findIndex((j) => j.id === id);
        if (idx < 0) return null;
        draft.jobOpenings[idx] = { ...draft.jobOpenings[idx], ...patch, id };
        return draft.jobOpenings[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Job opening not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  const appMatch = pathname.match(/^\/api\/admin\/cms\/careers\/applications\/([^/]+)$/);
  if (appMatch && (method === 'PATCH' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'careers.manage');
    if (denied) return denied;
    const id = decodeSeg(appMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'jobApplications',
        actor,
        { targetId: id, summary: `Deleted job application ${id}` },
        (draft) => {
          draft.jobApplications = draft.jobApplications.filter((a) => a.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const status = String(parsed.data.status || '');
    if (!VALID_APP_STATUSES.has(status)) return jsonError(422, 'Invalid application status.');
    const committed = await commitCmsMutation(
      env,
      'jobApplications',
      actor,
      { targetId: id, summary: `Updated application ${id} to ${status}` },
      (draft) => {
        const idx = draft.jobApplications.findIndex((a) => a.id === id);
        if (idx < 0) return null;
        draft.jobApplications[idx] = { ...draft.jobApplications[idx], status: status as ApplicationStatus };
        return draft.jobApplications[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Application not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Feedback & Testimonials Admin
  if (pathname === '/api/admin/cms/feedback-settings' && method === 'PUT') {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const allowAnonymous = Boolean((parsed.data.data as { allowAnonymous?: boolean })?.allowAnonymous);
    const committed = await commitCmsMutation(
      env,
      'feedbackSettings',
      actor,
      { summary: `Updated feedback settings (allowAnonymous: ${allowAnonymous}).` },
      (draft) => {
        draft.feedbackSettings = { allowAnonymous };
        return draft.feedbackSettings;
      }
    );
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  const testMatch = pathname.match(/^\/api\/admin\/cms\/testimonials\/([^/]+)$/);
  if (testMatch && (method === 'PUT' || method === 'DELETE')) {
    const denied = requirePermissionResponse(user, 'content.edit');
    if (denied) return denied;
    const id = decodeSeg(testMatch[1]);
    if (method === 'DELETE') {
      const committed = await commitCmsMutation(
        env,
        'testimonials',
        actor,
        { targetId: id, summary: `Deleted testimonial ${id}` },
        (draft) => {
          draft.testimonials = draft.testimonials.filter((t) => t.id !== id);
          return id;
        }
      );
      return jsonResponse({ ok: true, id, version: committed.version, updatedAt: committed.updatedAt });
    }
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const patch = (parsed.data.data || {}) as Partial<TestimonialItem>;
    const committed = await commitCmsMutation(
      env,
      'testimonials',
      actor,
      { targetId: id, summary: `Updated testimonial ${id}` },
      (draft) => {
        const idx = draft.testimonials.findIndex((t) => t.id === id);
        if (idx < 0) return null;
        const cur = draft.testimonials[idx];
        draft.testimonials[idx] = {
          ...cur,
          ...patch,
          id,
          status:
            patch.status && VALID_TESTIMONIAL_STATUSES.has(patch.status)
              ? (patch.status as TestimonialStatus)
              : cur.status,
          verificationStatus:
            patch.verificationStatus && VALID_VERIFICATION_STATUSES.has(patch.verificationStatus)
              ? (patch.verificationStatus as TestimonialVerificationStatus)
              : cur.verificationStatus,
          moderatedAt: new Date().toISOString(),
          moderatedBy: user.email,
        };
        return draft.testimonials[idx];
      }
    );
    if (!committed.result) return jsonError(404, 'Testimonial not found.');
    return jsonResponse({ ok: true, data: committed.result, version: committed.version, updatedAt: committed.updatedAt });
  }

  // Reset CMS Demo Data (Super Admin only)
  if (pathname === '/api/admin/cms/reset-defaults' && method === 'POST') {
    if (user.role !== 'super_admin') {
      return jsonError(403, 'Only a Super Administrator can reset CMS defaults.');
    }
    const data = buildBaselineCmsData();
    const meta = buildBaselineCmsMeta(user.email);
    await d1Upsert(env, 'app_cms_state', { id: 1, data, meta, updated_at: meta.updatedAt }, 'id');
    return jsonResponse({ ok: true, state: buildAdminCmsPayload(data, meta), updatedAt: meta.updatedAt });
  }

  // -------------------------------------------------------------------------
  // 6. AI Content Studio (uses GEMINI_API_KEY Cloudflare secret if configured)
  // -------------------------------------------------------------------------
  if (pathname.startsWith('/api/ai/') && method === 'POST') {
    const denied = requirePermissionResponse(user, 'content.ai');
    if (denied) return denied;
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return parsed.response;
    const b = parsed.data;

    if (pathname === '/api/ai/write') {
      const topic = cleanStr(b.topic, 300);
      if (!topic) return jsonError(422, 'Please enter a topic or prompt.');
      return callGeminiJson(
        env,
        'You are an expert B2B software copywriter for Global Infosoft. Return JSON with keys: title, excerpt, contentHtml, categoryLabel, ctaLabel, slug, metaTitle, metaDescription.',
        `Write ${cleanStr(b.kind || 'blog', 40)} content in ${cleanStr(b.language || 'English', 40)} with ${cleanStr(b.tone || 'Professional', 40)} tone about: "${topic}".`,
        true
      );
    }
    if (pathname === '/api/ai/rewrite') {
      const text = cleanStr(b.text, 8000);
      if (!text) return jsonError(422, 'Please enter text to rewrite.');
      return callGeminiJson(
        env,
        'You are a bilingual (English/Hindi) editor. Output only the rewritten text with no commentary.',
        `Mode: ${cleanStr(b.mode || 'professional', 40)}\n\nInput:\n${text}`,
        false
      );
    }
    if (pathname === '/api/ai/seo') {
      const title = cleanStr(b.title, 300);
      const content = cleanStr(b.content, 3000);
      return callGeminiJson(
        env,
        'Return JSON with keys: metaTitle, metaDescription, slug, keywords.',
        `Generate SEO metadata for Global Infosoft.\nTitle: ${title}\nContent: ${content}`,
        true
      );
    }
    if (pathname === '/api/ai/alt-text') {
      const contextText = cleanStr(b.context, 400);
      if (!contextText) return jsonError(422, 'Provide image context.');
      return callGeminiJson(
        env,
        'Write concise SEO alt-text (8-16 words, no quotes).',
        `Describe this image for Global Infosoft: ${contextText}`,
        false
      );
    }
  }

  return jsonError(404, 'API endpoint not found.', 'NOT_FOUND');
}

export async function onRequest(context: CfContext): Promise<Response> {
  try {
    return await routeApi(context);
  } catch (err) {
    return mapCmsError(err);
  }
}
