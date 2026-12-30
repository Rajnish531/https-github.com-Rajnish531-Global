/**
 * Typed client for Global Infosoft's authoritative server-side CMS & Media persistence APIs.
 *
 * Uses the in-memory admin bearer token for all /api/admin/cms/* mutations.
 * Never swallows network, validation, authorization, or version-conflict errors.
 */
import type {
  ApplicationStatus,
  BlogArticle,
  CustomerType,
  DisplayNamePreference,
  EnquiryItem,
  FeedbackServiceCategory,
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
  PaymentStatus,
  PortfolioItem,
  PublicTestimonialItem,
  SeoSettings,
  SiteSettings,
  SupportTicket,
  TestimonialContextDetails,
  TestimonialItem,
  TestimonialStatus,
} from '../types';
import { ApiError, getAdminToken } from './adminApi';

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

export type CmsVersions = Partial<Record<CmsCollectionKey, number>>;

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

export interface PublicCmsResponse {
  ok: boolean;
  settings: SiteSettings;
  seo: SeoSettings;
  pageOverrides: Partial<Record<PageRoute, PageContentOverride>>;
  homeSections: HomeSectionConfig[];
  pages: PageVisibilityItem[];
  portfolio: PortfolioItem[];
  articles: BlogArticle[];
  jobOpenings: JobOpening[];
  mediaLibrary: MediaAsset[];
  paymentGateway: PaymentGatewayConfig;
  testimonials?: PublicTestimonialItem[];
  feedbackSettings?: FeedbackSettings;
  versions: CmsVersions;
  updatedAt: string;
}

export interface AdminCmsStateResponse extends Omit<PublicCmsResponse, 'testimonials'> {
  testimonials: TestimonialItem[];
  feedbackSettings: FeedbackSettings;
  payments: PaymentRecord[];
  subscribers: string[];
  enquiries: EnquiryItem[];
  tickets: SupportTicket[];
  jobApplications: JobApplication[];
  updatedBy: Partial<Record<CmsCollectionKey, string>>;
}

export interface FeedbackSubmissionPayload {
  customerName: string;
  publicDisplayName?: string;
  displayPreference: DisplayNamePreference;
  customerType: CustomerType;
  designation?: string;
  companyName?: string;
  country: string;
  city?: string;
  email: string;
  profilePhotoDataUrl?: string;
  serviceCategory: FeedbackServiceCategory;
  serviceReceived: string;
  contextDetails?: TestimonialContextDetails;
  rating: number;
  message: string;
  publicationConsent: boolean;
}

export interface FeedbackSubmissionReceipt {
  id: string;
  status: TestimonialStatus;
  displayPreview: string;
  publicationConsent: boolean;
  submittedAt: string;
}

export interface CmsMutationResponse<T> {
  ok: boolean;
  data: T;
  version: number;
  updatedAt: string;
}

export const SAVE_MESSAGES = {
  success: 'Changes saved successfully.',
  error: 'Unable to save changes. Please try again.',
  validation: 'Please correct the highlighted fields.',
  network: 'Connection problem. Your changes have not been confirmed as saved.',
  conflict: 'This content was modified by another user. Please reload and review the latest version.',
} as const;

export class CmsApiError extends ApiError {
  fieldErrors?: Record<string, string>;
  currentVersion?: number;
  constructor(
    message: string,
    status: number,
    code?: string,
    fieldErrors?: Record<string, string>,
    currentVersion?: number
  ) {
    super(message, status, code);
    this.fieldErrors = fieldErrors;
    this.currentVersion = currentVersion;
  }
}

async function cmsFetch<T>(
  url: string,
  options: RequestInit = {},
  requireAuth = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getAdminToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else if (requireAuth) {
    throw new CmsApiError('Your admin session has expired. Please sign in again.', 401, 'AUTH_REQUIRED');
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new CmsApiError(SAVE_MESSAGES.network, 0, 'NETWORK_ERROR');
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? ((await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        fieldErrors?: Record<string, string>;
        currentVersion?: number;
      })
    : {};

  if (!res.ok) {
    if (res.status === 409) {
      throw new CmsApiError(
        data.error || SAVE_MESSAGES.conflict,
        409,
        data.code || 'VERSION_CONFLICT',
        data.fieldErrors,
        data.currentVersion
      );
    }
    if (res.status === 400) {
      throw new CmsApiError(
        data.error || SAVE_MESSAGES.validation,
        400,
        data.code || 'VALIDATION_ERROR',
        data.fieldErrors
      );
    }
    if (res.status === 401) {
      throw new CmsApiError(
        data.error || 'Your admin session has expired. Please sign in again.',
        401,
        data.code || 'AUTH_EXPIRED'
      );
    }
    if (res.status === 403) {
      throw new CmsApiError(
        data.error || 'You do not have permission to perform this action.',
        403,
        data.code || 'PERMISSION_DENIED'
      );
    }
    throw new CmsApiError(
      data.error || SAVE_MESSAGES.error,
      res.status,
      data.code || 'SERVER_ERROR'
    );
  }

  if (!contentType.includes('application/json')) {
    throw new CmsApiError(
      'Unable to reach the CMS API at this host (received a non-JSON response).',
      res.status,
      'NON_JSON_RESPONSE'
    );
  }

  return data as T;
}

export const cmsApi = {
  // Public
  getPublic: () => cmsFetch<PublicCmsResponse>('/api/cms/public', { method: 'GET' }, false),
  subscribePublic: (email: string) =>
    cmsFetch<{ ok: boolean; email: string; version: number }>(
      '/api/cms/subscribers',
      { method: 'POST', body: JSON.stringify({ email }) },
      false
    ),
  logPublicPayment: (payload: Omit<PaymentRecord, 'id' | 'createdAt'>) =>
    cmsFetch<{ ok: boolean; data: PaymentRecord; version: number }>(
      '/api/cms/payments',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    ),
  submitPublicApplication: (payload: Omit<JobApplication, 'id' | 'status' | 'submittedAt'>) =>
    cmsFetch<{ ok: boolean; data: { id: string; jobTitle: string; status: ApplicationStatus; submittedAt: string }; version: number }>(
      '/api/cms/careers/applications',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    ),

  // Protected Admin
  getAdminState: () =>
    cmsFetch<AdminCmsStateResponse>('/api/admin/cms/state', { method: 'GET' }, true),
  getHistory: (limit = 60) =>
    cmsFetch<{ ok: boolean; history: CmsRevisionEntry[] }>(
      `/api/admin/cms/history?limit=${limit}`,
      { method: 'GET' },
      true
    ),

  saveSettings: (data: SiteSettings, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<SiteSettings>>(
      '/api/admin/cms/settings',
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  saveSeo: (data: SeoSettings, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<SeoSettings>>(
      '/api/admin/cms/seo',
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  savePageOverride: (routeId: PageRoute, data: PageContentOverride, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<Partial<Record<PageRoute, PageContentOverride>>> & { savedOverride: PageContentOverride }>(
      `/api/admin/cms/page-overrides/${encodeURIComponent(routeId)}`,
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  resetPageOverride: (routeId: PageRoute) =>
    cmsFetch<CmsMutationResponse<Partial<Record<PageRoute, PageContentOverride>>>>(
      `/api/admin/cms/page-overrides/${encodeURIComponent(routeId)}`,
      { method: 'DELETE' },
      true
    ),
  saveHomeSections: (data: HomeSectionConfig[], expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<HomeSectionConfig[]>>(
      '/api/admin/cms/home-sections',
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  togglePagePublished: (routeId: PageRoute, published: boolean) =>
    cmsFetch<CmsMutationResponse<PageVisibilityItem[]>>(
      `/api/admin/cms/pages/${encodeURIComponent(routeId)}`,
      { method: 'PATCH', body: JSON.stringify({ published }) },
      true
    ),

  // Portfolio
  createPortfolio: (data: Omit<PortfolioItem, 'id'>) =>
    cmsFetch<CmsMutationResponse<PortfolioItem>>(
      '/api/admin/cms/portfolio',
      { method: 'POST', body: JSON.stringify({ data }) },
      true
    ),
  updatePortfolio: (id: string, data: Partial<PortfolioItem>, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<PortfolioItem>>(
      `/api/admin/cms/portfolio/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  deletePortfolio: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/portfolio/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),

  // Blog Articles
  createArticle: (data: Omit<BlogArticle, 'id'>) =>
    cmsFetch<CmsMutationResponse<BlogArticle>>(
      '/api/admin/cms/articles',
      { method: 'POST', body: JSON.stringify({ data }) },
      true
    ),
  updateArticle: (id: string, data: Partial<BlogArticle>, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<BlogArticle>>(
      `/api/admin/cms/articles/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  deleteArticle: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/articles/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),

  // Media Library
  uploadMedia: (payload: { dataUrl: string; name: string; alt: string; category?: MediaAsset['category'] }) =>
    cmsFetch<CmsMutationResponse<MediaAsset>>(
      '/api/admin/cms/media/upload',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  replaceMedia: (id: string, payload: { dataUrl: string; name?: string }) =>
    cmsFetch<CmsMutationResponse<MediaAsset>>(
      `/api/admin/cms/media/${encodeURIComponent(id)}/replace`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),
  updateMedia: (id: string, data: Partial<Pick<MediaAsset, 'name' | 'alt' | 'category'>>) =>
    cmsFetch<CmsMutationResponse<MediaAsset>>(
      `/api/admin/cms/media/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ data }) },
      true
    ),
  deleteMedia: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/media/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),

  // Enquiries
  updateEnquiryStatus: (id: string, status: EnquiryItem['status']) =>
    cmsFetch<CmsMutationResponse<EnquiryItem>>(
      `/api/admin/cms/enquiries/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true
    ),
  deleteEnquiry: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/enquiries/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),

  // Tickets
  createTicket: (data: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) =>
    cmsFetch<CmsMutationResponse<SupportTicket>>(
      '/api/admin/cms/tickets',
      { method: 'POST', body: JSON.stringify({ data }) },
      true
    ),
  updateTicketStatus: (id: string, status: SupportTicket['status']) =>
    cmsFetch<CmsMutationResponse<SupportTicket>>(
      `/api/admin/cms/tickets/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true
    ),
  deleteTicket: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/tickets/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),

  // Payments & Gateway
  createPayment: (data: Omit<PaymentRecord, 'id' | 'createdAt'>) =>
    cmsFetch<CmsMutationResponse<PaymentRecord>>(
      '/api/admin/cms/payments',
      { method: 'POST', body: JSON.stringify({ data }) },
      true
    ),
  updatePaymentStatus: (id: string, status: PaymentStatus) =>
    cmsFetch<CmsMutationResponse<PaymentRecord>>(
      `/api/admin/cms/payments/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true
    ),
  deletePayment: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/payments/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),
  savePaymentGateway: (data: PaymentGatewayConfig, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<PaymentGatewayConfig>>(
      '/api/admin/cms/payment-gateway',
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),

  // Subscribers
  addSubscriber: (email: string) =>
    cmsFetch<{ ok: boolean; email: string; version: number; updatedAt: string }>(
      '/api/admin/cms/subscribers',
      { method: 'POST', body: JSON.stringify({ email }) },
      true
    ),
  removeSubscriber: (email: string) =>
    cmsFetch<{ ok: boolean; email: string; version: number; updatedAt: string }>(
      `/api/admin/cms/subscribers/${encodeURIComponent(email)}`,
      { method: 'DELETE' },
      true
    ),

  // Careers
  createJobOpening: (data: Omit<JobOpening, 'id' | 'postedAt'>) =>
    cmsFetch<CmsMutationResponse<JobOpening>>(
      '/api/admin/cms/careers/openings',
      { method: 'POST', body: JSON.stringify({ data }) },
      true
    ),
  updateJobOpening: (id: string, data: Partial<JobOpening>, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<JobOpening>>(
      `/api/admin/cms/careers/openings/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  deleteJobOpening: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/careers/openings/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),
  updateApplicationStatus: (id: string, status: ApplicationStatus) =>
    cmsFetch<CmsMutationResponse<JobApplication>>(
      `/api/admin/cms/careers/applications/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true
    ),
  deleteApplication: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/careers/applications/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),
  // Client Feedback & Testimonials
  submitFeedback: (payload: FeedbackSubmissionPayload) =>
    cmsFetch<{ ok: boolean; data: FeedbackSubmissionReceipt; version: number }>(
      '/api/cms/feedback',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    ),
  updateFeedbackSettings: (data: FeedbackSettings, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<FeedbackSettings>>(
      '/api/admin/cms/feedback-settings',
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  updateTestimonial: (id: string, data: Partial<TestimonialItem>, expectedVersion?: number) =>
    cmsFetch<CmsMutationResponse<TestimonialItem>>(
      `/api/admin/cms/testimonials/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify({ data, expectedVersion }) },
      true
    ),
  deleteTestimonial: (id: string) =>
    cmsFetch<{ ok: boolean; id: string; version: number; updatedAt: string }>(
      `/api/admin/cms/testimonials/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),
  resetDefaults: () =>
    cmsFetch<{ ok: boolean; state: AdminCmsStateResponse; updatedAt: string }>(
      '/api/admin/cms/reset-defaults',
      { method: 'POST' },
      true
    ),
};

/** Helper to safely download an authenticated applicant resume via Bearer token. */
export async function downloadProtectedResume(url: string, filename: string): Promise<void> {
  const token = getAdminToken();
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Unable to download resume file.');
  }
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objUrl), 1500);
}
