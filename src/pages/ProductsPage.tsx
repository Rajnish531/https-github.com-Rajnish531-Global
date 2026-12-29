import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { ServiceIcon } from '../components/ServiceIcon';
import { useApp } from '../context/AppContext';
import { HRM_FEATURES, IMAGES, SOFTWARE_PRODUCTS } from '../data/siteData';

const LICENSE_PLANS = [
  {
    name: 'Single Branch Plan',
    badge: 'Standard Setup',
    price: '₹15,000 – ₹35,000',
    usd: 'Approx. $200 – $450 USD • One-time setup / annual renewal quoted',
    description: 'Best for individual offices, schools, hotels, or single warehouse sites.',
    features: [
      'One chosen software module & standard configuration',
      'Initial master data import & staff onboarding session',
      'Excluded: custom feature builds, hosting & GST/taxes',
      '30-day warranty; optional annual support renewal',
    ],
    cta: 'Request License Quote',
    dark: false,
  },
  {
    name: 'Business Suite Plan',
    badge: 'Most Popular',
    price: '₹45,000 – ₹1,20,000',
    usd: 'Approx. $550 – $1,500 USD • Indicative annual/custom license',
    description:
      'Multi-branch deployment with biometric integration, payroll reports, and priority care.',
    features: [
      'HRM, Payroll & biometric device sync configuration',
      'Role-based multi-branch dashboards & exports',
      'Excluded: physical biometric devices & third-party SMS costs',
      'Business-hours remote ticket & video call support',
    ],
    cta: 'Get Instant Contact',
    dark: true,
  },
  {
    name: 'Custom Deployment',
    badge: 'Enterprise Scope',
    price: 'Custom Proposal',
    usd: 'Scoped in INR or USD after requirements review',
    description: 'On-premise or private cloud installs tailored with bespoke ERP/CRM workflows.',
    features: [
      'Custom modules, approval rules & milestone sign-offs',
      'Legacy Excel / database migration planning',
      'Dedicated maintenance & SLA terms agreed in writing',
      '40 / 40 / 20 milestone billing; refunds only prior to kickoff',
    ],
    cta: 'Talk to Solutions Team',
    dark: false,
  },
];

export const ProductsPage: React.FC = () => {
  const { navigate, openDemoModal, pageOverrides } = useApp();
  const override = pageOverrides.products;

  const photoProducts = SOFTWARE_PRODUCTS.slice(0, 3);
  const compactProducts = SOFTWARE_PRODUCTS.slice(3);

  return (
    <div>
      {/* Header */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Our Software Products
            </p>
            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary mb-4">
              {override?.title || '7 Practical Business Software Products'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
              {override?.subtitle ||
                'Proven, easy-to-learn software suites built to streamline HR & payroll, schools, hotels, warehouses, parking facilities, travel agencies, and restaurants.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(override?.primaryBtnRoute || 'payments')}
              className="px-5 py-3 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
            >
              {override?.primaryBtnLabel || 'Pay License Invoice'}
            </button>
          </div>
        </div>
      </section>

      {/* Product 01: HRM & Payroll Detailed Row */}
      <section id="hrm-payroll" className="py-16 bg-light-surface scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-light-outline-variant rounded-[8px] overflow-hidden shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
                <div>
                  <span className="inline-block px-2.5 py-1 bg-light-secondary-container text-light-on-secondary-container text-[11px] font-bold uppercase tracking-wider rounded-[4px] mb-3">
                    Product 01 • Flagship Platform
                  </span>
                  <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary mb-3">
                    HRM &amp; Payroll Management Software
                  </h2>
                  <p className="text-sm text-light-on-surface-variant leading-relaxed mb-6">
                    Manage your full workforce lifecycle with direct integration for fingerprint,
                    face recognition, and card-based attendance devices — feeding clean daily logs
                    straight into monthly payroll and leave reporting.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {HRM_FEATURES.map((feat) => (
                      <div key={feat} className="flex items-center gap-2 text-xs font-semibold text-light-on-surface">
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
                    className="inline-flex items-center gap-2 px-6 py-3 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors"
                  >
                    Get Instant Contact
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('payments')}
                    className="px-5 py-3 border border-light-outline-variant text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
                  >
                    Purchase License
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 bg-light-surface-container-low min-h-[280px]">
                <SafeImage
                  src={IMAGES.solutionAttendance}
                  alt="Biometric attendance device integrated with Global Infosoft HRM and Payroll"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Products 2–7 Grid */}
      <section className="py-16 bg-white border-y border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
              Industry Suites
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              Specialized Management Software (Products 02 – 07)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {photoProducts.map((prod, idx) => (
              <div
                key={prod.id}
                id={prod.id}
                className="bg-light-surface border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col scroll-mt-24"
              >
                <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden">
                  <SafeImage src={prod.image || ''} alt={prod.imageAlt || prod.title} />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                      Product 0{idx + 2} • {prod.category}
                    </span>
                    <h3 className="text-lg font-bold text-light-primary mt-1 mb-2">{prod.title}</h3>
                    <p className="text-sm text-light-on-surface-variant leading-relaxed">
                      {prod.description}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-light-outline-variant/50 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => openDemoModal(prod.title)}
                      className="text-xs font-bold text-light-secondary hover:text-light-primary transition-colors"
                    >
                      Get Instant Contact →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('payments')}
                      className="text-xs font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors"
                    >
                      Pay Online
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {compactProducts.map((prod) => (
              <div
                key={prod.id}
                id={prod.id}
                className="bg-light-surface-container-low border border-light-outline-variant/60 rounded-[8px] p-6 flex flex-col justify-between scroll-mt-24"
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
                  <h3 className="text-lg font-bold text-light-primary mb-2">{prod.title}</h3>
                  <p className="text-sm text-light-on-surface-variant leading-relaxed">
                    {prod.description}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-light-outline-variant/50 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => openDemoModal(prod.title)}
                    className="text-xs font-bold text-light-secondary hover:text-light-primary transition-colors"
                  >
                    Get Instant Contact →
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

      {/* Plans & Licensing */}
      <section className="py-16 lg:py-24 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Plans &amp; Licensing
            </p>
            <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-light-primary">
              Clear Software Licensing Options
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {LICENSE_PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-[8px] p-7 flex flex-col justify-between border ${
                  plan.dark
                    ? 'bg-light-primary text-white border-light-primary shadow-md'
                    : 'bg-white text-light-on-surface border-light-outline-variant/70'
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
                    {plan.usd}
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
                  onClick={() => openDemoModal(plan.name)}
                  className={`mt-8 w-full py-3 rounded-[4px] text-xs font-bold transition-colors ${
                    plan.dark
                      ? 'bg-white text-light-primary hover:bg-light-secondary-container'
                      : 'bg-light-primary text-white hover:bg-light-primary-container'
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-8 p-6 rounded-[8px] bg-white border border-light-outline-variant grid grid-cols-1 md:grid-cols-4 gap-6 text-xs text-light-on-surface-variant leading-relaxed">
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Payment Milestones</h3>
              <p>Standard deployments use 40% kickoff advance, 40% staging approval, and 20% prior to production go-live.</p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Hosting, Hardware &amp; Taxes</h3>
              <p>Cloud servers, domains, SMS/gateway charges, biometric devices, and applicable GST (India) are billed separately.</p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Support &amp; Maintenance</h3>
              <p>30-day setup warranty included with new deployments. Ongoing upgrades and priority tickets require an active AMC or retainer.</p>
            </div>
            <div>
              <h3 className="font-bold text-light-primary mb-1.5">Refund Policy</h3>
              <p>Advances are refundable only before setup work begins. Configured licenses, delivered milestones, and training sessions are non-refundable.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
