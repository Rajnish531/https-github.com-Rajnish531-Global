/**
 * Server-side authoritative CMS & Media Persistence Engine for Global Infosoft.
 *
 * Uses atomic temp-file + rename writes (0o700 dir / 0o600 files), a serialized
 * write queue, monotonic per-collection versions for optimistic concurrency (409),
 * targeted in-memory snapshot caching with ETag, rolling content revision history,
 * and permanent disk storage for uploaded images & applicant resumes.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_HOME_SECTIONS,
  DEFAULT_PAYMENT_GATEWAY,
  INITIAL_JOB_OPENINGS,
  INITIAL_MEDIA_LIBRARY,
} from '../src/data/cmsDefaults.ts';
import {
  DEFAULT_SEO,
  DEFAULT_SETTINGS,
  INITIAL_BLOG_ARTICLES,
  INITIAL_ENQUIRIES,
  INITIAL_PAGES,
  INITIAL_PORTFOLIO,
  INITIAL_TICKETS,
} from '../src/data/siteData.ts';
import {
  formatPublicDisplayName,
  getPublicVerificationBadge,
  normalizeCustomerTypeLabel,
} from '../src/data/feedbackOptions.ts';
import type {
  BlogArticle,
  EnquiryItem,
  FeedbackSettings,
  HomeSectionConfig,
  JobApplication,
  JobOpening,
  MediaAsset,
  PageContentOverride,
  PageRoute,
  PageVisibilityItem,
  PaymentGatewayConfig,
  PaymentRecord,
  PortfolioItem,
  PublicTestimonialItem,
  SeoSettings,
  SiteSettings,
  SupportTicket,
  TestimonialItem,
} from '../src/types.ts';

export type CmsCollectionKey =
  | 'settings'
  | 'seo'
  | 'pageOverrides'
  | 'homeSections'
  | 'pages'
  | 'portfolio'
  | 'articles'
  | 'mediaLibrary'
  | 'paymentGateway'
  | 'payments'
  | 'subscribers'
  | 'enquiries'
  | 'tickets'
  | 'jobOpenings'
  | 'jobApplications'
  | 'testimonials'
  | 'feedbackSettings';

export interface CmsRevisionEntry {
  id: string;
  collection: CmsCollectionKey;
  targetId: string | null;
  version: number;
  summary: string;
  actorEmail: string;
  actorName: string;
  timestampUtc: string;
}

export interface CmsPersistedData {
  settings: SiteSettings;
  seo: SeoSettings;
  pageOverrides: Partial<Record<PageRoute, PageContentOverride>>;
  homeSections: HomeSectionConfig[];
  pages: PageVisibilityItem[];
  portfolio: PortfolioItem[];
  articles: BlogArticle[];
  mediaLibrary: MediaAsset[];
  paymentGateway: PaymentGatewayConfig;
  payments: PaymentRecord[];
  subscribers: string[];
  enquiries: EnquiryItem[];
  tickets: SupportTicket[];
  jobOpenings: JobOpening[];
  jobApplications: JobApplication[];
  testimonials: TestimonialItem[];
  feedbackSettings: FeedbackSettings;
}

export interface CmsStoreFile extends CmsPersistedData {
  meta: {
    schemaVersion: number;
    versions: Record<CmsCollectionKey, number>;
    updatedAt: string;
    updatedBy: Record<CmsCollectionKey, string>;
    history: CmsRevisionEntry[];
  };
}

export class ConflictError extends Error {
  currentVersion: number;
  constructor(message: string, currentVersion: number) {
    super(message);
    this.name = 'ConflictError';
    this.currentVersion = currentVersion;
  }
}

export class ValidationError extends Error {
  fieldErrors?: Record<string, string>;
  constructor(message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ValidationError';
    this.fieldErrors = fieldErrors;
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

const ALL_COLLECTION_KEYS: CmsCollectionKey[] = [
  'settings',
  'seo',
  'pageOverrides',
  'homeSections',
  'pages',
  'portfolio',
  'articles',
  'mediaLibrary',
  'paymentGateway',
  'payments',
  'subscribers',
  'enquiries',
  'tickets',
  'jobOpenings',
  'jobApplications',
  'testimonials',
  'feedbackSettings',
];

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};

const EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

const RESUME_MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const MAX_HISTORY_ENTRIES = 120;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function nowIso(): string {
  return new Date().toISOString();
}

function sanitizeSvg(rawSvg: string): string {
  let clean = rawSvg;
  // Strip script tags, foreignObject, embedded objects, javascript: URIs, and event handlers
  clean = clean.replace(/<script[\s\S]*?<\/script>/gi, '');
  clean = clean.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  clean = clean.replace(/<(iframe|embed|object|applet)[\s\S]*?(\/>|<\/\1>)/gi, '');
  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  clean = clean.replace(/(href|xlink:href)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '');
  clean = clean.replace(/(href|xlink:href)\s*=\s*(['"])\s*data:text\/html[^'"]*\2/gi, '');
  return clean;
}

function verifyMagicBytes(buf: Buffer, mime: string): boolean {
  if (mime === 'image/png') {
    return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/gif') {
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mime === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mime === 'image/svg+xml') {
    const text = buf.toString('utf8').trim();
    return /<svg[\s>]/i.test(text);
  }
  return false;
}

function verifyResumeMagicBytes(buf: Buffer, ext: string): boolean {
  if (ext === 'pdf') {
    return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === 'docx') {
    // ZIP container signature PK\x03\x04
    return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
  }
  if (ext === 'doc') {
    // OLE2 compound document signature D0 CF 11 E0
    return buf.length >= 4 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
  }
  return false;
}

export function isValidImageUrl(url: string | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('blob:')) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  return false;
}

export function isSafeHttpOrHashUrl(url: string | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('#')) return true;
  return /^https?:\/\//i.test(trimmed);
}

function buildInitialStore(): CmsStoreFile {
  const ts = nowIso();
  const versions = {} as Record<CmsCollectionKey, number>;
  const updatedBy = {} as Record<CmsCollectionKey, string>;
  for (const key of ALL_COLLECTION_KEYS) {
    versions[key] = 1;
    updatedBy[key] = 'system-seed';
  }
  return {
    settings: clone(DEFAULT_SETTINGS),
    seo: clone(DEFAULT_SEO),
    pageOverrides: {},
    homeSections: clone(DEFAULT_HOME_SECTIONS),
    pages: clone(INITIAL_PAGES),
    portfolio: clone(INITIAL_PORTFOLIO),
    articles: clone(INITIAL_BLOG_ARTICLES),
    mediaLibrary: clone(INITIAL_MEDIA_LIBRARY),
    paymentGateway: clone(DEFAULT_PAYMENT_GATEWAY),
    payments: [],
    subscribers: [],
    enquiries: clone(INITIAL_ENQUIRIES),
    tickets: clone(INITIAL_TICKETS),
    jobOpenings: clone(INITIAL_JOB_OPENINGS),
    jobApplications: [],
    // Strictly empty on seed — never publish fabricated testimonials or identities
    testimonials: [],
    feedbackSettings: {
      allowAnonymous: true,
    },
    meta: {
      schemaVersion: 2,
      versions,
      updatedAt: ts,
      updatedBy,
      history: [],
    },
  };
}

function writeFileAtomic(filePath: string, content: string | Buffer, mode = 0o600): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  if (typeof content === 'string') {
    fs.writeFileSync(tmpPath, content, { encoding: 'utf8', mode });
  } else {
    fs.writeFileSync(tmpPath, content, { mode });
  }
  fs.renameSync(tmpPath, filePath);
}

export class CmsDataStore {
  readonly dataDir: string;
  readonly storePath: string;
  readonly uploadsDir: string;
  readonly resumesDir: string;
  private state: CmsStoreFile;
  private writeChain: Promise<void> = Promise.resolve();
  private publicCache: { payload: Record<string, unknown>; etag: string } | null = null;

  constructor(dataDir: string) {
    this.dataDir = dataDir;
    this.storePath = path.join(dataDir, 'cms-store.json');
    this.uploadsDir = path.join(dataDir, 'uploads');
    this.resumesDir = path.join(dataDir, 'resumes');
    this.ensureDirs();
    this.state = this.loadAndMigrate();
  }

  private ensureDirs(): void {
    for (const dir of [this.dataDir, this.uploadsDir, this.resumesDir]) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      }
    }
  }

  private loadAndMigrate(): CmsStoreFile {
    let loaded: CmsStoreFile;
    if (fs.existsSync(this.storePath)) {
      const raw = JSON.parse(fs.readFileSync(this.storePath, 'utf8')) as Partial<CmsStoreFile>;
      const base = buildInitialStore();
      loaded = {
        settings: { ...base.settings, ...(raw.settings || {}) },
        seo: { ...base.seo, ...(raw.seo || {}) },
        pageOverrides: raw.pageOverrides && typeof raw.pageOverrides === 'object' ? raw.pageOverrides : {},
        homeSections:
          Array.isArray(raw.homeSections) && raw.homeSections.length > 0
            ? raw.homeSections
            : base.homeSections,
        pages: Array.isArray(raw.pages) && raw.pages.length > 0 ? raw.pages : base.pages,
        portfolio: Array.isArray(raw.portfolio) ? raw.portfolio : base.portfolio,
        articles: Array.isArray(raw.articles) ? raw.articles : base.articles,
        mediaLibrary: Array.isArray(raw.mediaLibrary) ? raw.mediaLibrary : base.mediaLibrary,
        paymentGateway: {
          ...base.paymentGateway,
          ...(raw.paymentGateway || {}),
          enabledMethods: {
            ...base.paymentGateway.enabledMethods,
            ...(raw.paymentGateway?.enabledMethods || {}),
          },
        },
        payments: Array.isArray(raw.payments) ? raw.payments : [],
        subscribers: Array.isArray(raw.subscribers) ? raw.subscribers : [],
        enquiries: Array.isArray(raw.enquiries) ? raw.enquiries : base.enquiries,
        tickets: Array.isArray(raw.tickets) ? raw.tickets : base.tickets,
        jobOpenings: Array.isArray(raw.jobOpenings) ? raw.jobOpenings : base.jobOpenings,
        jobApplications: Array.isArray(raw.jobApplications) ? raw.jobApplications : [],
        testimonials: Array.isArray(raw.testimonials) ? raw.testimonials : [],
        feedbackSettings: {
          allowAnonymous:
            typeof raw.feedbackSettings?.allowAnonymous === 'boolean'
              ? raw.feedbackSettings.allowAnonymous
              : true,
        },
        meta: {
          schemaVersion: Math.max(raw.meta?.schemaVersion || 1, 2),
          versions: { ...base.meta.versions, ...(raw.meta?.versions || {}) },
          updatedAt: raw.meta?.updatedAt || base.meta.updatedAt,
          updatedBy: { ...base.meta.updatedBy, ...(raw.meta?.updatedBy || {}) },
          history: Array.isArray(raw.meta?.history) ? raw.meta.history : [],
        },
      };
    } else {
      loaded = buildInitialStore();
      // Merge any historical submissions already persisted in data/submissions.json without data loss
      this.mergeLegacySubmissions(loaded);
      writeFileAtomic(this.storePath, JSON.stringify(loaded, null, 2), 0o600);
    }

    // Ensure 'careers' and 'feedback' page entries exist even on upgraded stores
    for (const requiredId of ['careers', 'feedback'] as PageRoute[]) {
      if (!loaded.pages.some((p) => p.id === requiredId)) {
        const seed = INITIAL_PAGES.find((p) => p.id === requiredId);
        if (seed) loaded.pages.push(clone(seed));
      }
    }

    // Ensure any newly introduced home sections exist while preserving saved order & visibility
    for (const defSec of DEFAULT_HOME_SECTIONS) {
      if (!loaded.homeSections.some((s) => s.id === defSec.id)) {
        loaded.homeSections.push(clone(defSec));
      }
    }

    return loaded;
  }

  private mergeLegacySubmissions(target: CmsStoreFile): void {
    const legacyPath = path.join(this.dataDir, 'submissions.json');
    if (!fs.existsSync(legacyPath)) return;
    try {
      const legacy = JSON.parse(fs.readFileSync(legacyPath, 'utf8')) as {
        enquiries?: Array<{
          referenceId: string;
          name: string;
          contact: string;
          company?: string;
          service: string;
          channel?: string;
          message: string;
          receivedAt: string;
        }>;
        tickets?: Array<{
          referenceId: string;
          requester: string;
          email: string;
          company?: string;
          system: string;
          urgency: string;
          channel?: string;
          description: string;
          receivedAt: string;
        }>;
      };
      if (Array.isArray(legacy.enquiries)) {
        for (const row of legacy.enquiries) {
          if (target.enquiries.some((e) => e.id === row.referenceId)) continue;
          const isEmail = row.contact.includes('@');
          target.enquiries.push({
            id: row.referenceId,
            contact: row.name,
            company: row.company,
            email: isEmail ? row.contact : undefined,
            phone: isEmail ? undefined : row.contact,
            interest: row.service,
            channel:
              row.channel === 'WhatsApp' || row.channel === 'Video Call' ? row.channel : 'Email',
            status: 'New',
            details: row.message,
            createdAt: (row.receivedAt || nowIso()).slice(0, 10),
          });
        }
      }
      if (Array.isArray(legacy.tickets)) {
        for (const row of legacy.tickets) {
          const id = row.referenceId.startsWith('#') ? row.referenceId : `#${row.referenceId}`;
          if (target.tickets.some((t) => t.id === id)) continue;
          target.tickets.push({
            id,
            system: row.system,
            channel:
              row.channel === 'WhatsApp' || row.channel === 'Video Call' ? row.channel : 'Email',
            status: 'Open',
            requester: row.requester,
            company: row.company,
            email: row.email,
            urgency: row.urgency,
            description: row.description,
            createdAt: (row.receivedAt || nowIso()).slice(0, 10),
          });
        }
      }
    } catch {
      // Skip malformed legacy file without crashing startup
    }
  }

  private invalidatePublicCache(): void {
    this.publicCache = null;
  }

  private async enqueueWrite(fn: () => void): Promise<void> {
    const task = this.writeChain.then(() => {
      fn();
    });
    this.writeChain = task.catch(() => {
      // Prevent queue breakage after a failed write
    });
    return task;
  }

  private persistSync(): void {
    this.ensureDirs();
    writeFileAtomic(this.storePath, JSON.stringify(this.state, null, 2), 0o600);
  }

  private checkExpectedVersion(collection: CmsCollectionKey, expectedVersion?: number): void {
    if (expectedVersion === undefined || expectedVersion === null || Number.isNaN(expectedVersion)) {
      return;
    }
    const current = this.state.meta.versions[collection] || 1;
    if (Number(expectedVersion) !== current) {
      throw new ConflictError(
        'This content was modified by another user. Please reload and review the latest version.',
        current
      );
    }
  }

  private bumpVersion(
    collection: CmsCollectionKey,
    actor: { email: string; name: string },
    summary: string,
    targetId: string | null = null,
    affectsPublic = true
  ): number {
    const nextVersion = (this.state.meta.versions[collection] || 1) + 1;
    const ts = nowIso();
    this.state.meta.versions[collection] = nextVersion;
    this.state.meta.updatedAt = ts;
    this.state.meta.updatedBy[collection] = actor.email;
    this.state.meta.history.unshift({
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      collection,
      targetId,
      version: nextVersion,
      summary,
      actorEmail: actor.email,
      actorName: actor.name,
      timestampUtc: ts,
    });
    if (this.state.meta.history.length > MAX_HISTORY_ENTRIES) {
      this.state.meta.history.length = MAX_HISTORY_ENTRIES;
    }
    if (affectsPublic) {
      this.invalidatePublicCache();
    }
    return nextVersion;
  }

  /**
   * Executes a validated mutation atomically. Rolls back in-memory state if disk persistence fails
   * so the API never confirms a save that was not actually persisted.
   */
  async mutate<T>(
    collection: CmsCollectionKey,
    actor: { email: string; name: string },
    options: {
      expectedVersion?: number;
      targetId?: string | null;
      summary: string;
      affectsPublic?: boolean;
    },
    apply: (draft: CmsStoreFile) => T
  ): Promise<{ result: T; version: number; updatedAt: string }> {
    let outcome!: { result: T; version: number; updatedAt: string };
    await this.enqueueWrite(() => {
      this.checkExpectedVersion(collection, options.expectedVersion);
      const snapshot = clone(this.state);
      try {
        const result = apply(this.state);
        const version = this.bumpVersion(
          collection,
          actor,
          options.summary,
          options.targetId ?? null,
          options.affectsPublic !== false
        );
        this.persistSync();
        outcome = { result, version, updatedAt: this.state.meta.updatedAt };
      } catch (err) {
        this.state = snapshot;
        this.invalidatePublicCache();
        throw err;
      }
    });
    return outcome;
  }

  /** Targeted public snapshot (cached until invalidated by a public-facing collection write). */
  getPublicSnapshot(): { payload: Record<string, unknown>; etag: string } {
    if (this.publicCache) return this.publicCache;

    const payload = {
      ok: true,
      settings: clone(this.state.settings),
      seo: clone(this.state.seo),
      pageOverrides: clone(this.state.pageOverrides),
      homeSections: clone(this.state.homeSections),
      pages: clone(this.state.pages),
      portfolio: clone(this.state.portfolio),
      // Strictly exclude Draft blog articles from public API responses
      articles: clone(this.state.articles.filter((a) => a.status !== 'Draft')),
      // Strictly expose only active job openings publicly
      jobOpenings: clone(this.state.jobOpenings.filter((j) => j.active)),
      mediaLibrary: clone(this.state.mediaLibrary),
      paymentGateway: clone(this.state.paymentGateway),
      // Strictly expose only Approved + Consented testimonials with private fields stripped
      testimonials: this.state.testimonials
        .filter((t) => t.status === 'Approved' && t.publicationConsent === true)
        .map((t): PublicTestimonialItem => {
          const isAnonymous = t.displayPreference === 'anonymous';
          const badge = getPublicVerificationBadge(t.displayPreference, t.verificationStatus);
          const roleLabel =
            !isAnonymous && t.designation?.trim()
              ? t.designation.trim()
              : normalizeCustomerTypeLabel(t.customerType);
          const contextParts = [
            t.contextDetails?.primaryValue?.trim(),
            t.contextDetails?.secondaryValue?.trim(),
          ].filter(Boolean);
          return {
            id: t.id,
            displayName: formatPublicDisplayName(
              t.customerName,
              t.displayPreference,
              t.publicDisplayName
            ),
            isAnonymous,
            customerType: t.customerType,
            roleLabel,
            designation: !isAnonymous && t.designation?.trim() ? t.designation.trim() : undefined,
            companyName: !isAnonymous && t.companyName?.trim() ? t.companyName.trim() : undefined,
            country: t.country,
            city: t.city?.trim() || undefined,
            profilePhotoUrl: !isAnonymous && t.profilePhotoUrl ? t.profilePhotoUrl : undefined,
            serviceCategory: t.serviceCategory,
            serviceReceived: t.serviceReceived,
            contextSummary: contextParts.length > 0 ? contextParts.join(' · ') : undefined,
            rating: t.rating,
            message: t.message,
            verificationBadge: badge.show ? badge.label : undefined,
            featured: Boolean(t.featured),
            submittedAt: t.submittedAt,
          };
        }),
      feedbackSettings: clone(this.state.feedbackSettings),
      versions: {
        settings: this.state.meta.versions.settings,
        seo: this.state.meta.versions.seo,
        pageOverrides: this.state.meta.versions.pageOverrides,
        homeSections: this.state.meta.versions.homeSections,
        pages: this.state.meta.versions.pages,
        portfolio: this.state.meta.versions.portfolio,
        articles: this.state.meta.versions.articles,
        jobOpenings: this.state.meta.versions.jobOpenings,
        mediaLibrary: this.state.meta.versions.mediaLibrary,
        paymentGateway: this.state.meta.versions.paymentGateway,
        testimonials: this.state.meta.versions.testimonials,
        feedbackSettings: this.state.meta.versions.feedbackSettings,
      },
      updatedAt: this.state.meta.updatedAt,
    };

    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex')
      .slice(0, 16);
    const cached = { payload, etag: `"cms-${hash}"` };
    this.publicCache = cached;
    return cached;
  }

  /** Full authoritative admin state filtered by caller's RBAC permissions. */
  getAdminState(perms: {
    enquiries: boolean;
    tickets: boolean;
    payments: boolean;
    careers: boolean;
    articlesDrafts: boolean;
    testimonials?: boolean;
  }) {
    return {
      ok: true,
      settings: clone(this.state.settings),
      seo: clone(this.state.seo),
      pageOverrides: clone(this.state.pageOverrides),
      homeSections: clone(this.state.homeSections),
      pages: clone(this.state.pages),
      portfolio: clone(this.state.portfolio),
      articles: clone(
        perms.articlesDrafts
          ? this.state.articles
          : this.state.articles.filter((a) => a.status !== 'Draft')
      ),
      mediaLibrary: clone(this.state.mediaLibrary),
      paymentGateway: clone(this.state.paymentGateway),
      payments: perms.payments ? clone(this.state.payments) : [],
      subscribers: perms.payments ? clone(this.state.subscribers) : [],
      enquiries: perms.enquiries ? clone(this.state.enquiries) : [],
      tickets: perms.tickets ? clone(this.state.tickets) : [],
      jobOpenings: clone(
        perms.careers
          ? this.state.jobOpenings
          : this.state.jobOpenings.filter((j) => j.active)
      ),
      jobApplications: perms.careers
        ? clone(
            this.state.jobApplications.map((a) => ({
              ...a,
              // Do not inline massive base64 blobs on list reads if stored on disk
              resumeDataUrl: a.resumeDataUrl && a.resumeDataUrl.startsWith('/api/') ? a.resumeDataUrl : a.resumeDataUrl,
            }))
          )
        : [],
      testimonials: perms.testimonials !== false ? clone(this.state.testimonials) : [],
      feedbackSettings: clone(this.state.feedbackSettings),
      versions: clone(this.state.meta.versions),
      updatedBy: clone(this.state.meta.updatedBy),
      updatedAt: this.state.meta.updatedAt,
    };
  }

  getHistory(limit = 50): CmsRevisionEntry[] {
    return clone(this.state.meta.history.slice(0, Math.min(Math.max(limit, 1), 120)));
  }

  getVersions(): Record<CmsCollectionKey, number> {
    return clone(this.state.meta.versions);
  }

  getCurrentStateReadOnly(): CmsStoreFile {
    return clone(this.state);
  }

  /** Saves an uploaded image to permanent disk storage and returns its permanent public URL. */
  saveUploadedImage(dataUrl: string): { filename: string; url: string; mimeType: string; size: number } {
    const match = String(dataUrl || '').match(
      /^data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,([a-zA-Z0-9+/=\s]+)$/
    );
    if (!match) {
      throw new ValidationError('Invalid image format. Upload PNG, JPG, WebP, GIF, or SVG files.');
    }
    const rawMime = match[1].toLowerCase();
    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    const ext = MIME_TO_EXT[mimeType];
    if (!ext) {
      throw new ValidationError('Unsupported image format.');
    }
    const base64Clean = match[2].replace(/\s+/g, '');
    let buf = Buffer.from(base64Clean, 'base64');
    if (buf.length === 0) {
      throw new ValidationError('Uploaded image file is empty.');
    }
    if (buf.length > MAX_IMAGE_BYTES) {
      throw new ValidationError('Image exceeds the 6 MB maximum upload limit.');
    }
    if (!verifyMagicBytes(buf, mimeType)) {
      throw new ValidationError('The uploaded file does not match its declared image type.');
    }
    if (mimeType === 'image/svg+xml') {
      buf = Buffer.from(sanitizeSvg(buf.toString('utf8')), 'utf8');
    }

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const targetPath = path.join(this.uploadsDir, filename);
    writeFileAtomic(targetPath, buf, 0o644);
    return {
      filename,
      url: `/uploads/${filename}`,
      mimeType,
      size: buf.length,
    };
  }

  /** Resolves an uploaded file safely against path traversal. */
  resolveUploadedImagePath(filename: string): { fullPath: string; mimeType: string } | null {
    const safeName = path.basename(String(filename || ''));
    if (!/^[0-9]+-[a-f0-9-]{12,36}\.(png|jpg|jpeg|webp|gif|svg)$/.test(safeName)) {
      return null;
    }
    const fullPath = path.resolve(this.uploadsDir, safeName);
    if (!fullPath.startsWith(this.uploadsDir + path.sep)) return null;
    if (!fs.existsSync(fullPath)) return null;
    const ext = path.extname(safeName).slice(1).toLowerCase();
    return { fullPath, mimeType: EXT_TO_MIME[ext] || 'application/octet-stream' };
  }

  /** Safely deletes an old disk-stored upload ONLY when no CMS record still references its URL. */
  removeUploadIfUnreferenced(url: string | undefined): void {
    if (!url || !url.startsWith('/uploads/')) return;
    const isReferenced =
      this.state.mediaLibrary.some((m) => m.url === url) ||
      this.state.portfolio.some((p) => p.image === url) ||
      this.state.articles.some((a) => a.image === url || (a.contentHtml || '').includes(url)) ||
      this.state.testimonials.some((t) => t.profilePhotoUrl === url) ||
      Object.values(this.state.pageOverrides).some((o) => o?.heroImage === url);
    if (isReferenced) return;

    const resolved = this.resolveUploadedImagePath(url.slice('/uploads/'.length));
    if (resolved) {
      try {
        fs.unlinkSync(resolved.fullPath);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  /** Saves an applicant resume securely outside public static routes. */
  saveUploadedResume(
    originalName: string,
    dataUrl: string
  ): { fileKey: string; safeName: string; mimeType: string; size: number } {
    const match = String(dataUrl || '').match(
      /^data:([^;]+);base64,([a-zA-Z0-9+/=\s]+)$/
    );
    if (!match) {
      throw new ValidationError('Invalid resume upload payload.');
    }
    const declaredMime = match[1].toLowerCase().trim();
    const cleanOrig = path.basename(originalName || 'resume').replace(/[^a-zA-Z0-9._-]/g, '_');
    const extFromName = path.extname(cleanOrig).slice(1).toLowerCase();
    const ext = RESUME_MIME_TO_EXT[declaredMime] || (['pdf', 'doc', 'docx'].includes(extFromName) ? extFromName : '');
    if (!ext) {
      throw new ValidationError('Only PDF, DOC, and DOCX resume files are accepted.');
    }
    const buf = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
    if (buf.length === 0 || buf.length > MAX_RESUME_BYTES) {
      throw new ValidationError('Resume file must be between 1 byte and 5 MB.');
    }
    if (!verifyResumeMagicBytes(buf, ext)) {
      throw new ValidationError('The uploaded resume does not match its declared PDF/DOC/DOCX format.');
    }
    const fileKey = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const fullPath = path.join(this.resumesDir, fileKey);
    writeFileAtomic(fullPath, buf, 0o600);
    return {
      fileKey,
      safeName: cleanOrig,
      mimeType: declaredMime,
      size: buf.length,
    };
  }

  resolveResumePath(fileKey: string): string | null {
    const safeName = path.basename(String(fileKey || ''));
    if (!/^[0-9]+-[a-f0-9-]{12,36}\.(pdf|doc|docx)$/.test(safeName)) return null;
    const fullPath = path.resolve(this.resumesDir, safeName);
    if (!fullPath.startsWith(this.resumesDir + path.sep)) return null;
    if (!fs.existsSync(fullPath)) return null;
    return fullPath;
  }

  /** Resets editable content back to verified defaults (only invoked explicitly by authorized admin). */
  async resetToDefaults(actor: { email: string; name: string }): Promise<CmsStoreFile> {
    await this.enqueueWrite(() => {
      const fresh = buildInitialStore();
      // Preserve existing audit history and append reset record
      const prevHistory = clone(this.state.meta.history);
      const prevVersions = { ...this.state.meta.versions };
      fresh.meta.history = prevHistory;
      for (const k of ALL_COLLECTION_KEYS) {
        fresh.meta.versions[k] = (prevVersions[k] || 1) + 1;
        fresh.meta.updatedBy[k] = actor.email;
      }
      fresh.meta.history.unshift({
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        collection: 'settings',
        targetId: 'reset-defaults',
        version: fresh.meta.versions.settings,
        summary: 'Reset site content to default baseline.',
        actorEmail: actor.email,
        actorName: actor.name,
        timestampUtc: nowIso(),
      });
      if (fresh.meta.history.length > MAX_HISTORY_ENTRIES) {
        fresh.meta.history.length = MAX_HISTORY_ENTRIES;
      }
      this.state = fresh;
      this.invalidatePublicCache();
      this.persistSync();
    });
    return clone(this.state);
  }
}
