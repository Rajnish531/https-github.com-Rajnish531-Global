import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe2,
  Headset,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Menu,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { AdminLogin } from '../components/AdminLogin';
import { BrandWatermark } from '../components/BrandWatermark';
import { MediaManagerPanel } from '../components/MediaManagerPanel';
import { RichTextEditor } from '../components/RichTextEditor';
import { SafeImage } from '../components/SafeImage';
import { AiStudioPanel } from '../components/admin/AiStudioPanel';
import { CareersAdminPanel } from '../components/admin/CareersAdminPanel';
import { PaymentGatewayPanel } from '../components/admin/PaymentGatewayPanel';
import { VisualPageEditorPanel } from '../components/admin/VisualPageEditorPanel';
import { useApp } from '../context/AppContext';
import { ALL_SERVICES, IMAGES, SOFTWARE_PRODUCTS } from '../data/siteData';
import type {
  BlogArticle,
  ContactChannel,
  EnquiryItem,
  PageRoute,
  PaymentStatus,
  PortfolioItem,
  SeoSettings,
  SiteSettings,
} from '../types';
import {
  exportRowsToCsv,
  saveAdminCredential,
  verifyAdminCredential,
} from '../utils/adminAuth';
import { aiGenerateSeo } from '../utils/aiClient';
import { slugify, stripHtmlToText } from '../utils/sanitizeHtml';

type AdminSection =
  | 'overview'
  | 'editor'
  | 'media'
  | 'ai'
  | 'pages'
  | 'services'
  | 'products'
  | 'enquiries'
  | 'tickets'
  | 'content'
  | 'careers'
  | 'payments'
  | 'seo'
  | 'settings';

const SIDEBAR_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'editor', label: 'Visual Page Editor', icon: SlidersHorizontal },
  { id: 'media', label: 'Media & Images', icon: ImageIcon },
  { id: 'ai', label: 'AI Content Studio', icon: Sparkles },
  { id: 'pages', label: 'All Website Pages', icon: Layers },
  { id: 'services', label: 'Services & Pricing', icon: Briefcase },
  { id: 'products', label: 'Products & HRM Suite', icon: Package },
  { id: 'enquiries', label: 'Enquiries & Leads', icon: Mail },
  { id: 'tickets', label: 'Online Technical Support', icon: Headset },
  { id: 'content', label: 'Portfolio & Blog', icon: FileText },
  { id: 'careers', label: 'Careers & Hiring', icon: UserPlus },
  { id: 'payments', label: 'Payments & Subscribers', icon: CreditCard },
  { id: 'seo', label: 'SEO Manager', icon: Globe2 },
  { id: 'settings', label: 'Contact & Settings', icon: Settings },
];

const ENQUIRY_STATUSES: EnquiryItem['status'][] = ['New', 'Scheduled', 'Call Booked', 'Replied'];

const COUNTRY_PRESETS = [
  'India',
  'United States',
  'Canada',
  'United Kingdom (London)',
  'UAE (Dubai)',
  'Australia',
  'Singapore',
  'Germany',
];

function enquiryStatusBadgeClass(status: EnquiryItem['status']): string {
  switch (status) {
    case 'New':
      return 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary/20';
    case 'Scheduled':
    case 'Call Booked':
      return 'bg-warning/10 text-warning border-warning/30';
    case 'Replied':
      return 'bg-success/10 text-success border-success/30';
  }
}

export const AdminPage: React.FC = () => {
  const {
    navigate,
    isAdminAuthenticated,
    adminEmail,
    logoutAdmin,
    settings,
    updateSettings,
    seo,
    updateSeo,
    enquiries,
    updateEnquiryStatus,
    deleteEnquiry,
    tickets,
    addTicket,
    resolveTicket,
    reopenTicket,
    deleteTicket,
    portfolio,
    addPortfolioItem,
    updatePortfolioItem,
    deletePortfolioItem,
    articles,
    addBlogArticle,
    updateBlogArticle,
    deleteBlogArticle,
    pages,
    togglePagePublished,
    payments,
    addPaymentRecord,
    updatePaymentStatus,
    deletePaymentRecord,
    paymentGateway,
    subscribers,
    addSubscriber,
    removeSubscriber,
    resetDemoData,
  } = useApp();

  const [section, setSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filters & search
  const [pageSearch, setPageSearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [enquirySearch, setEnquirySearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | ContactChannel>('all');
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState<'all' | EnquiryItem['status']>('all');
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | 'Open' | 'Resolved'>('all');

  // Inline delete confirmations (zero window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Settings form
  const [formSettings, setFormSettings] = useState<SiteSettings>(settings);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // SEO form
  const [formSeo, setFormSeo] = useState<SeoSettings>(seo);
  const [newCountryInput, setNewCountryInput] = useState('');
  const [seoSaved, setSeoSaved] = useState(false);

  // Subscriber input
  const [newSubscriberEmail, setNewSubscriberEmail] = useState('');
  const [subscriberFeedback, setSubscriberFeedback] = useState('');

  // Password change form
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  // Reset demo data confirm
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  // Quick Add modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addKind, setAddKind] = useState<'portfolio' | 'article' | 'ticket' | 'payment' | 'subscriber'>('portfolio');
  const [addTitle, setAddTitle] = useState('');
  const [addDesc, setAddDesc] = useState('');
  const [addTag, setAddTag] = useState('');
  const [addCategory, setAddCategory] = useState<'web' | 'custom' | 'apps'>('web');
  const [addTopic, setAddTopic] = useState<'hrm' | 'software' | 'digital' | 'support'>('software');
  const [addChannel, setAddChannel] = useState<ContactChannel>('Email');
  // Quick Add payment & subscriber fields
  const [addPayPurpose, setAddPayPurpose] = useState<'product' | 'support' | 'invoice'>('product');
  const [addPayTier, setAddPayTier] = useState('Business Suite Plan');
  const [addPayMethod, setAddPayMethod] = useState<'card' | 'upi' | 'netbanking' | 'transfer'>('upi');
  const [addPayCustomer, setAddPayCustomer] = useState('');
  const [addPayEmail, setAddPayEmail] = useState('');
  const [addPayAmount, setAddPayAmount] = useState('');
  const [addPayStatus, setAddPayStatus] = useState<PaymentStatus>('Paid');
  const [addPayRef, setAddPayRef] = useState('');
  const [addSubEmail, setAddSubEmail] = useState('');
  const [addError, setAddError] = useState('');

  // Edit Portfolio modal
  const [editingPortfolio, setEditingPortfolio] = useState<PortfolioItem | null>(null);
  // Edit Article modal (used for both new rich posts and editing existing ones)
  const [editingArticle, setEditingArticle] = useState<BlogArticle | null>(null);
  const [isCreatingArticle, setIsCreatingArticle] = useState(false);
  const [articleImagePickerOpen, setArticleImagePickerOpen] = useState(false);
  const [articleSeoBusy, setArticleSeoBusy] = useState(false);
  const [articleSeoMessage, setArticleSeoMessage] = useState('');

  const publishedCount = useMemo(() => pages.filter((p) => p.published).length, [pages]);
  const openTicketsCount = useMemo(
    () => tickets.filter((t) => t.status === 'Open').length,
    [tickets]
  );

  const filteredPages = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) => p.title.toLowerCase().includes(q) || p.primaryFunction.toLowerCase().includes(q)
    );
  }, [pages, pageSearch]);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return ALL_SERVICES;
    return ALL_SERVICES.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        s.shortDesc.toLowerCase().includes(q)
    );
  }, [serviceSearch]);

  const filteredEnquiries = useMemo(() => {
    const q = enquirySearch.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (channelFilter !== 'all' && e.channel !== channelFilter) return false;
      if (enquiryStatusFilter !== 'all' && e.status !== enquiryStatusFilter) return false;
      if (!q) return true;
      return (
        e.contact.toLowerCase().includes(q) ||
        (e.email || '').toLowerCase().includes(q) ||
        (e.company || '').toLowerCase().includes(q) ||
        e.interest.toLowerCase().includes(q)
      );
    });
  }, [enquiries, enquirySearch, channelFilter, enquiryStatusFilter]);

  const filteredTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return tickets.filter((t) => {
      if (ticketStatusFilter !== 'all' && t.status !== ticketStatusFilter) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.system.toLowerCase().includes(q) ||
        (t.requester || '').toLowerCase().includes(q) ||
        (t.company || '').toLowerCase().includes(q)
      );
    });
  }, [tickets, ticketSearch, ticketStatusFilter]);

  if (!isAdminAuthenticated) {
    return <AdminLogin />;
  }

  const activeTitle = SIDEBAR_ITEMS.find((i) => i.id === section)?.label || 'Overview';

  const selectSection = (id: AdminSection) => {
    setSection(id);
    setSidebarOpen(false);
    setConfirmDeleteId(null);
    if (id === 'settings') {
      setFormSettings(settings);
      setPwError('');
      setPwSuccess('');
      setResetConfirmOpen(false);
    }
    if (id === 'seo') {
      setFormSeo(seo);
      setSeoSaved(false);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formSettings);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  const handleSaveSeo = (e: React.FormEvent) => {
    e.preventDefault();
    updateSeo({
      ...formSeo,
      siteTitle: formSeo.siteTitle.trim() || seo.siteTitle,
      siteDescription: formSeo.siteDescription.trim() || seo.siteDescription,
      keywords: formSeo.keywords.trim(),
      twitterHandle: formSeo.twitterHandle.trim(),
    });
    setSeoSaved(true);
    setTimeout(() => setSeoSaved(false), 3000);
  };

  const toggleCountry = (country: string) => {
    setFormSeo((prev) => {
      const exists = prev.targetCountries.includes(country);
      return {
        ...prev,
        targetCountries: exists
          ? prev.targetCountries.filter((c) => c !== country)
          : [...prev.targetCountries, country],
      };
    });
  };

  const handleAddCustomCountry = () => {
    const clean = newCountryInput.trim();
    if (!clean) return;
    setFormSeo((prev) =>
      prev.targetCountries.includes(clean)
        ? prev
        : { ...prev, targetCountries: [...prev.targetCountries, clean] }
    );
    setNewCountryInput('');
  };

  const handleAddSubscriber = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSubscriberEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      setSubscriberFeedback('Please enter a valid email address.');
      return;
    }
    if (subscribers.includes(clean)) {
      setSubscriberFeedback('This email is already subscribed.');
      return;
    }
    addSubscriber(clean);
    setNewSubscriberEmail('');
    setSubscriberFeedback('Subscriber added.');
    setTimeout(() => setSubscriberFeedback(''), 2500);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (!adminEmail) return;
    if (newPw.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPw !== confirmNewPw) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const check = await verifyAdminCredential(adminEmail, currentPw);
      if (!check.ok) {
        setPwError('Current password is incorrect.');
        return;
      }
      await saveAdminCredential(adminEmail, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmNewPw('');
      setPwSuccess('Admin password updated successfully.');
      setTimeout(() => setPwSuccess(''), 3500);
    } catch {
      setPwError('Could not update password. Please retry.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleResetDemoData = () => {
    resetDemoData();
    setResetConfirmOpen(false);
    setResetDone(true);
    setTimeout(() => {
      setResetDone(false);
      setFormSettings(settings);
      setFormSeo(seo);
    }, 3000);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');

    if (addKind === 'subscriber') {
      const cleanEmail = addSubEmail.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setAddError('Please enter a valid subscriber email address.');
        return;
      }
      if (subscribers.includes(cleanEmail)) {
        setAddError('This email is already subscribed.');
        return;
      }
      addSubscriber(cleanEmail);
      setAddSubEmail('');
      setAddModalOpen(false);
      return;
    }

    if (addKind === 'payment') {
      const itemLabel = addTitle.trim();
      const billingName = addPayCustomer.trim();
      const billingEmail = addPayEmail.trim().toLowerCase();
      const amountVal = addPayAmount.trim();
      if (!itemLabel || !billingName || !billingEmail || !billingEmail.includes('@') || !amountVal) {
        setAddError('Please fill item, customer name, valid email, and amount.');
        return;
      }
      const currencySymbol =
        paymentGateway.currency === 'INR'
          ? '₹'
          : paymentGateway.currency === 'GBP'
            ? '£'
            : paymentGateway.currency === 'AED'
              ? 'AED '
              : '$';
      const formattedAmount = /^[₹£$]|^AED\s/i.test(amountVal)
        ? amountVal
        : `${currencySymbol}${amountVal}`;
      addPaymentRecord({
        purpose: addPayPurpose,
        item: itemLabel,
        tier: addPayTier.trim() || 'Standard',
        method: addPayMethod,
        billingName,
        billingEmail,
        amount: formattedAmount,
        status: addPayStatus,
        reference: addPayRef.trim() || undefined,
        currency: paymentGateway.currency,
        gateway: paymentGateway.provider,
      });
      setAddTitle('');
      setAddPayCustomer('');
      setAddPayEmail('');
      setAddPayAmount('');
      setAddPayRef('');
      setAddModalOpen(false);
      return;
    }

    if (!addTitle.trim()) return;

    if (addKind === 'portfolio') {
      addPortfolioItem({
        category: addCategory,
        kicker:
          addCategory === 'web'
            ? 'Website Projects'
            : addCategory === 'custom'
              ? 'Custom Software'
              : 'Business Software',
        title: addTitle.trim(),
        description:
          addDesc.trim() || 'Added via Global Infosoft Admin Console for live showcase preview.',
        tag: addTag.trim() || 'New Project',
        image:
          addCategory === 'web'
            ? IMAGES.heroWorkplace
            : addCategory === 'custom'
              ? IMAGES.solutionCustomDev
              : IMAGES.solutionAttendance,
        imageAlt: addTitle.trim(),
      });
    } else if (addKind === 'article') {
      const cleanTitle = addTitle.trim();
      const excerpt =
        addDesc.trim() || 'Published from the Global Infosoft Admin Console content panel.';
      addBlogArticle({
        topic: addTopic,
        date: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        categoryLabel: addTag.trim() || addTopic.toUpperCase(),
        title: cleanTitle,
        excerpt,
        contentHtml: `<p>${excerpt}</p>`,
        status: 'Published',
        slug: slugify(cleanTitle),
        metaTitle: `${cleanTitle} | Global Infosoft`,
        metaDescription: excerpt.slice(0, 155),
        image: IMAGES.blogTechnology,
        imageAlt: cleanTitle,
        ctaLabel: 'Read More →',
        targetRoute: 'blog',
      });
    } else {
      addTicket({
        system: addTitle.trim(),
        channel: addChannel,
        description: addDesc.trim() || undefined,
      });
    }

    setAddTitle('');
    setAddDesc('');
    setAddTag('');
    setAddModalOpen(false);
  };

  const handleSavePortfolioEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPortfolio || !editingPortfolio.title.trim()) return;
    updatePortfolioItem(editingPortfolio.id, {
      title: editingPortfolio.title.trim(),
      description: editingPortfolio.description.trim(),
      kicker: editingPortfolio.kicker.trim(),
      tag: editingPortfolio.tag.trim(),
      category: editingPortfolio.category,
    });
    setEditingPortfolio(null);
  };

  const openNewRichArticle = () => {
    setIsCreatingArticle(true);
    setArticleSeoMessage('');
    setEditingArticle({
      id: 'new',
      topic: 'software',
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      categoryLabel: 'Guide',
      title: '',
      excerpt: '',
      contentHtml: '',
      status: 'Draft',
      slug: '',
      metaTitle: '',
      metaDescription: '',
      image: IMAGES.blogTechnology,
      imageAlt: 'Global Infosoft blog article',
      ctaLabel: 'Read More →',
      targetRoute: 'blog',
      featured: false,
    });
  };

  const commitArticleSave = (article: BlogArticle, forcedStatus?: 'Published' | 'Draft') => {
    const cleanTitle = article.title.trim();
    if (!cleanTitle) return;
    const status = forcedStatus ?? article.status ?? 'Published';
    const cleanExcerpt =
      article.excerpt.trim() || stripHtmlToText(article.contentHtml || '').slice(0, 160);
    const cleanSlug = (article.slug || slugify(cleanTitle)).trim();
    const payload = {
      title: cleanTitle,
      excerpt: cleanExcerpt,
      contentHtml: article.contentHtml || (cleanExcerpt ? `<p>${cleanExcerpt}</p>` : ''),
      categoryLabel: article.categoryLabel.trim() || article.topic.toUpperCase(),
      topic: article.topic,
      date: article.date.trim() || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      featured: Boolean(article.featured),
      status,
      slug: cleanSlug,
      metaTitle: (article.metaTitle || `${cleanTitle} | Global Infosoft`).trim(),
      metaDescription: (article.metaDescription || cleanExcerpt.slice(0, 155)).trim(),
      image: article.image || IMAGES.blogTechnology,
      imageAlt: (article.imageAlt || cleanTitle).trim(),
    };
    if (isCreatingArticle || article.id === 'new') {
      addBlogArticle({
        ...payload,
        ctaLabel: article.ctaLabel || 'Read More →',
        targetRoute: 'blog',
      });
    } else {
      updateBlogArticle(article.id, payload);
    }
    setEditingArticle(null);
    setIsCreatingArticle(false);
    setArticleSeoMessage('');
  };

  const handleSaveArticleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle) return;
    commitArticleSave(editingArticle);
  };

  const handleAutoGenerateArticleSeo = async () => {
    if (!editingArticle || !editingArticle.title.trim()) {
      setArticleSeoMessage('Enter a blog title first to generate SEO metadata.');
      return;
    }
    setArticleSeoBusy(true);
    setArticleSeoMessage('');
    try {
      const plain = stripHtmlToText(editingArticle.contentHtml || editingArticle.excerpt || '');
      const res = await aiGenerateSeo(editingArticle.title, plain || editingArticle.excerpt);
      setEditingArticle({
        ...editingArticle,
        metaTitle: res.metaTitle,
        metaDescription: res.metaDescription,
        slug: res.slug || slugify(editingArticle.title),
      });
      setArticleSeoMessage('SEO metadata generated with AI.');
    } catch {
      const fallbackDesc =
        editingArticle.excerpt.trim() || stripHtmlToText(editingArticle.contentHtml || '').slice(0, 155);
      setEditingArticle({
        ...editingArticle,
        metaTitle: `${editingArticle.title.trim()} | Global Infosoft`,
        metaDescription: fallbackDesc.slice(0, 155),
        slug: slugify(editingArticle.title),
      });
      setArticleSeoMessage('Auto-filled SEO from title & summary. Configure Gemini API key for AI suggestions.');
    } finally {
      setArticleSeoBusy(false);
    }
  };

  const openQuickAdd = (kind: 'portfolio' | 'article' | 'ticket' | 'payment' | 'subscriber') => {
    setAddError('');
    setAddKind(kind);
    setAddModalOpen(true);
  };

  const exportEnquiriesCsv = () => {
    exportRowsToCsv(
      'global-infosoft-enquiries.csv',
      ['ID', 'Contact', 'Company', 'Email', 'Phone', 'Interest', 'Channel', 'Status', 'Date'],
      filteredEnquiries.map((e) => [
        e.id,
        e.contact,
        e.company,
        e.email,
        e.phone,
        e.interest,
        e.channel,
        e.status,
        e.createdAt,
      ])
    );
  };

  const exportTicketsCsv = () => {
    exportRowsToCsv(
      'global-infosoft-support-tickets.csv',
      ['Ref ID', 'System / Issue', 'Requester', 'Company', 'Email', 'Channel', 'Urgency', 'Status', 'Date'],
      filteredTickets.map((t) => [
        t.id,
        t.system,
        t.requester,
        t.company,
        t.email,
        t.channel,
        t.urgency,
        t.status,
        t.createdAt,
      ])
    );
  };

  const exportPaymentsCsv = () => {
    exportRowsToCsv(
      'global-infosoft-payments.csv',
      ['Txn ID', 'Billing Name', 'Email', 'Purpose', 'Item', 'Tier', 'Method', 'Gateway', 'Reference', 'Amount', 'Status', 'Date'],
      payments.map((p) => [
        p.id,
        p.billingName,
        p.billingEmail,
        p.purpose,
        p.item,
        p.tier,
        p.method,
        p.gateway || paymentGateway.provider,
        p.reference || '',
        p.amount,
        p.status || 'Paid',
        p.createdAt,
      ])
    );
  };

  const exportSubscribersCsv = () => {
    exportRowsToCsv(
      'global-infosoft-subscribers.csv',
      ['Email'],
      subscribers.map((s) => [s])
    );
  };

  const allCountryOptions = Array.from(
    new Set([...COUNTRY_PRESETS, ...formSeo.targetCountries])
  );

  const titleLength = formSeo.siteTitle.length;
  const descLength = formSeo.siteDescription.length;

  return (
    <div className="min-h-screen bg-light-surface flex flex-col lg:flex-row">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-light-primary text-white flex flex-col justify-between transition-transform lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-20 px-6 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-[6px] bg-white p-1 flex items-center justify-center shrink-0">
                <SafeImage
                  src={IMAGES.logo}
                  alt="Global Infosoft Logo"
                  watermark={false}
                  className="h-8 w-8 object-contain"
                  fallbackClassName="!bg-white !text-light-primary !p-0"
                />
              </div>
              <div className="leading-tight">
                <div className="font-headline font-bold text-base text-white">Global Infosoft</div>
                <div className="text-[11px] font-semibold text-dark-secondary uppercase tracking-wider">
                  Admin Console
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white/70 hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[6px] text-xs font-semibold transition-colors text-left ${
                    isActive
                      ? 'bg-light-primary-container text-dark-secondary border border-white/10'
                      : 'text-light-on-primary-container/80 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'tickets' && openTicketsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-[4px] bg-warning/20 text-warning text-[10px] font-bold tabular-nums">
                      {openTicketsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          {adminEmail && (
            <div className="px-2 py-1.5 rounded-[6px] bg-white/5 border border-white/10 text-[11px] text-white/80 flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-dark-secondary shrink-0" />
              <span className="truncate" title={adminEmail}>
                {adminEmail}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-secondary-container transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Live Website
          </button>
          <button
            type="button"
            onClick={logoutAdmin}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white/10 text-white text-xs font-semibold rounded-[4px] hover:bg-white/20 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 h-20 bg-white border-b border-light-outline-variant/60 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden w-10 h-10 rounded-[4px] border border-light-outline-variant flex items-center justify-center text-light-primary shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary truncate">
                Content &amp; Operations
              </p>
              <h1 className="font-headline font-semibold text-lg sm:text-xl text-light-primary truncate">
                {activeTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                openQuickAdd(
                  section === 'tickets'
                    ? 'ticket'
                    : section === 'payments'
                      ? 'payment'
                      : 'portfolio'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{section === 'payments' ? 'New Payment' : 'New Entry'}</span>
            </button>
            <button
              type="button"
              onClick={logoutAdmin}
              title="Sign Out"
              aria-label="Sign Out"
              className="inline-flex items-center justify-center w-10 h-10 rounded-[4px] border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Active Panel */}
        <main className="relative overflow-hidden p-4 sm:p-8 flex-1">
          <BrandWatermark variant="light" position="bottom-right" />
          <div className="relative z-10 space-y-6">
            {/* VISUAL PAGE EDITOR & HOME SECTION CONTROL */}
            {section === 'editor' && <VisualPageEditorPanel />}

            {/* MEDIA & IMAGE MANAGER */}
            {section === 'media' && <MediaManagerPanel />}

            {/* AI CONTENT STUDIO */}
            {section === 'ai' && (
              <AiStudioPanel
                onOpenMediaManager={() => selectSection('media')}
                onOpenBlogSection={() => selectSection('content')}
              />
            )}

            {/* OVERVIEW */}
            {section === 'overview' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
                    <div className="text-[11px] font-semibold text-light-on-surface-variant">
                      Published Pages
                    </div>
                    <div className="font-headline font-bold text-2xl text-light-primary tabular-nums mt-1">
                      {publishedCount} / {pages.length}
                    </div>
                  </div>
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
                    <div className="text-[11px] font-semibold text-light-on-surface-variant">
                      Services / Products
                    </div>
                    <div className="font-headline font-bold text-2xl text-light-primary tabular-nums mt-1">
                      {ALL_SERVICES.length} / {SOFTWARE_PRODUCTS.length + 1}
                    </div>
                  </div>
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
                    <div className="text-[11px] font-semibold text-light-on-surface-variant">
                      Enquiries Logged
                    </div>
                    <div className="font-headline font-bold text-2xl text-light-secondary tabular-nums mt-1">
                      {enquiries.length}
                    </div>
                  </div>
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
                    <div className="text-[11px] font-semibold text-light-on-surface-variant">
                      Open Tickets
                    </div>
                    <div className="font-headline font-bold text-2xl text-warning tabular-nums mt-1">
                      {openTicketsCount}
                    </div>
                  </div>
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
                    <div className="text-[11px] font-semibold text-light-on-surface-variant">
                      Payments Logged
                    </div>
                    <div className="font-headline font-bold text-2xl text-success tabular-nums mt-1">
                      {payments.length}
                    </div>
                  </div>
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4">
                    <div className="text-[11px] font-semibold text-light-on-surface-variant">
                      Subscribers
                    </div>
                    <div className="font-headline font-bold text-2xl text-light-primary tabular-nums mt-1">
                      {subscribers.length}
                    </div>
                  </div>
                </div>

                {/* Recent Enquiries with inline status */}
                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="px-6 py-4 border-b border-light-outline-variant/50 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-light-primary">Recent Enquiries</h2>
                    <button
                      type="button"
                      onClick={() => selectSection('enquiries')}
                      className="text-xs font-bold text-light-secondary hover:text-light-primary"
                    >
                      Manage All →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                        <tr>
                          <th className="py-3 px-6 font-semibold">Contact</th>
                          <th className="py-3 px-6 font-semibold">Interest</th>
                          <th className="py-3 px-6 font-semibold">Channel</th>
                          <th className="py-3 px-6 font-semibold">Status</th>
                          <th className="py-3 px-6 font-semibold text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant/40">
                        {enquiries.slice(0, 5).map((enq) => (
                          <tr key={enq.id}>
                            <td className="py-3.5 px-6 font-semibold text-light-primary">
                              {enq.contact}
                            </td>
                            <td className="py-3.5 px-6 text-light-on-surface-variant">
                              {enq.interest}
                            </td>
                            <td className="py-3.5 px-6">{enq.channel}</td>
                            <td className="py-3.5 px-6">
                              <select
                                aria-label={`Status for ${enq.contact}`}
                                value={enq.status}
                                onChange={(e) =>
                                  updateEnquiryStatus(
                                    enq.id,
                                    e.target.value as EnquiryItem['status']
                                  )
                                }
                                className={`text-[11px] font-semibold rounded-[4px] border px-2 py-1 ${enquiryStatusBadgeClass(enq.status)}`}
                              >
                                {ENQUIRY_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-6 text-right font-mono text-light-on-surface-variant tabular-nums">
                              {enq.createdAt}
                            </td>
                          </tr>
                        ))}
                        {enquiries.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-8 text-center text-light-on-surface-variant"
                            >
                              No enquiries logged yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* SEO Countries Strip */}
                <div className="bg-light-primary text-white rounded-[8px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-dark-secondary">
                      International SEO Active
                    </div>
                    <div className="text-sm font-semibold mt-0.5">
                      Targeting {seo.targetCountries.join(' • ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection('seo')}
                    className="px-4 py-2 bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-secondary-container transition-colors self-start sm:self-auto"
                  >
                    Open SEO Manager
                  </button>
                </div>

                {/* Quick Jump 9-Page Grid */}
                <div>
                  <h2 className="text-sm font-bold text-light-primary mb-4">
                    Quick Jump to Live Website Pages
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pages.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigate(p.id as PageRoute)}
                        className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4 text-left hover:border-light-secondary transition-colors flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-light-primary">{p.title}</div>
                          <div className="text-[11px] text-light-on-surface-variant mt-0.5 line-clamp-1">
                            {p.primaryFunction}
                          </div>
                        </div>
                        <ExternalLink className="w-4 h-4 text-light-secondary shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ALL WEBSITE PAGES */}
            {section === 'pages' && (
              <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-sm font-bold text-light-primary">
                    Website Pages Visibility ({publishedCount} Published)
                  </h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pageSearch}
                      onChange={(e) => setPageSearch(e.target.value)}
                      placeholder="Search pages..."
                      className="w-full rounded-[4px] text-xs bg-white !pl-8 py-2"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                      <tr>
                        <th className="py-3 px-6 font-semibold">Page</th>
                        <th className="py-3 px-6 font-semibold">Primary Function</th>
                        <th className="py-3 px-6 font-semibold">Status</th>
                        <th className="py-3 px-6 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant/40">
                      {filteredPages.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3.5 px-6 font-bold text-light-primary">{p.title}</td>
                          <td className="py-3.5 px-6 text-light-on-surface-variant">
                            {p.primaryFunction}
                          </td>
                          <td className="py-3.5 px-6">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-[4px] font-semibold ${
                                p.published
                                  ? 'bg-success/10 text-success'
                                  : 'bg-warning/10 text-warning'
                              }`}
                            >
                              {p.published ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-right space-x-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => togglePagePublished(p.id)}
                              className="text-xs font-semibold text-light-on-surface-variant hover:text-light-primary"
                            >
                              Set {p.published ? 'Draft' : 'Published'}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(p.id)}
                              className="text-xs font-bold text-light-secondary hover:text-light-primary"
                            >
                              Preview →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SERVICES */}
            {section === 'services' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {[
                    'Website & App Starter',
                    'Growth & Tech Support',
                    'Custom Software, CRM & ERP',
                  ].map((tierName) => (
                    <div
                      key={tierName}
                      className="bg-white border border-light-outline-variant/70 rounded-[8px] p-5"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                        Engagement Tier
                      </span>
                      <div className="text-base font-bold text-light-primary mt-1">{tierName}</div>
                      <button
                        type="button"
                        onClick={() => navigate('services')}
                        className="mt-3 text-xs font-bold text-light-secondary hover:text-light-primary"
                      >
                        View on Services Page →
                      </button>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-sm font-bold text-light-primary">
                      Active Services Catalog ({filteredServices.length} of {ALL_SERVICES.length})
                    </h2>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={serviceSearch}
                        onChange={(e) => setServiceSearch(e.target.value)}
                        placeholder="Filter services..."
                        className="w-full rounded-[4px] text-xs bg-white !pl-8 py-2"
                      />
                    </div>
                  </div>
                  <div className="divide-y divide-light-outline-variant/40">
                    {filteredServices.map((svc) => (
                      <div
                        key={svc.id}
                        className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-light-primary">{svc.title}</span>
                          <span className="ml-2 text-light-on-surface-variant capitalize">
                            • {svc.group}
                          </span>
                          <div className="text-[11px] text-light-on-surface-variant mt-0.5 line-clamp-1">
                            {svc.shortDesc}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 bg-success/10 text-success font-semibold rounded-[4px] self-start sm:self-auto shrink-0">
                          Active
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PRODUCTS */}
            {section === 'products' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-light-on-surface-variant">
                    HRM &amp; Payroll Suite plus {SOFTWARE_PRODUCTS.length} industry management
                    software products.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('products')}
                    className="px-4 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                  >
                    Open Products Page
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div className="bg-light-primary text-white rounded-[8px] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-dark-secondary">
                        Product 01
                      </span>
                      <h3 className="text-base font-bold mt-1 mb-1">HRM &amp; Payroll Software</h3>
                      <p className="text-xs text-light-on-primary-container/80">
                        10 workforce &amp; biometric features active.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('products', 'hrm')}
                      className="text-xs font-bold text-dark-secondary hover:text-white self-start"
                    >
                      Inspect Product →
                    </button>
                  </div>
                  {SOFTWARE_PRODUCTS.map((prod) => (
                    <div
                      key={prod.id}
                      className="bg-white border border-light-outline-variant/70 rounded-[8px] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                          {prod.category}
                        </span>
                        <h3 className="text-base font-bold text-light-primary mt-1 mb-1">
                          {prod.title}
                        </h3>
                        <p className="text-xs text-light-on-surface-variant line-clamp-2">
                          {prod.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('products', prod.id)}
                        className="text-xs font-bold text-light-secondary hover:text-light-primary self-start"
                      >
                        Inspect Product →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ENQUIRIES */}
            {section === 'enquiries' && (
              <div className="space-y-4">
                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(['all', 'WhatsApp', 'Video Call', 'Email'] as const).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setChannelFilter(ch)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-[4px] border transition-colors ${
                          channelFilter === ch
                            ? 'bg-light-primary text-white border-light-primary'
                            : 'bg-white text-light-on-surface border-light-outline-variant hover:border-light-primary/40'
                        }`}
                      >
                        {ch === 'all' ? 'All Channels' : ch}
                      </button>
                    ))}
                    <select
                      aria-label="Filter enquiries by status"
                      value={enquiryStatusFilter}
                      onChange={(e) =>
                        setEnquiryStatusFilter(e.target.value as 'all' | EnquiryItem['status'])
                      }
                      className="rounded-[4px] text-xs bg-white py-1.5 px-2.5"
                    >
                      <option value="all">All Statuses</option>
                      {ENQUIRY_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={enquirySearch}
                        onChange={(e) => setEnquirySearch(e.target.value)}
                        placeholder="Search enquiries..."
                        className="rounded-[4px] text-xs bg-white !pl-8 py-1.5 w-48"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={exportEnquiriesCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-xs font-bold text-light-primary hover:bg-light-surface-container-low"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export CSV
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                        <tr>
                          <th className="py-3 px-6 font-semibold">Contact</th>
                          <th className="py-3 px-6 font-semibold">Interest</th>
                          <th className="py-3 px-6 font-semibold">Channel</th>
                          <th className="py-3 px-6 font-semibold">Status</th>
                          <th className="py-3 px-6 font-semibold">Date</th>
                          <th className="py-3 px-6 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant/40">
                        {filteredEnquiries.map((enq) => (
                          <tr key={enq.id}>
                            <td className="py-3.5 px-6">
                              <div className="font-bold text-light-primary">{enq.contact}</div>
                              {enq.email && (
                                <div className="text-[11px] text-light-on-surface-variant">
                                  {enq.email}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-6 text-light-on-surface">{enq.interest}</td>
                            <td className="py-3.5 px-6 font-semibold">{enq.channel}</td>
                            <td className="py-3.5 px-6">
                              <select
                                aria-label={`Update status for ${enq.contact}`}
                                value={enq.status}
                                onChange={(e) =>
                                  updateEnquiryStatus(
                                    enq.id,
                                    e.target.value as EnquiryItem['status']
                                  )
                                }
                                className={`text-[11px] font-semibold rounded-[4px] border px-2 py-1 ${enquiryStatusBadgeClass(enq.status)}`}
                              >
                                {ENQUIRY_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-6 font-mono text-light-on-surface-variant tabular-nums">
                              {enq.createdAt}
                            </td>
                            <td className="py-3.5 px-6 text-right whitespace-nowrap">
                              {confirmDeleteId === `enq:${enq.id}` ? (
                                <span className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteEnquiry(enq.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-2 py-1 bg-light-error text-white text-[11px] font-bold rounded-[4px]"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-[11px] font-semibold text-light-on-surface-variant"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(`enq:${enq.id}`)}
                                  aria-label={`Delete enquiry from ${enq.contact}`}
                                  className="p-1.5 text-light-on-surface-variant hover:text-light-error"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        {filteredEnquiries.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-8 text-center text-light-on-surface-variant"
                            >
                              No matching enquiries found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TICKETS */}
            {section === 'tickets' && (
              <div className="space-y-4">
                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(['all', 'Open', 'Resolved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTicketStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-[4px] border transition-colors ${
                          ticketStatusFilter === st
                            ? 'bg-light-primary text-white border-light-primary'
                            : 'bg-white text-light-on-surface border-light-outline-variant hover:border-light-primary/40'
                        }`}
                      >
                        {st === 'all' ? 'All Tickets' : st}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={ticketSearch}
                        onChange={(e) => setTicketSearch(e.target.value)}
                        placeholder="Search tickets..."
                        className="rounded-[4px] text-xs bg-white !pl-8 py-1.5 w-48"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => openQuickAdd('ticket')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-light-primary text-white text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Ticket
                    </button>
                    <button
                      type="button"
                      onClick={exportTicketsCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-xs font-bold text-light-primary hover:bg-light-surface-container-low"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export CSV
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                        <tr>
                          <th className="py-3 px-6 font-semibold">Ref ID</th>
                          <th className="py-3 px-6 font-semibold">System / Issue</th>
                          <th className="py-3 px-6 font-semibold">Channel</th>
                          <th className="py-3 px-6 font-semibold">Status</th>
                          <th className="py-3 px-6 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant/40">
                        {filteredTickets.map((t) => (
                          <tr key={t.id}>
                            <td className="py-3.5 px-6 font-mono font-bold text-light-primary">
                              {t.id}
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="font-semibold text-light-primary">{t.system}</div>
                              {t.requester && (
                                <div className="text-[11px] text-light-on-surface-variant">
                                  {t.requester}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-6">{t.channel}</td>
                            <td className="py-3.5 px-6">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-[4px] font-semibold ${
                                  t.status === 'Open'
                                    ? 'bg-warning/10 text-warning'
                                    : 'bg-success/10 text-success'
                                }`}
                              >
                                {t.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                {t.status === 'Open' ? (
                                  <button
                                    type="button"
                                    onClick={() => resolveTicket(t.id)}
                                    className="px-3 py-1.5 bg-light-primary text-white text-[11px] font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                                  >
                                    Mark Resolved
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => reopenTicket(t.id)}
                                    className="px-3 py-1.5 border border-light-outline-variant text-light-primary text-[11px] font-bold rounded-[4px] hover:bg-light-surface-container-low"
                                  >
                                    Reopen
                                  </button>
                                )}
                                {confirmDeleteId === `tkt:${t.id}` ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        deleteTicket(t.id);
                                        setConfirmDeleteId(null);
                                      }}
                                      className="px-2 py-1 bg-light-error text-white text-[11px] font-bold rounded-[4px]"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="text-[11px] font-semibold text-light-on-surface-variant"
                                    >
                                      Cancel
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(`tkt:${t.id}`)}
                                    aria-label={`Delete ticket ${t.id}`}
                                    className="p-1.5 text-light-on-surface-variant hover:text-light-error"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredTickets.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-8 text-center text-light-on-surface-variant"
                            >
                              No matching support tickets found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* PORTFOLIO & BLOG CRUD */}
            {section === 'content' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="px-6 py-4 border-b border-light-outline-variant/50 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-light-primary">
                      Portfolio Slots ({portfolio.length})
                    </h2>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openQuickAdd('portfolio')}
                        className="text-xs font-bold text-light-primary hover:text-light-secondary"
                      >
                        + Add Project
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('portfolio')}
                        className="text-xs font-bold text-light-secondary hover:text-light-primary"
                      >
                        Open →
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-light-outline-variant/40">
                    {portfolio.map((item) => (
                      <div
                        key={item.id}
                        className="px-6 py-3.5 text-xs flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-light-primary">{item.title}</div>
                          <div className="text-light-on-surface-variant mt-0.5">
                            {item.kicker} • {item.tag}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingPortfolio({ ...item })}
                            aria-label={`Edit ${item.title}`}
                            className="p-1.5 text-light-on-surface-variant hover:text-light-primary"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === `pf:${item.id}` ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  deletePortfolioItem(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 bg-light-error text-white text-[10px] font-bold rounded-[4px]"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[10px] font-semibold text-light-on-surface-variant"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(`pf:${item.id}`)}
                              aria-label={`Delete ${item.title}`}
                              className="p-1.5 text-light-on-surface-variant hover:text-light-error"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="px-6 py-4 border-b border-light-outline-variant/50 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-light-primary">
                      Blog Articles ({articles.length})
                    </h2>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={openNewRichArticle}
                        className="text-xs font-bold text-light-primary hover:text-light-secondary"
                      >
                        + Write Blog Post
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('blog')}
                        className="text-xs font-bold text-light-secondary hover:text-light-primary"
                      >
                        Open →
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-light-outline-variant/40">
                    {articles.map((art) => {
                      const isDraft = art.status === 'Draft';
                      return (
                        <div
                          key={art.id}
                          className="px-6 py-3.5 text-xs flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <img
                              src={art.image}
                              alt={art.imageAlt || art.title}
                              className="w-12 h-10 object-cover rounded-[4px] border border-light-outline-variant/50 shrink-0 bg-light-surface-container-low"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-light-primary flex flex-wrap items-center gap-1.5">
                                <span className="truncate">{art.title}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold border ${
                                    isDraft
                                      ? 'bg-warning/10 text-warning border-warning/30'
                                      : 'bg-success/10 text-success border-success/30'
                                  }`}
                                >
                                  {isDraft ? 'Draft' : 'Published'}
                                </span>
                                {art.featured && (
                                  <span className="px-1.5 py-0.5 rounded-[4px] bg-light-secondary-container text-light-on-secondary-container text-[10px] font-bold">
                                    Featured
                                  </span>
                                )}
                              </div>
                              <div className="text-light-on-surface-variant mt-0.5">
                                {art.categoryLabel} • {art.date}
                                {art.slug && (
                                  <span className="ml-1.5 text-[10px] opacity-75">/{art.slug}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                updateBlogArticle(art.id, {
                                  status: isDraft ? 'Published' : 'Draft',
                                })
                              }
                              title={isDraft ? 'Publish article' : 'Move to draft'}
                              aria-label={
                                isDraft
                                  ? `Publish ${art.title}`
                                  : `Set ${art.title} to Draft`
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-[4px] text-[10px] font-bold border transition-colors ${
                                isDraft
                                  ? 'border-success/40 text-success hover:bg-success/10'
                                  : 'border-light-outline-variant text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low'
                              }`}
                            >
                              {isDraft ? (
                                <>
                                  <Eye className="w-3 h-3" />
                                  <span>Publish</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  <span>Draft</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsCreatingArticle(false);
                                setArticleSeoMessage('');
                                setEditingArticle({
                                  ...art,
                                  status: art.status || 'Published',
                                  contentHtml:
                                    art.contentHtml || (art.excerpt ? `<p>${art.excerpt}</p>` : ''),
                                  slug: art.slug || slugify(art.title),
                                });
                              }}
                              aria-label={`Edit ${art.title}`}
                              className="p-1.5 text-light-on-surface-variant hover:text-light-primary"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteId === `art:${art.id}` ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteBlogArticle(art.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 bg-light-error text-white text-[10px] font-bold rounded-[4px]"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-[10px] font-semibold text-light-on-surface-variant"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(`art:${art.id}`)}
                                aria-label={`Delete ${art.title}`}
                                className="p-1.5 text-light-on-surface-variant hover:text-light-error"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* PAYMENTS & SUBSCRIBERS */}
            {section === 'payments' && (
              <div className="space-y-6">
                <PaymentGatewayPanel />

                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-light-primary">
                        Online Payments Ledger ({payments.length})
                      </h2>
                      <p className="text-[11px] text-light-on-surface-variant">
                        Transactions recorded from checkout or added manually in Admin.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openQuickAdd('payment')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-light-primary text-white text-xs font-bold hover:bg-light-primary-container"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Payment Entry
                      </button>
                      <button
                        type="button"
                        onClick={exportPaymentsCsv}
                        disabled={payments.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-xs font-bold text-light-primary hover:bg-light-surface-container-low disabled:opacity-40"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                        <tr>
                          <th className="py-3 px-6 font-semibold">Txn ID</th>
                          <th className="py-3 px-6 font-semibold">Customer</th>
                          <th className="py-3 px-6 font-semibold">Item / Tier</th>
                          <th className="py-3 px-6 font-semibold">Method / Gateway</th>
                          <th className="py-3 px-6 font-semibold">Amount</th>
                          <th className="py-3 px-6 font-semibold">Status</th>
                          <th className="py-3 px-6 font-semibold">Date</th>
                          <th className="py-3 px-6 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant/40">
                        {payments.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3.5 px-6 font-mono font-bold text-light-primary">
                              <div>{p.id}</div>
                              {p.reference && (
                                <div className="text-[10px] font-normal text-light-on-surface-variant">
                                  Ref: {p.reference}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="font-semibold text-light-primary">{p.billingName}</div>
                              <div className="text-[11px] text-light-on-surface-variant">
                                {p.billingEmail}
                              </div>
                            </td>
                            <td className="py-3.5 px-6">
                              <div>{p.item}</div>
                              <div className="text-[11px] text-light-on-surface-variant capitalize">
                                {p.purpose} • {p.tier}
                              </div>
                            </td>
                            <td className="py-3.5 px-6">
                              <div className="uppercase font-semibold">{p.method}</div>
                              <div className="text-[10px] text-light-on-surface-variant uppercase">
                                {p.gateway || paymentGateway.provider}
                              </div>
                            </td>
                            <td className="py-3.5 px-6 font-bold text-success tabular-nums">
                              {p.amount}
                            </td>
                            <td className="py-3.5 px-6">
                              <select
                                aria-label={`Status for ${p.id}`}
                                value={p.status || 'Paid'}
                                onChange={(e) =>
                                  updatePaymentStatus(p.id, e.target.value as PaymentStatus)
                                }
                                className="rounded-[4px] text-[11px] font-semibold bg-white py-1 px-2 border border-light-outline-variant"
                              >
                                <option value="Paid">Paid</option>
                                <option value="Pending">Pending</option>
                                <option value="Failed">Failed</option>
                                <option value="Refunded">Refunded</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-6 font-mono text-light-on-surface-variant tabular-nums">
                              {p.createdAt}
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              {confirmDeleteId === `pay:${p.id}` ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deletePaymentRecord(p.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-2 py-1 bg-light-error text-white text-[10px] font-bold rounded-[4px]"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-[10px] font-semibold text-light-on-surface-variant"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(`pay:${p.id}`)}
                                  aria-label={`Delete payment ${p.id}`}
                                  className="p-1.5 text-light-on-surface-variant hover:text-light-error"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        {payments.length === 0 && (
                          <tr>
                            <td
                              colSpan={8}
                              className="py-8 text-center text-light-on-surface-variant"
                            >
                              No online payments logged yet. Click &ldquo;Add Payment Entry&rdquo; or
                              submit a checkout on the Payments page.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden">
                  <div className="px-6 py-4 border-b border-light-outline-variant/50 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-light-primary">
                        Newsletter Subscribers ({subscribers.length})
                      </h2>
                      <p className="text-[11px] text-light-on-surface-variant">
                        Manage mailing list contacts collected from Blog &amp; Admin.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={exportSubscribersCsv}
                      disabled={subscribers.length === 0}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-light-outline-variant text-xs font-bold text-light-primary hover:bg-light-surface-container-low disabled:opacity-40"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export CSV
                    </button>
                  </div>
                  <div className="p-6 space-y-4">
                    <form
                      onSubmit={handleAddSubscriber}
                      className="flex flex-col sm:flex-row gap-2 max-w-md"
                    >
                      <input
                        type="email"
                        value={newSubscriberEmail}
                        onChange={(e) => setNewSubscriberEmail(e.target.value)}
                        placeholder="Add subscriber email..."
                        className="flex-1 rounded-[4px] text-xs bg-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container"
                      >
                        Add
                      </button>
                    </form>
                    {subscriberFeedback && (
                      <div className="text-xs font-semibold text-light-secondary">
                        {subscriberFeedback}
                      </div>
                    )}
                    {subscribers.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {subscribers.map((email) => (
                          <span
                            key={email}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-light-surface-container-low border border-light-outline-variant/60 text-xs font-medium text-light-primary"
                          >
                            {email}
                            <button
                              type="button"
                              onClick={() => removeSubscriber(email)}
                              aria-label={`Remove ${email}`}
                              className="text-light-on-surface-variant hover:text-light-error"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-light-on-surface-variant">
                        No subscribers added yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* CAREERS & HIRING */}
            {section === 'careers' && <CareersAdminPanel />}

            {/* SEO MANAGER */}
            {section === 'seo' && (
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                <form
                  onSubmit={handleSaveSeo}
                  className="xl:col-span-3 bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-5"
                >
                  <div>
                    <h2 className="text-lg font-bold text-light-primary">
                      Multi-Country International SEO Settings
                    </h2>
                    <p className="text-xs text-light-on-surface-variant mt-0.5">
                      Changes immediately update document title, meta tags, OpenGraph, and Twitter
                      metadata across all public routes.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="seo-title"
                        className="text-xs font-semibold text-light-primary"
                      >
                        Default Site Title
                      </label>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          titleLength > 60 ? 'text-warning font-bold' : 'text-success'
                        }`}
                      >
                        {titleLength} / 60 chars
                      </span>
                    </div>
                    <input
                      id="seo-title"
                      type="text"
                      value={formSeo.siteTitle}
                      onChange={(e) => setFormSeo({ ...formSeo, siteTitle: e.target.value })}
                      className="w-full rounded-[4px] text-sm bg-white"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="seo-desc"
                        className="text-xs font-semibold text-light-primary"
                      >
                        Meta Description
                      </label>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          descLength > 160 || descLength < 110
                            ? 'text-warning font-bold'
                            : 'text-success'
                        }`}
                      >
                        {descLength} / 160 chars
                      </span>
                    </div>
                    <textarea
                      id="seo-desc"
                      rows={3}
                      value={formSeo.siteDescription}
                      onChange={(e) =>
                        setFormSeo({ ...formSeo, siteDescription: e.target.value })
                      }
                      className="w-full rounded-[4px] text-sm bg-white resize-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="seo-keywords"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Target Keywords (comma-separated)
                    </label>
                    <textarea
                      id="seo-keywords"
                      rows={3}
                      value={formSeo.keywords}
                      onChange={(e) => setFormSeo({ ...formSeo, keywords: e.target.value })}
                      className="w-full rounded-[4px] text-xs bg-white resize-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="seo-twitter"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Twitter / X Handle
                    </label>
                    <input
                      id="seo-twitter"
                      type="text"
                      value={formSeo.twitterHandle}
                      onChange={(e) => setFormSeo({ ...formSeo, twitterHandle: e.target.value })}
                      placeholder="@globalinfosoft"
                      className="w-full rounded-[4px] text-sm bg-white max-w-xs"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-light-primary">
                      Target Countries &amp; Markets ({formSeo.targetCountries.length} selected)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {allCountryOptions.map((country) => {
                        const checked = formSeo.targetCountries.includes(country);
                        return (
                          <label
                            key={country}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-[6px] border text-xs font-medium cursor-pointer transition-colors ${
                              checked
                                ? 'bg-light-secondary-container/40 border-light-secondary text-light-primary'
                                : 'bg-white border-light-outline-variant/70 text-light-on-surface-variant'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCountry(country)}
                              className="rounded"
                            />
                            <span>{country}</span>
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex gap-2 max-w-sm">
                      <input
                        type="text"
                        value={newCountryInput}
                        onChange={(e) => setNewCountryInput(e.target.value)}
                        placeholder="Add another country or city..."
                        className="flex-1 rounded-[4px] text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomCountry}
                        className="px-3 py-2 rounded-[4px] border border-light-outline-variant text-xs font-bold text-light-primary hover:bg-light-surface-container-low"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                    >
                      Save SEO Settings
                    </button>
                    {seoSaved && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                        <CheckCircle2 className="w-4 h-4" />
                        SEO metadata updated live
                      </span>
                    )}
                  </div>
                </form>

                {/* Live Search Snippet Preview + Regional Checklist */}
                <div className="xl:col-span-2 space-y-6">
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-light-secondary">
                      Live Search Result Preview
                    </div>
                    <div className="rounded-[8px] border border-light-outline-variant/60 bg-light-surface p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-[11px] text-light-on-surface-variant">
                        <img
                          src={IMAGES.logo}
                          alt=""
                          className="w-4 h-4 object-contain"
                          draggable={false}
                        />
                        <span>www.globalinfosofts.com</span>
                      </div>
                      <div className="text-base font-semibold text-[#1a0dab] leading-snug line-clamp-2">
                        {formSeo.siteTitle || 'Global Infosoft'}
                      </div>
                      <p className="text-xs text-[#4d5156] leading-relaxed line-clamp-3">
                        {formSeo.siteDescription}
                      </p>
                    </div>
                    <div className="space-y-2 pt-1 text-xs">
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span>sitemap.xml</span>
                        <span className="font-semibold text-success">Ready</span>
                      </div>
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span>robots.txt (blocks /admin)</span>
                        <span className="font-semibold text-success">Active</span>
                      </div>
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span>hreflang tags (IN, US, CA, UK, UAE)</span>
                        <span className="font-semibold text-success">Active</span>
                      </div>
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span>Schema.org JSON-LD Organization</span>
                        <span className="font-semibold text-success">Active</span>
                      </div>
                      <div className="flex items-center justify-between text-light-on-surface-variant">
                        <span>Admin Route Indexing</span>
                        <span className="font-semibold text-light-primary">noindex</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SETTINGS, SECURITY & RESET */}
            {section === 'settings' && (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <form
                  onSubmit={handleSaveSettings}
                  className="xl:col-span-2 bg-white border border-light-outline-variant/70 rounded-[8px] p-6 sm:p-8 space-y-4"
                >
                  <div>
                    <h2 className="text-lg font-bold text-light-primary mb-1">
                      Global Contact &amp; Company Settings
                    </h2>
                    <p className="text-xs text-light-on-surface-variant">
                      Updates immediately reflect across Home, About, Contact, Support, and Footer.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Primary Email
                      </label>
                      <input
                        type="text"
                        value={formSettings.email}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, email: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Support Email
                      </label>
                      <input
                        type="text"
                        value={formSettings.supportEmail}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, supportEmail: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={formSettings.phone}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, phone: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Support Phone
                      </label>
                      <input
                        type="text"
                        value={formSettings.supportPhone}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, supportPhone: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        WhatsApp Number
                      </label>
                      <input
                        type="text"
                        value={formSettings.whatsapp}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, whatsapp: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Support Hours
                      </label>
                      <input
                        type="text"
                        value={formSettings.supportHours}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, supportHours: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Video Call Booking Link
                    </label>
                    <input
                      type="text"
                      value={formSettings.videoCallLink}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, videoCallLink: e.target.value })
                      }
                      className="w-full rounded-[4px] text-sm bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Year Founded
                      </label>
                      <input
                        type="text"
                        value={formSettings.founded}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, founded: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Leadership / Founder
                      </label>
                      <input
                        type="text"
                        value={formSettings.leadership}
                        onChange={(e) =>
                          setFormSettings({ ...formSettings, leadership: e.target.value })
                        }
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Office Address
                    </label>
                    <textarea
                      rows={2}
                      value={formSettings.address}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, address: e.target.value })
                      }
                      className="w-full rounded-[4px] text-sm bg-white resize-none"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                    >
                      Save Settings
                    </button>
                    {settingsSaved && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                        <CheckCircle2 className="w-4 h-4" />
                        Settings updated live
                      </span>
                    )}
                  </div>
                </form>

                <div className="space-y-6">
                  {/* Admin Security Card */}
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-light-secondary" />
                      <h3 className="text-sm font-bold text-light-primary">Admin Security</h3>
                    </div>
                    <p className="text-xs text-light-on-surface-variant">
                      Signed in as <strong className="text-light-primary">{adminEmail}</strong>.
                    </p>
                    <form onSubmit={handleChangePassword} className="space-y-3">
                      <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)}
                        placeholder="Current password"
                        className="w-full rounded-[4px] text-xs bg-white"
                      />
                      <input
                        type="password"
                        autoComplete="new-password"
                        required
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="New password (min 8 chars)"
                        className="w-full rounded-[4px] text-xs bg-white"
                      />
                      <input
                        type="password"
                        autoComplete="new-password"
                        required
                        value={confirmNewPw}
                        onChange={(e) => setConfirmNewPw(e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full rounded-[4px] text-xs bg-white"
                      />
                      {pwError && (
                        <div className="text-[11px] font-semibold text-light-error">{pwError}</div>
                      )}
                      {pwSuccess && (
                        <div className="text-[11px] font-semibold text-success">{pwSuccess}</div>
                      )}
                      <button
                        type="submit"
                        disabled={pwBusy}
                        className="w-full py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60"
                      >
                        {pwBusy ? 'Updating...' : 'Update Password'}
                      </button>
                    </form>
                    <button
                      type="button"
                      onClick={logoutAdmin}
                      className="w-full py-2 border border-light-outline-variant text-xs font-bold text-light-primary rounded-[4px] hover:bg-light-surface-container-low inline-flex items-center justify-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out Now
                    </button>
                  </div>

                  {/* Reset Demo Data Card */}
                  <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-3">
                    <div className="flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-warning" />
                      <h3 className="text-sm font-bold text-light-primary">Reset Sample Data</h3>
                    </div>
                    <p className="text-xs text-light-on-surface-variant">
                      Restores default enquiries, tickets, portfolio items, blog posts, SEO, and
                      contact fields without removing your admin login.
                    </p>
                    {resetDone && (
                      <div className="text-xs font-semibold text-success">
                        Sample data restored.
                      </div>
                    )}
                    {resetConfirmOpen ? (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleResetDemoData}
                          className="px-3 py-1.5 bg-light-error text-white text-xs font-bold rounded-[4px]"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetConfirmOpen(false)}
                          className="px-3 py-1.5 text-xs font-semibold text-light-on-surface-variant"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setResetConfirmOpen(true)}
                        className="w-full py-2 border border-warning/40 text-warning text-xs font-bold rounded-[4px] hover:bg-warning/5"
                      >
                        Reset Demo Data
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Quick Add Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <div className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant/60 flex items-center justify-between">
              <h2 className="text-lg font-bold text-light-primary">Add New Entry</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-light-on-surface-variant hover:text-light-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickAdd} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Entry Type
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'portfolio', label: 'Portfolio' },
                      { id: 'article', label: 'Blog' },
                      { id: 'ticket', label: 'Ticket' },
                      { id: 'payment', label: 'Payment' },
                      { id: 'subscriber', label: 'Subscriber' },
                    ] as const
                  ).map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => {
                        setAddKind(k.id);
                        setAddError('');
                      }}
                      className={`px-2 py-2 text-[11px] font-bold rounded-[4px] border transition-colors ${
                        addKind === k.id
                          ? 'bg-light-primary text-white border-light-primary'
                          : 'bg-white text-light-on-surface-variant border-light-outline-variant'
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>

              {addError && (
                <div className="rounded-[4px] bg-light-error-container/50 border border-light-error/30 px-3 py-2 text-xs font-semibold text-light-error">
                  {addError}
                </div>
              )}

              {addKind === 'subscriber' ? (
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Subscriber Email
                  </label>
                  <input
                    required
                    type="email"
                    value={addSubEmail}
                    onChange={(e) => setAddSubEmail(e.target.value)}
                    placeholder="client@company.com"
                    className="w-full rounded-[4px] text-sm bg-white"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    {addKind === 'ticket'
                      ? 'System / Issue Title'
                      : addKind === 'payment'
                        ? 'Product / Plan / Invoice'
                        : 'Title'}
                  </label>
                  <input
                    required
                    type="text"
                    value={addTitle}
                    onChange={(e) => setAddTitle(e.target.value)}
                    placeholder={
                      addKind === 'payment'
                        ? 'e.g. HRM & Payroll Management Software'
                        : 'Enter title...'
                    }
                    className="w-full rounded-[4px] text-sm bg-white"
                  />
                </div>
              )}

              {addKind === 'payment' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Customer / Company
                      </label>
                      <input
                        required
                        type="text"
                        value={addPayCustomer}
                        onChange={(e) => setAddPayCustomer(e.target.value)}
                        placeholder="Full name or company"
                        className="w-full rounded-[4px] text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Billing Email
                      </label>
                      <input
                        required
                        type="email"
                        value={addPayEmail}
                        onChange={(e) => setAddPayEmail(e.target.value)}
                        placeholder="billing@company.com"
                        className="w-full rounded-[4px] text-xs bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Purpose
                      </label>
                      <select
                        value={addPayPurpose}
                        onChange={(e) =>
                          setAddPayPurpose(e.target.value as 'product' | 'support' | 'invoice')
                        }
                        className="w-full rounded-[4px] text-xs bg-white"
                      >
                        <option value="product">Software License</option>
                        <option value="support">Support Subscription</option>
                        <option value="invoice">Project Invoice</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Plan / Tier
                      </label>
                      <input
                        type="text"
                        value={addPayTier}
                        onChange={(e) => setAddPayTier(e.target.value)}
                        placeholder="Business Suite Plan"
                        className="w-full rounded-[4px] text-xs bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Amount ({paymentGateway.currency})
                      </label>
                      <input
                        required
                        type="text"
                        value={addPayAmount}
                        onChange={(e) => setAddPayAmount(e.target.value)}
                        placeholder="15000"
                        className="w-full rounded-[4px] text-xs font-mono bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Method
                      </label>
                      <select
                        value={addPayMethod}
                        onChange={(e) =>
                          setAddPayMethod(
                            e.target.value as 'card' | 'upi' | 'netbanking' | 'transfer'
                          )
                        }
                        className="w-full rounded-[4px] text-xs bg-white"
                      >
                        <option value="upi">UPI / QR</option>
                        <option value="card">Card</option>
                        <option value="netbanking">Net Banking</option>
                        <option value="transfer">Bank Transfer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-light-primary mb-1.5">
                        Status
                      </label>
                      <select
                        value={addPayStatus}
                        onChange={(e) => setAddPayStatus(e.target.value as PaymentStatus)}
                        className="w-full rounded-[4px] text-xs bg-white"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Failed">Failed</option>
                        <option value="Refunded">Refunded</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Gateway / UTR Reference (Optional)
                    </label>
                    <input
                      type="text"
                      value={addPayRef}
                      onChange={(e) => setAddPayRef(e.target.value)}
                      placeholder="e.g. pay_Q1abc123 or UTR number"
                      className="w-full rounded-[4px] text-xs font-mono bg-white"
                    />
                  </div>
                </div>
              )}

              {addKind === 'portfolio' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Category
                    </label>
                    <select
                      value={addCategory}
                      onChange={(e) => setAddCategory(e.target.value as 'web' | 'custom' | 'apps')}
                      className="w-full rounded-[4px] text-xs bg-white"
                    >
                      <option value="web">Web / Ecommerce</option>
                      <option value="custom">Custom / ERP</option>
                      <option value="apps">Apps / Suite</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Tag
                    </label>
                    <input
                      type="text"
                      value={addTag}
                      onChange={(e) => setAddTag(e.target.value)}
                      placeholder="e.g. ERP"
                      className="w-full rounded-[4px] text-xs bg-white"
                    />
                  </div>
                </div>
              )}

              {addKind === 'article' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Topic
                    </label>
                    <select
                      value={addTopic}
                      onChange={(e) =>
                        setAddTopic(e.target.value as 'hrm' | 'software' | 'digital' | 'support')
                      }
                      className="w-full rounded-[4px] text-xs bg-white"
                    >
                      <option value="hrm">HRM &amp; Payroll</option>
                      <option value="software">CRM &amp; Software</option>
                      <option value="digital">Digital &amp; SEO</option>
                      <option value="support">IT Support</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      Badge Label
                    </label>
                    <input
                      type="text"
                      value={addTag}
                      onChange={(e) => setAddTag(e.target.value)}
                      placeholder="e.g. Guide"
                      className="w-full rounded-[4px] text-xs bg-white"
                    />
                  </div>
                </div>
              )}

              {addKind === 'ticket' && (
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Channel
                  </label>
                  <select
                    value={addChannel}
                    onChange={(e) => setAddChannel(e.target.value as ContactChannel)}
                    className="w-full rounded-[4px] text-sm bg-white"
                  >
                    <option>WhatsApp</option>
                    <option>Video Call</option>
                    <option>Email</option>
                  </select>
                </div>
              )}

              {addKind !== 'payment' && addKind !== 'subscriber' && (
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Summary / Notes
                  </label>
                  <textarea
                    rows={3}
                    value={addDesc}
                    onChange={(e) => setAddDesc(e.target.value)}
                    placeholder="Optional description..."
                    className="w-full rounded-[4px] text-sm bg-white resize-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-light-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                >
                  {addKind === 'payment'
                    ? 'Save Payment Entry'
                    : addKind === 'subscriber'
                      ? 'Add Subscriber'
                      : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Portfolio Modal */}
      {editingPortfolio && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingPortfolio(null);
          }}
        >
          <div className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant/60 flex items-center justify-between">
              <h2 className="text-lg font-bold text-light-primary">Edit Portfolio Project</h2>
              <button
                type="button"
                onClick={() => setEditingPortfolio(null)}
                className="text-light-on-surface-variant hover:text-light-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePortfolioEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Title
                </label>
                <input
                  required
                  type="text"
                  value={editingPortfolio.title}
                  onChange={(e) =>
                    setEditingPortfolio({ ...editingPortfolio, title: e.target.value })
                  }
                  className="w-full rounded-[4px] text-sm bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Category
                  </label>
                  <select
                    value={editingPortfolio.category}
                    onChange={(e) =>
                      setEditingPortfolio({
                        ...editingPortfolio,
                        category: e.target.value as 'web' | 'custom' | 'apps',
                      })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  >
                    <option value="web">Web / Ecommerce</option>
                    <option value="custom">Custom / ERP</option>
                    <option value="apps">Apps / Suite</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Tag
                  </label>
                  <input
                    type="text"
                    value={editingPortfolio.tag}
                    onChange={(e) =>
                      setEditingPortfolio({ ...editingPortfolio, tag: e.target.value })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Kicker Label
                </label>
                <input
                  type="text"
                  value={editingPortfolio.kicker}
                  onChange={(e) =>
                    setEditingPortfolio({ ...editingPortfolio, kicker: e.target.value })
                  }
                  className="w-full rounded-[4px] text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingPortfolio.description}
                  onChange={(e) =>
                    setEditingPortfolio({ ...editingPortfolio, description: e.target.value })
                  }
                  className="w-full rounded-[4px] text-xs bg-white resize-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPortfolio(null)}
                  className="px-4 py-2 text-xs font-semibold text-light-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rich Blog & SEO Editor Modal */}
      {editingArticle && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditingArticle(null);
              setIsCreatingArticle(false);
            }
          }}
        >
          <div className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant/60 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-bold text-light-primary">
                  {isCreatingArticle ? 'Write New Blog Article' : 'Edit Blog Article'}
                </h2>
                <p className="text-[11px] text-light-on-surface-variant">
                  Rich text editor with media picker, draft control, and automatic SEO metadata.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingArticle(null);
                  setIsCreatingArticle(false);
                }}
                aria-label="Close blog editor"
                className="text-light-on-surface-variant hover:text-light-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveArticleEdit} className="overflow-y-auto flex-1 p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Article Title
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. How Cloud HRM Automates Multi-Country Payroll"
                    value={editingArticle.title}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, title: e.target.value })
                    }
                    className="w-full rounded-[4px] text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Visibility Status
                  </label>
                  <select
                    value={editingArticle.status || 'Published'}
                    onChange={(e) =>
                      setEditingArticle({
                        ...editingArticle,
                        status: e.target.value as 'Published' | 'Draft',
                      })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  >
                    <option value="Published">Published (Live)</option>
                    <option value="Draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Topic
                  </label>
                  <select
                    value={editingArticle.topic}
                    onChange={(e) =>
                      setEditingArticle({
                        ...editingArticle,
                        topic: e.target.value as 'hrm' | 'software' | 'digital' | 'support',
                      })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  >
                    <option value="hrm">HRM &amp; Payroll</option>
                    <option value="software">CRM &amp; Software</option>
                    <option value="digital">Digital &amp; SEO</option>
                    <option value="support">IT Support</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    value={editingArticle.categoryLabel}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, categoryLabel: e.target.value })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Publish Date
                  </label>
                  <input
                    type="text"
                    value={editingArticle.date}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, date: e.target.value })
                    }
                    className="w-full rounded-[4px] text-xs bg-white"
                  />
                </div>
              </div>

              {/* Cover Image Picker */}
              <div className="p-3.5 rounded-[6px] border border-light-outline-variant/60 bg-light-surface-container-low/50 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                <img
                  src={editingArticle.image || IMAGES.blogTechnology}
                  alt={editingArticle.imageAlt || editingArticle.title || 'Blog cover'}
                  className="w-28 h-20 object-cover rounded-[4px] border border-light-outline-variant shrink-0 bg-white"
                />
                <div className="flex-1 min-w-0 space-y-2 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setArticleImagePickerOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-light-outline-variant rounded-[4px] text-xs font-semibold text-light-primary hover:bg-light-surface-container-low"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Choose / Upload Cover Image</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editingArticle.imageAlt || ''}
                    onChange={(e) =>
                      setEditingArticle({ ...editingArticle, imageAlt: e.target.value })
                    }
                    placeholder="SEO Image Alt Text"
                    className="w-full rounded-[4px] text-xs bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Short Summary / Excerpt
                </label>
                <textarea
                  rows={2}
                  value={editingArticle.excerpt}
                  onChange={(e) =>
                    setEditingArticle({ ...editingArticle, excerpt: e.target.value })
                  }
                  placeholder="Brief 1–2 sentence preview displayed on blog cards..."
                  className="w-full rounded-[4px] text-xs bg-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-primary mb-1.5">
                  Full Article Content
                </label>
                <RichTextEditor
                  value={editingArticle.contentHtml || ''}
                  onChange={(html) =>
                    setEditingArticle({ ...editingArticle, contentHtml: html })
                  }
                />
              </div>

              {/* Per-Blog Auto SEO Settings */}
              <div className="p-4 rounded-[6px] border border-light-outline-variant/60 bg-light-surface-container-low/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-light-primary">
                      Article SEO Settings
                    </h3>
                    <p className="text-[11px] text-light-on-surface-variant">
                      Set custom Meta Title, Description, and URL slug for search engines.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={articleSeoBusy}
                    onClick={handleAutoGenerateArticleSeo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-light-primary text-white text-[11px] font-bold rounded-[4px] hover:bg-light-primary-container disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{articleSeoBusy ? 'Generating...' : 'Auto-Generate SEO'}</span>
                  </button>
                </div>
                {articleSeoMessage && (
                  <p className="text-[11px] text-light-secondary font-medium">
                    {articleSeoMessage}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      Meta Title
                    </label>
                    <input
                      type="text"
                      value={editingArticle.metaTitle || ''}
                      onChange={(e) =>
                        setEditingArticle({ ...editingArticle, metaTitle: e.target.value })
                      }
                      placeholder="Auto-fills from title if empty"
                      className="w-full rounded-[4px] text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-light-primary mb-1">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      value={editingArticle.slug || ''}
                      onChange={(e) =>
                        setEditingArticle({ ...editingArticle, slug: slugify(e.target.value) })
                      }
                      placeholder="auto-generated-from-title"
                      className="w-full rounded-[4px] text-xs bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-light-primary mb-1">
                    Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={editingArticle.metaDescription || ''}
                    onChange={(e) =>
                      setEditingArticle({
                        ...editingArticle,
                        metaDescription: e.target.value,
                      })
                    }
                    placeholder="Concise description shown on Google search results (max 160 chars)"
                    className="w-full rounded-[4px] text-xs bg-white resize-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-light-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingArticle.featured)}
                  onChange={(e) =>
                    setEditingArticle({ ...editingArticle, featured: e.target.checked })
                  }
                />
                Feature this article at the top of Blog
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-light-outline-variant/50">
                <button
                  type="button"
                  onClick={() => {
                    setEditingArticle(null);
                    setIsCreatingArticle(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-light-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => commitArticleSave(editingArticle, 'Draft')}
                  className="px-4 py-2 border border-light-outline-variant bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-surface-container-low"
                >
                  Save as Draft
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container"
                >
                  {editingArticle.status === 'Draft' ? 'Save Changes' : 'Publish Article'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Media Picker Modal for Blog Cover Image */}
      {articleImagePickerOpen && editingArticle && (
        <div
          className="fixed inset-0 z-[60] bg-light-primary/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setArticleImagePickerOpen(false);
          }}
        >
          <div className="bg-white rounded-[8px] border border-light-outline-variant shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant/60 flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-light-primary">
                Select or Upload Cover Image
              </h2>
              <button
                type="button"
                onClick={() => setArticleImagePickerOpen(false)}
                aria-label="Close media picker"
                className="text-light-on-surface-variant hover:text-light-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <MediaManagerPanel
                compact
                onSelect={(asset) => {
                  setEditingArticle({
                    ...editingArticle,
                    image: asset.url,
                    imageAlt: asset.alt || editingArticle.title || asset.name,
                  });
                  setArticleImagePickerOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
