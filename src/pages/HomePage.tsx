import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Mail,
  MessageCircle,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { BrandWatermark } from '../components/BrandWatermark';
import { GlobalReachMap } from '../components/GlobalReachMap';
import { InteractiveCard } from '../components/InteractiveCard';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { SafeImage } from '../components/SafeImage';
import { ServiceIcon } from '../components/ServiceIcon';
import { TestimonialCard } from '../components/TestimonialCard';
import { useApp } from '../context/AppContext';
import {
  ALL_SERVICES,
  HRM_FEATURES,
  IMAGES,
  INDUSTRIES,
  PROCESS_STEPS,
  SELECTABLE_SERVICES,
  SOFTWARE_PRODUCTS,
  WHY_CHOOSE_PILLARS,
} from '../data/siteData';
import type { ContactChannel } from '../types';

type HrmTab = 'attendance' | 'payroll' | 'leaves';

const HRM_TAB_DATA: Record<
  HrmTab,
  {
    subtitle: string;
    metrics: { label: string; value: string; tone?: string }[];
    rows: { name: string; role: string; col3: string; status: string; statusClass: string }[];
    col3Label: string;
  }
> = {
  attendance: {
    subtitle: 'Synced Devices: Fingerprint, Face ID, Card',
    col3Label: 'Check-In',
    metrics: [
      { label: 'Present Today', value: '142' },
      { label: 'On Leave', value: '6' },
      { label: 'Late Alerts', value: '3', tone: 'text-warning' },
    ],
    rows: [
      {
        name: 'Rohan Mehta',
        role: 'Operations • Fingerprint',
        col3: '09:02 AM',
        status: 'On Time',
        statusClass: 'bg-success/10 text-success',
      },
      {
        name: 'Ananya Sharma',
        role: 'Accounts • Face ID',
        col3: '09:05 AM',
        status: 'On Time',
        statusClass: 'bg-success/10 text-success',
      },
      {
        name: 'Vikram Patel',
        role: 'Support • Card Scan',
        col3: '09:24 AM',
        status: 'Late',
        statusClass: 'bg-warning/10 text-warning',
      },
    ],
  },
  payroll: {
    subtitle: 'Monthly Payroll Run • December 2026 Cycle',
    col3Label: 'Net Pay',
    metrics: [
      { label: 'Processed', value: '148' },
      { label: 'Pending Review', value: '4', tone: 'text-warning' },
      { label: 'Deductions', value: 'Synced', tone: 'text-light-secondary' },
    ],
    rows: [
      {
        name: 'Rohan Mehta',
        role: 'Operations • 26 Days',
        col3: '₹64,200',
        status: 'Approved',
        statusClass: 'bg-success/10 text-success',
      },
      {
        name: 'Ananya Sharma',
        role: 'Accounts • 26 Days',
        col3: '₹58,800',
        status: 'Approved',
        statusClass: 'bg-success/10 text-success',
      },
      {
        name: 'Vikram Patel',
        role: 'Support • 25.5 Days',
        col3: '₹42,150',
        status: 'Review',
        statusClass: 'bg-warning/10 text-warning',
      },
    ],
  },
  leaves: {
    subtitle: 'Leave Requests & Balance Approvals',
    col3Label: 'Duration',
    metrics: [
      { label: 'Approved', value: '18' },
      { label: 'Pending', value: '3', tone: 'text-warning' },
      { label: 'Carry Forward', value: 'Active', tone: 'text-light-secondary' },
    ],
    rows: [
      {
        name: 'Rohan Mehta',
        role: 'Casual Leave • Q4 Balance',
        col3: '1 Day',
        status: 'Approved',
        statusClass: 'bg-success/10 text-success',
      },
      {
        name: 'Ananya Sharma',
        role: 'Planned Leave • Dec 29',
        col3: '2 Days',
        status: 'Pending',
        statusClass: 'bg-warning/10 text-warning',
      },
      {
        name: 'Vikram Patel',
        role: 'Comp-Off • Weekend Shift',
        col3: '1 Day',
        status: 'Approved',
        statusClass: 'bg-success/10 text-success',
      },
    ],
  },
};

const SECTION_ORDER_CLASSES = [
  'order-1',
  'order-2',
  'order-3',
  'order-4',
  'order-5',
  'order-6',
  'order-7',
  'order-8',
  'order-9',
  'order-10',
];

const HOME_TECHNOLOGIES = [
  'React & TypeScript',
  'Laravel & PHP',
  'Node.js & Express',
  'MySQL & PostgreSQL',
  'WordPress CMS',
  'Tailwind CSS',
  'REST APIs & Webhooks',
  'Biometric SDK Sync',
  'Cashfree / PayU / PayPal',
  'Linux & cPanel Hosting',
];

const HOME_FAQS = [
  {
    q: 'What types of businesses does Global Infosoft work with?',
    a: 'We partner with SMEs, schools, hotels, manufacturers, logistics teams, and corporate organizations in Jamshedpur, across India, and internationally in the UK, USA, Canada, Australia, and Europe.',
  },
  {
    q: 'Do you build custom CRM, ERP, and website solutions from scratch?',
    a: 'Yes. We engineer responsive business websites, e-commerce platforms, custom CRM/ERP workflows, and school or HRM management software tailored to your actual team processes and permissions.',
  },
  {
    q: 'Are your business certifications genuine and verifiable?',
    a: 'Yes. Our verified ISO 9001:2015, ISO 27001:2022, and ISO 20000-1:2018 certificates issued by Anglia Compliance Group are published uncropped on our About Us page for inspection.',
  },
  {
    q: 'How can we request a project estimate or talk to your team?',
    a: 'Submit the enquiry form below with your required service and brief project details, email info@globalinfosofts.com, or click Talk to an Expert to choose your preferred contact channel.',
  },
  {
    q: 'Do you provide ongoing maintenance and remote technical support after launch?',
    a: 'Yes. We offer structured online technical support, SSL and backup checks, security updates, and biometric device troubleshooting through our Online Technical Support Desk.',
  },
];

export const HomePage: React.FC = () => {
  const {
    navigate,
    openDemoModal,
    settings,
    portfolio,
    articles,
    addEnquiry,
    pageOverrides,
    homeSections,
    publicTestimonials,
  } = useApp();
  const featuredTestimonials = [...publicTestimonials]
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
    .slice(0, 3);
  const homeOverride = pageOverrides.home;
  const publishedArticles = articles.filter((a) => a.status !== 'Draft');

  const sectionCls = (id: string, base: string): string => {
    const idx = homeSections.findIndex((s) => s.id === id);
    if (idx === -1) return base;
    if (!homeSections[idx].visible) return `${base} hidden`;
    return `${base} ${SECTION_ORDER_CLASSES[idx] || 'order-10'}`;
  };
  const [hrmTab, setHrmTab] = useState<HrmTab>('attendance');

  const [enqName, setEnqName] = useState('');
  const [enqCompany, setEnqCompany] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqService, setEnqService] = useState(SELECTABLE_SERVICES[0]);
  const [enqChannel, setEnqChannel] = useState<ContactChannel>('Email');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqConsent, setEnqConsent] = useState(false);
  const [enqHoneypot, setEnqHoneypot] = useState('');
  const [enqError, setEnqError] = useState<string | null>(null);
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqRefId, setEnqRefId] = useState<string | null>(null);
  const [enqSubmitted, setEnqSubmitted] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const softwareServices = ALL_SERVICES.filter((s) => s.group === 'software');
  const marketingServices = ALL_SERVICES.filter((s) => s.group === 'marketing');
  const supportService = ALL_SERVICES.find((s) => s.group === 'support');
  const businessServices = ALL_SERVICES.filter((s) => s.group === 'business');

  const photoProducts = SOFTWARE_PRODUCTS.slice(0, 3);
  const compactProducts = SOFTWARE_PRODUCTS.slice(3);

  const photoIndustries = INDUSTRIES.slice(0, 6);
  const compactIndustries = INDUSTRIES.slice(6);

  const activeHrmData = HRM_TAB_DATA[hrmTab];

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enqSubmitting) return;
    setEnqError(null);

    if (enqHoneypot.trim()) {
      setEnqError('Submission rejected.');
      return;
    }
    const cleanName = enqName.trim();
    const cleanEmail = enqEmail.trim();
    const cleanPhone = enqPhone.trim();
    const cleanMsg = enqMessage.trim();
    if (cleanName.length < 2) {
      setEnqError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEnqError('Please provide a valid email address.');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      setEnqError('Please provide a valid phone or WhatsApp number.');
      return;
    }
    if (cleanMsg.length > 0 && cleanMsg.length < 10) {
      setEnqError('Please share at least 10 characters about your project requirements.');
      return;
    }
    if (!enqConsent) {
      setEnqError('Please agree to the Privacy Policy before submitting your enquiry.');
      return;
    }

    setEnqSubmitting(true);
    try {
      const resp = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          company: enqCompany.trim() || undefined,
          contact: cleanEmail,
          email: cleanEmail,
          phone: cleanPhone,
          service: enqService,
          channel: enqChannel,
          message:
            cleanMsg ||
            `Enquiry for ${enqService} via ${enqChannel}${enqCompany ? ` (${enqCompany})` : ''}.`,
          sourcePage: 'homepage',
          website: enqHoneypot,
        }),
      });
      const payload = (await resp.json().catch(() => ({}))) as {
        referenceId?: string;
        error?: string;
      };
      if (!resp.ok) {
        setEnqError(
          payload.error ||
            'Unable to save your enquiry right now. Please try again or reach us directly via email.'
        );
        return;
      }

      addEnquiry({
        contact: cleanName,
        company: enqCompany.trim() || undefined,
        email: cleanEmail,
        phone: cleanPhone,
        interest: enqService,
        channel: enqChannel,
        details: cleanMsg || undefined,
      });
      setEnqRefId(payload.referenceId || null);
      setEnqSubmitted(true);
      setEnqName('');
      setEnqCompany('');
      setEnqEmail('');
      setEnqPhone('');
      setEnqMessage('');
      setEnqConsent(false);
    } catch {
      setEnqError(
        'Could not reach the server to save your enquiry. Please check your connection and try again.'
      );
    } finally {
      setEnqSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col">
      {/* 1. MAIN BANNER */}
      <section className={sectionCls('hero', 'relative bg-white border-b border-light-outline-variant/50 overflow-hidden')}>
        <BrandWatermark variant="light" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-light-secondary-container text-light-on-secondary-container text-xs font-bold uppercase tracking-wider rounded-[4px]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Innovating Digital Future • ISO Certified</span>
              </div>
              <h1 className="font-headline font-semibold text-[34px] leading-[40px] sm:text-[46px] sm:leading-[52px] lg:text-[50px] lg:leading-[56px] text-light-primary tracking-tight">
                {homeOverride?.title ||
                  'Custom Software Development Company & Business Automation Solutions.'}
              </h1>
              <p className="text-base sm:text-body-lg text-light-on-surface-variant max-w-xl leading-relaxed">
                {homeOverride?.subtitle ||
                  'Global Infosoft is an India-based website development and offshore software development company building custom web applications, eCommerce stores, and CRM/ERP platforms for growing businesses in India, the USA, Canada, the UK, and the UAE.'}
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    homeOverride?.primaryBtnRoute
                      ? navigate(homeOverride.primaryBtnRoute)
                      : document
                          .getElementById('home-enquiry-form')
                          ?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors"
                >
                  {homeOverride?.primaryBtnLabel || 'Get a Free Project Estimate'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    homeOverride?.secondaryBtnRoute
                      ? navigate(homeOverride.secondaryBtnRoute)
                      : openDemoModal()
                  }
                  className="inline-flex items-center px-6 py-3.5 bg-white border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
                >
                  {homeOverride?.secondaryBtnLabel || 'Talk to an Expert'}
                </button>
              </div>
              <div className="pt-4 grid grid-cols-3 gap-6 border-t border-light-outline-variant/60 max-w-lg">
                <div>
                  <div className="font-headline font-bold text-2xl text-light-primary tabular-nums">
                    <AnimatedCounter target={15} suffix="+" />
                  </div>
                  <div className="text-xs text-light-on-surface-variant">IT &amp; Digital Services</div>
                </div>
                <div>
                  <div className="font-headline font-bold text-2xl text-light-primary tabular-nums">
                    <AnimatedCounter target={7} duration={950} />
                  </div>
                  <div className="text-xs text-light-on-surface-variant">Software Products</div>
                </div>
                <div>
                  <div className="font-headline font-bold text-2xl text-light-primary tabular-nums">
                    <AnimatedCounter target={3} duration={900} />
                  </div>
                  <div className="text-xs text-light-on-surface-variant">ISO Certifications</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('about', 'certifications')}
                className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-light-secondary hover:text-light-primary transition-colors pt-1"
              >
                <span>Verified ISO 9001:2015</span>
                <span aria-hidden="true">•</span>
                <span>ISO 27001:2022</span>
                <span aria-hidden="true">•</span>
                <span>ISO 20000-1:2018</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-6 relative animate-fade-up-delay space-y-3">
              {homeOverride?.heroImage ? (
                <div className="aspect-[4/3] rounded-[12px] overflow-hidden border border-light-outline-variant/70 shadow-lg bg-light-surface-container-low">
                  <SafeImage
                    src={homeOverride.heroImage}
                    alt={homeOverride.title || 'Global Infosoft'}
                    loading="eager"
                  />
                </div>
              ) : (
                <GlobalReachMap />
              )}
              <div className="flex flex-wrap items-center justify-center lg:justify-between gap-2 px-1 text-xs">
                <span className="font-semibold text-light-on-surface-variant">
                  Remote Delivery Pages:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { route: 'software-development-for-usa' as const, label: 'USA' },
                    { route: 'software-development-for-canada' as const, label: 'Canada' },
                    { route: 'software-development-for-uk' as const, label: 'UK' },
                    { route: 'software-development-for-uae' as const, label: 'UAE' },
                  ].map((m) => (
                    <a
                      key={m.route}
                      href={`#/${m.route}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(m.route);
                      }}
                      className="px-2.5 py-1 rounded-[4px] bg-light-surface border border-light-outline-variant/80 text-light-primary font-semibold hover:border-light-secondary hover:text-light-secondary transition-colors"
                    >
                      {m.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT GLOBAL INFOSOFT */}
      <section className={sectionCls('about', 'py-16 lg:py-24 bg-light-surface')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                About Global Infosoft
              </p>
              <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
                Practical Engineering Built Around Real Business Needs
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('about')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors self-start md:self-auto"
            >
              Read More About Us
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6">
              <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-2">
                01 • Overview
              </p>
              <h3 className="text-lg font-bold text-light-primary mb-2">Who We Are</h3>
              <p className="text-sm text-light-on-surface-variant leading-relaxed">
                A dedicated software and IT solutions partner helping businesses modernize websites,
                internal tools, workforce operations, and digital outreach with dependable technology.
              </p>
            </div>
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6">
              <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-2">
                02 • Focus
              </p>
              <h3 className="text-lg font-bold text-light-primary mb-2">What We Do</h3>
              <p className="text-sm text-light-on-surface-variant leading-relaxed">
                We develop corporate websites, ecommerce stores, custom ERP/CRM software, HRM &amp;
                payroll suites, mobile apps, digital marketing campaigns, and ongoing remote IT
                support.
              </p>
            </div>
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6">
              <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-2">
                03 • Purpose
              </p>
              <h3 className="text-lg font-bold text-light-primary mb-2">Our Mission</h3>
              <p className="text-sm text-light-on-surface-variant leading-relaxed">
                To deliver straightforward, well-structured software and technical support that
                removes manual bottlenecks and saves teams measurable time every day.
              </p>
            </div>
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6">
              <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-2">
                04 • Direction
              </p>
              <h3 className="text-lg font-bold text-light-primary mb-2">Our Vision</h3>
              <p className="text-sm text-light-on-surface-variant leading-relaxed">
                To be the trusted long-term technology partner for growing organizations looking for
                practical digital systems without unnecessary complexity.
              </p>
            </div>
            <div className="md:col-span-2 bg-light-primary text-white rounded-[8px] p-6 flex flex-col justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-dark-secondary mb-2">
                  05 • Methodology
                </p>
                <h3 className="text-lg font-bold mb-2">Our Approach</h3>
                <p className="text-sm text-light-on-primary-container/85 leading-relaxed max-w-2xl">
                  We listen carefully to your real-world workflow first, design clear user screens
                  before coding, implement smoothly with staff training, and remain available for
                  reliable online technical support after launch.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-secondary-container transition-colors"
                >
                  Explore Company Profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-white/30 text-white text-xs font-semibold rounded-[4px] hover:bg-white/10 transition-colors"
                >
                  Speak With Our Team
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OUR SERVICES (15 TOTAL) */}
      <section className={sectionCls('services', 'py-16 lg:py-24 bg-white border-y border-light-outline-variant/50')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Our Services
              </p>
              <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
                Complete Software, Digital &amp; Technical Support Services
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('services')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors self-start md:self-auto"
            >
              View All Services &amp; Pricing
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Group A: Software Development (6) */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant mb-5 pb-2 border-b border-light-outline-variant/50">
              A. Software Development (6)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {softwareServices.map((svc, idx) => (
                <RevealOnScroll key={svc.id} delay={(idx % 3) * 85} className="h-full">
                  <InteractiveCard className="h-full bg-light-surface border border-light-outline-variant/70 rounded-[8px] flex flex-col hover:shadow-xl hover:border-light-secondary/70">
                    <div className="h-40 bg-light-surface-container-low overflow-hidden">
                      <SafeImage
                        src={svc.bgImage}
                        alt={svc.title}
                        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-110"
                      />
                    </div>
                    <div className="relative overflow-hidden p-6 flex-1 flex flex-col justify-between">
                      <BrandWatermark variant="light" position="card" />
                      <div className="relative z-10">
                        <div className="w-11 h-11 rounded-[6px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                          <ServiceIcon name={svc.iconName} className="w-5 h-5" />
                        </div>
                        <h4 className="text-lg font-bold text-light-primary mb-2">{svc.title}</h4>
                        <p className="text-sm text-light-on-surface-variant leading-relaxed">
                          {svc.shortDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(svc.targetRoute, svc.targetAnchor)}
                        className="relative z-10 mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                      >
                        <span>{svc.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5 animate-bounce-x" />
                      </button>
                    </div>
                  </InteractiveCard>
                </RevealOnScroll>
              ))}
            </div>
          </div>

          {/* Group B: Digital Marketing (2) + Group C: Technical Support (1) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 flex flex-col gap-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant pb-2 border-b border-light-outline-variant/50">
                B. Digital Marketing &amp; Search Visibility (2)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
                {marketingServices.map((svc, idx) => (
                  <RevealOnScroll key={svc.id} delay={idx * 95} className="h-full">
                    <InteractiveCard className="h-full bg-light-surface border border-light-outline-variant/70 rounded-[8px] flex flex-col hover:shadow-xl hover:border-light-secondary/70">
                      <div className="h-44 bg-light-surface-container-low overflow-hidden">
                        <SafeImage
                          src={svc.bgImage}
                          alt={svc.title}
                          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-110"
                        />
                      </div>
                      <div className="relative overflow-hidden p-6 flex-1 flex flex-col justify-between">
                        <BrandWatermark variant="light" position="card" />
                        <div className="relative z-10">
                          <div className="w-11 h-11 rounded-[6px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                            <ServiceIcon name={svc.iconName} className="w-5 h-5" />
                          </div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                            {svc.kicker}
                          </p>
                          <h4 className="text-lg font-bold text-light-primary mb-2">{svc.title}</h4>
                          <p className="text-sm text-light-on-surface-variant leading-relaxed">
                            {svc.shortDesc}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(svc.targetRoute, svc.targetAnchor)}
                          className="relative z-10 mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                        >
                          <span>{svc.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 animate-bounce-x" />
                        </button>
                      </div>
                    </InteractiveCard>
                  </RevealOnScroll>
                ))}
              </div>
            </div>

            {supportService && (
              <div className="lg:col-span-4 flex flex-col gap-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant pb-2 border-b border-light-outline-variant/50">
                  C. Technical Support (1)
                </h3>
                <RevealOnScroll delay={190} className="flex-1">
                  <InteractiveCard dark className="h-full bg-light-primary text-white rounded-[8px] flex flex-col hover:shadow-2xl">
                    <div className="h-44 bg-light-primary-container overflow-hidden">
                      <SafeImage
                        src={supportService.bgImage}
                        alt={supportService.title}
                        className="w-full h-full object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-110"
                      />
                    </div>
                    <div className="relative overflow-hidden p-6 flex-1 flex flex-col justify-between">
                      <BrandWatermark variant="dark" position="card" />
                      <div className="relative z-10">
                        <div className="relative w-11 h-11 mb-4">
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 rounded-[6px] border border-dark-secondary/60 animate-pulse-ring"
                          />
                          <div className="relative w-11 h-11 rounded-[6px] bg-white/10 text-dark-secondary flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                            <ServiceIcon name={supportService.iconName} className="w-5 h-5" />
                          </div>
                        </div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-dark-secondary mb-1">
                          {supportService.kicker}
                        </p>
                        <h4 className="text-xl font-bold mb-2">{supportService.title}</h4>
                        <p className="text-sm text-light-on-primary-container/85 leading-relaxed">
                          {supportService.shortDesc}
                        </p>
                      </div>
                      <div className="relative z-10 mt-6 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => navigate('support')}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-secondary-container transition-colors"
                        >
                          <span>{supportService.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 animate-bounce-x" />
                        </button>
                      </div>
                    </div>
                  </InteractiveCard>
                </RevealOnScroll>
              </div>
            )}
          </div>

          {/* Group D: Business Management Software (6) */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant mb-5 pb-2 border-b border-light-outline-variant/50">
              D. Business Management Software (6)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {businessServices.map((svc, idx) => (
                <RevealOnScroll key={svc.id} delay={(idx % 3) * 85} className="h-full">
                  <InteractiveCard className="h-full bg-light-surface-container-low border border-light-outline-variant/60 rounded-[8px] flex flex-col hover:shadow-xl hover:border-light-secondary/70">
                    <div className="h-36 bg-light-surface-container overflow-hidden">
                      <SafeImage
                        src={svc.bgImage}
                        alt={svc.title}
                        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-110"
                      />
                    </div>
                    <div className="relative overflow-hidden p-5 flex-1 flex items-start gap-4">
                      <BrandWatermark variant="light" position="card" />
                      <div className="relative z-10 w-10 h-10 rounded-[6px] bg-white border border-light-outline-variant/70 text-light-secondary flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                        <ServiceIcon name={svc.iconName} className="w-5 h-5" />
                      </div>
                      <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between h-full">
                        <div>
                          <h4 className="text-base font-bold text-light-primary mb-1">{svc.title}</h4>
                          <p className="text-xs text-light-on-surface-variant leading-relaxed mb-3">
                            {svc.shortDesc}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(svc.targetRoute, svc.targetAnchor)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                        >
                          <span>{svc.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 animate-bounce-x" />
                        </button>
                      </div>
                    </div>
                  </InteractiveCard>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. OUR SOFTWARE PRODUCTS (HRM + 6) */}
      <section className={sectionCls('products', 'py-16 lg:py-24 bg-light-surface')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Our Software Products
              </p>
              <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
                Ready-to-Deploy Business Management Software
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('products')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors self-start md:self-auto"
            >
              View All 7 Products &amp; Plans
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Product 01: HRM & Payroll + Interactive Desktop Mockup */}
          <div className="bg-white border border-light-outline-variant rounded-[8px] overflow-hidden shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-light-outline-variant/60">
                <div>
                  <span className="inline-block px-2.5 py-1 bg-light-secondary-container text-light-on-secondary-container text-[11px] font-bold uppercase tracking-wider rounded-[4px] mb-3">
                    Product 01 • Featured Suite
                  </span>
                  <h3 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary mb-3">
                    HRM &amp; Payroll Management Software
                  </h3>
                  <p className="text-sm text-light-on-surface-variant leading-relaxed mb-5">
                    Centralize employee records, biometric attendance devices, shift tracking, leave
                    approvals, and automated monthly payroll processing in one clean platform.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {HRM_FEATURES.map((feat) => (
                      <div key={feat} className="flex items-center gap-2 text-xs font-medium text-light-on-surface">
                        <Check className="w-4 h-4 text-light-secondary shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => openDemoModal('HRM & Payroll Management Software')}
                    className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                  >
                    Get Instant Contact
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('products', 'hrm-payroll')}
                    className="px-5 py-2.5 border border-light-outline-variant text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
                  >
                    Full Product Details
                  </button>
                </div>
              </div>

              {/* Interactive Desktop Monitor Preview */}
              <div className="lg:col-span-7 bg-light-surface-container-low p-6 sm:p-8 flex items-center justify-center">
                <div className="w-full max-w-2xl bg-white border border-light-outline-variant rounded-[8px] shadow-md overflow-hidden">
                  <div className="bg-light-primary px-4 py-2.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-white/30" />
                      <span className="w-2.5 h-2.5 rounded-full bg-white/30" />
                      <span className="w-2.5 h-2.5 rounded-full bg-white/30" />
                      <span className="ml-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white/95">
                        <span className="w-4 h-4 rounded-[3px] bg-white p-[1px] inline-flex items-center justify-center shrink-0">
                          <img
                            src={IMAGES.logo}
                            alt=""
                            className="w-full h-full object-contain"
                          />
                        </span>
                        Global Infosoft • HRM Workspace
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-dark-secondary">Preview UI</span>
                  </div>

                  <div className="border-b border-light-outline-variant/60 px-4 pt-3 flex items-center gap-2 bg-light-surface-container-low/50">
                    {(['attendance', 'payroll', 'leaves'] as HrmTab[]).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setHrmTab(tab)}
                        className={`px-4 py-2 text-xs font-bold capitalize border-b-2 transition-colors ${
                          hrmTab === tab
                            ? 'border-light-secondary text-light-secondary bg-white rounded-t-[4px]'
                            : 'border-transparent text-light-on-surface-variant hover:text-light-primary'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <div className="p-5 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-light-on-surface-variant">
                        {activeHrmData.subtitle}
                      </p>
                      <span className="px-2 py-0.5 rounded-[4px] bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold">
                        Sample Preview Data
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {activeHrmData.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="p-3 bg-light-surface border border-light-outline-variant/60 rounded-[6px]"
                        >
                          <div className="text-[11px] text-light-on-surface-variant font-medium">
                            {m.label}
                          </div>
                          <div
                            className={`text-xl font-headline font-bold tabular-nums mt-0.5 ${
                              m.tone || 'text-light-primary'
                            }`}
                          >
                            {m.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="overflow-x-auto border border-light-outline-variant/60 rounded-[6px]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                          <tr>
                            <th className="py-2.5 px-3 font-semibold">Employee</th>
                            <th className="py-2.5 px-3 font-semibold">{activeHrmData.col3Label}</th>
                            <th className="py-2.5 px-3 font-semibold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant/40">
                          {activeHrmData.rows.map((row) => (
                            <tr key={row.name} className="bg-white">
                              <td className="py-2.5 px-3">
                                <div className="font-semibold text-light-primary">{row.name}</div>
                                <div className="text-[11px] text-light-on-surface-variant">
                                  {row.role}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-light-on-surface tabular-nums">
                                {row.col3}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-semibold ${row.statusClass}`}
                                >
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Photo Product Cards (School, Hotel, Warehouse) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {photoProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden">
                  <SafeImage src={prod.image || ''} alt={prod.imageAlt || prod.title} />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                      {prod.category}
                    </p>
                    <h4 className="text-lg font-bold text-light-primary mb-2">{prod.title}</h4>
                    <p className="text-sm text-light-on-surface-variant leading-relaxed">
                      {prod.description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between pt-4 border-t border-light-outline-variant/40">
                    <button
                      type="button"
                      onClick={() => navigate('products', prod.id)}
                      className="text-xs font-bold text-light-secondary hover:text-light-primary transition-colors"
                    >
                      View Details →
                    </button>
                    <button
                      type="button"
                      onClick={() => openDemoModal(prod.title)}
                      className="text-xs font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors"
                    >
                      Instant Contact
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 3 Compact Surface Product Cards (Parking, Travel, Restaurant) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {compactProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-[8px] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                      {prod.category}
                    </span>
                    <div className="w-9 h-9 rounded-[6px] bg-white border border-light-outline-variant/60 text-light-primary flex items-center justify-center">
                      <ServiceIcon name={prod.iconName} className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className="text-lg font-bold text-light-primary mb-2">{prod.title}</h4>
                  <p className="text-sm text-light-on-surface-variant leading-relaxed">
                    {prod.description}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-light-outline-variant/40 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => navigate('products', prod.id)}
                    className="text-xs font-bold text-light-secondary hover:text-light-primary transition-colors"
                  >
                    View Details →
                  </button>
                  <span className="text-[11px] font-medium text-light-on-surface-variant">
                    {prod.badgeTitle}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE GLOBAL INFOSOFT (7 PILLARS) */}
      <section className={sectionCls('why', 'py-16 lg:py-24 bg-white border-y border-light-outline-variant/50')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Why Choose Us
            </p>
            <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
              Why Choose Global Infosoft?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.title}
                className={`border border-light-outline-variant/70 rounded-[8px] p-6 ${
                  pillar.spanFull
                    ? 'md:col-span-2 lg:col-span-3 bg-light-secondary-container/35 border-light-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-6'
                    : 'bg-light-surface'
                }`}
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-light-secondary">
                    0{idx + 1}
                  </span>
                  <h3 className="text-lg font-bold text-light-primary mt-1 mb-2">{pillar.title}</h3>
                  <p className="text-sm text-light-on-surface-variant leading-relaxed max-w-2xl">
                    {pillar.description}
                  </p>
                </div>
                {pillar.spanFull && (
                  <button
                    type="button"
                    onClick={() => openDemoModal()}
                    className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors shrink-0 self-start sm:self-center"
                  >
                    Get Instant Contact
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. INDUSTRIES WE SERVE (9 SECTORS) */}
      <section className={sectionCls('industries', 'py-16 lg:py-24 bg-light-surface')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Industries We Serve
              </p>
              <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
                Software Tailored for 9 Key Business Sectors
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('industries')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors self-start md:self-auto"
            >
              Explore All 9 Sectors
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {photoIndustries.map((ind) => (
              <div
                key={ind.id}
                className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-light-surface-container-low">
                  <SafeImage src={ind.image} alt={ind.imageAlt} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-light-primary mb-1.5">
                      {ind.homeTitle}
                    </h3>
                    <p className="text-xs text-light-on-surface-variant leading-relaxed">
                      {ind.homeDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(ind.targetRoute, ind.targetAnchor)}
                    className="mt-4 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                  >
                    {ind.linkLabel}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {compactIndustries.map((ind) => (
              <div
                key={ind.id}
                className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-[8px] p-5 flex flex-col justify-between"
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                    {ind.category}
                  </p>
                  <h3 className="text-base font-bold text-light-primary mb-1.5">{ind.homeTitle}</h3>
                  <p className="text-xs text-light-on-surface-variant leading-relaxed">
                    {ind.homeDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(ind.targetRoute, ind.targetAnchor)}
                  className="mt-4 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                >
                  {ind.linkLabel}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. OUR WORKING PROCESS (DARK NAVY BAND) */}
      <section className={sectionCls('process', 'relative overflow-hidden py-16 lg:py-24 bg-light-primary text-white')}>
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-2">
              Our Working Process
            </p>
            <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-white">
              A Clear 4-Step Delivery Framework
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROCESS_STEPS.map((item) => (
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

      {/* 8. OUR PORTFOLIO */}
      <section className={sectionCls('portfolio', 'py-16 lg:py-24 bg-white border-b border-light-outline-variant/50')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Our Portfolio
              </p>
              <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
                Demonstration Showcases &amp; Solution Architectures
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('portfolio')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors self-start md:self-auto"
            >
              View Full Portfolio
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {portfolio.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="bg-light-surface border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden">
                  <SafeImage src={item.image} alt={item.imageAlt} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                        {item.kicker}
                      </span>
                      <span className="px-2 py-0.5 bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold rounded-[4px]">
                        {item.tag}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-light-primary mb-2">{item.title}</h3>
                    <p className="text-xs text-light-on-surface-variant leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Technologies & Honest Reviews Notice */}
          <div className="mt-14 pt-12 border-t border-light-outline-variant/60 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Technologies We Build With
              </p>
              <h3 className="font-headline font-semibold text-2xl text-light-primary mb-4">
                Proven, Maintainable Engineering Stack
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {HOME_TECHNOLOGIES.map((tech) => (
                  <span
                    key={tech}
                    className="px-3.5 py-2 rounded-[6px] bg-light-surface border border-light-outline-variant text-xs font-semibold text-light-on-surface"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
            <div className="lg:col-span-5 p-6 rounded-[10px] bg-light-surface border border-light-outline-variant">
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Client Feedback &amp; Transparency
              </p>
              <h3 className="font-headline font-semibold text-lg text-light-primary mb-2">
                Verified Reviews Only
              </h3>
              <p className="text-xs text-light-on-surface-variant leading-relaxed mb-4">
                Global Infosoft welcomes feedback from individual, personal, and business customers
                alike — never fabricated quotes or star ratings. Reviews appear live once submitted
                with consent and approved by our team.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('feedback')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-light-primary text-white text-xs font-bold hover:bg-light-primary-container transition-colors cursor-pointer"
                >
                  Share Your Feedback
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('about', 'certifications')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-light-primary hover:text-light-secondary transition-colors cursor-pointer"
                >
                  Inspect ISO Certificates
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Approved Customer Testimonials Showcase (shown only when real approved reviews exist) */}
          {featuredTestimonials.length > 0 && (
            <div className="mt-14 pt-12 border-t border-light-outline-variant/60">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                    Customer Voices
                  </p>
                  <h3 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                    Approved Feedback From Individuals &amp; Businesses
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('feedback')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-light-primary hover:text-light-secondary transition-colors cursor-pointer shrink-0"
                >
                  View All &amp; Leave a Review
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredTestimonials.map((item) => (
                  <TestimonialCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          )}

          {/* FAQs Accordion */}
          <div id="home-faqs" className="mt-14 pt-12 border-t border-light-outline-variant/60">
            <div className="max-w-2xl mb-8">
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Frequently Asked Questions
              </p>
              <h3 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                Clear Answers Before You Start
              </h3>
            </div>
            <div className="space-y-3 max-w-4xl">
              {HOME_FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.q}
                    className="rounded-[8px] bg-light-surface border border-light-outline-variant overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-light-primary hover:bg-light-surface-container-low/60 transition-colors"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-light-secondary transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 pt-2 border-t border-light-outline-variant/50 text-sm text-light-on-surface-variant leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. CLIENT ENQUIRY SECTION */}
      <section id="home-enquiry-form" className={sectionCls('cta', 'py-16 lg:py-24 bg-light-surface')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                  Client Enquiry
                </p>
                <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary mb-3">
                  Discuss Your Software or IT Requirement
                </h2>
                <p className="text-sm text-light-on-surface-variant leading-relaxed">
                  Share your project goals or choose a direct channel below to connect with the
                  Global Infosoft team.
                </p>
              </div>

              <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-6 space-y-4">
                <h3 className="text-sm font-bold text-light-primary uppercase tracking-wider">
                  Direct Contact Options
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-light-primary">Email</div>
                      {settings.email && !(settings.email.startsWith('[') && settings.email.endsWith(']')) ? (
                        <a
                          href={`mailto:${settings.email.trim()}`}
                          className="text-xs text-light-secondary underline underline-offset-2 hover:text-light-primary transition-colors"
                        >
                          {settings.email}
                        </a>
                      ) : (
                        <div className="text-xs text-light-on-surface-variant">{settings.email}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MessageCircle className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-light-primary">WhatsApp</div>
                      {settings.whatsapp &&
                      !(settings.whatsapp.startsWith('[') && settings.whatsapp.endsWith(']')) &&
                      settings.whatsapp.replace(/\D/g, '').length >= 7 ? (
                        <a
                          href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-light-secondary underline underline-offset-2 hover:text-light-primary transition-colors"
                        >
                          {settings.whatsapp}
                        </a>
                      ) : (
                        <div className="text-xs text-light-on-surface-variant">
                          {settings.whatsapp}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Video className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-light-primary">
                        Online Video Call
                      </div>
                      {settings.videoCallLink && /^https?:\/\//i.test(settings.videoCallLink.trim()) ? (
                        <a
                          href={settings.videoCallLink.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-light-secondary underline underline-offset-2 hover:text-light-primary transition-colors break-all"
                        >
                          {settings.videoCallLink}
                        </a>
                      ) : (
                        <div className="text-xs text-light-on-surface-variant">
                          {settings.videoCallLink}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CalendarClock className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-light-primary">Support Hours</div>
                      <div className="text-xs text-light-on-surface-variant">
                        {settings.supportHours}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white border border-light-outline-variant rounded-[8px] p-6 sm:p-8 shadow-xs">
                {enqSubmitted ? (
                  <div className="py-10 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h3 className="text-2xl font-bold text-light-primary">Enquiry Submitted</h3>
                    {enqRefId && (
                      <p className="font-mono text-xs font-semibold text-light-secondary">
                        Reference ID: {enqRefId}
                      </p>
                    )}
                    <p className="text-sm text-light-on-surface-variant max-w-md mx-auto">
                      Thank you for reaching out. Your enquiry has been logged in the Admin Panel
                      under <span className="font-semibold text-light-primary">{enqChannel}</span>{' '}
                      follow-up.
                    </p>
                    <button
                      type="button"
                      onClick={() => setEnqSubmitted(false)}
                      className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                    >
                      Send Another Enquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleEnquirySubmit} className="space-y-4">
                    {/* Honeypot field to block automated spam bots */}
                    <div aria-hidden="true" className="hidden">
                      <label htmlFor="home-enq-website">Website</label>
                      <input
                        id="home-enq-website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={enqHoneypot}
                        onChange={(e) => setEnqHoneypot(e.target.value)}
                      />
                    </div>
                    {enqError && (
                      <div
                        role="alert"
                        className="px-3.5 py-2.5 rounded-[4px] bg-light-error-container text-light-on-error-container text-xs font-semibold"
                      >
                        {enqError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="home-enq-name" className="block text-xs font-semibold text-light-primary mb-1.5">
                          Full Name
                        </label>
                        <input
                          id="home-enq-name"
                          required
                          type="text"
                          autoComplete="name"
                          value={enqName}
                          onChange={(e) => setEnqName(e.target.value)}
                          placeholder="Your name"
                          className="w-full rounded-[4px] text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="home-enq-company" className="block text-xs font-semibold text-light-primary mb-1.5">
                          Company / Organization
                        </label>
                        <input
                          id="home-enq-company"
                          type="text"
                          autoComplete="organization"
                          value={enqCompany}
                          onChange={(e) => setEnqCompany(e.target.value)}
                          placeholder="Optional"
                          className="w-full rounded-[4px] text-sm bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="home-enq-email" className="block text-xs font-semibold text-light-primary mb-1.5">
                          Email Address
                        </label>
                        <input
                          id="home-enq-email"
                          required
                          type="email"
                          autoComplete="email"
                          value={enqEmail}
                          onChange={(e) => setEnqEmail(e.target.value)}
                          placeholder="you@company.com"
                          className="w-full rounded-[4px] text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label htmlFor="home-enq-phone" className="block text-xs font-semibold text-light-primary mb-1.5">
                          Phone / WhatsApp
                        </label>
                        <input
                          id="home-enq-phone"
                          required
                          type="tel"
                          autoComplete="tel"
                          value={enqPhone}
                          onChange={(e) => setEnqPhone(e.target.value)}
                          placeholder="+91 ..."
                          className="w-full rounded-[4px] text-sm bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="home-enq-service" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Service or Software Interest
                      </label>
                      <select
                        id="home-enq-service"
                        value={enqService}
                        onChange={(e) => setEnqService(e.target.value)}
                        className="w-full rounded-[4px] text-sm bg-white"
                      >
                        {SELECTABLE_SERVICES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-light-primary mb-2">
                        Preferred Contact Channel
                      </span>
                      <div className="flex flex-wrap gap-4 text-sm">
                        {(['Email', 'WhatsApp', 'Video Call'] as ContactChannel[]).map((ch) => (
                          <label
                            key={ch}
                            className="inline-flex items-center gap-2 cursor-pointer text-light-on-surface"
                          >
                            <input
                              type="radio"
                              name="home-channel"
                              checked={enqChannel === ch}
                              onChange={() => setEnqChannel(ch)}
                            />
                            <span className="text-xs font-semibold">{ch}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="home-enq-message" className="block text-xs font-semibold text-light-primary mb-1.5">
                        Project Details
                      </label>
                      <textarea
                        id="home-enq-message"
                        rows={3}
                        value={enqMessage}
                        onChange={(e) => setEnqMessage(e.target.value)}
                        placeholder="Tell us about your requirements..."
                        className="w-full rounded-[4px] text-sm bg-white resize-none"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-light-on-surface-variant cursor-pointer">
                      <input
                        id="home-enq-consent"
                        type="checkbox"
                        checked={enqConsent}
                        onChange={(e) => setEnqConsent(e.target.checked)}
                        required
                        className="mt-0.5 shrink-0"
                      />
                      <span>
                        I agree that Global Infosoft may use these details solely to respond to my
                        enquiry under the{' '}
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
                      disabled={enqSubmitting}
                      className="w-full sm:w-auto px-7 py-3 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors disabled:opacity-60"
                    >
                      {enqSubmitting ? 'Sending Enquiry...' : 'Get a Free Project Estimate'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. BLOG & ARTICLES (TOP 3) */}
      <section className={sectionCls('blog', 'py-16 lg:py-24 bg-white border-t border-light-outline-variant/50')}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                Blog &amp; Insights
              </p>
              <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
                Practical Guides for Business Software &amp; IT
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('blog')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors self-start md:self-auto"
            >
              Read All Articles
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {publishedArticles.slice(0, 3).map((article) => (
              <article
                key={article.id}
                className="bg-light-surface border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-light-surface-container-low">
                  <SafeImage src={article.image} alt={article.imageAlt} />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-light-on-surface-variant mb-2">
                      <span className="text-light-secondary uppercase tracking-wider font-bold">
                        {article.categoryLabel}
                      </span>
                      <span>{article.date}</span>
                    </div>
                    <h3 className="text-base font-bold text-light-primary mb-2 leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-xs text-light-on-surface-variant leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(article.targetRoute, article.targetAnchor)}
                    className="mt-5 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                  >
                    {article.ctaLabel}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
