/**
 * Global Infosoft — Authoritative Server-Side CMS, Media & Operations Routes.
 *
 * Mounts:
 *  - Public routes at /api/cms/* (published-only read with ETag + validated public submissions)
 *  - Protected admin routes at /api/admin/cms/* (requireAdminAuth + RBAC + optimistic concurrency + audit log)
 */
import crypto from 'node:crypto';
import express, { type Request, type RequestHandler, type Response } from 'express';
import {
  CmsDataStore,
  ConflictError,
  NotFoundError,
  ValidationError,
  isSafeHttpOrHashUrl,
  isValidImageUrl,
  type CmsCollectionKey,
} from './cmsStore.ts';
import { SecurityDataStore, getTrustedClientIp, userHasPermission } from './security.ts';
import {
  CUSTOMER_TYPES,
  FEEDBACK_SERVICE_CATEGORIES,
  TESTIMONIAL_STATUSES,
  VERIFICATION_STATUSES,
  formatPublicDisplayName,
} from '../src/data/feedbackOptions.ts';
import type {
  ApplicationStatus,
  BlogArticle,
  ContactChannel,
  CustomerType,
  DisplayNamePreference,
  EnquiryItem,
  FeedbackServiceCategory,
  HomeSectionConfig,
  HomeSectionId,
  JobApplication,
  JobOpening,
  MediaAsset,
  PageContentOverride,
  PageRoute,
  PaymentGatewayConfig,
  PaymentGatewayProvider,
  PaymentRecord,
  PaymentStatus,
  PortfolioItem,
  SeoSettings,
  SiteSettings,
  SupportTicket,
  TestimonialItem,
  TestimonialStatus,
  TestimonialVerificationStatus,
} from '../src/types.ts';

const VALID_CUSTOMER_TYPES = new Set<CustomerType>(CUSTOMER_TYPES);
const VALID_DISPLAY_PREFS = new Set<DisplayNamePreference>([
  'full_name',
  'first_name',
  'first_name_initial',
  'anonymous',
]);
const VALID_FEEDBACK_CATS = new Set<FeedbackServiceCategory>(
  FEEDBACK_SERVICE_CATEGORIES.map((c) => c.id)
);
const VALID_TESTIMONIAL_STATUSES = new Set<TestimonialStatus>(TESTIMONIAL_STATUSES);
const VALID_VERIFICATION_STATUSES = new Set<TestimonialVerificationStatus>(VERIFICATION_STATUSES);

const VALID_PAGE_ROUTES = new Set<string>([
  'home', 'about', 'services', 'products', 'industries', 'portfolio', 'blog', 'contact',
  'support', 'payments', 'careers', 'feedback', 'website-development', 'custom-software-development',
  'crm-erp-development', 'ecommerce-development', 'mobile-app-development',
  'school-management-software', 'digital-marketing', 'tech-support', 'laravel-development',
  'software-development-for-usa', 'software-development-for-canada',
  'software-development-for-uk', 'software-development-for-uae',
  'tech-support/usa', 'tech-support/canada', 'tech-support/australia',
  'tech-support/uk', 'tech-support/uae',
]);

const VALID_HOME_SECTIONS = new Set<HomeSectionId>([
  'hero', 'about', 'services', 'products', 'why', 'industries', 'process', 'portfolio', 'cta', 'blog',
]);

const VALID_CHANNELS = new Set<ContactChannel>(['Email', 'WhatsApp', 'Video Call']);
const VALID_ENQUIRY_STATUSES = new Set<EnquiryItem['status']>(['New', 'Scheduled', 'Call Booked', 'Replied']);
const VALID_APP_STATUSES = new Set<ApplicationStatus>(['New', 'Shortlisted', 'Interview', 'Hired', 'Rejected']);
const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>(['Paid', 'Pending', 'Failed', 'Refunded']);
const VALID_PROVIDERS = new Set<PaymentGatewayProvider>(['cashfree', 'payu', 'paypal', 'manual']);
const VALID_CURRENCIES = new Set<PaymentGatewayConfig['currency']>(['INR', 'USD', 'GBP', 'CAD', 'AED']);
const VALID_MEDIA_CATS = new Set<MediaAsset['category']>(['brand', 'service', 'industry', 'hero', 'uploaded']);
const VALID_PORTFOLIO_CATS = new Set<PortfolioItem['category']>(['web', 'custom', 'apps']);
const VALID_BLOG_TOPICS = new Set<BlogArticle['topic']>(['hrm', 'software', 'digital', 'support']);
const VALID_DEPTS = new Set<JobOpening['department']>([
  'Engineering', 'Product & Design', 'Marketing & SEO', 'Technical Support', 'Sales & Growth',
]);
const VALID_WORK_MODES = new Set<JobOpening['workMode']>(['Remote', 'Hybrid', 'On-site']);
const VALID_EMP_TYPES = new Set<JobOpening['employmentType']>(['Full-Time', 'Part-Time', 'Contract', 'Internship']);

function sanitizeRichHtmlServer(input: string): string {
  let html = String(input || '');
  html = html.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|base)[\s\S]*?<\/\1>/gi, '');
  html = html.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|meta|link|base)[^>]*\/?>/gi, '');
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript|data:text\/html)[^'"]*\2/gi, '$1="#"');
  return html.slice(0, 120_000);
}

function slugifyServer(text: string): string {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function cleanStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function actorFromReq(req: Request): { email: string; name: string } {
  const user = req.adminAuth?.user;
  return {
    email: user?.email || 'system',
    name: user?.name || 'Administrator',
  };
}

function expectedVersionFromReq(req: Request): number | undefined {
  const raw = req.body?.expectedVersion ?? req.headers['if-match'];
  if (raw === undefined || raw === null || raw === '') return undefined;
  const num = Number(String(raw).replace(/"/g, ''));
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

function sendCmsError(res: Response, err: unknown): void {
  if (err instanceof ValidationError) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: err.message,
      fieldErrors: err.fieldErrors,
    });
    return;
  }
  if (err instanceof ConflictError) {
    res.status(409).json({
      ok: false,
      code: 'VERSION_CONFLICT',
      error: err.message,
      currentVersion: err.currentVersion,
    });
    return;
  }
  if (err instanceof NotFoundError) {
    res.status(404).json({ ok: false, code: 'NOT_FOUND', error: err.message });
    return;
  }
  console.error('[CMS Persistence]', err instanceof Error ? err.message : err);
  res.status(500).json({
    ok: false,
    code: 'PERSISTENCE_ERROR',
    error: 'Unable to save changes. Please try again.',
  });
}

function auditCms(
  securityStore: SecurityDataStore,
  req: Request,
  entry: {
    action: string;
    module: string;
    targetType: string;
    targetId?: string | null;
    summary: string;
    beforeState?: Record<string, unknown> | null;
    afterState?: Record<string, unknown> | null;
  }
): void {
  const auth = req.adminAuth;
  if (!auth) return;
  try {
    const store = securityStore.load();
    securityStore.appendAuditLog(store, {
      actor: auth.user,
      action: entry.action,
      module: entry.module,
      targetType: entry.targetType,
      targetId: entry.targetId ?? null,
      summary: entry.summary,
      beforeState: entry.beforeState ?? null,
      afterState: entry.afterState ?? null,
      ipAddress: getTrustedClientIp(req),
      approxLocation: auth.session.geo.label,
      browser: `${auth.session.browserName} ${auth.session.browserVersion}`.trim(),
      os: auth.session.os,
      deviceType: auth.session.deviceType,
      sessionRef: auth.session.sessionRef,
      outcome: 'success',
    });
    securityStore.save(store);
  } catch {
    // Do not mask a completed CMS commit if audit write fails unexpectedly
  }
}

export function createCmsRouters(
  cmsStore: CmsDataStore,
  securityStore: SecurityDataStore,
  requireAdminAuth: RequestHandler,
  requirePermission: (perm: Parameters<typeof userHasPermission>[1]) => RequestHandler
) {
  const publicRouter = express.Router();
  const adminRouter = express.Router();

  // Simple rate limiter for public CMS write endpoints
  const publicHits = new Map<string, { count: number; resetAt: number }>();
  const allowPublicWrite = (req: Request, res: Response, maxPer15m = 20): boolean => {
    const ip = getTrustedClientIp(req);
    const now = Date.now();
    const b = publicHits.get(ip);
    if (!b || now > b.resetAt) {
      publicHits.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
      return true;
    }
    if (b.count >= maxPer15m) {
      res.status(429).json({
        ok: false,
        error: 'Too many submissions received recently. Please try again in a few minutes.',
      });
      return false;
    }
    b.count += 1;
    return true;
  };

  // =========================================================================
  // PUBLIC CMS ENDPOINTS (published-only, ETag + must-revalidate)
  // =========================================================================

  publicRouter.get('/public', (req, res) => {
    const { payload, etag } = cmsStore.getPublicSnapshot();
    res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    res.setHeader('ETag', etag);
    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }
    res.json(payload);
  });

  publicRouter.post('/subscribers', async (req, res) => {
    if (!allowPublicWrite(req, res, 15)) return;
    try {
      const clean = cleanStr(req.body?.email, 160).toLowerCase();
      if (!isEmail(clean)) {
        throw new ValidationError('Please enter a valid email address.', { email: 'Enter a valid email address.' });
      }
      const { result, version } = await cmsStore.mutate(
        'subscribers',
        { email: 'public-visitor', name: 'Website Visitor' },
        { targetId: clean, summary: `Newsletter subscriber added (${clean}).`, affectsPublic: false },
        (draft) => {
          if (!draft.subscribers.includes(clean)) {
            draft.subscribers.unshift(clean);
          }
          return clean;
        }
      );
      res.status(201).json({ ok: true, email: result, version });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  publicRouter.post('/payments', async (req, res) => {
    if (!allowPublicWrite(req, res, 15)) return;
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const purpose = body.purpose === 'support' || body.purpose === 'invoice' ? body.purpose : 'product';
      const item = cleanStr(body.item, 180);
      const tier = cleanStr(body.tier, 100) || 'Standard';
      const method =
        body.method === 'card' || body.method === 'netbanking' || body.method === 'transfer'
          ? body.method
          : 'upi';
      const billingName = cleanStr(body.billingName, 140);
      const billingEmail = cleanStr(body.billingEmail, 160).toLowerCase();
      const amount = cleanStr(body.amount, 60);
      const reference = cleanStr(body.reference, 120) || undefined;

      if (!item || !billingName || !isEmail(billingEmail) || !amount) {
        throw new ValidationError('Please complete all required billing details.');
      }

      const { result, version } = await cmsStore.mutate(
        'payments',
        { email: billingEmail, name: billingName },
        { targetId: item, summary: `Checkout payment record logged for ${billingName} (${amount}).`, affectsPublic: false },
        (draft) => {
          const prefix = (draft.paymentGateway?.autoInvoicePrefix || 'TXN-2026').trim();
          const refNum = 8410 + draft.payments.length + Math.floor(Math.random() * 5);
          const record: PaymentRecord = {
            id: `${prefix}-${refNum}`,
            purpose,
            item,
            tier,
            method,
            billingName,
            billingEmail,
            amount,
            status: method === 'transfer' ? 'Pending' : 'Paid',
            reference,
            currency: draft.paymentGateway?.currency || 'INR',
            gateway: draft.paymentGateway?.provider || 'manual',
            createdAt: new Date().toISOString().slice(0, 10),
          };
          draft.payments.unshift(record);
          return record;
        }
      );

      res.status(201).json({ ok: true, data: result, version });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  publicRouter.post('/careers/applications', async (req, res) => {
    if (!allowPublicWrite(req, res, 12)) return;
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const jobId = cleanStr(body.jobId, 80);
      const jobTitle = cleanStr(body.jobTitle, 160);
      const applicantName = cleanStr(body.applicantName, 140);
      const email = cleanStr(body.email, 160).toLowerCase();
      const phone = cleanStr(body.phone, 50);
      const location = cleanStr(body.location, 140);
      const portfolioUrl = cleanStr(body.portfolioUrl, 300) || undefined;
      const coverNote = cleanStr(body.coverNote, 2500);

      if (!applicantName || applicantName.length < 2) {
        throw new ValidationError('Please enter your full name.', { applicantName: 'Required.' });
      }
      if (!isEmail(email)) {
        throw new ValidationError('Please enter a valid email address.', { email: 'Invalid email.' });
      }
      if (!jobTitle) {
        throw new ValidationError('Please choose a role.');
      }
      if (portfolioUrl && !isSafeHttpOrHashUrl(portfolioUrl)) {
        throw new ValidationError('Please enter a valid http/https portfolio URL.', { portfolioUrl: 'Invalid URL.' });
      }

      let resumeFields: Pick<JobApplication, 'resumeName' | 'resumeType' | 'resumeSize' | 'resumeDataUrl'> = {};
      if (body.resumeDataUrl && body.resumeName) {
        const stored = cmsStore.saveUploadedResume(String(body.resumeName), String(body.resumeDataUrl));
        resumeFields = {
          resumeName: stored.safeName,
          resumeType: stored.mimeType,
          resumeSize: stored.size,
          // Store private server file key pointer (never publicly exposed)
          resumeDataUrl: `/api/admin/cms/careers/applications/resume-file/${stored.fileKey}`,
        };
      }

      const { result, version } = await cmsStore.mutate(
        'jobApplications',
        { email, name: applicantName },
        { targetId: jobId || jobTitle, summary: `Job application received from ${applicantName} for ${jobTitle}.`, affectsPublic: false },
        (draft) => {
          const nextNum = 301 + draft.jobApplications.length;
          const app: JobApplication = {
            id: `APP-${nextNum}`,
            jobId: jobId || 'general',
            jobTitle,
            applicantName,
            email,
            phone,
            location,
            portfolioUrl,
            ...resumeFields,
            coverNote,
            status: 'New',
            submittedAt: new Date().toISOString().slice(0, 10),
          };
          // Ensure unique ID even after deletions
          while (draft.jobApplications.some((a) => a.id === app.id)) {
            app.id = `APP-${nextNum}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          }
          draft.jobApplications.unshift(app);
          return { id: app.id, jobTitle: app.jobTitle, status: app.status, submittedAt: app.submittedAt };
        }
      );

      res.status(201).json({ ok: true, data: result, version });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // Public flexible client feedback submission (individual & business customers)
  publicRouter.post('/feedback', async (req, res) => {
    if (!allowPublicWrite(req, res, 10)) return;
    try {
      const b = req.body && typeof req.body === 'object' ? req.body : {};
      const fieldErrors: Record<string, string> = {};

      const customerName = cleanStr(b.customerName, 140);
      if (!customerName || customerName.length < 2) {
        fieldErrors.customerName = 'Please enter your name (required for verification).';
      }

      const email = cleanStr(b.email, 160).toLowerCase();
      if (!isEmail(email)) {
        fieldErrors.email = 'Please enter a valid email address (kept strictly private).';
      }

      const rawType = cleanStr(b.customerType, 80) as CustomerType;
      if (!VALID_CUSTOMER_TYPES.has(rawType)) {
        fieldErrors.customerType = 'Please select a customer type.';
      }

      const country = cleanStr(b.country, 80);
      if (!country) {
        fieldErrors.country = 'Please select or enter your country.';
      }

      const rawCat = cleanStr(b.serviceCategory, 80) as FeedbackServiceCategory;
      if (!VALID_FEEDBACK_CATS.has(rawCat)) {
        fieldErrors.serviceCategory = 'Please choose a service category.';
      }

      const serviceReceived = cleanStr(b.serviceReceived, 120);
      if (!serviceReceived) {
        fieldErrors.serviceReceived = 'Please select the service you received.';
      }

      const ratingNum = Number(b.rating);
      if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        fieldErrors.rating = 'Please select a rating between 1 and 5 stars.';
      }

      const message = cleanStr(b.message, 2000);
      if (!message || message.length < 15) {
        fieldErrors.message = 'Please share a brief review (at least 15 characters).';
      }

      const rawDisplayPref = cleanStr(b.displayPreference || 'full_name', 40) as DisplayNamePreference;
      const displayPreference: DisplayNamePreference = VALID_DISPLAY_PREFS.has(rawDisplayPref)
        ? rawDisplayPref
        : 'full_name';

      const currentSettings = cmsStore.getCurrentStateReadOnly().feedbackSettings;
      if (displayPreference === 'anonymous' && !currentSettings.allowAnonymous) {
        fieldErrors.displayPreference = 'Anonymous submissions are currently disabled by the administrator.';
      }

      // Strictly optional fields — never compulsory for individual or personal customers
      const publicDisplayName = cleanStr(b.publicDisplayName, 140) || undefined;
      const designation = cleanStr(b.designation, 120) || undefined;
      const companyName = cleanStr(b.companyName, 140) || undefined;
      const city = cleanStr(b.city, 100) || undefined;
      const publicationConsent = Boolean(b.publicationConsent);

      if (Object.keys(fieldErrors).length > 0) {
        throw new ValidationError('Please correct the highlighted fields.', fieldErrors);
      }

      // Optional persistent profile photo (validated via magic bytes, never saved as blob: or inline base64)
      let profilePhotoUrl: string | undefined;
      if (typeof b.profilePhotoDataUrl === 'string' && b.profilePhotoDataUrl.trim()) {
        const storedPhoto = cmsStore.saveUploadedImage(b.profilePhotoDataUrl.trim());
        profilePhotoUrl = storedPhoto.url;
      }

      const contextPrimaryLabel = cleanStr(b.contextDetails?.primaryLabel, 80) || undefined;
      const contextPrimaryValue = cleanStr(b.contextDetails?.primaryValue, 140) || undefined;
      const contextSecondaryLabel = cleanStr(b.contextDetails?.secondaryLabel, 80) || undefined;
      const contextSecondaryValue = cleanStr(b.contextDetails?.secondaryValue, 180) || undefined;
      const hasContext = Boolean(contextPrimaryValue || contextSecondaryValue);

      const nowIso = new Date().toISOString();
      const { result, version } = await cmsStore.mutate(
        'testimonials',
        { email, name: customerName },
        {
          targetId: serviceReceived,
          summary: `New customer feedback submitted (${rawType} — ${serviceReceived}).`,
          affectsPublic: false,
        },
        (draft) => {
          const id = `REV-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          const item: TestimonialItem = {
            id,
            customerName,
            publicDisplayName,
            displayPreference,
            customerType: rawType,
            designation,
            companyName,
            country,
            city,
            email,
            profilePhotoUrl,
            serviceCategory: rawCat,
            serviceReceived,
            contextDetails: hasContext
              ? {
                  primaryLabel: contextPrimaryLabel,
                  primaryValue: contextPrimaryValue,
                  secondaryLabel: contextSecondaryLabel,
                  secondaryValue: contextSecondaryValue,
                }
              : undefined,
            rating: ratingNum,
            message,
            publicationConsent,
            consentTimestamp: publicationConsent ? nowIso : undefined,
            verificationStatus: 'Unverified',
            status: 'Pending Review',
            featured: false,
            submittedAt: nowIso.slice(0, 10),
          };
          draft.testimonials.unshift(item);
          return {
            id: item.id,
            status: item.status,
            displayPreview: formatPublicDisplayName(
              item.customerName,
              item.displayPreference,
              item.publicDisplayName
            ),
            publicationConsent: item.publicationConsent,
            submittedAt: item.submittedAt,
          };
        }
      );

      res.status(201).json({ ok: true, data: result, version });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // =========================================================================
  // PROTECTED ADMIN CMS ENDPOINTS (no-store + RBAC + atomic commits + audit)
  // =========================================================================

  adminRouter.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    next();
  });

  adminRouter.use(requireAdminAuth);

  adminRouter.get('/state', (req, res) => {
    const user = req.adminAuth!.user;
    res.json(
      cmsStore.getAdminState({
        enquiries: userHasPermission(user, 'enquiries.view'),
        tickets: userHasPermission(user, 'tickets.view'),
        payments: userHasPermission(user, 'payments.view'),
        careers: userHasPermission(user, 'careers.view'),
        articlesDrafts: userHasPermission(user, 'content.edit') || userHasPermission(user, 'pages.manage'),
        testimonials:
          userHasPermission(user, 'content.edit') ||
          userHasPermission(user, 'enquiries.view') ||
          userHasPermission(user, 'overview.view'),
      })
    );
  });

  adminRouter.get('/history', requirePermission('audit.view'), (req, res) => {
    const limit = Number(req.query.limit || 60);
    res.json({ ok: true, history: cmsStore.getHistory(limit) });
  });

  // --- Site Settings ---
  adminRouter.put('/settings', requirePermission('settings.manage'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const email = cleanStr(b?.email, 160);
      const supportEmail = cleanStr(b?.supportEmail, 160);
      const videoCallLink = cleanStr(b?.videoCallLink, 300);

      const fieldErrors: Record<string, string> = {};
      if (!isEmail(email)) fieldErrors.email = 'Enter a valid primary email address.';
      if (!isEmail(supportEmail)) fieldErrors.supportEmail = 'Enter a valid support email address.';
      const isPlaceholderLink = /^\[.*\]$/.test(videoCallLink);
      if (videoCallLink && !isPlaceholderLink && !isSafeHttpOrHashUrl(videoCallLink)) {
        fieldErrors.videoCallLink = 'Video call link must start with https:// or http://.';
      }
      if (Object.keys(fieldErrors).length > 0) {
        throw new ValidationError('Please correct the highlighted fields.', fieldErrors);
      }

      const nextSettings: SiteSettings = {
        email,
        supportEmail,
        phone: cleanStr(b?.phone, 60),
        supportPhone: cleanStr(b?.supportPhone, 60),
        whatsapp: cleanStr(b?.whatsapp, 60),
        videoCallLink,
        address: cleanStr(b?.address, 400),
        supportHours: cleanStr(b?.supportHours, 160),
        founded: cleanStr(b?.founded, 40),
        leadership: cleanStr(b?.leadership, 160),
      };

      const prevSnapshot = cmsStore.getCurrentStateReadOnly().settings;
      const { result, version, updatedAt } = await cmsStore.mutate(
        'settings',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: 'global', summary: 'Updated company contact & site settings.' },
        (draft) => {
          draft.settings = nextSettings;
          return nextSettings;
        }
      );

      auditCms(securityStore, req, {
        action: 'settings_updated',
        module: 'settings',
        targetType: 'site_settings',
        targetId: 'global',
        summary: 'Updated company contact & site settings.',
        beforeState: { email: prevSnapshot.email, phone: prevSnapshot.phone, address: prevSnapshot.address },
        afterState: { email: result.email, phone: result.phone, address: result.address },
      });

      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Global SEO ---
  adminRouter.put('/seo', requirePermission('seo.manage'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const siteTitle = cleanStr(b?.siteTitle, 160);
      const siteDescription = cleanStr(b?.siteDescription, 400);
      if (!siteTitle) {
        throw new ValidationError('Please correct the highlighted fields.', { siteTitle: 'Site title is required.' });
      }
      const nextSeo: SeoSettings = {
        siteTitle,
        siteDescription,
        keywords: cleanStr(b?.keywords, 1200),
        targetCountries: Array.isArray(b?.targetCountries)
          ? b.targetCountries.map((c: unknown) => cleanStr(c, 80)).filter(Boolean).slice(0, 30)
          : [],
        twitterHandle: cleanStr(b?.twitterHandle, 80) || '@globalinfosoft',
      };

      const prevSeo = cmsStore.getCurrentStateReadOnly().seo;
      const { result, version, updatedAt } = await cmsStore.mutate(
        'seo',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: 'global', summary: `Updated global SEO settings (${siteTitle}).` },
        (draft) => {
          draft.seo = nextSeo;
          return nextSeo;
        }
      );

      auditCms(securityStore, req, {
        action: 'seo_updated',
        module: 'seo',
        targetType: 'seo_settings',
        targetId: 'global',
        summary: `Updated global SEO settings (${siteTitle}).`,
        beforeState: { siteTitle: prevSeo.siteTitle, targetCountries: prevSeo.targetCountries },
        afterState: { siteTitle: result.siteTitle, targetCountries: result.targetCountries },
      });

      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Visual Page Overrides ---
  adminRouter.put('/page-overrides/:routeId', requirePermission('content.edit'), async (req, res) => {
    try {
      const routeId = decodeURIComponent(req.params.routeId);
      if (!VALID_PAGE_ROUTES.has(routeId)) {
        throw new ValidationError('Unknown page route.');
      }
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const heroImage = cleanStr(b?.heroImage, 500) || undefined;
      if (heroImage && !isValidImageUrl(heroImage)) {
        throw new ValidationError('Please choose a persistent image from the Media Library (temporary blob URLs are not allowed).', {
          heroImage: 'Invalid image URL.',
        });
      }

      const override: PageContentOverride = {
        title: cleanStr(b?.title, 240) || undefined,
        subtitle: cleanStr(b?.subtitle, 1000) || undefined,
        primaryBtnLabel: cleanStr(b?.primaryBtnLabel, 80) || undefined,
        primaryBtnRoute:
          b?.primaryBtnRoute && VALID_PAGE_ROUTES.has(String(b.primaryBtnRoute))
            ? (String(b.primaryBtnRoute) as PageRoute)
            : undefined,
        secondaryBtnLabel: cleanStr(b?.secondaryBtnLabel, 80) || undefined,
        secondaryBtnRoute:
          b?.secondaryBtnRoute && VALID_PAGE_ROUTES.has(String(b.secondaryBtnRoute))
            ? (String(b.secondaryBtnRoute) as PageRoute)
            : undefined,
        heroImage,
        slug: b?.slug ? slugifyServer(String(b.slug)) : undefined,
        metaTitle: cleanStr(b?.metaTitle, 160) || undefined,
        metaDescription: cleanStr(b?.metaDescription, 320) || undefined,
      };

      const { result, version, updatedAt } = await cmsStore.mutate(
        'pageOverrides',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: routeId, summary: `Updated live page content for "${routeId}".` },
        (draft) => {
          draft.pageOverrides[routeId as PageRoute] = override;
          return draft.pageOverrides;
        }
      );

      auditCms(securityStore, req, {
        action: 'page_override_updated',
        module: 'pages',
        targetType: 'page_override',
        targetId: routeId,
        summary: `Updated live content override for "${routeId}".`,
        afterState: { title: override.title, slug: override.slug, hasHeroImage: Boolean(override.heroImage) },
      });

      res.json({ ok: true, data: result, savedOverride: override, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/page-overrides/:routeId', requirePermission('content.edit'), async (req, res) => {
    try {
      const routeId = decodeURIComponent(req.params.routeId);
      if (!VALID_PAGE_ROUTES.has(routeId)) {
        throw new ValidationError('Unknown page route.');
      }
      const { result, version, updatedAt } = await cmsStore.mutate(
        'pageOverrides',
        actorFromReq(req),
        { targetId: routeId, summary: `Reset page override for "${routeId}" to defaults.` },
        (draft) => {
          delete draft.pageOverrides[routeId as PageRoute];
          return draft.pageOverrides;
        }
      );
      auditCms(securityStore, req, {
        action: 'page_override_reset',
        module: 'pages',
        targetType: 'page_override',
        targetId: routeId,
        summary: `Reset page content for "${routeId}" to defaults.`,
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Home Sections Ordering & Visibility ---
  adminRouter.put('/home-sections', requirePermission('content.edit'), async (req, res) => {
    try {
      const incoming = Array.isArray(req.body?.data) ? req.body.data : req.body;
      if (!Array.isArray(incoming) || incoming.length === 0) {
        throw new ValidationError('Invalid home sections list.');
      }
      const normalized: HomeSectionConfig[] = [];
      const seen = new Set<string>();
      for (const row of incoming) {
        const id = String(row?.id || '') as HomeSectionId;
        if (!VALID_HOME_SECTIONS.has(id) || seen.has(id)) continue;
        seen.add(id);
        normalized.push({
          id,
          label: cleanStr(row?.label, 120) || id,
          visible: Boolean(row?.visible),
        });
      }
      if (normalized.length === 0) {
        throw new ValidationError('At least one home section is required.');
      }

      const { result, version, updatedAt } = await cmsStore.mutate(
        'homeSections',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: 'home', summary: 'Updated homepage section ordering & visibility.' },
        (draft) => {
          draft.homeSections = normalized;
          return draft.homeSections;
        }
      );

      auditCms(securityStore, req, {
        action: 'home_sections_updated',
        module: 'pages',
        targetType: 'home_sections',
        targetId: 'home',
        summary: 'Updated homepage section ordering and visibility.',
        afterState: { visibleCount: normalized.filter((s) => s.visible).length, total: normalized.length },
      });

      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Page Visibility (Published / Draft) ---
  adminRouter.patch('/pages/:routeId', requirePermission('pages.manage'), async (req, res) => {
    try {
      const routeId = decodeURIComponent(req.params.routeId);
      const published = typeof req.body?.published === 'boolean' ? req.body.published : undefined;
      const { result, version, updatedAt } = await cmsStore.mutate(
        'pages',
        actorFromReq(req),
        { targetId: routeId, summary: `Updated visibility for page "${routeId}".` },
        (draft) => {
          const item = draft.pages.find((p) => p.id === routeId);
          if (!item) throw new NotFoundError('Page not found.');
          item.published = published !== undefined ? published : !item.published;
          return draft.pages;
        }
      );

      const updatedItem = result.find((p) => p.id === routeId);
      auditCms(securityStore, req, {
        action: 'page_visibility_updated',
        module: 'pages',
        targetType: 'page',
        targetId: routeId,
        summary: `Set page "${routeId}" to ${updatedItem?.published ? 'Published' : 'Draft'}.`,
        afterState: { published: updatedItem?.published },
      });

      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Portfolio CRUD ---
  adminRouter.post('/portfolio', requirePermission('content.edit'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const title = cleanStr(b?.title, 180);
      if (!title) {
        throw new ValidationError('Please correct the highlighted fields.', { title: 'Project title is required.' });
      }
      const image = cleanStr(b?.image, 500);
      if (image && !isValidImageUrl(image)) {
        throw new ValidationError('Invalid image URL. Please pick an image from the Media Library.');
      }
      const category = VALID_PORTFOLIO_CATS.has(b?.category) ? (b.category as PortfolioItem['category']) : 'web';

      const { result, version, updatedAt } = await cmsStore.mutate(
        'portfolio',
        actorFromReq(req),
        { targetId: title, summary: `Created portfolio project "${title}".` },
        (draft) => {
          const item: PortfolioItem = {
            id: `pf-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            category,
            kicker: cleanStr(b?.kicker, 80) || 'Project',
            title,
            description: cleanStr(b?.description, 1000),
            tag: cleanStr(b?.tag, 60) || 'Featured',
            image: image || '/images/hero-workplace.jpg',
            imageAlt: cleanStr(b?.imageAlt, 200) || title,
          };
          draft.portfolio.unshift(item);
          return item;
        }
      );

      auditCms(securityStore, req, {
        action: 'portfolio_created',
        module: 'cms',
        targetType: 'portfolio_item',
        targetId: result.id,
        summary: `Created portfolio project "${result.title}".`,
      });
      res.status(201).json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.put('/portfolio/:id', requirePermission('content.edit'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      if (b?.image && !isValidImageUrl(String(b.image))) {
        throw new ValidationError('Invalid image URL. Please pick an image from the Media Library.');
      }

      const { result, version, updatedAt } = await cmsStore.mutate(
        'portfolio',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: id, summary: `Updated portfolio project ${id}.` },
        (draft) => {
          const item = draft.portfolio.find((p) => p.id === id);
          if (!item) throw new NotFoundError('Portfolio project not found.');
          if (b?.title !== undefined) {
            const title = cleanStr(b.title, 180);
            if (!title) throw new ValidationError('Project title is required.', { title: 'Required.' });
            item.title = title;
          }
          if (b?.description !== undefined) item.description = cleanStr(b.description, 1000);
          if (b?.kicker !== undefined) item.kicker = cleanStr(b.kicker, 80);
          if (b?.tag !== undefined) item.tag = cleanStr(b.tag, 60);
          if (b?.category && VALID_PORTFOLIO_CATS.has(b.category)) item.category = b.category;
          if (b?.image !== undefined) item.image = cleanStr(b.image, 500);
          if (b?.imageAlt !== undefined) item.imageAlt = cleanStr(b.imageAlt, 200);
          return item;
        }
      );

      auditCms(securityStore, req, {
        action: 'portfolio_updated',
        module: 'cms',
        targetType: 'portfolio_item',
        targetId: id,
        summary: `Updated portfolio project "${result.title}".`,
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/portfolio/:id', requirePermission('content.edit'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      let removedImg: string | undefined;
      const { version, updatedAt } = await cmsStore.mutate(
        'portfolio',
        actorFromReq(req),
        { targetId: id, summary: `Deleted portfolio project ${id}.` },
        (draft) => {
          const idx = draft.portfolio.findIndex((p) => p.id === id);
          if (idx === -1) throw new NotFoundError('Portfolio project not found.');
          removedImg = draft.portfolio[idx].image;
          draft.portfolio.splice(idx, 1);
          return id;
        }
      );
      cmsStore.removeUploadIfUnreferenced(removedImg);
      auditCms(securityStore, req, {
        action: 'portfolio_deleted',
        module: 'cms',
        targetType: 'portfolio_item',
        targetId: id,
        summary: `Deleted portfolio project ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Blog Articles CRUD ---
  adminRouter.post('/articles', requirePermission('content.edit'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const title = cleanStr(b?.title, 240);
      if (!title) {
        throw new ValidationError('Please correct the highlighted fields.', { title: 'Article title is required.' });
      }
      const image = cleanStr(b?.image, 500);
      if (image && !isValidImageUrl(image)) {
        throw new ValidationError('Invalid cover image URL. Please upload or pick from the Media Library.');
      }

      const { result, version, updatedAt } = await cmsStore.mutate(
        'articles',
        actorFromReq(req),
        { targetId: title, summary: `Created blog article "${title}".` },
        (draft) => {
          const article: BlogArticle = {
            id: `blog-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            topic: VALID_BLOG_TOPICS.has(b?.topic) ? b.topic : 'software',
            date: cleanStr(b?.date, 40) || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            categoryLabel: cleanStr(b?.categoryLabel, 60) || 'Insights',
            title,
            excerpt: cleanStr(b?.excerpt, 600),
            contentHtml: sanitizeRichHtmlServer(String(b?.contentHtml || '')),
            status: b?.status === 'Draft' ? 'Draft' : 'Published',
            slug: slugifyServer(String(b?.slug || title)) || `post-${Date.now()}`,
            metaTitle: cleanStr(b?.metaTitle, 160) || `${title} | Global Infosoft`,
            metaDescription: cleanStr(b?.metaDescription, 320),
            image: image || '/images/blog-technology.jpg',
            imageAlt: cleanStr(b?.imageAlt, 200) || title,
            ctaLabel: cleanStr(b?.ctaLabel, 60) || 'Read More →',
            targetRoute: VALID_PAGE_ROUTES.has(String(b?.targetRoute)) ? (String(b.targetRoute) as PageRoute) : 'blog',
            targetAnchor: cleanStr(b?.targetAnchor, 80) || undefined,
            featured: Boolean(b?.featured),
          };
          draft.articles.unshift(article);
          return article;
        }
      );

      auditCms(securityStore, req, {
        action: 'article_created',
        module: 'cms',
        targetType: 'blog_article',
        targetId: result.id,
        summary: `Created blog article "${result.title}" (${result.status}).`,
        afterState: { status: result.status, slug: result.slug },
      });
      res.status(201).json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.put('/articles/:id', requirePermission('content.edit'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      if (b?.image !== undefined && b.image && !isValidImageUrl(String(b.image))) {
        throw new ValidationError('Invalid cover image URL. Please upload or pick from the Media Library.');
      }

      const { result, version, updatedAt } = await cmsStore.mutate(
        'articles',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: id, summary: `Updated blog article ${id}.` },
        (draft) => {
          const art = draft.articles.find((a) => a.id === id);
          if (!art) throw new NotFoundError('Blog article not found.');
          if (b?.title !== undefined) {
            const title = cleanStr(b.title, 240);
            if (!title) throw new ValidationError('Article title is required.', { title: 'Required.' });
            art.title = title;
          }
          if (b?.topic && VALID_BLOG_TOPICS.has(b.topic)) art.topic = b.topic;
          if (b?.date !== undefined) art.date = cleanStr(b.date, 40);
          if (b?.categoryLabel !== undefined) art.categoryLabel = cleanStr(b.categoryLabel, 60);
          if (b?.excerpt !== undefined) art.excerpt = cleanStr(b.excerpt, 600);
          if (b?.contentHtml !== undefined) art.contentHtml = sanitizeRichHtmlServer(String(b.contentHtml));
          if (b?.status === 'Draft' || b?.status === 'Published') art.status = b.status;
          if (b?.slug !== undefined) art.slug = slugifyServer(String(b.slug)) || art.slug;
          if (b?.metaTitle !== undefined) art.metaTitle = cleanStr(b.metaTitle, 160);
          if (b?.metaDescription !== undefined) art.metaDescription = cleanStr(b.metaDescription, 320);
          if (b?.image !== undefined) art.image = cleanStr(b.image, 500);
          if (b?.imageAlt !== undefined) art.imageAlt = cleanStr(b.imageAlt, 200);
          if (b?.ctaLabel !== undefined) art.ctaLabel = cleanStr(b.ctaLabel, 60);
          if (b?.featured !== undefined) art.featured = Boolean(b.featured);
          return art;
        }
      );

      auditCms(securityStore, req, {
        action: 'article_updated',
        module: 'cms',
        targetType: 'blog_article',
        targetId: id,
        summary: `Updated blog article "${result.title}" (${result.status}).`,
        afterState: { status: result.status, slug: result.slug, featured: result.featured },
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/articles/:id', requirePermission('content.edit'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      let removedImg: string | undefined;
      const { version, updatedAt } = await cmsStore.mutate(
        'articles',
        actorFromReq(req),
        { targetId: id, summary: `Deleted blog article ${id}.` },
        (draft) => {
          const idx = draft.articles.findIndex((a) => a.id === id);
          if (idx === -1) throw new NotFoundError('Blog article not found.');
          removedImg = draft.articles[idx].image;
          draft.articles.splice(idx, 1);
          return id;
        }
      );
      cmsStore.removeUploadIfUnreferenced(removedImg);
      auditCms(securityStore, req, {
        action: 'article_deleted',
        module: 'cms',
        targetType: 'blog_article',
        targetId: id,
        summary: `Deleted blog article ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Media Library & Persistent Disk Uploads ---
  adminRouter.post('/media/upload', requirePermission('content.media'), async (req, res) => {
    try {
      const b = req.body && typeof req.body === 'object' ? req.body : {};
      const stored = cmsStore.saveUploadedImage(String(b.dataUrl || ''));
      const name = cleanStr(b.name, 140) || 'Uploaded Image';
      const alt = cleanStr(b.alt, 220) || name;
      const category = VALID_MEDIA_CATS.has(b.category) ? (b.category as MediaAsset['category']) : 'uploaded';

      const { result, version, updatedAt } = await cmsStore.mutate(
        'mediaLibrary',
        actorFromReq(req),
        { targetId: stored.filename, summary: `Uploaded image "${name}" to persistent storage.` },
        (draft) => {
          const asset: MediaAsset = {
            id: `media-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            name,
            url: stored.url,
            alt,
            category,
            mimeType: stored.mimeType,
            uploadedAt: new Date().toISOString().slice(0, 10),
          };
          draft.mediaLibrary.unshift(asset);
          return asset;
        }
      );

      auditCms(securityStore, req, {
        action: 'media_uploaded',
        module: 'cms',
        targetType: 'media_asset',
        targetId: result.id,
        summary: `Uploaded image "${result.name}" (${result.url}).`,
      });

      res.status(201).json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.put('/media/:id/replace', requirePermission('content.media'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      // Save replacement file to disk FIRST before modifying DB record or removing old file
      const stored = cmsStore.saveUploadedImage(String(req.body?.dataUrl || ''));
      let previousUrl: string | undefined;

      const { result, version, updatedAt } = await cmsStore.mutate(
        'mediaLibrary',
        actorFromReq(req),
        { targetId: id, summary: `Replaced media file for ${id}.` },
        (draft) => {
          const item = draft.mediaLibrary.find((m) => m.id === id);
          if (!item) throw new NotFoundError('Media asset not found.');
          previousUrl = item.url;
          item.url = stored.url;
          item.mimeType = stored.mimeType;
          if (req.body?.name) item.name = cleanStr(req.body.name, 140) || item.name;
          item.uploadedAt = new Date().toISOString().slice(0, 10);
          return item;
        }
      );

      // Delete old file only after replacement is permanently linked and committed
      if (previousUrl && previousUrl !== stored.url) {
        cmsStore.removeUploadIfUnreferenced(previousUrl);
      }

      auditCms(securityStore, req, {
        action: 'media_replaced',
        module: 'cms',
        targetType: 'media_asset',
        targetId: id,
        summary: `Replaced media asset "${result.name}".`,
      });

      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.patch('/media/:id', requirePermission('content.media'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const { result, version, updatedAt } = await cmsStore.mutate(
        'mediaLibrary',
        actorFromReq(req),
        { targetId: id, summary: `Updated media metadata for ${id}.` },
        (draft) => {
          const item = draft.mediaLibrary.find((m) => m.id === id);
          if (!item) throw new NotFoundError('Media asset not found.');
          if (b?.name !== undefined) item.name = cleanStr(b.name, 140) || item.name;
          if (b?.alt !== undefined) item.alt = cleanStr(b.alt, 220);
          if (b?.category && VALID_MEDIA_CATS.has(b.category)) item.category = b.category;
          return item;
        }
      );
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/media/:id', requirePermission('content.media'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      let oldUrl: string | undefined;
      const { version, updatedAt } = await cmsStore.mutate(
        'mediaLibrary',
        actorFromReq(req),
        { targetId: id, summary: `Deleted media asset ${id}.` },
        (draft) => {
          const idx = draft.mediaLibrary.findIndex((m) => m.id === id);
          if (idx === -1) throw new NotFoundError('Media asset not found.');
          oldUrl = draft.mediaLibrary[idx].url;
          draft.mediaLibrary.splice(idx, 1);
          return id;
        }
      );
      cmsStore.removeUploadIfUnreferenced(oldUrl);
      auditCms(securityStore, req, {
        action: 'media_deleted',
        module: 'cms',
        targetType: 'media_asset',
        targetId: id,
        summary: `Deleted media asset ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Enquiries ---
  adminRouter.patch('/enquiries/:id', requirePermission('enquiries.manage'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const status = String(req.body?.status || '') as EnquiryItem['status'];
      if (!VALID_ENQUIRY_STATUSES.has(status)) {
        throw new ValidationError('Invalid enquiry status.');
      }
      const { result, version, updatedAt } = await cmsStore.mutate(
        'enquiries',
        actorFromReq(req),
        { targetId: id, summary: `Changed enquiry ${id} status to ${status}.`, affectsPublic: false },
        (draft) => {
          const item = draft.enquiries.find((e) => e.id === id);
          if (!item) throw new NotFoundError('Enquiry not found.');
          item.status = status;
          return item;
        }
      );
      auditCms(securityStore, req, {
        action: 'enquiry_status_updated',
        module: 'enquiries',
        targetType: 'enquiry',
        targetId: id,
        summary: `Changed enquiry ${id} status to ${status}.`,
        afterState: { status },
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/enquiries/:id', requirePermission('enquiries.manage'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const { version, updatedAt } = await cmsStore.mutate(
        'enquiries',
        actorFromReq(req),
        { targetId: id, summary: `Deleted enquiry ${id}.`, affectsPublic: false },
        (draft) => {
          const idx = draft.enquiries.findIndex((e) => e.id === id);
          if (idx === -1) throw new NotFoundError('Enquiry not found.');
          draft.enquiries.splice(idx, 1);
          return id;
        }
      );
      auditCms(securityStore, req, {
        action: 'enquiry_deleted',
        module: 'enquiries',
        targetType: 'enquiry',
        targetId: id,
        summary: `Deleted enquiry record ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Support Tickets ---
  adminRouter.post('/tickets', requirePermission('tickets.manage'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const system = cleanStr(b?.system, 160);
      if (!system) throw new ValidationError('System / issue description is required.');
      const channel = VALID_CHANNELS.has(b?.channel) ? (b.channel as ContactChannel) : 'Email';
      const { result, version, updatedAt } = await cmsStore.mutate(
        'tickets',
        actorFromReq(req),
        { targetId: system, summary: `Created support ticket for ${system}.`, affectsPublic: false },
        (draft) => {
          const nextNum = 101 + draft.tickets.length;
          let id = `#SUP-${nextNum}`;
          while (draft.tickets.some((t) => t.id === id)) {
            id = `#SUP-${nextNum}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          }
          const tkt: SupportTicket = {
            id,
            system,
            channel,
            status: 'Open',
            requester: cleanStr(b?.requester, 120) || undefined,
            company: cleanStr(b?.company, 120) || undefined,
            email: cleanStr(b?.email, 160) || undefined,
            urgency: cleanStr(b?.urgency, 60) || undefined,
            description: cleanStr(b?.description, 2000) || undefined,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          draft.tickets.unshift(tkt);
          return tkt;
        }
      );
      auditCms(securityStore, req, {
        action: 'ticket_created',
        module: 'tickets',
        targetType: 'support_ticket',
        targetId: result.id,
        summary: `Created support ticket ${result.id}.`,
      });
      res.status(201).json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.patch('/tickets/:id', requirePermission('tickets.manage'), async (req, res) => {
    try {
      const id = decodeURIComponent(req.params.id);
      const status = req.body?.status === 'Resolved' ? 'Resolved' : req.body?.status === 'Open' ? 'Open' : null;
      if (!status) throw new ValidationError('Invalid ticket status.');
      const { result, version, updatedAt } = await cmsStore.mutate(
        'tickets',
        actorFromReq(req),
        { targetId: id, summary: `Set support ticket ${id} to ${status}.`, affectsPublic: false },
        (draft) => {
          const t = draft.tickets.find((x) => x.id === id);
          if (!t) throw new NotFoundError('Support ticket not found.');
          t.status = status;
          return t;
        }
      );
      auditCms(securityStore, req, {
        action: status === 'Resolved' ? 'ticket_resolved' : 'ticket_reopened',
        module: 'tickets',
        targetType: 'support_ticket',
        targetId: id,
        summary: `Marked support ticket ${id} as ${status}.`,
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/tickets/:id', requirePermission('tickets.manage'), async (req, res) => {
    try {
      const id = decodeURIComponent(req.params.id);
      const { version, updatedAt } = await cmsStore.mutate(
        'tickets',
        actorFromReq(req),
        { targetId: id, summary: `Deleted support ticket ${id}.`, affectsPublic: false },
        (draft) => {
          const idx = draft.tickets.findIndex((x) => x.id === id);
          if (idx === -1) throw new NotFoundError('Support ticket not found.');
          draft.tickets.splice(idx, 1);
          return id;
        }
      );
      auditCms(securityStore, req, {
        action: 'ticket_deleted',
        module: 'tickets',
        targetType: 'support_ticket',
        targetId: id,
        summary: `Deleted support ticket ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Payments & Payment Gateway ---
  adminRouter.post('/payments', requirePermission('payments.manage'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const item = cleanStr(b?.item, 180);
      const billingName = cleanStr(b?.billingName, 140);
      const billingEmail = cleanStr(b?.billingEmail, 160).toLowerCase();
      const amount = cleanStr(b?.amount, 60);
      if (!item || !billingName || !isEmail(billingEmail) || !amount) {
        throw new ValidationError('Please fill item, customer name, valid email, and amount.');
      }
      const { result, version, updatedAt } = await cmsStore.mutate(
        'payments',
        actorFromReq(req),
        { targetId: item, summary: `Logged payment record for ${billingName} (${amount}).`, affectsPublic: false },
        (draft) => {
          const prefix = (draft.paymentGateway?.autoInvoicePrefix || 'TXN-2026').trim();
          let id = `${prefix}-${8410 + draft.payments.length}`;
          while (draft.payments.some((p) => p.id === id)) {
            id = `${prefix}-${8410 + draft.payments.length}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          }
          const rec: PaymentRecord = {
            id,
            purpose: b?.purpose === 'support' || b?.purpose === 'invoice' ? b.purpose : 'product',
            item,
            tier: cleanStr(b?.tier, 80) || 'Standard',
            method: b?.method === 'card' || b?.method === 'netbanking' || b?.method === 'transfer' ? b.method : 'upi',
            billingName,
            billingEmail,
            amount,
            status: VALID_PAYMENT_STATUSES.has(b?.status) ? b.status : 'Paid',
            reference: cleanStr(b?.reference, 120) || undefined,
            currency: cleanStr(b?.currency, 10) || draft.paymentGateway.currency || 'INR',
            gateway: VALID_PROVIDERS.has(b?.gateway) ? b.gateway : draft.paymentGateway.provider,
            createdAt: new Date().toISOString().slice(0, 10),
          };
          draft.payments.unshift(rec);
          return rec;
        }
      );
      auditCms(securityStore, req, {
        action: 'payment_created',
        module: 'payments',
        targetType: 'payment',
        targetId: result.id,
        summary: `Logged payment ${result.id} (${result.amount}).`,
      });
      res.status(201).json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.patch('/payments/:id', requirePermission('payments.manage'), async (req, res) => {
    try {
      const id = decodeURIComponent(req.params.id);
      const status = String(req.body?.status || '') as PaymentStatus;
      if (!VALID_PAYMENT_STATUSES.has(status)) throw new ValidationError('Invalid payment status.');
      const { result, version, updatedAt } = await cmsStore.mutate(
        'payments',
        actorFromReq(req),
        { targetId: id, summary: `Updated payment ${id} status to ${status}.`, affectsPublic: false },
        (draft) => {
          const p = draft.payments.find((x) => x.id === id);
          if (!p) throw new NotFoundError('Payment record not found.');
          p.status = status;
          return p;
        }
      );
      auditCms(securityStore, req, {
        action: 'payment_status_updated',
        module: 'payments',
        targetType: 'payment',
        targetId: id,
        summary: `Updated payment ${id} status to ${status}.`,
        afterState: { status },
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/payments/:id', requirePermission('payments.manage'), async (req, res) => {
    try {
      const id = decodeURIComponent(req.params.id);
      const { version, updatedAt } = await cmsStore.mutate(
        'payments',
        actorFromReq(req),
        { targetId: id, summary: `Deleted payment ${id}.`, affectsPublic: false },
        (draft) => {
          const idx = draft.payments.findIndex((x) => x.id === id);
          if (idx === -1) throw new NotFoundError('Payment record not found.');
          draft.payments.splice(idx, 1);
          return id;
        }
      );
      auditCms(securityStore, req, {
        action: 'payment_deleted',
        module: 'payments',
        targetType: 'payment',
        targetId: id,
        summary: `Deleted payment record ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.put('/payment-gateway', requirePermission('payments.manage'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const enabledMethods = {
        card: Boolean(b?.enabledMethods?.card),
        upi: Boolean(b?.enabledMethods?.upi),
        netbanking: Boolean(b?.enabledMethods?.netbanking),
        transfer: Boolean(b?.enabledMethods?.transfer),
      };
      if (!Object.values(enabledMethods).some(Boolean)) {
        throw new ValidationError('Keep at least one payment method enabled.');
      }
      const next: PaymentGatewayConfig = {
        provider: VALID_PROVIDERS.has(b?.provider) ? b.provider : 'manual',
        mode: b?.mode === 'live' ? 'live' : 'test',
        currency: VALID_CURRENCIES.has(b?.currency) ? b.currency : 'INR',
        merchantName: cleanStr(b?.merchantName, 120) || 'Global Infosoft',
        publicKeyId: cleanStr(b?.publicKeyId, 160),
        upiId: cleanStr(b?.upiId, 120),
        bankName: cleanStr(b?.bankName, 120),
        bankAccountNumber: cleanStr(b?.bankAccountNumber, 80),
        bankIfscSwift: cleanStr(b?.bankIfscSwift, 60),
        enabledMethods,
        autoInvoicePrefix: cleanStr(b?.autoInvoicePrefix, 24) || 'TXN-2026',
      };
      const { result, version, updatedAt } = await cmsStore.mutate(
        'paymentGateway',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: next.provider, summary: `Updated payment gateway config (${next.provider}, ${next.mode}).` },
        (draft) => {
          draft.paymentGateway = next;
          return next;
        }
      );
      auditCms(securityStore, req, {
        action: 'payment_gateway_updated',
        module: 'payments',
        targetType: 'payment_gateway',
        targetId: next.provider,
        summary: `Updated payment gateway configuration (${next.provider}, ${next.mode}).`,
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Subscribers ---
  adminRouter.post('/subscribers', requirePermission('payments.manage'), async (req, res) => {
    try {
      const clean = cleanStr(req.body?.email, 160).toLowerCase();
      if (!isEmail(clean)) throw new ValidationError('Please enter a valid email address.');
      const { result, version, updatedAt } = await cmsStore.mutate(
        'subscribers',
        actorFromReq(req),
        { targetId: clean, summary: `Added subscriber ${clean}.`, affectsPublic: false },
        (draft) => {
          if (draft.subscribers.includes(clean)) {
            throw new ValidationError('This email is already subscribed.');
          }
          draft.subscribers.unshift(clean);
          return clean;
        }
      );
      res.status(201).json({ ok: true, email: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/subscribers/:email', requirePermission('payments.manage'), async (req, res) => {
    try {
      const clean = decodeURIComponent(req.params.email).toLowerCase();
      const { version, updatedAt } = await cmsStore.mutate(
        'subscribers',
        actorFromReq(req),
        { targetId: clean, summary: `Removed subscriber ${clean}.`, affectsPublic: false },
        (draft) => {
          draft.subscribers = draft.subscribers.filter((s) => s !== clean);
          return clean;
        }
      );
      res.json({ ok: true, email: clean, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // --- Careers: Job Openings & Applications ---
  adminRouter.post('/careers/openings', requirePermission('careers.manage'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const title = cleanStr(b?.title, 160);
      const location = cleanStr(b?.location, 120);
      const experience = cleanStr(b?.experience, 60);
      const summary = cleanStr(b?.summary, 1200);
      if (!title || !location || !experience || !summary) {
        throw new ValidationError('Please fill in job title, location, experience, and summary.');
      }
      const { result, version, updatedAt } = await cmsStore.mutate(
        'jobOpenings',
        actorFromReq(req),
        { targetId: title, summary: `Published job opening "${title}".` },
        (draft) => {
          const job: JobOpening = {
            id: `job-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            title,
            department: VALID_DEPTS.has(b?.department) ? b.department : 'Engineering',
            location,
            workMode: VALID_WORK_MODES.has(b?.workMode) ? b.workMode : 'Remote',
            employmentType: VALID_EMP_TYPES.has(b?.employmentType) ? b.employmentType : 'Full-Time',
            experience,
            summary,
            requirements: Array.isArray(b?.requirements)
              ? b.requirements.map((r: unknown) => cleanStr(r, 300)).filter(Boolean).slice(0, 25)
              : [],
            active: b?.active !== false,
            postedAt: new Date().toISOString().slice(0, 10),
          };
          draft.jobOpenings.unshift(job);
          return job;
        }
      );
      auditCms(securityStore, req, {
        action: 'job_opening_created',
        module: 'careers',
        targetType: 'job_opening',
        targetId: result.id,
        summary: `Created job opening "${result.title}".`,
      });
      res.status(201).json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.put('/careers/openings/:id', requirePermission('careers.manage'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const { result, version, updatedAt } = await cmsStore.mutate(
        'jobOpenings',
        actorFromReq(req),
        { expectedVersion: expectedVersionFromReq(req), targetId: id, summary: `Updated job opening ${id}.` },
        (draft) => {
          const job = draft.jobOpenings.find((j) => j.id === id);
          if (!job) throw new NotFoundError('Job opening not found.');
          if (b?.title !== undefined) {
            const title = cleanStr(b.title, 160);
            if (!title) throw new ValidationError('Job title is required.');
            job.title = title;
          }
          if (b?.department && VALID_DEPTS.has(b.department)) job.department = b.department;
          if (b?.location !== undefined) job.location = cleanStr(b.location, 120);
          if (b?.workMode && VALID_WORK_MODES.has(b.workMode)) job.workMode = b.workMode;
          if (b?.employmentType && VALID_EMP_TYPES.has(b.employmentType)) job.employmentType = b.employmentType;
          if (b?.experience !== undefined) job.experience = cleanStr(b.experience, 60);
          if (b?.summary !== undefined) job.summary = cleanStr(b.summary, 1200);
          if (Array.isArray(b?.requirements)) {
            job.requirements = b.requirements.map((r: unknown) => cleanStr(r, 300)).filter(Boolean).slice(0, 25);
          }
          if (typeof b?.active === 'boolean') job.active = b.active;
          return job;
        }
      );
      auditCms(securityStore, req, {
        action: 'job_opening_updated',
        module: 'careers',
        targetType: 'job_opening',
        targetId: id,
        summary: `Updated job opening "${result.title}" (${result.active ? 'Open' : 'Closed'}).`,
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/careers/openings/:id', requirePermission('careers.manage'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const { version, updatedAt } = await cmsStore.mutate(
        'jobOpenings',
        actorFromReq(req),
        { targetId: id, summary: `Deleted job opening ${id}.` },
        (draft) => {
          const idx = draft.jobOpenings.findIndex((j) => j.id === id);
          if (idx === -1) throw new NotFoundError('Job opening not found.');
          draft.jobOpenings.splice(idx, 1);
          return id;
        }
      );
      auditCms(securityStore, req, {
        action: 'job_opening_deleted',
        module: 'careers',
        targetType: 'job_opening',
        targetId: id,
        summary: `Deleted job opening ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.patch('/careers/applications/:id', requirePermission('careers.manage'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const status = String(req.body?.status || '') as ApplicationStatus;
      if (!VALID_APP_STATUSES.has(status)) throw new ValidationError('Invalid application status.');
      const { result, version, updatedAt } = await cmsStore.mutate(
        'jobApplications',
        actorFromReq(req),
        { targetId: id, summary: `Updated application ${id} status to ${status}.`, affectsPublic: false },
        (draft) => {
          const app = draft.jobApplications.find((a) => a.id === id);
          if (!app) throw new NotFoundError('Application not found.');
          app.status = status;
          return app;
        }
      );
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/careers/applications/:id', requirePermission('careers.manage'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const { version, updatedAt } = await cmsStore.mutate(
        'jobApplications',
        actorFromReq(req),
        { targetId: id, summary: `Deleted application ${id}.`, affectsPublic: false },
        (draft) => {
          const idx = draft.jobApplications.findIndex((a) => a.id === id);
          if (idx === -1) throw new NotFoundError('Application not found.');
          draft.jobApplications.splice(idx, 1);
          return id;
        }
      );
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // Secure authenticated resume file download
  adminRouter.get('/careers/applications/resume-file/:fileKey', requirePermission('careers.view'), (req, res) => {
    const filePath = cmsStore.resolveResumePath(req.params.fileKey);
    if (!filePath) {
      res.status(404).json({ ok: false, error: 'Resume file not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.download(filePath);
  });

  // --- Client Feedback & Testimonials Settings + Moderation ---
  adminRouter.put('/feedback-settings', requirePermission('settings.manage'), async (req, res) => {
    try {
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const allowAnonymous = Boolean(b?.allowAnonymous);
      const { result, version, updatedAt } = await cmsStore.mutate(
        'feedbackSettings',
        actorFromReq(req),
        {
          expectedVersion: expectedVersionFromReq(req),
          targetId: 'feedback-settings',
          summary: `Set allowAnonymous feedback option to ${allowAnonymous ? 'enabled' : 'disabled'}.`,
        },
        (draft) => {
          draft.feedbackSettings = { allowAnonymous };
          return draft.feedbackSettings;
        }
      );

      auditCms(securityStore, req, {
        action: 'feedback_settings_updated',
        module: 'cms',
        targetType: 'feedback_settings',
        targetId: 'feedback-settings',
        summary: `Updated feedback policy (allowAnonymous=${allowAnonymous}).`,
        afterState: { allowAnonymous },
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.put('/testimonials/:id', requirePermission('content.edit'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const b = req.body?.data && typeof req.body.data === 'object' ? req.body.data : req.body;
      const actor = actorFromReq(req);

      const { result, version, updatedAt } = await cmsStore.mutate(
        'testimonials',
        actor,
        {
          expectedVersion: expectedVersionFromReq(req),
          targetId: id,
          summary: `Updated testimonial ${id}.`,
        },
        (draft) => {
          const item = draft.testimonials.find((t) => t.id === id);
          if (!item) throw new NotFoundError('Testimonial not found.');

          if (b?.status !== undefined) {
            if (!VALID_TESTIMONIAL_STATUSES.has(b.status)) {
              throw new ValidationError('Invalid moderation status.');
            }
            if (b.status === 'Approved' && !item.publicationConsent && b?.publicationConsent !== true) {
              throw new ValidationError('Cannot approve a review without customer publication consent.');
            }
            item.status = b.status;
          }
          if (b?.verificationStatus !== undefined) {
            if (!VALID_VERIFICATION_STATUSES.has(b.verificationStatus)) {
              throw new ValidationError('Invalid verification status.');
            }
            item.verificationStatus = b.verificationStatus;
          }
          if (b?.displayPreference !== undefined) {
            if (!VALID_DISPLAY_PREFS.has(b.displayPreference)) {
              throw new ValidationError('Invalid public display preference.');
            }
            item.displayPreference = b.displayPreference;
          }
          if (b?.publicDisplayName !== undefined) {
            item.publicDisplayName = cleanStr(b.publicDisplayName, 140) || undefined;
          }
          if (b?.customerType !== undefined && VALID_CUSTOMER_TYPES.has(b.customerType)) {
            item.customerType = b.customerType;
          }
          // Company & Designation remain strictly optional even during admin edits
          if (b?.designation !== undefined) {
            item.designation = cleanStr(b.designation, 120) || undefined;
          }
          if (b?.companyName !== undefined) {
            item.companyName = cleanStr(b.companyName, 140) || undefined;
          }
          if (b?.country !== undefined) {
            const c = cleanStr(b.country, 80);
            if (!c) throw new ValidationError('Country cannot be empty.');
            item.country = c;
          }
          if (b?.city !== undefined) {
            item.city = cleanStr(b.city, 100) || undefined;
          }
          if (b?.message !== undefined) {
            const msg = cleanStr(b.message, 2000);
            if (!msg || msg.length < 15) {
              throw new ValidationError('Review message must be at least 15 characters.');
            }
            item.message = msg;
          }
          if (b?.rating !== undefined) {
            const r = Number(b.rating);
            if (!Number.isInteger(r) || r < 1 || r > 5) {
              throw new ValidationError('Rating must be between 1 and 5.');
            }
            item.rating = r;
          }
          if (b?.publicationConsent !== undefined) {
            const nextConsent = Boolean(b.publicationConsent);
            item.publicationConsent = nextConsent;
            if (nextConsent && !item.consentTimestamp) {
              item.consentTimestamp = new Date().toISOString();
            }
            if (!nextConsent && item.status === 'Approved') {
              item.status = 'Pending Review';
            }
          }
          if (b?.featured !== undefined) {
            item.featured = Boolean(b.featured);
          }
          if (b?.adminNotes !== undefined) {
            item.adminNotes = cleanStr(b.adminNotes, 1000) || undefined;
          }

          item.moderatedAt = new Date().toISOString();
          item.moderatedBy = actor.email;
          return item;
        }
      );

      auditCms(securityStore, req, {
        action: 'testimonial_updated',
        module: 'cms',
        targetType: 'testimonial',
        targetId: id,
        summary: `Moderated testimonial ${id} (status=${result.status}, verification=${result.verificationStatus}).`,
        afterState: {
          status: result.status,
          verificationStatus: result.verificationStatus,
          displayPreference: result.displayPreference,
          featured: result.featured,
          publicationConsent: result.publicationConsent,
        },
      });
      res.json({ ok: true, data: result, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  adminRouter.delete('/testimonials/:id', requirePermission('content.edit'), async (req, res) => {
    try {
      const id = cleanStr(req.params.id, 120);
      let removedPhotoUrl: string | undefined;

      const { version, updatedAt } = await cmsStore.mutate(
        'testimonials',
        actorFromReq(req),
        { targetId: id, summary: `Deleted testimonial ${id}.` },
        (draft) => {
          const idx = draft.testimonials.findIndex((t) => t.id === id);
          if (idx === -1) throw new NotFoundError('Testimonial not found.');
          removedPhotoUrl = draft.testimonials[idx].profilePhotoUrl;
          draft.testimonials.splice(idx, 1);
          return id;
        }
      );

      if (removedPhotoUrl) {
        cmsStore.removeUploadIfUnreferenced(removedPhotoUrl);
      }

      auditCms(securityStore, req, {
        action: 'testimonial_deleted',
        module: 'cms',
        targetType: 'testimonial',
        targetId: id,
        summary: `Deleted testimonial ${id}.`,
      });
      res.json({ ok: true, id, version, updatedAt });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  // Explicit Reset Defaults (settings.manage only)
  adminRouter.post('/reset-defaults', requirePermission('settings.manage'), async (req, res) => {
    try {
      const fresh = await cmsStore.resetToDefaults(actorFromReq(req));
      auditCms(securityStore, req, {
        action: 'cms_reset_defaults',
        module: 'settings',
        targetType: 'cms_store',
        targetId: 'global',
        summary: 'Reset editable CMS content back to baseline defaults.',
      });
      res.json({
        ok: true,
        state: cmsStore.getAdminState({
          enquiries: true,
          tickets: true,
          payments: true,
          careers: true,
          articlesDrafts: true,
          testimonials: true,
        }),
        updatedAt: fresh.meta.updatedAt,
      });
    } catch (err) {
      sendCmsError(res, err);
    }
  });

  return { publicRouter, adminRouter };
}

export type { CmsCollectionKey };
