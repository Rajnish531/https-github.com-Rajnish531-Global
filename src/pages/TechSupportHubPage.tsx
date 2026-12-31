import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Globe2,
  Headset,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import {
  INDEPENDENT_PROVIDER_NOTICE,
  SUPPORT_FAQS,
  SUPPORT_PLANS,
  SUPPORT_PROCESS_STEPS,
  SUPPORT_SERVICE_BLOCKS,
  TECH_SUPPORT_REGION_DATA,
  TECH_SUPPORT_REGION_ROUTES,
  type TechSupportRegionRoute,
} from '../data/techSupportData';
import type { ContactChannel } from '../types';
import {
  getMailtoHref,
  getTelHref,
  getVideoCallHref,
  getWhatsAppHref,
  isValidEmailAddress,
} from '../utils/contactLinks';

const SYSTEM_OPTIONS = [
  'Windows 10 / 11 PC or Laptop',
  'Slow Computer / Startup Error',
  'Software Installation / Configuration',
  'Microsoft 365 / Outlook / Email',
  'Printer / Scanner Setup & Offline Fix',
  'Wi-Fi / Router / VPN Connectivity',
  'Small Business IT Helpdesk',
  'HRM & Payroll / Biometric Sync',
  'School / Hotel / Warehouse Software',
  'Business Website / SSL / Backup',
];

const SECTION_JUMP_LINKS = [
  { id: 'windows', label: 'Windows Support' },
  { id: 'computer', label: 'PC & Laptop' },
  { id: 'software', label: 'Software' },
  { id: 'm365', label: 'Microsoft 365 & Email' },
  { id: 'printer-wifi', label: 'Printer & Wi-Fi' },
  { id: 'network', label: 'Network & VPN' },
  { id: 'helpdesk', label: 'Business Helpdesk' },
  { id: 'plans', label: 'Plans & Pricing' },
  { id: 'security', label: 'Security' },
  { id: 'faqs', label: 'FAQs' },
];

interface TechSupportHubPageProps {
  regionRoute?: TechSupportRegionRoute;
}

export const TechSupportHubPage: React.FC<TechSupportHubPageProps> = ({ regionRoute }) => {
  const { navigate, settings, addTicket, openDemoModal } = useApp();
  const region = regionRoute ? TECH_SUPPORT_REGION_DATA[regionRoute] : null;

  const [requester, setRequester] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [system, setSystem] = useState(SYSTEM_OPTIONS[0]);
  const [urgency, setUrgency] = useState('Normal — Daily workflow affected');
  const [channel, setChannel] = useState<ContactChannel>('WhatsApp');
  const [description, setDescription] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdRef, setCreatedRef] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);
    if (honeypot.trim()) {
      setSubmitError('Submission rejected.');
      return;
    }
    const cleanRequester = requester.trim();
    const cleanEmail = email.trim();
    const cleanDesc = description.trim();
    if (cleanRequester.length < 2) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (!isValidEmailAddress(cleanEmail)) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (cleanDesc.length < 10) {
      setSubmitError('Please describe the issue in at least 10 characters.');
      return;
    }
    if (!consent) {
      setSubmitError('Please agree to the Privacy Policy before submitting your ticket.');
      return;
    }

    const systemLabel = region ? `[${region.countryLabel}] ${system}` : system;
    setSubmitting(true);
    try {
      const resp = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requester: cleanRequester,
          company: company.trim() || undefined,
          email: cleanEmail,
          system: systemLabel,
          urgency,
          channel,
          description: cleanDesc,
          website: honeypot,
        }),
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        referenceId?: string;
        error?: string;
      };
      if (!resp.ok) {
        setSubmitError(
          payload.error ||
            'Unable to save your support ticket right now. Please try again or reach us directly.'
        );
        return;
      }

      const ticket = addTicket({
        system: systemLabel,
        channel,
        requester: cleanRequester,
        company: company.trim() || undefined,
        email: cleanEmail,
        urgency,
        description: cleanDesc,
      });
      setCreatedRef(payload.referenceId || ticket.id);
      setRequester('');
      setCompany('');
      setEmail('');
      setDescription('');
      setConsent(false);
    } catch {
      setSubmitError(
        'Could not reach the server to create your ticket. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const supportMailHref = getMailtoHref(settings.supportEmail, `Support Ticket: ${system}`);
  const supportTelHref = getTelHref(settings.supportPhone);
  const supportWhatsappHref = getWhatsAppHref(
    settings.whatsapp,
    `Hello Global Infosoft Support, I need assistance with ${system}.`
  );
  const supportVideoHref = getVideoCallHref(settings.videoCallLink);

  const activeFaqs = region ? region.faqs : SUPPORT_FAQS;

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <BrandWatermark variant="light" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant">
              <button type="button" onClick={() => navigate('home')} className="hover:text-light-primary transition-colors">
                Home
              </button>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              {region ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('tech-support')}
                    className="hover:text-light-primary transition-colors"
                  >
                    Remote Technical Support
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-light-secondary">{region.countryLabel}</span>
                </>
              ) : (
                <span className="text-light-secondary">Remote Technical Support</span>
              )}
            </nav>

            <div className="inline-flex items-center gap-2 px-3 py-1 bg-light-secondary-container text-light-on-secondary-container text-[11px] font-bold uppercase tracking-wider rounded-[4px]">
              <Headset className="w-3.5 h-3.5 shrink-0" />
              <span>
                {region
                  ? region.eyebrow
                  : 'Independent Remote IT Support • ISO 20000-1 & 27001 Certified'}
              </span>
            </div>

            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary tracking-tight">
              {region
                ? region.h1
                : 'Remote Technical Support for Windows PCs, Computers & Businesses'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed max-w-2xl">
              {region
                ? region.intro
                : 'Get professional, consent-based remote technical support for Windows PCs, laptops, software setup, business email, printers, Wi-Fi, and small business IT helpdesk needs — delivered remotely from Jamshedpur, India.'}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => scrollTo('support-ticket-form')}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors"
              >
                <Headset className="w-4 h-4" />
                Get Technical Support
              </button>
              <button
                type="button"
                onClick={() => scrollTo('plans')}
                className="px-5 py-3.5 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
              >
                View Support Plans
              </button>
              <button
                type="button"
                onClick={() => openDemoModal(region ? `${region.countryLabel} Remote Technical Support` : 'Remote Technical Support')}
                className="px-5 py-3.5 bg-light-surface border border-light-outline-variant/80 text-light-primary text-sm font-semibold rounded-[4px] hover:border-light-secondary transition-colors"
              >
                Talk to an Expert
              </button>
            </div>

            <div className="flex items-start gap-2.5 p-3.5 rounded-[6px] bg-light-surface border border-light-outline-variant/70 text-[11px] text-light-on-surface-variant leading-relaxed max-w-2xl">
              <ShieldAlert className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" />
              <span>{INDEPENDENT_PROVIDER_NOTICE}</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-[10px] overflow-hidden border border-light-outline-variant/70 bg-light-surface-container-low shadow-md">
              <SafeImage
                src={region ? region.image : IMAGES.onlineTechSupport}
                alt={
                  region
                    ? region.imageAlt
                    : 'Global Infosoft engineer providing independent remote technical support for Windows PCs and business computers'
                }
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Quick Jump Nav (Hub only) */}
      {!region && (
        <section className="bg-light-surface border-b border-light-outline-variant/50 py-3">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center gap-2">
            {SECTION_JUMP_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="px-3 py-1.5 text-xs font-semibold rounded-[4px] bg-white border border-light-outline-variant/70 text-light-primary hover:border-light-secondary hover:text-light-secondary transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Regional Specific Context Band */}
      {region && (
        <section className="py-14 bg-light-surface border-b border-light-outline-variant/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary">
                {region.countryLabel} Support Overview
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
                Remote Computer &amp; IT Assistance Tailored for {region.countryLabel}
              </h2>
              {region.marketContext.map((p) => (
                <p key={p.slice(0, 20)} className="text-sm sm:text-base text-light-on-surface-variant leading-relaxed">
                  {p}
                </p>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {region.commonIssues.map((issue) => (
                  <div
                    key={issue.title}
                    className="bg-white border border-light-outline-variant/70 rounded-[8px] p-4"
                  >
                    <h3 className="text-sm font-bold text-light-primary mb-1">{issue.title}</h3>
                    <p className="text-xs text-light-on-surface-variant leading-relaxed">{issue.detail}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="bg-light-primary text-white rounded-[8px] p-6 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-dark-secondary">
                  Remote Operations &amp; Hours
                </div>
                <h3 className="font-headline font-semibold text-xl">
                  Direct Delivery From Jamshedpur, India
                </h3>
                <p className="text-sm text-light-on-primary-container/90 leading-relaxed">
                  {region.timeZoneWindow}
                </p>
                <div className="pt-3 border-t border-white/15 text-xs text-light-on-primary-container/85 space-y-1.5">
                  <div>
                    <span className="font-bold text-white">Billing Guide:</span> {region.currencyGuide}
                  </div>
                  <div>{region.pricingNote}</div>
                  <div className="pt-1">
                    <span className="font-bold text-white">Email:</span> info@globalinfosofts.com
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('tech-support')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-dark-secondary hover:text-white transition-colors"
                >
                  View Full Global Service List <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2–8. Detailed Remote Technical Support Service Sections (Global Hub) */}
      {!region && (
        <section className="py-16 bg-white border-b border-light-outline-variant/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                What We Support Remotely
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
                Complete Remote Computer, Windows, Software, Network &amp; Helpdesk Assistance
              </h2>
            </div>

            <div className="space-y-6">
              {SUPPORT_SERVICE_BLOCKS.map((block, idx) => (
                <article
                  key={block.id}
                  id={block.id}
                  className={`scroll-mt-24 rounded-[8px] border border-light-outline-variant/70 overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
                    idx % 2 === 1 ? 'bg-light-surface' : 'bg-white'
                  }`}
                >
                  <div className={`lg:col-span-4 min-h-[220px] bg-light-surface-container-low ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                    <SafeImage
                      src={block.image}
                      alt={block.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                        {block.eyebrow}
                      </span>
                      <h3 className="font-headline font-semibold text-xl sm:text-2xl text-light-primary">
                        {block.title}
                      </h3>
                      <p className="text-sm text-light-on-surface-variant leading-relaxed">
                        {block.summary}
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {block.included.map((item) => (
                          <li key={item} className="flex items-start gap-2 text-xs text-light-on-surface">
                            <Check className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      {block.disclaimer && (
                        <p className="text-[11px] font-medium text-light-secondary pt-1">
                          {block.disclaimer}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-light-outline-variant/50 text-xs text-light-on-surface-variant">
                      <div>
                        <span className="font-bold text-light-primary block mb-0.5">
                          How Assistance Works
                        </span>
                        <span>{block.howAssisted}</span>
                      </div>
                      <div>
                        <span className="font-bold text-light-primary block mb-0.5">
                          Before You Book
                        </span>
                        <span>{block.beforeBooking}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 9. Remote Technical Assistance Process */}
      <section className="relative overflow-hidden py-16 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-2">
              Consent-Based Remote Assistance Process
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-3xl text-white">
              How Every Online Support Session Works
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SUPPORT_PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-light-primary-container border border-white/10 rounded-[8px] p-6"
              >
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-dark-secondary">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-white mt-2 mb-2">{item.title}</h3>
                <p className="text-sm text-light-on-primary-container/85 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Support Plans & Pricing */}
      <section id="plans" className="py-16 bg-white border-b border-light-outline-variant/50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Support Plans &amp; Pricing
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              Clear, Honest Remote Technical Support Pricing
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {SUPPORT_PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-[8px] p-7 flex flex-col justify-between border ${
                  plan.dark
                    ? 'bg-light-primary text-white border-light-primary shadow-md'
                    : 'bg-light-surface text-light-on-surface border-light-outline-variant/70'
                }`}
              >
                <div>
                  <span
                    className={`inline-block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded-[4px] mb-4 ${
                      plan.dark
                        ? 'bg-white/15 text-dark-secondary'
                        : 'bg-light-secondary-container text-light-on-secondary-container'
                    }`}
                  >
                    {plan.badge}
                  </span>
                  <h3 className={`text-xl font-bold mb-1 ${plan.dark ? 'text-white' : 'text-light-primary'}`}>
                    {plan.name}
                  </h3>
                  <div className={`font-headline text-2xl font-semibold mb-1 tabular-nums ${plan.dark ? 'text-dark-secondary' : 'text-light-secondary'}`}>
                    {plan.price}
                  </div>
                  <div className={`text-xs font-medium mb-3 ${plan.dark ? 'text-light-on-primary-container/75' : 'text-light-on-surface-variant'}`}>
                    {plan.usd} • Indicative before applicable taxes
                  </div>
                  <p className={`text-sm leading-relaxed mb-6 ${plan.dark ? 'text-light-on-primary-container/85' : 'text-light-on-surface-variant'}`}>
                    {plan.description}
                  </p>
                  <ul className="space-y-2.5">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-xs">
                        <Check className={`w-4 h-4 shrink-0 mt-0.5 ${plan.dark ? 'text-dark-secondary' : 'text-light-secondary'}`} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('payments')}
                  className={`mt-8 w-full py-3 rounded-[4px] text-xs font-bold transition-colors ${
                    plan.dark
                      ? 'bg-white text-light-primary hover:bg-light-secondary-container'
                      : 'bg-light-primary text-white hover:bg-light-primary-container'
                  }`}
                >
                  Book Plan &amp; Pay Online
                </button>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-[8px] bg-light-surface border border-light-outline-variant/80 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-light-on-surface-variant leading-relaxed">
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Response &amp; Availability</h3>
              <p>
                Tickets are handled during scheduled business hours with agreed overlap windows for USA, Canada, Australia, UK/London, and UAE. We do not claim unverified 24/7 staffing unless specified in a written SLA.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Taxes, Scope &amp; Exclusions</h3>
              <p>
                Hardware repairs, paid software licenses, third-party hosting, and applicable GST (for India invoices) are excluded from base support rates and quoted transparently in advance.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Refund &amp; Cancellation Policy</h3>
              <p>
                One-time tickets may be cancelled prior to diagnostic work starting. Completed remote sessions and delivered monthly support cycles are non-refundable once engineering time is used.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Security & Privacy */}
      <section id="security" className="py-14 bg-light-surface border-b border-light-outline-variant/50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-2">
            <div className="w-9 h-9 rounded-[6px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-light-primary">Explicit Consent Only</h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant leading-relaxed">
              We never connect unattended without your written agreement. Every remote session stays visible on your screen and ends the moment you disconnect.
            </p>
          </div>
          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-2">
            <div className="w-9 h-9 rounded-[6px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-light-primary">No Password Collection</h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant leading-relaxed">
              We never ask customers to email or text passwords. When signing into Microsoft 365, email, or hosting dashboards, you type your credentials privately yourself.
            </p>
          </div>
          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-2">
            <div className="w-9 h-9 rounded-[6px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-light-primary">Independent &amp; ISO Certified</h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant leading-relaxed">
              Verified ISO 9001:2015, 27001:2022 &amp; 20000-1:2018 certificates cover our Jamshedpur operations. We are independent and never impersonate OEM vendors.
            </p>
          </div>
        </div>
      </section>

      {/* 12. FAQs */}
      <section id="faqs" className="py-16 bg-white border-b border-light-outline-variant/50 scroll-mt-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
              Frequently Asked Questions
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              {region
                ? `Remote Technical Support FAQs — ${region.countryLabel}`
                : 'Answers About Remote Technical Support & Security'}
            </h2>
          </div>

          <div className="space-y-3">
            {activeFaqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.question}
                  className="bg-light-surface border border-light-outline-variant/70 rounded-[8px] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-bold text-light-primary">{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-light-secondary shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-light-on-surface-variant leading-relaxed border-t border-light-outline-variant/40 pt-3 bg-white">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 13. International Support Availability */}
      <section className="py-14 bg-light-surface border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
                International Support Availability
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                English-Language Remote Support Regions
              </h2>
            </div>
            <span className="text-xs text-light-on-surface-variant">
              Delivered remotely from Jamshedpur, India
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {TECH_SUPPORT_REGION_ROUTES.map((r) => {
              const cfg = TECH_SUPPORT_REGION_DATA[r];
              const isCurrent = regionRoute === r;
              return (
                <a
                  key={r}
                  href={`#/${r}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(r);
                  }}
                  className={`p-4 rounded-[8px] border transition-colors ${
                    isCurrent
                      ? 'bg-light-primary text-white border-light-primary'
                      : 'bg-white text-light-primary border-light-outline-variant/70 hover:border-light-secondary'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold mb-1">
                    <Globe2 className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-dark-secondary' : 'text-light-secondary'}`} />
                    <span>{cfg.countryLabel}</span>
                  </div>
                  <div className={`text-[11px] ${isCurrent ? 'text-light-on-primary-container/85' : 'text-light-on-surface-variant'}`}>
                    {cfg.currencyGuide} • Remote Help →
                  </div>
                </a>
              );
            })}
          </div>
          <p className="text-xs text-light-on-surface-variant">
            Note on Brazil: Dedicated Portuguese-language support is not currently published until local-language support staffing is confirmed.
          </p>
        </div>
      </section>

      {/* 14 & 15. Enquiry / Ticket Form + Contact & WhatsApp CTA */}
      <section id="support-ticket-form" className="py-16 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-light-primary text-white rounded-[8px] p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-dark-secondary">
                Direct Support Desk &amp; WhatsApp
              </h2>
              <div className="space-y-3.5 text-xs">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-white">Support Email</div>
                    {supportMailHref ? (
                      <a
                        href={supportMailHref}
                        className="text-light-on-primary-container/90 underline underline-offset-2 hover:text-white transition-colors"
                      >
                        {settings.supportEmail}
                      </a>
                    ) : (
                      <div className="text-light-on-primary-container/85">{settings.supportEmail}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-white">Support Phone</div>
                    {supportTelHref ? (
                      <a
                        href={supportTelHref}
                        className="text-light-on-primary-container/90 underline underline-offset-2 hover:text-white transition-colors"
                      >
                        {settings.supportPhone}
                      </a>
                    ) : (
                      <div className="text-light-on-primary-container/85">{settings.supportPhone}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-white">WhatsApp Support</div>
                    {supportWhatsappHref ? (
                      <a
                        href={supportWhatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-light-on-primary-container/90 underline underline-offset-2 hover:text-white transition-colors"
                      >
                        {settings.whatsapp}
                      </a>
                    ) : (
                      <div className="text-light-on-primary-container/85">{settings.whatsapp}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Video className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-white">Remote Screen Session</div>
                    {supportVideoHref ? (
                      <a
                        href={supportVideoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-light-on-primary-container/90 underline underline-offset-2 hover:text-white transition-colors break-all"
                      >
                        {settings.videoCallLink}
                      </a>
                    ) : (
                      <div className="text-light-on-primary-container/85">{settings.videoCallLink}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarClock className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-white">Support Hours</div>
                    <div className="text-light-on-primary-container/85">{settings.supportHours}</div>
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-white/15 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => openDemoModal('Request Remote Assistance')}
                  className="px-4 py-2 bg-dark-secondary text-light-primary text-xs font-bold rounded-[4px] hover:bg-white transition-colors"
                >
                  Request Remote Assistance
                </button>
                <button
                  type="button"
                  onClick={() => navigate('about', 'certifications')}
                  className="px-4 py-2 border border-white/30 text-white text-xs font-semibold rounded-[4px] hover:bg-white/10 transition-colors"
                >
                  ISO Certificates
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-light-surface border border-light-outline-variant rounded-[8px] p-6 sm:p-8 shadow-xs">
              <div className="mb-6">
                <h2 className="font-headline font-semibold text-2xl text-light-primary mb-1">
                  Book a Support Session or Submit a Ticket
                </h2>
                <p className="text-sm text-light-on-surface-variant">
                  Never include account passwords in your ticket description. New tickets receive a unique reference ID.
                </p>
              </div>

              {createdRef ? (
                <div className="py-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-light-primary">Support Ticket Created</h3>
                  <div className="inline-block px-4 py-1.5 bg-light-secondary-container text-light-on-secondary-container font-mono font-bold text-sm rounded-[4px]">
                    Reference ID: {createdRef}
                  </div>
                  <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
                    Your request is logged under <span className="font-semibold text-light-primary">{channel}</span> follow-up.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreatedRef(null)}
                    className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                  >
                    Submit Another Ticket
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div aria-hidden="true" className="hidden">
                    <label htmlFor="support-website">Website</label>
                    <input
                      id="support-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>
                  {submitError && (
                    <div role="alert" className="px-3.5 py-2.5 rounded-[4px] bg-light-error-container text-light-on-error-container text-xs font-semibold">
                      {submitError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="hub-requester" className="block text-xs font-semibold text-light-primary mb-1.5">Your Name</label>
                      <input
                        id="hub-requester"
                        required
                        type="text"
                        autoComplete="name"
                        value={requester}
                        onChange={(e) => setRequester(e.target.value)}
                        placeholder="Full name"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="hub-company" className="block text-xs font-semibold text-light-primary mb-1.5">Organization / Home User</label>
                      <input
                        id="hub-company"
                        type="text"
                        autoComplete="organization"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Optional"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="hub-email" className="block text-xs font-semibold text-light-primary mb-1.5">Email Address</label>
                      <input
                        id="hub-email"
                        required
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full rounded-[4px] text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="hub-system" className="block text-xs font-semibold text-light-primary mb-1.5">Issue Category</label>
                      <select
                        id="hub-system"
                        value={system}
                        onChange={(e) => setSystem(e.target.value)}
                        className="w-full rounded-[4px] text-sm bg-white"
                      >
                        {SYSTEM_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="hub-urgency" className="block text-xs font-semibold text-light-primary mb-1.5">Priority Level</label>
                    <select
                      id="hub-urgency"
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value)}
                      className="w-full rounded-[4px] text-sm bg-white"
                    >
                      <option>Normal — Daily workflow affected</option>
                      <option>High — Key staff or device blocked</option>
                      <option>Urgent — System outage or critical deadline</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-xs font-semibold text-light-primary mb-2">Preferred Support Channel</span>
                    <div className="flex flex-wrap gap-4">
                      {(['WhatsApp', 'Video Call', 'Email'] as ContactChannel[]).map((ch) => (
                        <label key={ch} className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="support-channel"
                            checked={channel === ch}
                            onChange={() => setChannel(ch)}
                          />
                          <span className="text-xs font-semibold text-light-on-surface">{ch}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="hub-description" className="block text-xs font-semibold text-light-primary mb-1.5">Issue Description</label>
                    <textarea
                      id="hub-description"
                      required
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the Windows error, email issue, printer model, Wi-Fi drop, or software question (do not enter passwords)..."
                      className="w-full rounded-[4px] text-sm bg-white resize-none"
                    />
                  </div>
                  <label className="flex items-start gap-2.5 text-xs text-light-on-surface-variant cursor-pointer">
                    <input
                      id="hub-consent"
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      required
                      className="mt-0.5 shrink-0"
                    />
                    <span>
                      I agree that Global Infosoft may use these details solely to respond to my
                      support request under the{' '}
                      <button
                        type="button"
                        onClick={() => navigate('contact', 'privacy')}
                        className="underline text-light-secondary hover:text-light-primary cursor-pointer"
                      >
                        Privacy Policy
                      </button>
                      .
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-7 py-3 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Creating Ticket...' : 'Book Support Session'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
