import React, { useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  DatabaseBackup,
  Fingerprint,
  Headset,
  Mail,
  MessageCircle,
  MonitorCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import type { ContactChannel } from '../types';
import {
  getMailtoHref,
  getTelHref,
  getVideoCallHref,
  getWhatsAppHref,
  isValidEmailAddress,
} from '../utils/contactLinks';

const SUPPORT_CAPABILITIES = [
  {
    title: 'Remote Troubleshooting',
    description:
      'Guided online diagnostics to quickly identify and resolve software errors, login issues, or slow screens.',
    icon: MonitorCheck,
    image: IMAGES.onlineTechSupport,
  },
  {
    title: 'Biometric & Attendance Sync',
    description:
      'Configuration checks and sync fixes for fingerprint, face recognition, and card-based attendance devices.',
    icon: Fingerprint,
    image: IMAGES.solutionAttendance,
  },
  {
    title: 'Software Updates & Patches',
    description:
      'Scheduled module upgrades, bug fixes, and browser or server compatibility updates with minimal downtime.',
    icon: RefreshCw,
    image: IMAGES.solutionCustomDev,
  },
  {
    title: 'Backup & Security Checks',
    description:
      'Routine database backup reviews, SSL checks, and account permission audits to safeguard business data.',
    icon: DatabaseBackup,
    image: IMAGES.industryCorporate,
  },
  {
    title: 'User Training & Onboarding',
    description:
      'Live walkthroughs for new HR, accounts, front-desk, or warehouse staff learning daily workflows.',
    icon: Users,
    image: IMAGES.aboutOfficeTeam,
  },
  {
    title: 'Dedicated Issue Tracking',
    description:
      'Every support ticket receives a clear reference number and follows through to confirmed resolution.',
    icon: ShieldCheck,
    image: IMAGES.blogTechnology,
  },
];

const SUPPORT_WORKFLOW = [
  {
    step: 'Step 01',
    title: 'Raise a Ticket',
    description: 'Submit your affected system, urgency, and preferred contact channel below.',
  },
  {
    step: 'Step 02',
    title: 'Initial Assessment',
    description: 'A support engineer reviews your reference ID and checks system details.',
  },
  {
    step: 'Step 03',
    title: 'Remote Resolution',
    description: 'We connect via email, WhatsApp, or video call to troubleshoot and fix the issue.',
  },
  {
    step: 'Step 04',
    title: 'Verification & Close',
    description: 'Once your team confirms normal operation, the ticket is marked resolved.',
  },
];

const SUPPORT_PLANS = [
  {
    name: 'On-Demand Support',
    badge: 'Pay Per Incident',
    price: '₹1,500 – ₹4,500 / incident',
    usd: 'Approx. $20 – $55 USD',
    description: 'Scheduled remote assistance for one-time troubleshooting without a monthly retainer.',
    features: [
      'Single issue diagnosis & guided fix',
      'Email or WhatsApp follow-up notes',
      'Website, SSL, or biometric sync check',
      'Excluded: new feature builds & third-party hosting fees',
    ],
    dark: false,
  },
  {
    name: 'Monthly Care Plan',
    badge: 'Recommended',
    price: '₹6,000 – ₹18,000 / month',
    usd: 'Approx. $75 – $220 USD',
    description: 'Routine software upkeep, scheduled updates, and priority business-hours troubleshooting.',
    features: [
      'Priority business-hours ticket & video call queue',
      'Routine CMS, security & SSL update checks',
      'Monthly backup verification review',
      'Excluded: major redesigns & hardware replacements',
    ],
    dark: true,
  },
  {
    name: 'Dedicated Retainer',
    badge: 'Multi-Branch SLA',
    price: '₹22,000+ / month',
    usd: 'From $275 USD / month',
    description: 'Ongoing technical care tailored across multiple branches, custom ERPs, and HR teams.',
    features: [
      'Assigned technical account coordinator',
      'Multi-branch staff training calls',
      'Agreed minor enhancement hours per month',
      'Quarterly system health & security checklist',
    ],
    dark: false,
  },
];

const SYSTEM_OPTIONS = [
  'HRM & Payroll Software',
  'Biometric Attendance Sync',
  'School Management Software',
  'Hotel Management Software',
  'Warehouse Management Software',
  'Parking / Travel / Restaurant Suite',
  'Corporate Website / Ecommerce',
  'Custom ERP / CRM Portal',
];

export const SupportPage: React.FC = () => {
  const { navigate, settings, addTicket, pageOverrides } = useApp();
  const override = pageOverrides.support;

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

    setSubmitting(true);
    try {
      const resp = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requester: cleanRequester,
          company: company.trim() || undefined,
          email: cleanEmail,
          system,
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
        system,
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

  return (
    <div>
      {/* Breadcrumb Hero */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="hover:text-light-primary transition-colors"
              >
                Home
              </button>
              <ChevronRight className="w-3.5 h-3.5" />
              <button
                type="button"
                onClick={() => navigate('services')}
                className="hover:text-light-primary transition-colors"
              >
                Services
              </button>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-light-secondary">Online Technical Support</span>
            </nav>

            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary">
              {override?.title || 'Online Technical Support That Keeps Your Team Moving'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed max-w-2xl">
              {override?.subtitle ||
                'Responsive remote troubleshooting, biometric attendance assistance, routine updates, and ongoing maintenance for every Global Infosoft website and business system.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  override?.primaryBtnRoute
                    ? navigate(override.primaryBtnRoute)
                    : document.getElementById('support-ticket-form')?.scrollIntoView({
                        behavior: 'smooth',
                      })
                }
                className="inline-flex items-center gap-2 px-6 py-3 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors"
              >
                <Headset className="w-4 h-4" />
                {override?.primaryBtnLabel || 'Submit a Support Ticket'}
              </button>
              <button
                type="button"
                onClick={() => navigate(override?.secondaryBtnRoute || 'payments')}
                className="px-6 py-3 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
              >
                {override?.secondaryBtnLabel || 'Pay Support Plan'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-[8px] overflow-hidden border border-light-outline-variant/70 bg-light-surface-container-low">
              <SafeImage
                src={override?.heroImage || IMAGES.onlineTechSupport}
                alt={override?.title || 'Global Infosoft engineer providing online technical support'}
                loading="eager"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6 Support Capabilities */}
      <section className="py-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Support Capabilities
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              Complete Remote Care Across Software &amp; Devices
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SUPPORT_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
                >
                  <div className="h-28 relative overflow-hidden bg-light-surface-container-low">
                    <SafeImage
                      src={cap.image}
                      alt={cap.title}
                      watermark={false}
                      className="w-full h-full object-cover object-[center_22%] opacity-40"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-white via-white/40 to-transparent" />
                    <div className="absolute bottom-3 left-5 w-10 h-10 rounded-[6px] bg-light-primary text-dark-secondary flex items-center justify-center shadow-sm">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="p-5 pt-2">
                    <h3 className="text-base font-bold text-light-primary mb-1.5">{cap.title}</h3>
                    <p className="text-sm text-light-on-surface-variant leading-relaxed">
                      {cap.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dark Navy 4-Step Support Workflow */}
      <section className="relative overflow-hidden py-16 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-2">
              Support Workflow
            </p>
            <h2 className="font-headline font-semibold text-3xl text-white">
              How Every Support Ticket Is Resolved
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SUPPORT_WORKFLOW.map((item) => (
              <div
                key={item.step}
                className="bg-light-primary-container border border-white/10 rounded-[8px] p-6"
              >
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-dark-secondary">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-white mt-2 mb-2">{item.title}</h3>
                <p className="text-sm text-light-on-primary-container/80 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Support Pricing Plans */}
      <section className="py-16 bg-white border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Support Plans
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              Flexible Technical Support Pricing Options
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
                  <h3
                    className={`text-xl font-bold mb-1 ${
                      plan.dark ? 'text-white' : 'text-light-primary'
                    }`}
                  >
                    {plan.name}
                  </h3>
                  <div
                    className={`font-headline text-2xl font-semibold mb-1 tabular-nums ${
                      plan.dark ? 'text-dark-secondary' : 'text-light-secondary'
                    }`}
                  >
                    {plan.price}
                  </div>
                  <div
                    className={`text-xs font-medium mb-3 ${
                      plan.dark ? 'text-light-on-primary-container/75' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {plan.usd} • Indicative before applicable taxes
                  </div>
                  <p
                    className={`text-sm leading-relaxed mb-6 ${
                      plan.dark
                        ? 'text-light-on-primary-container/85'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    {plan.description}
                  </p>
                  <ul className="space-y-2.5">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-xs">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.dark ? 'text-dark-secondary' : 'text-light-secondary'
                          }`}
                        />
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
                  Select Plan &amp; Pay Online
                </button>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-[8px] bg-light-surface border border-light-outline-variant/80 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-light-on-surface-variant leading-relaxed">
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Response &amp; Availability</h3>
              <p>
                Support tickets are addressed during scheduled business hours (with agreed remote
                windows for UK, USA, Canada, Australia, and Europe). We do not claim unverified 24/7
                staffing or guaranteed instant resolution times unless specified in a signed SLA.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Taxes, Scope &amp; Renewals</h3>
              <p>
                Final quotes confirm exact scope, applicable GST (for Indian billing), and third-party
                domain, hosting, or SMS/gateway costs. Unused retainer hours do not carry over unless
                agreed in writing.
              </p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Refund &amp; Cancellation Policy</h3>
              <p>
                One-time tickets may be cancelled prior to diagnostic work starting. Completed remote
                sessions and active monthly support cycles are non-refundable once engineering time is
                delivered.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Support Desk Info + Ticket Form */}
      <section id="support-ticket-form" className="py-16 bg-light-surface scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-light-primary text-white rounded-[8px] p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-dark-secondary">
                Support Desk Channels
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
                      <div className="text-light-on-primary-container/85">
                        {settings.supportEmail}
                      </div>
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
                      <div className="text-light-on-primary-container/85">
                        {settings.supportPhone}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-white">WhatsApp Desk</div>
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
                      <div className="text-light-on-primary-container/85">
                        {settings.videoCallLink}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarClock className="w-4 h-4 text-dark-secondary mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-white">Support Hours</div>
                    <div className="text-light-on-primary-container/85">
                      {settings.supportHours}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-light-outline-variant rounded-[8px] p-6 sm:p-8 shadow-xs">
              <div className="mb-6">
                <h2 className="font-headline font-semibold text-2xl text-light-primary mb-1">
                  Submit a Support Ticket
                </h2>
                <p className="text-sm text-light-on-surface-variant">
                  New tickets appear live in the Admin Panel Support queue with a unique reference
                  ID.
                </p>
              </div>

              {createdRef ? (
                <div className="py-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-light-primary">
                    Support Ticket Created
                  </h3>
                  <div className="inline-block px-4 py-1.5 bg-light-secondary-container text-light-on-secondary-container font-mono font-bold text-sm rounded-[4px]">
                    Reference ID: {createdRef}
                  </div>
                  <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
                    Our technical team has logged your ticket under{' '}
                    <span className="font-semibold text-light-primary">{channel}</span> follow-up.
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
                    <div
                      role="alert"
                      className="px-3.5 py-2.5 rounded-[4px] bg-light-error-container text-light-on-error-container text-xs font-semibold"
                    >
                      {submitError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="support-requester" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Your Name
                      </label>
                      <input
                        id="support-requester"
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
                      <label htmlFor="support-company" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Organization
                      </label>
                      <input
                        id="support-company"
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
                      <label htmlFor="support-email" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Email Address
                      </label>
                      <input
                        id="support-email"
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
                      <label htmlFor="support-system" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Affected System
                      </label>
                      <select
                        id="support-system"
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
                    <label htmlFor="support-urgency" className="block text-xs font-semibold text-light-primary mb-1.5">
                      Priority Level
                    </label>
                    <select
                      id="support-urgency"
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value)}
                      className="w-full rounded-[4px] text-sm bg-white"
                    >
                      <option>Normal — Daily workflow affected</option>
                      <option>High — Key staff or device blocked</option>
                      <option>Urgent — System outage or payroll deadline</option>
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-light-primary mb-2">
                      Preferred Support Channel
                    </span>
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
                    <label htmlFor="support-description" className="block text-xs font-semibold text-light-primary mb-1.5">
                      Issue Description
                    </label>
                    <textarea
                      id="support-description"
                      required
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe what happened, any error message, or device model..."
                      className="w-full rounded-[4px] text-sm bg-white resize-none"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-light-on-surface-variant cursor-pointer">
                    <input
                      id="support-consent"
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
                    {submitting ? 'Creating Ticket...' : 'Create Support Ticket'}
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
