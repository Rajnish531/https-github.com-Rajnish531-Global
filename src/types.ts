export type PageRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'products'
  | 'industries'
  | 'portfolio'
  | 'blog'
  | 'contact'
  | 'support'
  | 'payments'
  | 'careers'
  | 'admin'
  | 'website-development'
  | 'custom-software-development'
  | 'crm-erp-development'
  | 'ecommerce-development'
  | 'mobile-app-development'
  | 'school-management-software'
  | 'digital-marketing'
  | 'tech-support'
  | 'laravel-development'
  | 'software-development-for-usa'
  | 'software-development-for-canada'
  | 'software-development-for-uk'
  | 'software-development-for-uae'
  | 'tech-support/usa'
  | 'tech-support/canada'
  | 'tech-support/australia'
  | 'tech-support/uk'
  | 'tech-support/uae';

export type ContactChannel = 'Email' | 'WhatsApp' | 'Video Call';

export interface EnquiryItem {
  id: string;
  contact: string;
  company?: string;
  email?: string;
  phone?: string;
  interest: string;
  channel: ContactChannel;
  status: 'New' | 'Scheduled' | 'Call Booked' | 'Replied';
  details?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  system: string;
  channel: ContactChannel;
  status: 'Open' | 'Resolved';
  requester?: string;
  company?: string;
  email?: string;
  urgency?: string;
  description?: string;
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  category: 'web' | 'custom' | 'apps';
  kicker: string;
  title: string;
  description: string;
  tag: string;
  image: string;
  imageAlt: string;
}

export interface BlogArticle {
  id: string;
  topic: 'hrm' | 'software' | 'digital' | 'support';
  date: string;
  categoryLabel: string;
  title: string;
  excerpt: string;
  contentHtml?: string;
  status?: 'Published' | 'Draft';
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
  image: string;
  imageAlt: string;
  ctaLabel: string;
  targetRoute: PageRoute;
  targetAnchor?: string;
  featured?: boolean;
}

export interface PageVisibilityItem {
  id: PageRoute;
  title: string;
  primaryFunction: string;
  published: boolean;
}

export type PaymentStatus = 'Paid' | 'Pending' | 'Failed' | 'Refunded';
export type PaymentGatewayProvider = 'cashfree' | 'payu' | 'paypal' | 'manual';

export interface PaymentRecord {
  id: string;
  purpose: 'product' | 'support' | 'invoice';
  item: string;
  tier: string;
  method: 'card' | 'upi' | 'netbanking' | 'transfer';
  billingName: string;
  billingEmail: string;
  amount: string;
  status?: PaymentStatus;
  reference?: string;
  currency?: string;
  gateway?: PaymentGatewayProvider;
  createdAt: string;
}

export interface PaymentGatewayConfig {
  provider: PaymentGatewayProvider;
  mode: 'test' | 'live';
  currency: 'INR' | 'USD' | 'GBP' | 'CAD' | 'AED';
  merchantName: string;
  publicKeyId: string;
  upiId: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfscSwift: string;
  enabledMethods: {
    card: boolean;
    upi: boolean;
    netbanking: boolean;
    transfer: boolean;
  };
  autoInvoicePrefix: string;
}

export interface SiteSettings {
  email: string;
  supportEmail: string;
  phone: string;
  supportPhone: string;
  whatsapp: string;
  videoCallLink: string;
  address: string;
  supportHours: string;
  founded: string;
  leadership: string;
}

export interface SeoSettings {
  siteTitle: string;
  siteDescription: string;
  keywords: string;
  targetCountries: string[];
  twitterHandle: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  alt: string;
  category: 'brand' | 'service' | 'industry' | 'hero' | 'uploaded';
  mimeType: string;
  uploadedAt: string;
  isBuiltIn?: boolean;
}

export interface PageContentOverride {
  title?: string;
  subtitle?: string;
  primaryBtnLabel?: string;
  primaryBtnRoute?: PageRoute;
  secondaryBtnLabel?: string;
  secondaryBtnRoute?: PageRoute;
  heroImage?: string;
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
}

export type HomeSectionId =
  | 'hero'
  | 'about'
  | 'services'
  | 'products'
  | 'why'
  | 'industries'
  | 'process'
  | 'portfolio'
  | 'cta'
  | 'blog';

export interface HomeSectionConfig {
  id: HomeSectionId;
  label: string;
  visible: boolean;
}

export type ApplicationStatus = 'New' | 'Shortlisted' | 'Interview' | 'Hired' | 'Rejected';

export interface JobOpening {
  id: string;
  title: string;
  department: 'Engineering' | 'Product & Design' | 'Marketing & SEO' | 'Technical Support' | 'Sales & Growth';
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'On-site';
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Internship';
  experience: string;
  summary: string;
  requirements: string[];
  active: boolean;
  postedAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  applicantName: string;
  email: string;
  phone: string;
  location: string;
  portfolioUrl?: string;
  resumeName?: string;
  resumeType?: string;
  resumeSize?: number;
  resumeDataUrl?: string;
  coverNote: string;
  status: ApplicationStatus;
  submittedAt: string;
}
