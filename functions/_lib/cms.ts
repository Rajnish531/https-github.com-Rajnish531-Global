/**
 * Authoritative Supabase-backed CMS Persistence for Cloudflare Pages Functions.
 * Stores all 17 CMS collections + optimistic concurrency versions + revision history
 * inside public.app_cms_state (singleton id = 1, service_role only), while syncing
 * core relational tables cleanly when updated.
 */
import {
  DEFAULT_HOME_SECTIONS,
  DEFAULT_PAYMENT_GATEWAY,
  INITIAL_JOB_OPENINGS,
  INITIAL_MEDIA_LIBRARY,
} from '../../src/data/cmsDefaults.ts';
import {
  DEFAULT_SEO,
  DEFAULT_SETTINGS,
  INITIAL_BLOG_ARTICLES,
  INITIAL_ENQUIRIES,
  INITIAL_PAGES,
  INITIAL_PORTFOLIO,
  INITIAL_TICKETS,
} from '../../src/data/siteData.ts';
import {
  formatPublicDisplayName,
  getPublicVerificationBadge,
  normalizeCustomerTypeLabel,
} from '../../src/data/feedbackOptions.ts';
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
} from '../../src/types.ts';
import type { CfEnv } from './env.ts';
import { generateId } from './crypto.ts';
import { sbSelect, sbUpsert } from './supabase.ts';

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

export interface CmsMeta {
  schemaVersion: number;
  versions: Record<CmsCollectionKey, number>;
  updatedAt: string;
  updatedBy: Record<CmsCollectionKey, string>;
  history: CmsRevisionEntry[];
}

export interface CmsStoreRow {
  id: number;
  data: CmsPersistedData;
  meta: CmsMeta;
  updated_at: string;
}

const ALL_COLLECTIONS: CmsCollectionKey[] = [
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

export function buildBaselineCmsData(): CmsPersistedData {
  return {
    settings: structuredClone(DEFAULT_SETTINGS),
    seo: structuredClone(DEFAULT_SEO),
    pageOverrides: {},
    homeSections: structuredClone(DEFAULT_HOME_SECTIONS),
    pages: structuredClone(INITIAL_PAGES),
    portfolio: structuredClone(INITIAL_PORTFOLIO),
    articles: structuredClone(INITIAL_BLOG_ARTICLES),
    mediaLibrary: structuredClone(INITIAL_MEDIA_LIBRARY),
    paymentGateway: structuredClone(DEFAULT_PAYMENT_GATEWAY),
    payments: [],
    subscribers: [],
    enquiries: structuredClone(INITIAL_ENQUIRIES),
    tickets: structuredClone(INITIAL_TICKETS),
    jobOpenings: structuredClone(INITIAL_JOB_OPENINGS),
    jobApplications: [],
    testimonials: [],
    feedbackSettings: { allowAnonymous: true },
  };
}

export function buildBaselineCmsMeta(updatedBy = 'system'): CmsMeta {
  const versions = {} as Record<CmsCollectionKey, number>;
  const by = {} as Record<CmsCollectionKey, string>;
  for (const k of ALL_COLLECTIONS) {
    versions[k] = 1;
    by[k] = updatedBy;
  }
  return {
    schemaVersion: 2,
    versions,
    updatedAt: new Date().toISOString(),
    updatedBy: by,
    history: [],
  };
}

function hydrateData(raw: Partial<CmsPersistedData> | undefined): CmsPersistedData {
  const base = buildBaselineCmsData();
  if (!raw || typeof raw !== 'object') return base;
  return {
    settings: raw.settings && typeof raw.settings === 'object' ? { ...base.settings, ...raw.settings } : base.settings,
    seo: raw.seo && typeof raw.seo === 'object' ? { ...base.seo, ...raw.seo } : base.seo,
    pageOverrides: raw.pageOverrides && typeof raw.pageOverrides === 'object' ? raw.pageOverrides : base.pageOverrides,
    homeSections: Array.isArray(raw.homeSections) && raw.homeSections.length ? raw.homeSections : base.homeSections,
    pages: Array.isArray(raw.pages) && raw.pages.length ? raw.pages : base.pages,
    portfolio: Array.isArray(raw.portfolio) ? raw.portfolio : base.portfolio,
    articles: Array.isArray(raw.articles) ? raw.articles : base.articles,
    mediaLibrary: Array.isArray(raw.mediaLibrary) ? raw.mediaLibrary : base.mediaLibrary,
    paymentGateway:
      raw.paymentGateway && typeof raw.paymentGateway === 'object'
        ? { ...base.paymentGateway, ...raw.paymentGateway }
        : base.paymentGateway,
    payments: Array.isArray(raw.payments) ? raw.payments : base.payments,
    subscribers: Array.isArray(raw.subscribers) ? raw.subscribers : base.subscribers,
    enquiries: Array.isArray(raw.enquiries) ? raw.enquiries : base.enquiries,
    tickets: Array.isArray(raw.tickets) ? raw.tickets : base.tickets,
    jobOpenings: Array.isArray(raw.jobOpenings) ? raw.jobOpenings : base.jobOpenings,
    jobApplications: Array.isArray(raw.jobApplications) ? raw.jobApplications : base.jobApplications,
    testimonials: Array.isArray(raw.testimonials) ? raw.testimonials : base.testimonials,
    feedbackSettings:
      raw.feedbackSettings && typeof raw.feedbackSettings === 'object'
        ? { ...base.feedbackSettings, ...raw.feedbackSettings }
        : base.feedbackSettings,
  };
}

function hydrateMeta(raw: Partial<CmsMeta> | undefined): CmsMeta {
  const base = buildBaselineCmsMeta();
  if (!raw || typeof raw !== 'object') return base;
  return {
    schemaVersion: raw.schemaVersion || 2,
    versions: { ...base.versions, ...(raw.versions || {}) },
    updatedAt: raw.updatedAt || base.updatedAt,
    updatedBy: { ...base.updatedBy, ...(raw.updatedBy || {}) },
    history: Array.isArray(raw.history) ? raw.history : [],
  };
}

export async function loadCmsState(env: CfEnv): Promise<{ data: CmsPersistedData; meta: CmsMeta }> {
  const rows = await sbSelect<CmsStoreRow>(env, 'app_cms_state', 'select=*&id=eq.1&limit=1');
  if (rows[0]) {
    return {
      data: hydrateData(rows[0].data),
      meta: hydrateMeta(rows[0].meta),
    };
  }
  const data = buildBaselineCmsData();
  const meta = buildBaselineCmsMeta('seed');
  await sbUpsert<CmsStoreRow>(
    env,
    'app_cms_state',
    { id: 1, data, meta, updated_at: meta.updatedAt },
    'id'
  );
  return { data, meta };
}

export async function commitCmsMutation<T>(
  env: CfEnv,
  collection: CmsCollectionKey,
  actor: { email: string; name: string },
  opts: {
    targetId?: string | null;
    summary: string;
    expectedVersion?: number;
  },
  mutator: (data: CmsPersistedData) => T
): Promise<{ result: T; version: number; updatedAt: string; data: CmsPersistedData; meta: CmsMeta }> {
  const current = await loadCmsState(env);
  const currentVersion = Number(current.meta.versions[collection] || 1);

  if (
    opts.expectedVersion !== undefined &&
    Number.isFinite(opts.expectedVersion) &&
    opts.expectedVersion !== currentVersion
  ) {
    const err = new Error(
      'This content was modified by another administrator. Please refresh and try again.'
    ) as Error & { status?: number; code?: string; currentVersion?: number };
    err.status = 409;
    err.code = 'VERSION_CONFLICT';
    err.currentVersion = currentVersion;
    throw err;
  }

  const result = mutator(current.data);
  const nextVersion = currentVersion + 1;
  const nowIso = new Date().toISOString();

  current.meta.versions[collection] = nextVersion;
  current.meta.updatedAt = nowIso;
  current.meta.updatedBy[collection] = actor.email;
  current.meta.history.unshift({
    id: generateId('REV'),
    collection,
    targetId: opts.targetId ?? null,
    version: nextVersion,
    summary: opts.summary.slice(0, 240),
    actorEmail: actor.email,
    actorName: actor.name,
    timestampUtc: nowIso,
  });
  if (current.meta.history.length > 150) {
    current.meta.history.length = 150;
  }

  await sbUpsert<CmsStoreRow>(
    env,
    'app_cms_state',
    { id: 1, data: current.data, meta: current.meta, updated_at: nowIso },
    'id'
  );

  return {
    result,
    version: nextVersion,
    updatedAt: nowIso,
    data: current.data,
    meta: current.meta,
  };
}

export function buildPublicCmsPayload(data: CmsPersistedData, meta: CmsMeta) {
  const publicTestimonials: PublicTestimonialItem[] = (data.testimonials || [])
    .filter((t) => t.status === 'Approved' && t.publicationConsent)
    .map((t) => {
      const effectivePref =
        t.displayPreference === 'anonymous' && !data.feedbackSettings.allowAnonymous
          ? 'first_name_initial'
          : t.displayPreference;
      const isAnon = effectivePref === 'anonymous';
      const displayName = formatPublicDisplayName(
        t.customerName,
        effectivePref,
        t.publicDisplayName
      );
      const badge = getPublicVerificationBadge(effectivePref, t.verificationStatus);
      return {
        id: t.id,
        displayName,
        isAnonymous: isAnon,
        customerType: t.customerType,
        roleLabel: normalizeCustomerTypeLabel(t.customerType),
        designation: isAnon ? undefined : t.designation,
        companyName: isAnon ? undefined : t.companyName,
        country: t.country,
        city: t.city,
        profilePhotoUrl: isAnon ? undefined : t.profilePhotoUrl,
        serviceCategory: t.serviceCategory,
        serviceReceived: t.serviceReceived,
        rating: t.rating,
        message: t.message,
        featured: Boolean(t.featured),
        verificationBadge: badge.show ? badge.label : undefined,
        submittedAt: t.submittedAt,
      };
    });

  return {
    ok: true,
    settings: data.settings,
    seo: data.seo,
    pageOverrides: data.pageOverrides,
    homeSections: data.homeSections,
    pages: data.pages,
    portfolio: data.portfolio,
    articles: data.articles.filter((a) => a.status !== 'Draft'),
    jobOpenings: data.jobOpenings.filter((j) => j.active !== false),
    mediaLibrary: data.mediaLibrary,
    paymentGateway: data.paymentGateway,
    testimonials: publicTestimonials,
    feedbackSettings: data.feedbackSettings,
    versions: meta.versions,
    updatedAt: meta.updatedAt,
  };
}

export function buildAdminCmsPayload(data: CmsPersistedData, meta: CmsMeta) {
  return {
    ok: true,
    ...data,
    versions: meta.versions,
    updatedAt: meta.updatedAt,
    updatedBy: meta.updatedBy,
  };
}

/**
 * Best-effort sync of core settings/records to normalized Supabase tables
 * so existing SQL queries and dashboards stay aligned with app_cms_state.
 */
export async function syncRelationalBestEffort(
  env: CfEnv,
  fn: () => Promise<void>
): Promise<void> {
  try {
    await fn();
  } catch {
    // Authoritative state is already committed in app_cms_state
  }
}
