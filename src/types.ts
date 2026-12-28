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
  | 'admin';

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

export interface PaymentRecord {
  id: string;
  purpose: 'product' | 'support' | 'invoice';
  item: string;
  tier: string;
  method: 'card' | 'upi' | 'netbanking' | 'transfer';
  billingName: string;
  billingEmail: string;
  amount: string;
  createdAt: string;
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
