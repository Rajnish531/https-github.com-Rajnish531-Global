import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_HOME_SECTIONS,
  DEFAULT_PAYMENT_GATEWAY,
  INITIAL_JOB_OPENINGS,
  INITIAL_MEDIA_LIBRARY,
} from '../data/cmsDefaults';
import {
  DEFAULT_SEO,
  DEFAULT_SETTINGS,
  INITIAL_BLOG_ARTICLES,
  INITIAL_ENQUIRIES,
  INITIAL_PAGES,
  INITIAL_PORTFOLIO,
  INITIAL_TICKETS,
} from '../data/siteData';
import type {
  ApplicationStatus,
  BlogArticle,
  EnquiryItem,
  FeedbackSettings,
  HomeSectionConfig,
  HomeSectionId,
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
  TestimonialItem,
} from '../types';
import {
  adminApi,
  setAdminToken,
  setOnAdminUnauthorized,
  type AdminPermission,
  type AdminUserView,
} from '../utils/adminApi';
import {
  cmsApi,
  type CmsCollectionKey,
  type CmsVersions,
  type FeedbackSubmissionPayload,
  type FeedbackSubmissionReceipt,
} from '../utils/cmsApi';

const LEGACY_STORAGE_KEY = 'global_infosoft_state_v2';

interface PersistedState {
  settings: SiteSettings;
  seo: SeoSettings;
  enquiries: EnquiryItem[];
  tickets: SupportTicket[];
  portfolio: PortfolioItem[];
  articles: BlogArticle[];
  pages: PageVisibilityItem[];
  payments: PaymentRecord[];
  subscribers: string[];
  pageOverrides: Partial<Record<PageRoute, PageContentOverride>>;
  homeSections: HomeSectionConfig[];
  mediaLibrary: MediaAsset[];
  paymentGateway: PaymentGatewayConfig;
  jobOpenings: JobOpening[];
  jobApplications: JobApplication[];
  publicTestimonials: PublicTestimonialItem[];
  testimonials: TestimonialItem[];
  feedbackSettings: FeedbackSettings;
}

function buildBaselineState(): PersistedState {
  return {
    settings: DEFAULT_SETTINGS,
    seo: DEFAULT_SEO,
    enquiries: INITIAL_ENQUIRIES,
    tickets: INITIAL_TICKETS,
    portfolio: INITIAL_PORTFOLIO,
    articles: INITIAL_BLOG_ARTICLES,
    pages: INITIAL_PAGES,
    payments: [],
    subscribers: [],
    pageOverrides: {},
    homeSections: DEFAULT_HOME_SECTIONS,
    mediaLibrary: INITIAL_MEDIA_LIBRARY,
    paymentGateway: DEFAULT_PAYMENT_GATEWAY,
    jobOpenings: INITIAL_JOB_OPENINGS,
    jobApplications: [],
    publicTestimonials: [],
    testimonials: [],
    feedbackSettings: { allowAnonymous: true },
  };
}

const VALID_ROUTES: PageRoute[] = [
  'home',
  'about',
  'services',
  'products',
  'industries',
  'portfolio',
  'blog',
  'contact',
  'support',
  'payments',
  'careers',
  'feedback',
  'admin',
  'website-development',
  'custom-software-development',
  'crm-erp-development',
  'ecommerce-development',
  'mobile-app-development',
  'school-management-software',
  'digital-marketing',
  'tech-support',
  'laravel-development',
  'software-development-for-usa',
  'software-development-for-canada',
  'software-development-for-uk',
  'software-development-for-uae',
  'tech-support/usa',
  'tech-support/canada',
  'tech-support/australia',
  'tech-support/uk',
  'tech-support/uae',
];

function parseLocation(): { route: PageRoute; anchor?: string; isNotFound: boolean } {
  const rawHash = window.location.hash;
  if (rawHash && rawHash.startsWith('#/')) {
    const hash = rawHash.replace(/^#\/?/, '').replace(/\/+$/, '');
    if (!hash) return { route: 'home', isNotFound: false };
    const [routePart, queryAnchor] = hash.split('?');
    const [cleanRoute, hashAnchor] = routePart.split('#');
    if (!cleanRoute) return { route: 'home', isNotFound: false };
    if (VALID_ROUTES.includes(cleanRoute as PageRoute)) {
      return { route: cleanRoute as PageRoute, anchor: hashAnchor || queryAnchor, isNotFound: false };
    }
    return { route: 'home', isNotFound: true };
  }

  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const hashAnchor = rawHash && rawHash.startsWith('#') && !rawHash.startsWith('#/')
    ? rawHash.slice(1)
    : undefined;
  if (!pathname) {
    return { route: 'home', anchor: hashAnchor, isNotFound: false };
  }
  if (VALID_ROUTES.includes(pathname as PageRoute)) {
    return { route: pathname as PageRoute, anchor: hashAnchor, isNotFound: false };
  }
  return { route: 'home', isNotFound: true };
}

interface AppContextValue {
  route: PageRoute;
  isNotFound: boolean;
  navigate: (route: PageRoute, anchor?: string) => void;
  demoModalOpen: boolean;
  demoModalDefaultInterest: string;
  openDemoModal: (defaultInterest?: string) => void;
  closeDemoModal: () => void;
  // Server sync status
  cmsLoaded: boolean;
  cmsLoading: boolean;
  cmsSyncError: string | null;
  cmsVersions: CmsVersions;
  cmsUpdatedAt: string | null;
  refreshCmsState: () => Promise<void>;
  // In-memory server-verified admin session (never persisted in localStorage)
  isAdminAuthenticated: boolean;
  adminEmail: string | null;
  adminUser: AdminUserView | null;
  adminSessionRef: string | null;
  hasPermission: (perm: AdminPermission) => boolean;
  setAdminSession: (session: {
    token: string;
    user: AdminUserView;
    sessionRef: string | null;
    displayTimezone?: string;
  }) => void;
  logoutAdmin: () => void;
  // Settings & SEO (server-confirmed async)
  settings: SiteSettings;
  updateSettings: (next: SiteSettings) => Promise<SiteSettings>;
  seo: SeoSettings;
  updateSeo: (next: SeoSettings) => Promise<SeoSettings>;
  // Enquiries CRUD
  enquiries: EnquiryItem[];
  addEnquiry: (entry: Omit<EnquiryItem, 'id' | 'status' | 'createdAt'>) => void;
  updateEnquiryStatus: (id: string, status: EnquiryItem['status']) => Promise<EnquiryItem>;
  deleteEnquiry: (id: string) => Promise<void>;
  // Support tickets CRUD
  tickets: SupportTicket[];
  addTicket: (entry: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => SupportTicket;
  createAdminTicket: (entry: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => Promise<SupportTicket>;
  resolveTicket: (id: string) => Promise<SupportTicket>;
  reopenTicket: (id: string) => Promise<SupportTicket>;
  deleteTicket: (id: string) => Promise<void>;
  // Portfolio CRUD
  portfolio: PortfolioItem[];
  addPortfolioItem: (item: Omit<PortfolioItem, 'id'>) => Promise<PortfolioItem>;
  updatePortfolioItem: (id: string, patch: Partial<PortfolioItem>) => Promise<PortfolioItem>;
  deletePortfolioItem: (id: string) => Promise<void>;
  // Blog CRUD
  articles: BlogArticle[];
  addBlogArticle: (item: Omit<BlogArticle, 'id'>) => Promise<BlogArticle>;
  updateBlogArticle: (id: string, patch: Partial<BlogArticle>) => Promise<BlogArticle>;
  deleteBlogArticle: (id: string) => Promise<void>;
  // Pages visibility
  pages: PageVisibilityItem[];
  togglePagePublished: (id: PageRoute) => Promise<PageVisibilityItem[]>;
  // Payments & subscribers
  payments: PaymentRecord[];
  addPaymentRecord: (item: Omit<PaymentRecord, 'id' | 'createdAt'>) => Promise<PaymentRecord>;
  createAdminPayment: (item: Omit<PaymentRecord, 'id' | 'createdAt'>) => Promise<PaymentRecord>;
  updatePaymentStatus: (id: string, status: PaymentStatus) => Promise<PaymentRecord>;
  deletePaymentRecord: (id: string) => Promise<void>;
  paymentGateway: PaymentGatewayConfig;
  updatePaymentGateway: (patch: Partial<PaymentGatewayConfig>) => Promise<PaymentGatewayConfig>;
  subscribers: string[];
  addSubscriber: (email: string) => Promise<string>;
  addAdminSubscriber: (email: string) => Promise<string>;
  removeSubscriber: (email: string) => Promise<void>;
  // Visual Page Overrides
  pageOverrides: Partial<Record<PageRoute, PageContentOverride>>;
  updatePageOverride: (routeId: PageRoute, patch: PageContentOverride) => Promise<PageContentOverride>;
  resetPageOverride: (routeId: PageRoute) => Promise<void>;
  // Dynamic Home Sections
  homeSections: HomeSectionConfig[];
  toggleHomeSection: (id: HomeSectionId) => Promise<HomeSectionConfig[]>;
  moveHomeSection: (id: HomeSectionId, direction: 'up' | 'down') => Promise<HomeSectionConfig[]>;
  resetHomeSections: () => Promise<HomeSectionConfig[]>;
  // Media Library (permanent server disk storage)
  mediaLibrary: MediaAsset[];
  uploadMediaAsset: (payload: {
    dataUrl: string;
    name: string;
    alt: string;
    category?: MediaAsset['category'];
  }) => Promise<MediaAsset>;
  replaceMediaAsset: (id: string, payload: { dataUrl: string; name?: string }) => Promise<MediaAsset>;
  updateMediaAsset: (id: string, patch: Partial<Pick<MediaAsset, 'name' | 'alt' | 'category'>>) => Promise<MediaAsset>;
  deleteMediaAsset: (id: string) => Promise<void>;
  // Careers CRUD
  jobOpenings: JobOpening[];
  addJobOpening: (job: Omit<JobOpening, 'id' | 'postedAt'>) => Promise<JobOpening>;
  updateJobOpening: (id: string, patch: Partial<JobOpening>) => Promise<JobOpening>;
  deleteJobOpening: (id: string) => Promise<void>;
  jobApplications: JobApplication[];
  addJobApplication: (app: Omit<JobApplication, 'id' | 'status' | 'submittedAt'>) => Promise<{ id: string; jobTitle: string; status: ApplicationStatus; submittedAt: string }>;
  updateApplicationStatus: (id: string, status: ApplicationStatus) => Promise<JobApplication>;
  deleteJobApplication: (id: string) => Promise<void>;
  // Client Feedback & Testimonials
  publicTestimonials: PublicTestimonialItem[];
  testimonials: TestimonialItem[];
  feedbackSettings: FeedbackSettings;
  submitFeedback: (payload: FeedbackSubmissionPayload) => Promise<FeedbackSubmissionReceipt>;
  updateFeedbackSettings: (next: FeedbackSettings) => Promise<FeedbackSettings>;
  updateTestimonial: (id: string, patch: Partial<TestimonialItem>) => Promise<TestimonialItem>;
  deleteTestimonial: (id: string) => Promise<void>;
  // Data reset
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialLoc] = useState(() => parseLocation());
  const [route, setRoute] = useState<PageRoute>(initialLoc.route);
  const [isNotFound, setIsNotFound] = useState<boolean>(initialLoc.isNotFound);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoModalDefaultInterest, setDemoModalDefaultInterest] = useState(
    'HRM & Payroll Management Software'
  );
  const [state, setState] = useState<PersistedState>(buildBaselineState);
  const [cmsLoaded, setCmsLoaded] = useState(false);
  const [cmsLoading, setCmsLoading] = useState(true);
  const [cmsSyncError, setCmsSyncError] = useState<string | null>(null);
  const [cmsVersions, setCmsVersions] = useState<CmsVersions>({});
  const [cmsUpdatedAt, setCmsUpdatedAt] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUserView | null>(null);
  const [adminSessionRef, setAdminSessionRef] = useState<string | null>(null);
  const adminEmail = adminUser?.email || null;

  const stateRef = useRef(state);
  stateRef.current = state;
  const versionsRef = useRef(cmsVersions);
  versionsRef.current = cmsVersions;

  const bumpLocalVersion = useCallback((key: CmsCollectionKey, version: number, updatedAt: string) => {
    setCmsVersions((prev) => ({ ...prev, [key]: version }));
    setCmsUpdatedAt(updatedAt);
  }, []);

  const loadPublicState = useCallback(async () => {
    setCmsLoading(true);
    setCmsSyncError(null);
    try {
      const data = await cmsApi.getPublic();
      if (!data || typeof data !== 'object' || !Array.isArray(data.pages)) {
        throw new Error('Received an incomplete CMS response. Showing default baseline content.');
      }
      setState((prev) => ({
        ...prev,
        settings: data.settings && typeof data.settings === 'object' ? data.settings : prev.settings,
        seo: data.seo && typeof data.seo === 'object' ? data.seo : prev.seo,
        pageOverrides:
          data.pageOverrides && typeof data.pageOverrides === 'object'
            ? data.pageOverrides
            : prev.pageOverrides,
        homeSections: Array.isArray(data.homeSections) ? data.homeSections : prev.homeSections,
        pages: Array.isArray(data.pages) ? data.pages : prev.pages,
        portfolio: Array.isArray(data.portfolio) ? data.portfolio : prev.portfolio,
        articles: Array.isArray(data.articles) ? data.articles : prev.articles,
        mediaLibrary: Array.isArray(data.mediaLibrary) ? data.mediaLibrary : prev.mediaLibrary,
        paymentGateway:
          data.paymentGateway && typeof data.paymentGateway === 'object'
            ? data.paymentGateway
            : prev.paymentGateway,
        jobOpenings: Array.isArray(data.jobOpenings) ? data.jobOpenings : prev.jobOpenings,
        publicTestimonials: Array.isArray(data.testimonials) ? data.testimonials : prev.publicTestimonials,
        feedbackSettings:
          data.feedbackSettings && typeof data.feedbackSettings === 'object'
            ? data.feedbackSettings
            : prev.feedbackSettings,
      }));
      if (data.versions && typeof data.versions === 'object') {
        setCmsVersions((prev) => ({ ...prev, ...data.versions }));
      }
      if (data.updatedAt) {
        setCmsUpdatedAt(data.updatedAt);
      }
      setCmsLoaded(true);
    } catch (err) {
      setCmsSyncError(
        err instanceof Error
          ? err.message
          : 'Unable to load latest content from server. Showing default baseline.'
      );
    } finally {
      setCmsLoading(false);
    }
  }, []);

  const loadAdminState = useCallback(async () => {
    setCmsLoading(true);
    setCmsSyncError(null);
    try {
      const data = await cmsApi.getAdminState();
      if (!data || typeof data !== 'object' || !Array.isArray(data.pages)) {
        throw new Error('Received an incomplete admin CMS response.');
      }
      setState((prev) => ({
        ...prev,
        settings: data.settings && typeof data.settings === 'object' ? data.settings : prev.settings,
        seo: data.seo && typeof data.seo === 'object' ? data.seo : prev.seo,
        pageOverrides:
          data.pageOverrides && typeof data.pageOverrides === 'object'
            ? data.pageOverrides
            : prev.pageOverrides,
        homeSections: Array.isArray(data.homeSections) ? data.homeSections : prev.homeSections,
        pages: Array.isArray(data.pages) ? data.pages : prev.pages,
        portfolio: Array.isArray(data.portfolio) ? data.portfolio : prev.portfolio,
        articles: Array.isArray(data.articles) ? data.articles : prev.articles,
        mediaLibrary: Array.isArray(data.mediaLibrary) ? data.mediaLibrary : prev.mediaLibrary,
        paymentGateway:
          data.paymentGateway && typeof data.paymentGateway === 'object'
            ? data.paymentGateway
            : prev.paymentGateway,
        payments: Array.isArray(data.payments) ? data.payments : prev.payments,
        subscribers: Array.isArray(data.subscribers) ? data.subscribers : prev.subscribers,
        enquiries: Array.isArray(data.enquiries) ? data.enquiries : prev.enquiries,
        tickets: Array.isArray(data.tickets) ? data.tickets : prev.tickets,
        jobOpenings: Array.isArray(data.jobOpenings) ? data.jobOpenings : prev.jobOpenings,
        jobApplications: Array.isArray(data.jobApplications) ? data.jobApplications : prev.jobApplications,
        testimonials: Array.isArray(data.testimonials) ? data.testimonials : prev.testimonials,
        feedbackSettings:
          data.feedbackSettings && typeof data.feedbackSettings === 'object'
            ? data.feedbackSettings
            : prev.feedbackSettings,
      }));
      setCmsVersions(data.versions && typeof data.versions === 'object' ? data.versions : {});
      if (data.updatedAt) {
        setCmsUpdatedAt(data.updatedAt);
      }
      setCmsLoaded(true);
    } catch (err) {
      setCmsSyncError(
        err instanceof Error ? err.message : 'Unable to sync latest admin data from server.'
      );
    } finally {
      setCmsLoading(false);
    }
  }, []);

  const refreshCmsState = useCallback(async () => {
    if (adminUser) {
      await loadAdminState();
    } else {
      await loadPublicState();
    }
  }, [adminUser, loadAdminState, loadPublicState]);

  // Clear legacy browser-only CMS cache so stale localStorage can never override server truth
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore restricted storage environments
    }
    void loadPublicState();
  }, [loadPublicState]);

  // Restore active admin session on browser refresh via HttpOnly cookie
  useEffect(() => {
    let active = true;
    adminApi
      .me()
      .then((res) => {
        if (!active || !res?.ok || !res.user) return;
        setAdminUser(res.user);
        setAdminSessionRef(res.session?.sessionRef || null);
      })
      .catch(() => {
        // Not signed in — stay on public view without showing an error
      });
    return () => {
      active = false;
    };
  }, []);

  // Re-fetch authoritative state whenever an admin signs in or signs out
  useEffect(() => {
    if (adminUser) {
      void loadAdminState();
    }
  }, [adminUser, loadAdminState]);

  useEffect(() => {
    setOnAdminUnauthorized(() => {
      setAdminToken(null);
      setAdminUser(null);
      setAdminSessionRef(null);
    });
    return () => setOnAdminUnauthorized(null);
  }, []);

  useEffect(() => {
    const onLocationChange = () => {
      const { route: nextRoute, anchor, isNotFound: notFound } = parseLocation();
      setRoute(nextRoute);
      setIsNotFound(notFound);
      if (anchor) {
        setTimeout(() => {
          document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      }
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
  }, []);

  const navigate = useCallback((nextRoute: PageRoute, anchor?: string) => {
    setRoute(nextRoute);
    setIsNotFound(false);
    // Preserve /#/admin URL compatibility while using clean crawlable paths for public routes
    const targetUrl =
      nextRoute === 'admin'
        ? '/#/admin'
        : nextRoute === 'home'
          ? anchor
            ? `/#${anchor}`
            : '/'
          : anchor
            ? `/${nextRoute}#${anchor}`
            : `/${nextRoute}`;
    window.history.pushState(null, '', targetUrl);

    if (anchor) {
      setTimeout(() => {
        const el = document.getElementById(anchor);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openDemoModal = useCallback((defaultInterest?: string) => {
    if (defaultInterest) setDemoModalDefaultInterest(defaultInterest);
    setDemoModalOpen(true);
  }, []);

  const closeDemoModal = useCallback(() => {
    setDemoModalOpen(false);
  }, []);

  const setAdminSession = useCallback(
    (payload: { token: string; user: AdminUserView; sessionRef: string | null }) => {
      if (payload.token) {
        setAdminToken(payload.token);
      }
      setAdminUser(payload.user);
      setAdminSessionRef(payload.sessionRef);
    },
    []
  );

  const logoutAdmin = useCallback(() => {
    adminApi.logout().catch(() => {
      // Ignore network error during logout cleanup
    });
    setAdminToken(null);
    setAdminUser(null);
    setAdminSessionRef(null);
    // Clear private data & drafts from memory and re-sync public snapshot
    setState((prev) => ({
      ...prev,
      payments: [],
      subscribers: [],
      enquiries: INITIAL_ENQUIRIES,
      tickets: INITIAL_TICKETS,
      jobApplications: [],
      articles: prev.articles.filter((a) => a.status !== 'Draft'),
      jobOpenings: prev.jobOpenings.filter((j) => j.active),
    }));
    void loadPublicState();
  }, [loadPublicState]);

  const hasPermission = useCallback(
    (perm: AdminPermission) => {
      if (!adminUser) return false;
      if (adminUser.role === 'super_admin') return true;
      return adminUser.effectivePermissions.includes(perm);
    },
    [adminUser]
  );

  // --- Settings & SEO ---
  const updateSettings = useCallback(
    async (next: SiteSettings) => {
      const res = await cmsApi.saveSettings(next, versionsRef.current.settings);
      setState((prev) => ({ ...prev, settings: res.data }));
      bumpLocalVersion('settings', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updateSeo = useCallback(
    async (next: SeoSettings) => {
      const res = await cmsApi.saveSeo(next, versionsRef.current.seo);
      setState((prev) => ({ ...prev, seo: res.data }));
      bumpLocalVersion('seo', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  // --- Enquiries ---
  const addEnquiry = useCallback((entry: Omit<EnquiryItem, 'id' | 'status' | 'createdAt'>) => {
    const newItem: EnquiryItem = {
      ...entry,
      id: `enq-${Date.now()}`,
      status: 'New',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, enquiries: [newItem, ...prev.enquiries] }));
  }, []);

  const updateEnquiryStatus = useCallback(
    async (id: string, status: EnquiryItem['status']) => {
      const res = await cmsApi.updateEnquiryStatus(id, status);
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.map((e) => (e.id === id ? res.data : e)),
      }));
      bumpLocalVersion('enquiries', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deleteEnquiry = useCallback(
    async (id: string) => {
      const res = await cmsApi.deleteEnquiry(id);
      setState((prev) => ({
        ...prev,
        enquiries: prev.enquiries.filter((e) => e.id !== id),
      }));
      bumpLocalVersion('enquiries', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Tickets ---
  const addTicket = useCallback(
    (entry: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>): SupportTicket => {
      const nextNum = 101 + stateRef.current.tickets.length;
      const newTicket: SupportTicket = {
        ...entry,
        id: `#SUP-${nextNum}`,
        status: 'Open',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, tickets: [newTicket, ...prev.tickets] }));
      return newTicket;
    },
    []
  );

  const createAdminTicket = useCallback(
    async (entry: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => {
      const res = await cmsApi.createTicket(entry);
      setState((prev) => ({ ...prev, tickets: [res.data, ...prev.tickets] }));
      bumpLocalVersion('tickets', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const resolveTicket = useCallback(
    async (id: string) => {
      const res = await cmsApi.updateTicketStatus(id, 'Resolved');
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) => (t.id === id ? res.data : t)),
      }));
      bumpLocalVersion('tickets', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const reopenTicket = useCallback(
    async (id: string) => {
      const res = await cmsApi.updateTicketStatus(id, 'Open');
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) => (t.id === id ? res.data : t)),
      }));
      bumpLocalVersion('tickets', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deleteTicket = useCallback(
    async (id: string) => {
      const res = await cmsApi.deleteTicket(id);
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.filter((t) => t.id !== id),
      }));
      bumpLocalVersion('tickets', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Portfolio ---
  const addPortfolioItem = useCallback(
    async (item: Omit<PortfolioItem, 'id'>) => {
      const res = await cmsApi.createPortfolio(item);
      setState((prev) => ({ ...prev, portfolio: [res.data, ...prev.portfolio] }));
      bumpLocalVersion('portfolio', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updatePortfolioItem = useCallback(
    async (id: string, patch: Partial<PortfolioItem>) => {
      const res = await cmsApi.updatePortfolio(id, patch, versionsRef.current.portfolio);
      setState((prev) => ({
        ...prev,
        portfolio: prev.portfolio.map((p) => (p.id === id ? res.data : p)),
      }));
      bumpLocalVersion('portfolio', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deletePortfolioItem = useCallback(
    async (id: string) => {
      const res = await cmsApi.deletePortfolio(id);
      setState((prev) => ({
        ...prev,
        portfolio: prev.portfolio.filter((p) => p.id !== id),
      }));
      bumpLocalVersion('portfolio', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Blog Articles ---
  const addBlogArticle = useCallback(
    async (item: Omit<BlogArticle, 'id'>) => {
      const res = await cmsApi.createArticle(item);
      setState((prev) => ({ ...prev, articles: [res.data, ...prev.articles] }));
      bumpLocalVersion('articles', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updateBlogArticle = useCallback(
    async (id: string, patch: Partial<BlogArticle>) => {
      const res = await cmsApi.updateArticle(id, patch, versionsRef.current.articles);
      setState((prev) => ({
        ...prev,
        articles: prev.articles.map((a) => (a.id === id ? res.data : a)),
      }));
      bumpLocalVersion('articles', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deleteBlogArticle = useCallback(
    async (id: string) => {
      const res = await cmsApi.deleteArticle(id);
      setState((prev) => ({
        ...prev,
        articles: prev.articles.filter((a) => a.id !== id),
      }));
      bumpLocalVersion('articles', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Pages visibility ---
  const togglePagePublished = useCallback(
    async (id: PageRoute) => {
      const current = stateRef.current.pages.find((p) => p.id === id);
      const nextPublished = current ? !current.published : true;
      const res = await cmsApi.togglePagePublished(id, nextPublished);
      setState((prev) => ({ ...prev, pages: res.data }));
      bumpLocalVersion('pages', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  // --- Payments & Gateway ---
  const addPaymentRecord = useCallback(
    async (item: Omit<PaymentRecord, 'id' | 'createdAt'>) => {
      const res = await cmsApi.logPublicPayment(item);
      setState((prev) => ({ ...prev, payments: [res.data, ...prev.payments] }));
      bumpLocalVersion('payments', res.version, new Date().toISOString());
      return res.data;
    },
    [bumpLocalVersion]
  );

  const createAdminPayment = useCallback(
    async (item: Omit<PaymentRecord, 'id' | 'createdAt'>) => {
      const res = await cmsApi.createPayment(item);
      setState((prev) => ({ ...prev, payments: [res.data, ...prev.payments] }));
      bumpLocalVersion('payments', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updatePaymentStatus = useCallback(
    async (id: string, status: PaymentStatus) => {
      const res = await cmsApi.updatePaymentStatus(id, status);
      setState((prev) => ({
        ...prev,
        payments: prev.payments.map((p) => (p.id === id ? res.data : p)),
      }));
      bumpLocalVersion('payments', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deletePaymentRecord = useCallback(
    async (id: string) => {
      const res = await cmsApi.deletePayment(id);
      setState((prev) => ({
        ...prev,
        payments: prev.payments.filter((p) => p.id !== id),
      }));
      bumpLocalVersion('payments', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  const updatePaymentGateway = useCallback(
    async (patch: Partial<PaymentGatewayConfig>) => {
      const merged: PaymentGatewayConfig = {
        ...stateRef.current.paymentGateway,
        ...patch,
        enabledMethods: patch.enabledMethods
          ? { ...stateRef.current.paymentGateway.enabledMethods, ...patch.enabledMethods }
          : stateRef.current.paymentGateway.enabledMethods,
      };
      const res = await cmsApi.savePaymentGateway(merged, versionsRef.current.paymentGateway);
      setState((prev) => ({ ...prev, paymentGateway: res.data }));
      bumpLocalVersion('paymentGateway', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  // --- Subscribers ---
  const addSubscriber = useCallback(
    async (email: string) => {
      const res = await cmsApi.subscribePublic(email);
      setState((prev) =>
        prev.subscribers.includes(res.email)
          ? prev
          : { ...prev, subscribers: [res.email, ...prev.subscribers] }
      );
      bumpLocalVersion('subscribers', res.version, new Date().toISOString());
      return res.email;
    },
    [bumpLocalVersion]
  );

  const addAdminSubscriber = useCallback(
    async (email: string) => {
      const res = await cmsApi.addSubscriber(email);
      setState((prev) =>
        prev.subscribers.includes(res.email)
          ? prev
          : { ...prev, subscribers: [res.email, ...prev.subscribers] }
      );
      bumpLocalVersion('subscribers', res.version, res.updatedAt);
      return res.email;
    },
    [bumpLocalVersion]
  );

  const removeSubscriber = useCallback(
    async (email: string) => {
      const res = await cmsApi.removeSubscriber(email);
      setState((prev) => ({
        ...prev,
        subscribers: prev.subscribers.filter((s) => s !== email),
      }));
      bumpLocalVersion('subscribers', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Visual Page Overrides ---
  const updatePageOverride = useCallback(
    async (routeId: PageRoute, patch: PageContentOverride) => {
      const merged: PageContentOverride = {
        ...stateRef.current.pageOverrides[routeId],
        ...patch,
      };
      const res = await cmsApi.savePageOverride(routeId, merged, versionsRef.current.pageOverrides);
      setState((prev) => ({ ...prev, pageOverrides: res.data }));
      bumpLocalVersion('pageOverrides', res.version, res.updatedAt);
      return res.savedOverride;
    },
    [bumpLocalVersion]
  );

  const resetPageOverride = useCallback(
    async (routeId: PageRoute) => {
      const res = await cmsApi.resetPageOverride(routeId);
      setState((prev) => ({ ...prev, pageOverrides: res.data }));
      bumpLocalVersion('pageOverrides', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Home Sections ---
  const toggleHomeSection = useCallback(
    async (id: HomeSectionId) => {
      const next = stateRef.current.homeSections.map((s) =>
        s.id === id ? { ...s, visible: !s.visible } : s
      );
      const res = await cmsApi.saveHomeSections(next, versionsRef.current.homeSections);
      setState((prev) => ({ ...prev, homeSections: res.data }));
      bumpLocalVersion('homeSections', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const moveHomeSection = useCallback(
    async (id: HomeSectionId, direction: 'up' | 'down') => {
      const copy = [...stateRef.current.homeSections];
      const idx = copy.findIndex((s) => s.id === id);
      if (idx === -1) return copy;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= copy.length) return copy;
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      const res = await cmsApi.saveHomeSections(copy, versionsRef.current.homeSections);
      setState((prev) => ({ ...prev, homeSections: res.data }));
      bumpLocalVersion('homeSections', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const resetHomeSections = useCallback(async () => {
    const res = await cmsApi.saveHomeSections(DEFAULT_HOME_SECTIONS, versionsRef.current.homeSections);
    setState((prev) => ({ ...prev, homeSections: res.data }));
    bumpLocalVersion('homeSections', res.version, res.updatedAt);
    return res.data;
  }, [bumpLocalVersion]);

  // --- Media Library (server disk persistence) ---
  const uploadMediaAsset = useCallback(
    async (payload: {
      dataUrl: string;
      name: string;
      alt: string;
      category?: MediaAsset['category'];
    }) => {
      const res = await cmsApi.uploadMedia(payload);
      setState((prev) => ({ ...prev, mediaLibrary: [res.data, ...prev.mediaLibrary] }));
      bumpLocalVersion('mediaLibrary', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const replaceMediaAsset = useCallback(
    async (id: string, payload: { dataUrl: string; name?: string }) => {
      const res = await cmsApi.replaceMedia(id, payload);
      setState((prev) => ({
        ...prev,
        mediaLibrary: prev.mediaLibrary.map((m) => (m.id === id ? res.data : m)),
      }));
      bumpLocalVersion('mediaLibrary', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updateMediaAsset = useCallback(
    async (id: string, patch: Partial<Pick<MediaAsset, 'name' | 'alt' | 'category'>>) => {
      const res = await cmsApi.updateMedia(id, patch);
      setState((prev) => ({
        ...prev,
        mediaLibrary: prev.mediaLibrary.map((m) => (m.id === id ? res.data : m)),
      }));
      bumpLocalVersion('mediaLibrary', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deleteMediaAsset = useCallback(
    async (id: string) => {
      const res = await cmsApi.deleteMedia(id);
      setState((prev) => ({
        ...prev,
        mediaLibrary: prev.mediaLibrary.filter((m) => m.id !== id),
      }));
      bumpLocalVersion('mediaLibrary', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Careers ---
  const addJobOpening = useCallback(
    async (job: Omit<JobOpening, 'id' | 'postedAt'>) => {
      const res = await cmsApi.createJobOpening(job);
      setState((prev) => ({ ...prev, jobOpenings: [res.data, ...prev.jobOpenings] }));
      bumpLocalVersion('jobOpenings', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updateJobOpening = useCallback(
    async (id: string, patch: Partial<JobOpening>) => {
      const res = await cmsApi.updateJobOpening(id, patch, versionsRef.current.jobOpenings);
      setState((prev) => ({
        ...prev,
        jobOpenings: prev.jobOpenings.map((j) => (j.id === id ? res.data : j)),
      }));
      bumpLocalVersion('jobOpenings', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deleteJobOpening = useCallback(
    async (id: string) => {
      const res = await cmsApi.deleteJobOpening(id);
      setState((prev) => ({
        ...prev,
        jobOpenings: prev.jobOpenings.filter((j) => j.id !== id),
      }));
      bumpLocalVersion('jobOpenings', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  const addJobApplication = useCallback(
    async (app: Omit<JobApplication, 'id' | 'status' | 'submittedAt'>) => {
      const res = await cmsApi.submitPublicApplication(app);
      bumpLocalVersion('jobApplications', res.version, new Date().toISOString());
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updateApplicationStatus = useCallback(
    async (id: string, status: ApplicationStatus) => {
      const res = await cmsApi.updateApplicationStatus(id, status);
      setState((prev) => ({
        ...prev,
        jobApplications: prev.jobApplications.map((a) => (a.id === id ? res.data : a)),
      }));
      bumpLocalVersion('jobApplications', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deleteJobApplication = useCallback(
    async (id: string) => {
      const res = await cmsApi.deleteApplication(id);
      setState((prev) => ({
        ...prev,
        jobApplications: prev.jobApplications.filter((a) => a.id !== id),
      }));
      bumpLocalVersion('jobApplications', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  // --- Explicit Reset Defaults ---
  const resetDemoData = useCallback(async () => {
    const res = await cmsApi.resetDefaults();
    const s = res.state;
    setState({
      settings: s.settings,
      seo: s.seo,
      pageOverrides: s.pageOverrides || {},
      homeSections: s.homeSections,
      pages: s.pages,
      portfolio: s.portfolio,
      articles: s.articles,
      mediaLibrary: s.mediaLibrary,
      paymentGateway: s.paymentGateway,
      payments: s.payments,
      subscribers: s.subscribers,
      enquiries: s.enquiries,
      tickets: s.tickets,
      jobOpenings: s.jobOpenings,
      jobApplications: s.jobApplications,
      publicTestimonials: [],
      testimonials: s.testimonials || [],
      feedbackSettings: s.feedbackSettings || { allowAnonymous: true },
    });
    setCmsVersions(s.versions || {});
    setCmsUpdatedAt(res.updatedAt);
  }, []);

  // Client Feedback & Testimonials actions
  const submitFeedback = useCallback(async (payload: FeedbackSubmissionPayload) => {
    const res = await cmsApi.submitFeedback(payload);
    return res.data;
  }, []);

  const updateFeedbackSettings = useCallback(
    async (next: FeedbackSettings) => {
      const res = await cmsApi.updateFeedbackSettings(next, versionsRef.current.feedbackSettings);
      setState((prev) => ({ ...prev, feedbackSettings: res.data }));
      bumpLocalVersion('feedbackSettings', res.version, res.updatedAt);
      return res.data;
    },
    [bumpLocalVersion]
  );

  const updateTestimonial = useCallback(
    async (id: string, patch: Partial<TestimonialItem>) => {
      const res = await cmsApi.updateTestimonial(id, patch, versionsRef.current.testimonials);
      setState((prev) => ({
        ...prev,
        testimonials: prev.testimonials.map((t) => (t.id === id ? res.data : t)),
      }));
      bumpLocalVersion('testimonials', res.version, res.updatedAt);
      // Immediately refresh public projection so homepage/feedback page reflect moderation changes live
      void cmsApi.getPublic().then((pub) => {
        setState((prev) => ({ ...prev, publicTestimonials: pub.testimonials || [] }));
      }).catch(() => { /* keep last confirmed state */ });
      return res.data;
    },
    [bumpLocalVersion]
  );

  const deleteTestimonial = useCallback(
    async (id: string) => {
      const res = await cmsApi.deleteTestimonial(id);
      setState((prev) => ({
        ...prev,
        testimonials: prev.testimonials.filter((t) => t.id !== id),
        publicTestimonials: prev.publicTestimonials.filter((t) => t.id !== id),
      }));
      bumpLocalVersion('testimonials', res.version, res.updatedAt);
    },
    [bumpLocalVersion]
  );

  return (
    <AppContext.Provider
      value={{
        route,
        isNotFound,
        navigate,
        demoModalOpen,
        demoModalDefaultInterest,
        openDemoModal,
        closeDemoModal,
        cmsLoaded,
        cmsLoading,
        cmsSyncError,
        cmsVersions,
        cmsUpdatedAt,
        refreshCmsState,
        isAdminAuthenticated: adminUser !== null,
        adminEmail,
        adminUser,
        adminSessionRef,
        hasPermission,
        setAdminSession,
        logoutAdmin,
        settings: state.settings,
        updateSettings,
        seo: state.seo,
        updateSeo,
        enquiries: state.enquiries,
        addEnquiry,
        updateEnquiryStatus,
        deleteEnquiry,
        tickets: state.tickets,
        addTicket,
        createAdminTicket,
        resolveTicket,
        reopenTicket,
        deleteTicket,
        portfolio: state.portfolio,
        addPortfolioItem,
        updatePortfolioItem,
        deletePortfolioItem,
        articles: state.articles,
        addBlogArticle,
        updateBlogArticle,
        deleteBlogArticle,
        pages: state.pages,
        togglePagePublished,
        payments: state.payments,
        addPaymentRecord,
        createAdminPayment,
        updatePaymentStatus,
        deletePaymentRecord,
        paymentGateway: state.paymentGateway,
        updatePaymentGateway,
        subscribers: state.subscribers,
        addSubscriber,
        addAdminSubscriber,
        removeSubscriber,
        pageOverrides: state.pageOverrides,
        updatePageOverride,
        resetPageOverride,
        homeSections: state.homeSections,
        toggleHomeSection,
        moveHomeSection,
        resetHomeSections,
        mediaLibrary: state.mediaLibrary,
        uploadMediaAsset,
        replaceMediaAsset,
        updateMediaAsset,
        deleteMediaAsset,
        jobOpenings: state.jobOpenings,
        addJobOpening,
        updateJobOpening,
        deleteJobOpening,
        jobApplications: state.jobApplications,
        addJobApplication,
        updateApplicationStatus,
        deleteJobApplication,
        publicTestimonials: state.publicTestimonials,
        testimonials: state.testimonials,
        feedbackSettings: state.feedbackSettings,
        submitFeedback,
        updateFeedbackSettings,
        updateTestimonial,
        deleteTestimonial,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
