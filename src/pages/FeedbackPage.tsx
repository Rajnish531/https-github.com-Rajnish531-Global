import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  ImagePlus,
  Lock,
  MessageSquareHeart,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CUSTOMER_TYPES,
  DISPLAY_PREFERENCES,
  FEEDBACK_COUNTRIES,
  FEEDBACK_SERVICE_CATEGORIES,
  formatPublicDisplayName,
  isBusinessCustomerType,
  isPersonalCustomerType,
  normalizeCustomerTypeLabel,
} from '../data/feedbackOptions';
import type {
  CustomerType,
  DisplayNamePreference,
  FeedbackServiceCategory,
  PublicTestimonialItem,
} from '../types';
import { CmsApiError } from '../utils/cmsApi';
import { TestimonialCard } from '../components/TestimonialCard';

const MAX_PHOTO_MB = 3;

export const FeedbackPage: React.FC = () => {
  const { publicTestimonials, feedbackSettings, submitFeedback } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Filter state for approved reviews gallery
  const [audienceFilter, setAudienceFilter] = useState<'all' | 'individual' | 'business'>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');

  // Form state
  const [customerType, setCustomerType] = useState<CustomerType>('Individual / Personal Customer');
  const [customerName, setCustomerName] = useState('');
  const [publicDisplayName, setPublicDisplayName] = useState('');
  const [displayPreference, setDisplayPreference] = useState<DisplayNamePreference>('full_name');
  const [designation, setDesignation] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [country, setCountry] = useState('India');
  const [customCountry, setCustomCountry] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [profilePhotoDataUrl, setProfilePhotoDataUrl] = useState<string | null>(null);
  const [profilePhotoName, setProfilePhotoName] = useState<string>('');
  const [serviceCategory, setServiceCategory] = useState<FeedbackServiceCategory>('Technical Support');
  const [serviceReceived, setServiceReceived] = useState<string>(
    FEEDBACK_SERVICE_CATEGORIES[0].services[0]
  );
  const [contextPrimary, setContextPrimary] = useState('');
  const [contextSecondary, setContextSecondary] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [publicationConsent, setPublicationConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<{
    id: string;
    displayPreview: string;
    publicationConsent: boolean;
  } | null>(null);

  const activeCategoryConfig = useMemo(
    () =>
      FEEDBACK_SERVICE_CATEGORIES.find((c) => c.id === serviceCategory) ||
      FEEDBACK_SERVICE_CATEGORIES[0],
    [serviceCategory]
  );

  const isPersonal = isPersonalCustomerType(customerType);
  const isBusiness = isBusinessCustomerType(customerType);

  const availableDisplayPreferences = useMemo(
    () =>
      DISPLAY_PREFERENCES.filter(
        (pref) => pref.value !== 'anonymous' || feedbackSettings.allowAnonymous
      ),
    [feedbackSettings.allowAnonymous]
  );

  const effectiveCountry = country === 'Other' ? customCountry.trim() : country;

  const filteredReviews = useMemo(() => {
    return publicTestimonials.filter((item) => {
      if (audienceFilter === 'individual' && isBusinessCustomerType(item.customerType)) {
        return false;
      }
      if (audienceFilter === 'business' && !isBusinessCustomerType(item.customerType)) {
        return false;
      }
      if (serviceFilter !== 'all' && item.serviceCategory !== serviceFilter) {
        return false;
      }
      return true;
    });
  }, [publicTestimonials, audienceFilter, serviceFilter]);

  const previewItem: PublicTestimonialItem = useMemo(() => {
    const safePref: DisplayNamePreference =
      displayPreference === 'anonymous' && !feedbackSettings.allowAnonymous
        ? 'full_name'
        : displayPreference;
    const isAnon = safePref === 'anonymous';
    const previewName = formatPublicDisplayName(
      customerName || 'Your Name',
      safePref,
      publicDisplayName || undefined
    );
    const roleLabel =
      !isAnon && designation.trim()
        ? designation.trim()
        : normalizeCustomerTypeLabel(customerType);
    const contextParts = [contextPrimary.trim(), contextSecondary.trim()].filter(Boolean);
    return {
      id: 'preview',
      displayName: previewName,
      isAnonymous: isAnon,
      customerType,
      roleLabel,
      designation: !isAnon && designation.trim() ? designation.trim() : undefined,
      companyName: !isAnon && companyName.trim() ? companyName.trim() : undefined,
      country: effectiveCountry || 'India',
      city: city.trim() || undefined,
      profilePhotoUrl: !isAnon && profilePhotoDataUrl ? profilePhotoDataUrl : undefined,
      serviceCategory,
      serviceReceived,
      contextSummary: contextParts.length > 0 ? contextParts.join(' · ') : undefined,
      rating,
      message:
        message.trim() ||
        'Your review text will appear here once submitted and approved by our moderation team.',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
  }, [
    displayPreference,
    feedbackSettings.allowAnonymous,
    customerName,
    publicDisplayName,
    designation,
    customerType,
    companyName,
    effectiveCountry,
    city,
    profilePhotoDataUrl,
    serviceCategory,
    serviceReceived,
    contextPrimary,
    contextSecondary,
    rating,
    message,
  ]);

  const handleCategoryChange = (nextCat: FeedbackServiceCategory) => {
    setServiceCategory(nextCat);
    const cfg = FEEDBACK_SERVICE_CATEGORIES.find((c) => c.id === nextCat);
    setServiceReceived(cfg?.services[0] || 'General Assistance');
    setContextPrimary('');
    setContextSecondary('');
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPG, or WebP profile photo.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setErrorMsg(`Profile photo must be smaller than ${MAX_PHOTO_MB} MB.`);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfilePhotoDataUrl(reader.result);
        setProfilePhotoName(file.name);
      }
    };
    reader.onerror = () => setErrorMsg('Unable to read the selected image file.');
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setProfilePhotoDataUrl(null);
    setProfilePhotoName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const safeDisplayPref: DisplayNamePreference =
      displayPreference === 'anonymous' && !feedbackSettings.allowAnonymous
        ? 'full_name'
        : displayPreference;

    const clientErrors: Record<string, string> = {};
    if (customerName.trim().length < 2) {
      clientErrors.customerName = 'Please enter your name for private verification.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      clientErrors.email = 'Please enter a valid email address (always kept private).';
    }
    if (!effectiveCountry) {
      clientErrors.country = 'Please specify your country.';
    }
    if (message.trim().length < 15) {
      clientErrors.message = 'Please write at least 15 characters describing your experience.';
    }

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setErrorMsg('Please correct the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitFeedback({
        customerName: customerName.trim(),
        publicDisplayName: publicDisplayName.trim() || undefined,
        displayPreference: safeDisplayPref,
        customerType,
        designation: designation.trim() || undefined,
        companyName: companyName.trim() || undefined,
        country: effectiveCountry,
        city: city.trim() || undefined,
        email: email.trim(),
        profilePhotoDataUrl: profilePhotoDataUrl || undefined,
        serviceCategory,
        serviceReceived,
        contextDetails:
          contextPrimary.trim() || contextSecondary.trim()
            ? {
                primaryLabel: activeCategoryConfig.contextLabel,
                primaryValue: contextPrimary.trim() || undefined,
                secondaryLabel: activeCategoryConfig.secondaryContextLabel,
                secondaryValue: contextSecondary.trim() || undefined,
              }
            : undefined,
        rating,
        message: message.trim(),
        publicationConsent,
      });

      setReceipt({
        id: saved.id,
        displayPreview: saved.displayPreview,
        publicationConsent: saved.publicationConsent,
      });

      // Reset form only after confirmed server save
      setCustomerName('');
      setPublicDisplayName('');
      setDesignation('');
      setCompanyName('');
      setCity('');
      setEmail('');
      setCustomCountry('');
      setContextPrimary('');
      setContextSecondary('');
      setMessage('');
      setRating(5);
      setPublicationConsent(false);
      removePhoto();
    } catch (err) {
      if (err instanceof CmsApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to submit your feedback right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-light-surface">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-light-primary text-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-dark-secondary mb-3">
              Client Feedback &amp; Reviews
            </p>
            <h1 className="font-headline font-bold text-3xl sm:text-5xl tracking-tight leading-tight mb-4">
              Every Customer Story Matters — Individual or Business
            </h1>
            <p className="text-sm sm:text-base text-light-on-primary-container/90 leading-relaxed max-w-2xl">
              Whether we helped tune up your personal laptop, built your portfolio website, or
              delivered enterprise CRM/ERP software, we welcome honest feedback. Company details
              are always optional, emails are never published, and every review goes through
              moderation before going live.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#share-feedback"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('share-feedback')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-light-secondary text-dark-on-secondary text-xs font-bold rounded-[4px] hover:opacity-95 transition-opacity"
              >
                <MessageSquareHeart className="w-4 h-4" />
                Share Your Feedback
              </a>
              <a
                href="#approved-reviews"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById('approved-reviews')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-white/30 text-white text-xs font-semibold rounded-[4px] hover:bg-white/10 transition-colors"
              >
                Browse Approved Reviews ({publicTestimonials.length})
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Approved Testimonials Showcase */}
      <section
        id="approved-reviews"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-b border-light-outline-variant/60"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1.5">
              Moderated &amp; Consented Reviews
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-3xl text-light-primary">
              Published Customer Testimonials
            </h2>
          </div>

          {publicTestimonials.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'individual', 'business'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setAudienceFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                    audienceFilter === tab
                      ? 'bg-light-primary text-white border-light-primary'
                      : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:border-light-primary'
                  }`}
                >
                  {tab === 'all'
                    ? 'All Customers'
                    : tab === 'individual'
                      ? 'Individual & Personal'
                      : 'Business & Corporate'}
                </button>
              ))}
              <select
                aria-label="Filter reviews by service category"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                className="px-3 py-1.5 rounded-[4px] text-xs font-semibold bg-white border border-light-outline-variant text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="all">All Services</option>
                {FEEDBACK_SERVICE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {publicTestimonials.length === 0 ? (
          <div className="p-8 sm:p-10 rounded-[12px] bg-[#F3EBDD]/55 border border-light-secondary/35 text-center max-w-3xl mx-auto">
            <ShieldCheck className="w-8 h-8 text-light-primary mx-auto mb-3" />
            <h3 className="font-headline font-semibold text-xl text-light-primary mb-2">
              Verified Reviews Only — No Fabricated Testimonials
            </h3>
            <p className="text-sm text-light-on-surface-variant leading-relaxed mb-5">
              Global Infosoft never invents customer names, quotes, or star ratings. Real reviews
              from individual, personal, and business customers appear here as soon as they are
              submitted with publication consent and approved by our team.
            </p>
            <button
              type="button"
              onClick={() =>
                document.getElementById('share-feedback')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer"
            >
              Be the First to Share Feedback
            </button>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-8 rounded-[10px] border border-light-outline-variant text-center text-sm text-light-on-surface-variant">
            No approved reviews match the selected filter. Try switching to{' '}
            <button
              type="button"
              onClick={() => {
                setAudienceFilter('all');
                setServiceFilter('all');
              }}
              className="underline font-semibold text-light-primary cursor-pointer"
            >
              All Customers
            </button>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReviews.map((item) => (
              <TestimonialCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Flexible Customer Feedback Submission Form */}
      <section
        id="share-feedback"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Form Column */}
          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1.5">
              Flexible Feedback Form
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-3xl text-light-primary mb-2">
              Share Your Experience With Global Infosoft
            </h2>
            <p className="text-sm text-light-on-surface-variant mb-7">
              Designed for individual customers, homemakers, students, freelancers, working
              professionals, startups, and businesses alike. Company Name and Designation are
              strictly optional.
            </p>

            {receipt && (
              <div className="mb-6 p-5 rounded-[10px] bg-success/10 border border-success/30 text-sm space-y-2">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-light-primary">
                      Thank you! Your feedback ({receipt.id}) has been submitted for review.
                    </p>
                    <p className="text-xs text-light-on-surface-variant mt-1 leading-relaxed">
                      Public display preference recorded as{' '}
                      <strong className="text-light-primary">{receipt.displayPreview}</strong>. Your
                      email address remains strictly private.{' '}
                      {receipt.publicationConsent
                        ? 'Your review will appear publicly once verified and approved by our administrator.'
                        : 'Since you did not grant public publication consent, your feedback will be used privately to improve our service.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="text-xs font-bold text-light-primary underline cursor-pointer"
                >
                  Submit another review
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="mb-6 p-4 rounded-[8px] bg-error/10 border border-error/30 text-xs text-error flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-6 bg-white border border-light-outline-variant rounded-[12px] p-6 sm:p-8 shadow-xs"
              noValidate
            >
              {/* Section 1: Customer Type & Identity */}
              <div className="space-y-4">
                <h3 className="font-headline font-semibold text-base text-light-primary pb-2 border-b border-light-outline-variant/60">
                  1. About You
                </h3>

                <div>
                  <label
                    htmlFor="fb-customer-type"
                    className="block text-xs font-semibold text-light-primary mb-1.5"
                  >
                    Customer Type <span className="text-error">*</span>
                  </label>
                  <select
                    id="fb-customer-type"
                    value={customerType}
                    onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                  >
                    {CUSTOMER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-light-on-surface-variant mt-1">
                    {isPersonal
                      ? 'Personal customer selected — no company or job title needed.'
                      : isBusiness
                        ? 'You can optionally add your role and company name below.'
                        : 'Share as much or as little professional context as you prefer.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="fb-customer-name"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Your Name (for verification) <span className="text-error">*</span>
                    </label>
                    <input
                      id="fb-customer-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Ritika Sharma"
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    />
                    {fieldErrors.customerName && (
                      <p className="text-[11px] text-error mt-1">{fieldErrors.customerName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="fb-email"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Email Address (Always Private) <span className="text-error">*</span>
                    </label>
                    <input
                      id="fb-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    />
                    <p className="text-[11px] text-light-on-surface-variant mt-1 inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-light-secondary shrink-0" />
                      Used only for verification; never shown publicly.
                    </p>
                    {fieldErrors.email && (
                      <p className="text-[11px] text-error mt-1">{fieldErrors.email}</p>
                    )}
                  </div>
                </div>

                {/* Public Display Preference */}
                <div className="p-4 rounded-[8px] bg-[#F3EBDD]/45 border border-light-secondary/30 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-light-primary mb-1.5">
                      How should your name appear publicly?
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {availableDisplayPreferences.map((pref) => (
                        <label
                          key={pref.value}
                          className={`flex items-start gap-2 p-2.5 rounded-[6px] border cursor-pointer transition-colors ${
                            displayPreference === pref.value
                              ? 'bg-white border-light-primary'
                              : 'bg-white/60 border-light-outline-variant hover:border-light-secondary'
                          }`}
                        >
                          <input
                            type="radio"
                            name="displayPreference"
                            value={pref.value}
                            checked={displayPreference === pref.value}
                            onChange={() => setDisplayPreference(pref.value)}
                            className="mt-0.5 accent-light-primary"
                          />
                          <div>
                            <span className="block text-xs font-semibold text-light-primary">
                              {pref.label}
                            </span>
                            <span className="block text-[11px] text-light-on-surface-variant">
                              {pref.description}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  {displayPreference !== 'anonymous' && (
                    <div>
                      <label
                        htmlFor="fb-public-name"
                        className="block text-xs font-semibold text-light-primary mb-1"
                      >
                        Public Display Name{' '}
                        <span className="text-[11px] font-normal text-light-on-surface-variant">
                          (Optional override)
                        </span>
                      </label>
                      <input
                        id="fb-public-name"
                        type="text"
                        value={publicDisplayName}
                        onChange={(e) => setPublicDisplayName(e.target.value)}
                        placeholder="Leave blank to use your name above"
                        className="w-full px-3 py-2 rounded-[6px] border border-light-outline-variant bg-white text-xs focus:outline-none focus:border-light-primary"
                      />
                    </div>
                  )}

                  {displayPreference === 'anonymous' && (
                    <p className="text-[11px] text-light-on-surface-variant">
                      Anonymous submissions hide your name, photo, designation, and company
                      publicly. They are never labeled as an identified verified customer unless
                      independently verified by our team.
                    </p>
                  )}
                </div>

                {/* Country & Optional City */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="fb-country"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Country <span className="text-error">*</span>
                    </label>
                    <select
                      id="fb-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    >
                      {FEEDBACK_COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    {country === 'Other' && (
                      <input
                        type="text"
                        value={customCountry}
                        onChange={(e) => setCustomCountry(e.target.value)}
                        placeholder="Enter your country"
                        aria-label="Enter your country"
                        className="mt-2 w-full px-3.5 py-2 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                      />
                    )}
                    {fieldErrors.country && (
                      <p className="text-[11px] text-error mt-1">{fieldErrors.country}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="fb-city"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      City{' '}
                      <span className="text-[11px] font-normal text-light-on-surface-variant">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="fb-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Jamshedpur, Austin, London"
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    />
                  </div>
                </div>

                {/* Strictly Optional Company / Designation — gentle framing for individual customers */}
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
                    isPersonal ? 'opacity-90' : ''
                  }`}
                >
                  <div>
                    <label
                      htmlFor="fb-designation"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Designation / Profession{' '}
                      <span className="text-[11px] font-normal text-light-on-surface-variant">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="fb-designation"
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder={
                        isPersonal
                          ? 'Optional — leave blank if not applicable'
                          : 'e.g., Business Owner, Founder, Designer'
                      }
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="fb-company"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Company / Organization Name{' '}
                      <span className="text-[11px] font-normal text-light-on-surface-variant">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="fb-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder={
                        isPersonal
                          ? 'Optional — not required for individuals'
                          : 'e.g., Your business or organization'
                      }
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    />
                  </div>
                </div>

                {/* Optional Profile Photo */}
                <div>
                  <label className="block text-xs font-semibold text-light-primary mb-1.5">
                    Profile Photo{' '}
                    <span className="text-[11px] font-normal text-light-on-surface-variant">
                      (Optional — PNG, JPG, or WebP, max {MAX_PHOTO_MB} MB)
                    </span>
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoSelect}
                      className="hidden"
                      id="fb-photo-input"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[6px] border border-light-outline-variant bg-light-surface-container-low text-xs font-semibold text-light-primary hover:border-light-primary cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4 text-light-secondary" />
                      {profilePhotoDataUrl ? 'Change Photo' : 'Upload Photo (Optional)'}
                    </button>
                    {profilePhotoDataUrl && (
                      <div className="inline-flex items-center gap-2 text-xs text-light-on-surface-variant">
                        <span className="truncate max-w-[180px]">{profilePhotoName}</span>
                        <button
                          type="button"
                          onClick={removePhoto}
                          aria-label="Remove profile photo"
                          className="text-error hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: Adaptive Service Context */}
              <div className="space-y-4 pt-2">
                <h3 className="font-headline font-semibold text-base text-light-primary pb-2 border-b border-light-outline-variant/60">
                  2. Service Received
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="fb-service-category"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Service Category <span className="text-error">*</span>
                    </label>
                    <select
                      id="fb-service-category"
                      value={serviceCategory}
                      onChange={(e) =>
                        handleCategoryChange(e.target.value as FeedbackServiceCategory)
                      }
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    >
                      {FEEDBACK_SERVICE_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="fb-service-received"
                      className="block text-xs font-semibold text-light-primary mb-1.5"
                    >
                      Specific Service <span className="text-error">*</span>
                    </label>
                    <select
                      id="fb-service-received"
                      value={serviceReceived}
                      onChange={(e) => setServiceReceived(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                    >
                      {activeCategoryConfig.services.map((srv) => (
                        <option key={srv} value={srv}>
                          {srv}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="text-[11px] text-light-on-surface-variant">
                  {activeCategoryConfig.helperText}
                </p>

                {/* Adaptive Context Fields */}
                {(activeCategoryConfig.contextLabel ||
                  activeCategoryConfig.secondaryContextLabel) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeCategoryConfig.contextLabel && (
                      <div>
                        <label
                          htmlFor="fb-context-primary"
                          className="block text-xs font-semibold text-light-primary mb-1.5"
                        >
                          {activeCategoryConfig.contextLabel}
                        </label>
                        {activeCategoryConfig.contextOptions ? (
                          <select
                            id="fb-context-primary"
                            value={contextPrimary}
                            onChange={(e) => setContextPrimary(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                          >
                            <option value="">Select (Optional)</option>
                            {activeCategoryConfig.contextOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id="fb-context-primary"
                            type="text"
                            value={contextPrimary}
                            onChange={(e) => setContextPrimary(e.target.value)}
                            placeholder={activeCategoryConfig.contextPlaceholder}
                            className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                          />
                        )}
                      </div>
                    )}

                    {activeCategoryConfig.secondaryContextLabel && (
                      <div>
                        <label
                          htmlFor="fb-context-secondary"
                          className="block text-xs font-semibold text-light-primary mb-1.5"
                        >
                          {activeCategoryConfig.secondaryContextLabel}
                        </label>
                        <input
                          id="fb-context-secondary"
                          type="text"
                          value={contextSecondary}
                          onChange={(e) => setContextSecondary(e.target.value)}
                          placeholder={activeCategoryConfig.secondaryContextPlaceholder}
                          className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Section 3: Rating, Review & Consent */}
              <div className="space-y-4 pt-2">
                <h3 className="font-headline font-semibold text-base text-light-primary pb-2 border-b border-light-outline-variant/60">
                  3. Your Rating &amp; Review
                </h3>

                <div>
                  <span className="block text-xs font-semibold text-light-primary mb-2">
                    Overall Rating <span className="text-error">*</span>
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} out of 5 stars`}
                        onClick={() => setRating(star)}
                        className="p-1 rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            star <= rating
                              ? 'fill-light-secondary text-light-secondary'
                              : 'text-light-outline-variant'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-light-on-surface-variant">
                      {rating} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="fb-message"
                    className="block text-xs font-semibold text-light-primary mb-1.5"
                  >
                    Your Feedback <span className="text-error">*</span>
                  </label>
                  <textarea
                    id="fb-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share how Global Infosoft helped you, what went well, or how we can improve..."
                    className="w-full px-3.5 py-2.5 rounded-[6px] border border-light-outline-variant bg-white text-sm focus:outline-none focus:border-light-primary resize-y"
                  />
                  {fieldErrors.message && (
                    <p className="text-[11px] text-error mt-1">{fieldErrors.message}</p>
                  )}
                </div>

                <label className="flex items-start gap-2.5 p-3.5 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant cursor-pointer">
                  <input
                    id="fb-consent"
                    type="checkbox"
                    checked={publicationConsent}
                    onChange={(e) => setPublicationConsent(e.target.checked)}
                    className="mt-0.5 accent-light-primary"
                  />
                  <span className="text-xs text-light-on-surface leading-relaxed">
                    <strong>Publication Consent:</strong> I confirm this feedback reflects my
                    genuine experience with Global Infosoft and grant permission to publish it
                    publicly using my selected display name preference after moderation. My email
                    address will remain strictly private.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 rounded-[4px] bg-light-primary text-white text-xs font-bold hover:bg-light-primary-container disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Feedback...' : 'Submit Feedback for Review'}
              </button>
            </form>
          </div>

          {/* Live Public Card Preview Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="p-5 rounded-[12px] bg-[#F3EBDD]/55 border border-light-secondary/35 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-light-primary">
                  <Eye className="w-4 h-4 text-light-secondary" />
                  Live Public Card Preview
                </p>
                <span className="text-[11px] font-semibold text-light-on-surface-variant">
                  Preview Only
                </span>
              </div>
              <TestimonialCard item={previewItem} variant="compact" />
              <p className="text-[11px] text-light-on-surface-variant leading-relaxed">
                Your email address is never shown here. Empty company or designation fields are
                automatically hidden on the published card.
              </p>
            </div>

            <div className="p-5 rounded-[12px] bg-white border border-light-outline-variant space-y-3 text-xs text-light-on-surface-variant">
              <h3 className="font-headline font-semibold text-sm text-light-primary flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-light-secondary" />
                How Review Moderation Works
              </h3>
              <ul className="space-y-2 leading-relaxed">
                <li>• Every submission starts as <strong>Pending Review</strong>.</li>
                <li>• Reviews without publication consent remain strictly private.</li>
                <li>• Emails are stored separately for verification and never published.</li>
                <li>
                  • Anonymous reviews are never labeled as identified verified customers unless
                  independently verified by an administrator.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
