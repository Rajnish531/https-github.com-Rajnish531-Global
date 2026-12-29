import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  SeoSettings,
  SiteSettings,
  SupportTicket,
} from '../types';

const STORAGE_KEY = 'global_infosoft_state_v2';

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
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const mergedSettings: SiteSettings = { ...DEFAULT_SETTINGS, ...parsed.settings };
      if (mergedSettings.email.includes('[contact@')) mergedSettings.email = DEFAULT_SETTINGS.email;
      if (mergedSettings.supportEmail.includes('[support@')) mergedSettings.supportEmail = DEFAULT_SETTINGS.supportEmail;
      if (mergedSettings.address.includes('[Office Address Placeholder]')) {
        mergedSettings.address = DEFAULT_SETTINGS.address;
      }

      const rawPortfolio = parsed.portfolio ?? INITIAL_PORTFOLIO;
      const upgradedPortfolio = rawPortfolio.some((p) => p.title.includes('Placeholder]'))
        ? INITIAL_PORTFOLIO
        : rawPortfolio;

      const rawArticles = parsed.articles ?? INITIAL_BLOG_ARTICLES;
      const isOldSeedArticles =
        rawArticles.length > 0 && rawArticles.every((a) => a.id === 'blog-featured' || /^blog-[1-6]$/.test(a.id));
      const upgradedArticles = isOldSeedArticles ? INITIAL_BLOG_ARTICLES : rawArticles;

      return {
        settings: mergedSettings,
        seo: { ...DEFAULT_SEO, ...parsed.seo },
        enquiries: parsed.enquiries ?? INITIAL_ENQUIRIES,
        tickets: parsed.tickets ?? INITIAL_TICKETS,
        portfolio: upgradedPortfolio,
        articles: upgradedArticles,
        pages: parsed.pages
          ? parsed.pages.some((p) => p.id === 'careers')
            ? parsed.pages
            : [...parsed.pages, INITIAL_PAGES.find((p) => p.id === 'careers')!]
          : INITIAL_PAGES,
        payments: parsed.payments ?? [],
        subscribers: parsed.subscribers ?? [],
        pageOverrides: parsed.pageOverrides ?? {},
        homeSections:
          parsed.homeSections && parsed.homeSections.length === DEFAULT_HOME_SECTIONS.length
            ? parsed.homeSections
            : DEFAULT_HOME_SECTIONS,
        mediaLibrary:
          parsed.mediaLibrary && parsed.mediaLibrary.length > 0
            ? parsed.mediaLibrary
            : INITIAL_MEDIA_LIBRARY,
        paymentGateway: parsed.paymentGateway
          ? {
              ...DEFAULT_PAYMENT_GATEWAY,
              ...parsed.paymentGateway,
              provider:
                (parsed.paymentGateway.provider as string) === 'stripe'
                  ? 'payu'
                  : (parsed.paymentGateway.provider as string) === 'razorpay'
                    ? 'cashfree'
                    : parsed.paymentGateway.provider,
              enabledMethods: {
                ...DEFAULT_PAYMENT_GATEWAY.enabledMethods,
                ...parsed.paymentGateway.enabledMethods,
              },
            }
          : DEFAULT_PAYMENT_GATEWAY,
        jobOpenings:
          parsed.jobOpenings && parsed.jobOpenings.length > 0
            ? parsed.jobOpenings
            : INITIAL_JOB_OPENINGS,
        jobApplications: parsed.jobApplications ?? [],
      };
    }
  } catch {
    // Fallback to initial defaults if storage is unavailable
  }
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

function parseHash(): { route: PageRoute; anchor?: string } {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (!hash) return { route: 'home' };
  const [routePart, anchor] = hash.split('?');
  const [cleanRoute, hashAnchor] = routePart.split('#');
  const route = VALID_ROUTES.includes(cleanRoute as PageRoute)
    ? (cleanRoute as PageRoute)
    : 'home';
  return { route, anchor: hashAnchor || anchor };
}

interface AppContextValue {
  route: PageRoute;
  navigate: (route: PageRoute, anchor?: string) => void;
  demoModalOpen: boolean;
  demoModalDefaultInterest: string;
  openDemoModal: (defaultInterest?: string) => void;
  closeDemoModal: () => void;
  // In-memory admin session (never persisted in localStorage)
  isAdminAuthenticated: boolean;
  adminEmail: string | null;
  setAdminSession: (email: string) => void;
  logoutAdmin: () => void;
  // Settings & SEO
  settings: SiteSettings;
  updateSettings: (next: SiteSettings) => void;
  seo: SeoSettings;
  updateSeo: (next: SeoSettings) => void;
  // Enquiries CRUD
  enquiries: EnquiryItem[];
  addEnquiry: (entry: Omit<EnquiryItem, 'id' | 'status' | 'createdAt'>) => void;
  updateEnquiryStatus: (id: string, status: EnquiryItem['status']) => void;
  deleteEnquiry: (id: string) => void;
  // Support tickets CRUD
  tickets: SupportTicket[];
  addTicket: (entry: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => SupportTicket;
  resolveTicket: (id: string) => void;
  reopenTicket: (id: string) => void;
  deleteTicket: (id: string) => void;
  // Portfolio CRUD
  portfolio: PortfolioItem[];
  addPortfolioItem: (item: Omit<PortfolioItem, 'id'>) => void;
  updatePortfolioItem: (id: string, patch: Partial<PortfolioItem>) => void;
  deletePortfolioItem: (id: string) => void;
  // Blog CRUD
  articles: BlogArticle[];
  addBlogArticle: (item: Omit<BlogArticle, 'id'>) => void;
  updateBlogArticle: (id: string, patch: Partial<BlogArticle>) => void;
  deleteBlogArticle: (id: string) => void;
  // Pages visibility
  pages: PageVisibilityItem[];
  togglePagePublished: (id: PageRoute) => void;
  // Payments & subscribers
  payments: PaymentRecord[];
  addPaymentRecord: (item: Omit<PaymentRecord, 'id' | 'createdAt'>) => PaymentRecord;
  updatePaymentStatus: (id: string, status: PaymentStatus) => void;
  deletePaymentRecord: (id: string) => void;
  paymentGateway: PaymentGatewayConfig;
  updatePaymentGateway: (patch: Partial<PaymentGatewayConfig>) => void;
  subscribers: string[];
  addSubscriber: (email: string) => void;
  removeSubscriber: (email: string) => void;
  // Visual Page Overrides
  pageOverrides: Partial<Record<PageRoute, PageContentOverride>>;
  updatePageOverride: (routeId: PageRoute, patch: PageContentOverride) => void;
  resetPageOverride: (routeId: PageRoute) => void;
  // Dynamic Home Sections
  homeSections: HomeSectionConfig[];
  toggleHomeSection: (id: HomeSectionId) => void;
  moveHomeSection: (id: HomeSectionId, direction: 'up' | 'down') => void;
  resetHomeSections: () => void;
  // Media Library
  mediaLibrary: MediaAsset[];
  addMediaAsset: (asset: Omit<MediaAsset, 'id' | 'uploadedAt'>) => MediaAsset;
  updateMediaAsset: (id: string, patch: Partial<MediaAsset>) => void;
  deleteMediaAsset: (id: string) => void;
  // Careers CRUD
  jobOpenings: JobOpening[];
  addJobOpening: (job: Omit<JobOpening, 'id' | 'postedAt'>) => void;
  updateJobOpening: (id: string, patch: Partial<JobOpening>) => void;
  deleteJobOpening: (id: string) => void;
  jobApplications: JobApplication[];
  addJobApplication: (app: Omit<JobApplication, 'id' | 'status' | 'submittedAt'>) => JobApplication;
  updateApplicationStatus: (id: string, status: ApplicationStatus) => void;
  deleteJobApplication: (id: string) => void;
  // Data reset
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<PageRoute>(() => parseHash().route);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoModalDefaultInterest, setDemoModalDefaultInterest] = useState(
    'HRM & Payroll Management Software'
  );
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const onHashChange = () => {
      const { route: nextRoute, anchor } = parseHash();
      setRoute(nextRoute);
      if (anchor) {
        setTimeout(() => {
          document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute, anchor?: string) => {
    setRoute(nextRoute);
    const targetHash =
      nextRoute === 'home'
        ? anchor
          ? `#home#${anchor}`
          : '#/'
        : anchor
          ? `#/${nextRoute}#${anchor}`
          : `#/${nextRoute}`;
    window.history.pushState(null, '', targetHash);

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

  const setAdminSession = useCallback((email: string) => {
    setAdminEmail(email.trim().toLowerCase());
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminEmail(null);
  }, []);

  const updateSettings = useCallback((next: SiteSettings) => {
    setState((prev) => ({ ...prev, settings: next }));
  }, []);

  const updateSeo = useCallback((next: SeoSettings) => {
    setState((prev) => ({ ...prev, seo: next }));
  }, []);

  const addEnquiry = useCallback((entry: Omit<EnquiryItem, 'id' | 'status' | 'createdAt'>) => {
    const newItem: EnquiryItem = {
      ...entry,
      id: `enq-${Date.now()}`,
      status: 'New',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, enquiries: [newItem, ...prev.enquiries] }));
  }, []);

  const updateEnquiryStatus = useCallback((id: string, status: EnquiryItem['status']) => {
    setState((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) => (e.id === id ? { ...e, status } : e)),
    }));
  }, []);

  const deleteEnquiry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      enquiries: prev.enquiries.filter((e) => e.id !== id),
    }));
  }, []);

  const addTicket = useCallback(
    (entry: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>): SupportTicket => {
      const nextNum = 101 + state.tickets.length;
      const newTicket: SupportTicket = {
        ...entry,
        id: `#SUP-${nextNum}`,
        status: 'Open',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, tickets: [newTicket, ...prev.tickets] }));
      return newTicket;
    },
    [state.tickets.length]
  );

  const resolveTicket = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === id ? { ...t, status: 'Resolved' } : t)),
    }));
  }, []);

  const reopenTicket = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === id ? { ...t, status: 'Open' } : t)),
    }));
  }, []);

  const deleteTicket = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.filter((t) => t.id !== id),
    }));
  }, []);

  const addPortfolioItem = useCallback((item: Omit<PortfolioItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      portfolio: [{ ...item, id: `pf-${Date.now()}` }, ...prev.portfolio],
    }));
  }, []);

  const updatePortfolioItem = useCallback((id: string, patch: Partial<PortfolioItem>) => {
    setState((prev) => ({
      ...prev,
      portfolio: prev.portfolio.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deletePortfolioItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      portfolio: prev.portfolio.filter((p) => p.id !== id),
    }));
  }, []);

  const addBlogArticle = useCallback((item: Omit<BlogArticle, 'id'>) => {
    setState((prev) => ({
      ...prev,
      articles: [{ ...item, id: `blog-${Date.now()}` }, ...prev.articles],
    }));
  }, []);

  const updateBlogArticle = useCallback((id: string, patch: Partial<BlogArticle>) => {
    setState((prev) => ({
      ...prev,
      articles: prev.articles.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const deleteBlogArticle = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== id),
    }));
  }, []);

  const togglePagePublished = useCallback((id: PageRoute) => {
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === id ? { ...p, published: !p.published } : p)),
    }));
  }, []);

  const addPaymentRecord = useCallback(
    (item: Omit<PaymentRecord, 'id' | 'createdAt'>): PaymentRecord => {
      const refNum = 8410 + state.payments.length;
      const prefix = (state.paymentGateway?.autoInvoicePrefix || 'TXN-2026').trim();
      const rec: PaymentRecord = {
        ...item,
        id: `${prefix}-${refNum}`,
        status: item.status || (item.method === 'transfer' ? 'Pending' : 'Paid'),
        currency: item.currency || state.paymentGateway?.currency || 'INR',
        gateway: item.gateway || state.paymentGateway?.provider || 'manual',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, payments: [rec, ...prev.payments] }));
      return rec;
    },
    [state.payments.length, state.paymentGateway?.autoInvoicePrefix, state.paymentGateway?.currency, state.paymentGateway?.provider]
  );

  const updatePaymentStatus = useCallback((id: string, status: PaymentStatus) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  }, []);

  const updatePaymentGateway = useCallback((patch: Partial<PaymentGatewayConfig>) => {
    setState((prev) => ({
      ...prev,
      paymentGateway: {
        ...prev.paymentGateway,
        ...patch,
        enabledMethods: patch.enabledMethods
          ? { ...prev.paymentGateway.enabledMethods, ...patch.enabledMethods }
          : prev.paymentGateway.enabledMethods,
      },
    }));
  }, []);

  const deletePaymentRecord = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
    }));
  }, []);

  const addSubscriber = useCallback((email: string) => {
    const clean = email.trim().toLowerCase();
    if (!clean) return;
    setState((prev) =>
      prev.subscribers.includes(clean)
        ? prev
        : { ...prev, subscribers: [clean, ...prev.subscribers] }
    );
  }, []);

  const removeSubscriber = useCallback((email: string) => {
    setState((prev) => ({
      ...prev,
      subscribers: prev.subscribers.filter((s) => s !== email),
    }));
  }, []);

  const updatePageOverride = useCallback((routeId: PageRoute, patch: PageContentOverride) => {
    setState((prev) => ({
      ...prev,
      pageOverrides: {
        ...prev.pageOverrides,
        [routeId]: { ...prev.pageOverrides[routeId], ...patch },
      },
    }));
  }, []);

  const resetPageOverride = useCallback((routeId: PageRoute) => {
    setState((prev) => {
      const next = { ...prev.pageOverrides };
      delete next[routeId];
      return { ...prev, pageOverrides: next };
    });
  }, []);

  const toggleHomeSection = useCallback((id: HomeSectionId) => {
    setState((prev) => ({
      ...prev,
      homeSections: prev.homeSections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    }));
  }, []);

  const moveHomeSection = useCallback((id: HomeSectionId, direction: 'up' | 'down') => {
    setState((prev) => {
      const idx = prev.homeSections.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.homeSections.length) return prev;
      const copy = [...prev.homeSections];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...prev, homeSections: copy };
    });
  }, []);

  const resetHomeSections = useCallback(() => {
    setState((prev) => ({ ...prev, homeSections: DEFAULT_HOME_SECTIONS }));
  }, []);

  const addMediaAsset = useCallback((asset: Omit<MediaAsset, 'id' | 'uploadedAt'>): MediaAsset => {
    const item: MediaAsset = {
      ...asset,
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, mediaLibrary: [item, ...prev.mediaLibrary] }));
    return item;
  }, []);

  const updateMediaAsset = useCallback((id: string, patch: Partial<MediaAsset>) => {
    setState((prev) => ({
      ...prev,
      mediaLibrary: prev.mediaLibrary.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }, []);

  const deleteMediaAsset = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mediaLibrary: prev.mediaLibrary.filter((m) => m.id !== id),
    }));
  }, []);

  const addJobOpening = useCallback((job: Omit<JobOpening, 'id' | 'postedAt'>) => {
    const newJob: JobOpening = {
      ...job,
      id: `job-${Date.now()}`,
      postedAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, jobOpenings: [newJob, ...prev.jobOpenings] }));
  }, []);

  const updateJobOpening = useCallback((id: string, patch: Partial<JobOpening>) => {
    setState((prev) => ({
      ...prev,
      jobOpenings: prev.jobOpenings.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    }));
  }, []);

  const deleteJobOpening = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      jobOpenings: prev.jobOpenings.filter((j) => j.id !== id),
    }));
  }, []);

  const addJobApplication = useCallback(
    (app: Omit<JobApplication, 'id' | 'status' | 'submittedAt'>): JobApplication => {
      const nextNum = 301 + state.jobApplications.length;
      const newApp: JobApplication = {
        ...app,
        id: `APP-${nextNum}`,
        status: 'New',
        submittedAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, jobApplications: [newApp, ...prev.jobApplications] }));
      return newApp;
    },
    [state.jobApplications.length]
  );

  const updateApplicationStatus = useCallback((id: string, status: ApplicationStatus) => {
    setState((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.map((a) => (a.id === id ? { ...a, status } : a)),
    }));
  }, []);

  const deleteJobApplication = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.filter((a) => a.id !== id),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState({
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
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        demoModalOpen,
        demoModalDefaultInterest,
        openDemoModal,
        closeDemoModal,
        isAdminAuthenticated: adminEmail !== null,
        adminEmail,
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
        updatePaymentStatus,
        deletePaymentRecord,
        paymentGateway: state.paymentGateway,
        updatePaymentGateway,
        subscribers: state.subscribers,
        addSubscriber,
        removeSubscriber,
        pageOverrides: state.pageOverrides,
        updatePageOverride,
        resetPageOverride,
        homeSections: state.homeSections,
        toggleHomeSection,
        moveHomeSection,
        resetHomeSections,
        mediaLibrary: state.mediaLibrary,
        addMediaAsset,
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
