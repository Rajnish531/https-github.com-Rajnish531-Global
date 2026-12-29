import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { InteractiveCard } from '../components/InteractiveCard';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { SafeImage } from '../components/SafeImage';
import { ServiceIcon } from '../components/ServiceIcon';
import { useApp } from '../context/AppContext';
import { ALL_SERVICES, IMAGES } from '../data/siteData';

const ENGAGEMENT_TIERS = [
  {
    name: 'Web Development',
    badge: 'Fixed Scope • 2–4 Weeks',
    price: '₹18,000 – ₹65,000',
    usd: 'Approx. $250 – $850 USD',
    description:
      'Responsive business websites and focused e-commerce storefronts built for mobile speed, SEO structure, and lead capture.',
    features: [
      'Included: responsive UI, enquiry forms, on-page SEO & schema',
      'Revisions: 2 structured design revision rounds included',
      'Excluded: domain, hosting, paid stock photos & GST/taxes',
      'Support: 30-day post-launch bug-fix warranty included',
    ],
    cta: 'Request Web Estimate',
    dark: false,
  },
  {
    name: 'Custom Software Solutions',
    badge: 'Milestone Build • 4–12 Weeks',
    price: '₹65,000 – ₹4,50,000+',
    usd: 'Approx. $850 – $5,500+ USD',
    description:
      'Custom web applications, CRM/ERP workflows, mobile apps, school management suites, and business automation tailored to your rules.',
    features: [
      'Included: discovery, role-based UI, APIs & QA testing',
      'Revisions: milestone-based staging sign-offs (3 rounds)',
      'Excluded: SMS/gateway charges, biometric hardware & cloud bills',
      'Support: 60-day warranty; optional monthly maintenance plan',
    ],
    cta: 'Scope Custom Software',
    dark: true,
  },
  {
    name: 'Digital Growth & IT Support',
    badge: 'Monthly Retainer',
    price: '₹6,000 – ₹30,000 / mo',
    usd: 'Approx. $75 – $360 USD / mo',
    description:
      'Ethical technical SEO, local search optimization, content planning, security upkeep, and scheduled remote IT support.',
    features: [
      'Included: technical audits, updates, SSL/backup checks & tickets',
      'Revisions: monthly roadmap review & priority adjustments',
      'Excluded: paid ad spend budgets & major new code builds',
      'Support: business-hours remote SLA (cancellable before next cycle)',
    ],
    cta: 'Discuss Retainer',
    dark: false,
  },
];

export const ServicesPage: React.FC = () => {
  const { navigate, openDemoModal, pageOverrides } = useApp();
  const override = pageOverrides.services;

  const webServices = ALL_SERVICES.filter(
    (s) => s.id === 'website-dev' || s.id === 'ecommerce-dev'
  );
  const customSoftwareServices = ALL_SERVICES.filter(
    (s) =>
      s.id === 'custom-dev' ||
      s.id === 'crm-dev' ||
      s.id === 'erp-dev' ||
      s.id === 'mobile-dev' ||
      s.group === 'business'
  );
  const digitalAndSupport = ALL_SERVICES.filter(
    (s) => s.group === 'marketing' || s.group === 'support'
  );

  return (
    <div>
      {/* Hero */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5 animate-fade-up">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary">
              Our Services
            </p>
            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary">
              {override?.title || '15 Technology Services Under One Roof'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
              {override?.subtitle ||
                'From custom web platforms and ERP/CRM engineering to digital visibility and reliable online technical support, Global Infosoft builds solutions around your actual daily operations.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  override?.primaryBtnRoute ? navigate(override.primaryBtnRoute) : openDemoModal()
                }
                className="inline-flex items-center gap-2 px-6 py-3 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors"
              >
                {override?.primaryBtnLabel || 'Request Proposal'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate(override?.secondaryBtnRoute || 'support')}
                className="px-6 py-3 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
              >
                {override?.secondaryBtnLabel || 'Online Tech Support'}
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 animate-fade-up-delay">
            <div className="group aspect-[4/3] rounded-[8px] overflow-hidden border border-light-outline-variant/70 bg-light-surface-container-low shadow-sm">
              <SafeImage
                src={override?.heroImage || IMAGES.solutionCustomDev}
                alt="Global Infosoft custom software development and IT services"
                loading="eager"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Category 01: Web Development */}
      <section className="py-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
              Category 01
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              Web Development
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {webServices.map((svc, idx) => (
              <RevealOnScroll key={svc.id} delay={(idx % 3) * 85} className="h-full">
                <InteractiveCard
                  id={svc.id}
                  className="h-full bg-white border border-light-outline-variant/70 rounded-[8px] flex flex-col scroll-mt-24 hover:shadow-xl hover:border-light-secondary/70"
                >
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
                      <div className="w-10 h-10 rounded-[6px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                        <ServiceIcon name={svc.iconName} className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-bold text-light-primary mb-2">{svc.title}</h3>
                      <p className="text-sm text-light-on-surface-variant leading-relaxed">
                        {svc.fullDesc}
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
      </section>

      {/* Category 02: Custom Software Solutions */}
      <section className="py-16 bg-white border-y border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
                Category 02
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
                Custom Software Solutions &amp; Business Automation
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('products')}
              className="text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors"
            >
              View HRM &amp; Product Suites →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {customSoftwareServices.map((svc, idx) => (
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
                      <div className="w-10 h-10 rounded-[6px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center mb-3 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                        <ServiceIcon name={svc.iconName} className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-bold text-light-primary mb-2">{svc.title}</h3>
                      <p className="text-sm text-light-on-surface-variant leading-relaxed">
                        {svc.fullDesc}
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
      </section>

      {/* Category 03: Digital Growth & IT Support */}
      <section className="py-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
              Category 03
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              Digital Growth &amp; IT Support
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {digitalAndSupport.map((svc, idx) => (
              <RevealOnScroll key={svc.id} delay={idx * 95} className="h-full">
                <InteractiveCard
                  id={svc.id}
                  dark={svc.group === 'support'}
                  className={`h-full rounded-[8px] flex flex-col scroll-mt-24 hover:shadow-xl ${
                    svc.group === 'support'
                      ? 'bg-light-primary text-white hover:shadow-2xl'
                      : 'bg-white border border-light-outline-variant/70 hover:border-light-secondary/70'
                  }`}
                >
                  <div
                    className={`h-40 overflow-hidden ${
                      svc.group === 'support'
                        ? 'bg-light-primary-container'
                        : 'bg-light-surface-container-low'
                    }`}
                  >
                    <SafeImage
                      src={svc.bgImage}
                      alt={svc.title}
                      className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110 ${
                        svc.group === 'support' ? 'object-[center_20%]' : 'object-center'
                      }`}
                    />
                  </div>
                  <div className="relative overflow-hidden p-6 flex-1 flex flex-col justify-between">
                    <BrandWatermark
                      variant={svc.group === 'support' ? 'dark' : 'light'}
                      position="card"
                    />
                    <div className="relative z-10">
                      <div className="relative w-11 h-11 mb-4">
                        {svc.group === 'support' && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 rounded-[6px] border border-dark-secondary/60 animate-pulse-ring"
                          />
                        )}
                        <div
                          className={`relative w-11 h-11 rounded-[6px] flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${
                            svc.group === 'support'
                              ? 'bg-white/10 text-dark-secondary'
                              : 'bg-light-secondary-container text-light-on-secondary-container'
                          }`}
                        >
                          <ServiceIcon name={svc.iconName} className="w-5 h-5" />
                        </div>
                      </div>
                      <h3
                        className={`text-lg font-bold mb-2 ${
                          svc.group === 'support' ? 'text-white' : 'text-light-primary'
                        }`}
                      >
                        {svc.title}
                      </h3>
                      <p
                        className={`text-sm leading-relaxed ${
                          svc.group === 'support'
                            ? 'text-light-on-primary-container/85'
                            : 'text-light-on-surface-variant'
                        }`}
                      >
                        {svc.fullDesc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(svc.targetRoute, svc.targetAnchor)}
                      className={`relative z-10 mt-6 inline-flex items-center gap-1.5 text-xs font-bold self-start transition-colors ${
                        svc.group === 'support'
                          ? 'text-dark-secondary hover:text-white'
                          : 'text-light-secondary hover:text-light-primary'
                      }`}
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
      </section>

      {/* Engagement & Pricing */}
      <section className="py-16 lg:py-24 bg-white border-t border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Engagement &amp; Pricing
            </p>
            <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
              Flexible Engagement Models for Every Stage
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {ENGAGEMENT_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-[8px] p-7 flex flex-col justify-between border ${
                  tier.dark
                    ? 'bg-light-primary text-white border-light-primary shadow-md'
                    : 'bg-light-surface text-light-on-surface border-light-outline-variant/70'
                }`}
              >
                <div>
                  <span
                    className={`inline-block px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded-[4px] mb-4 ${
                      tier.dark
                        ? 'bg-white/15 text-dark-secondary'
                        : 'bg-light-secondary-container text-light-on-secondary-container'
                    }`}
                  >
                    {tier.badge}
                  </span>
                  <h3
                    className={`text-xl font-bold mb-1 ${
                      tier.dark ? 'text-white' : 'text-light-primary'
                    }`}
                  >
                    {tier.name}
                  </h3>
                  <div
                    className={`font-headline text-2xl font-semibold mb-1 tabular-nums ${
                      tier.dark ? 'text-dark-secondary' : 'text-light-secondary'
                    }`}
                  >
                    {tier.price}
                  </div>
                  <div
                    className={`text-xs font-medium mb-3 ${
                      tier.dark ? 'text-light-on-primary-container/75' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {tier.usd} • Indicative before GST / taxes
                  </div>
                  <p
                    className={`text-sm leading-relaxed mb-6 ${
                      tier.dark
                        ? 'text-light-on-primary-container/85'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    {tier.description}
                  </p>
                  <ul className="space-y-2.5 text-sm">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            tier.dark ? 'text-dark-secondary' : 'text-light-secondary'
                          }`}
                        />
                        <span className="text-xs leading-relaxed">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => openDemoModal(tier.name)}
                  className={`mt-8 w-full py-3 rounded-[4px] text-xs font-bold transition-colors ${
                    tier.dark
                      ? 'bg-white text-light-primary hover:bg-light-secondary-container'
                      : 'bg-light-primary text-white hover:bg-light-primary-container'
                  }`}
                >
                  {tier.cta}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-8 p-6 rounded-[8px] bg-light-surface border border-light-outline-variant grid grid-cols-1 md:grid-cols-4 gap-6 text-xs text-light-on-surface-variant leading-relaxed">
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Payment Milestones</h3>
              <p>Standard project billing: 40% kickoff advance, 40% staging approval, 20% final handover prior to production launch.</p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Hosting, Domain &amp; Taxes</h3>
              <p>Domain names, cloud/cPanel hosting, third-party APIs, SMS gateways, and applicable GST (India) are billed transparently outside base development fees.</p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Maintenance &amp; Support</h3>
              <p>Post-launch bug fixes are covered during the warranty period (30–60 days). Ongoing updates, backups, and changes are available via monthly retainer.</p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Refund Policy</h3>
              <p>Deposits may be refunded if project work has not begun. Completed milestones, approved designs, and delivered support cycles are non-refundable.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
