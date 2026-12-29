import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Globe2,
  ShieldCheck,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { RevealOnScroll } from '../components/RevealOnScroll';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import {
  INTERNATIONAL_LANDING_DATA,
  INTERNATIONAL_LANDING_ROUTES,
  type InternationalLandingRoute,
} from '../data/internationalLandingData';

interface InternationalLandingPageProps {
  route: InternationalLandingRoute;
}

export const InternationalLandingPage: React.FC<InternationalLandingPageProps> = ({ route }) => {
  const { navigate, openDemoModal } = useApp();
  const page = INTERNATIONAL_LANDING_DATA[route];
  const [openFaq, setOpenFaq] = useState<number>(0);

  const otherMarkets = INTERNATIONAL_LANDING_ROUTES.filter((r) => r !== route).map(
    (r) => INTERNATIONAL_LANDING_DATA[r]
  );

  return (
    <div>
      {/* Breadcrumb & Hero */}
      <section className="relative overflow-hidden bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <BrandWatermark variant="light" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-light-on-surface-variant mb-6">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hover:text-light-primary transition-colors"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
            <span className="text-light-on-surface-variant">International Markets</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
            <span className="font-semibold text-light-primary">{page.countryLabel}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-light-secondary-container text-light-on-secondary-container text-[11px] font-bold uppercase tracking-wider rounded-[4px]">
                <Globe2 className="w-3.5 h-3.5 shrink-0" />
                <span>{page.eyebrow}</span>
              </div>
              <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary tracking-tight">
                {page.h1}
              </h1>
              <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
                {page.intro}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openDemoModal(`${page.countryLabel} – ${page.defaultInterest}`)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors"
                >
                  {page.ctaLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="px-6 py-3.5 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors"
                >
                  Contact Our Team
                </button>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-light-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-light-secondary shrink-0" />
                  ISO 9001 • 27001 • 20000-1 Certified
                </span>
                <span aria-hidden="true">•</span>
                <span>Billing: {page.currencyLabel}</span>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up-delay">
              <div className="aspect-[4/3] rounded-[10px] overflow-hidden border border-light-outline-variant/70 bg-light-surface-container-low shadow-md">
                <SafeImage
                  src={page.image}
                  alt={page.imageAlt}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Remote Delivery + Market Context */}
      <section className="py-16 bg-light-surface border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary">
              Market Focus • {page.countryLabel}
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              {page.marketHeading}
            </h2>
            {page.marketParagraphs.map((para) => (
              <p key={para.slice(0, 24)} className="text-sm sm:text-base text-light-on-surface-variant leading-relaxed">
                {para}
              </p>
            ))}
          </div>

          <div className="lg:col-span-5">
            <div className="bg-light-primary text-white rounded-[8px] p-6 sm:p-7 space-y-4 shadow-sm">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-dark-secondary">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Verified Operating Location</span>
              </div>
              <h3 className="font-headline font-semibold text-xl text-white">
                {page.transparencyHeading}
              </h3>
              <p className="text-sm text-light-on-primary-container/90 leading-relaxed">
                {page.transparencyBody}
              </p>
              <div className="pt-3 border-t border-white/15 text-xs text-light-on-primary-container/80 space-y-1">
                <div className="font-semibold text-white">Global Infosoft Inc</div>
                <div>2nd Floor, House No 7, Dayal Apartment, Dimna Main Road, Sankosai, Jamshedpur, Jharkhand 831018, India</div>
                <div>Email: info@globalinfosofts.com</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Time-Zone, Communication & Billing */}
      <section className="py-16 bg-white border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Remote Collaboration
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              {page.timeZoneHeading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {page.timeZoneDetails.map((item) => (
              <div
                key={item.label}
                className="bg-light-surface border border-light-outline-variant/70 rounded-[8px] p-5 space-y-2"
              >
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-light-secondary">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </div>
                <p className="text-sm text-light-on-surface-variant leading-relaxed">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tailored Services for Region */}
      <section className="py-16 bg-light-surface border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
                Core Capabilities
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
                {page.servicesHeading}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('services')}
              className="text-sm font-semibold text-light-secondary hover:text-light-primary transition-colors self-start sm:self-auto"
            >
              View All Services →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {page.services.map((svc, idx) => (
              <RevealOnScroll key={svc.title} delay={idx * 75} className="h-full">
                <div className="h-full bg-white border border-light-outline-variant/70 rounded-[8px] p-6 flex flex-col justify-between hover:border-light-secondary/70 transition-colors">
                  <div>
                    <h3 className="text-lg font-bold text-light-primary mb-2">{svc.title}</h3>
                    <p className="text-sm text-light-on-surface-variant leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(svc.route)}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                  >
                    <span>{svc.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* Why Partner Remotely + Process */}
      <section className="py-16 bg-white border-b border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
                Why Global Infosoft
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                Practical Standards for International Delivery
              </h2>
            </div>
            <ul className="space-y-4">
              {page.benefits.map((b) => (
                <li key={b.title} className="flex items-start gap-3">
                  <span className="mt-0.5 w-5 h-5 rounded-[4px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-light-primary">{b.title}</h3>
                    <p className="text-xs sm:text-sm text-light-on-surface-variant leading-relaxed mt-0.5">
                      {b.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
                Project Delivery Process
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                Four Clear Milestones From Brief to Launch
              </h2>
            </div>
            <div className="space-y-3">
              {page.deliverySteps.map((s) => (
                <div
                  key={s.step}
                  className="bg-light-surface border border-light-outline-variant/60 rounded-[8px] p-4 flex items-start gap-4"
                >
                  <span className="font-headline font-bold text-lg text-light-secondary tabular-nums shrink-0">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-light-primary">{s.title}</h3>
                    <p className="text-xs sm:text-sm text-light-on-surface-variant leading-relaxed mt-0.5">
                      {s.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 bg-light-surface border-b border-light-outline-variant/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
              Frequently Asked Questions
            </p>
            <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-light-primary">
              Working With Our India Team from {page.countryLabel}
            </h2>
          </div>

          <div className="space-y-3">
            {page.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.question}
                  className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden"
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
                    <div className="px-5 pb-4 text-sm text-light-on-surface-variant leading-relaxed border-t border-light-outline-variant/40 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Other Regional Markets + Enquiry CTA */}
      <section className="relative overflow-hidden py-16 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-dark-secondary">
                Ready to Discuss Your Project?
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-lg text-white">
                {page.ctaHeading}
              </h2>
              <p className="text-sm text-light-on-primary-container/90 leading-relaxed">
                {page.ctaBody}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => openDemoModal(`${page.countryLabel} – ${page.defaultInterest}`)}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-dark-secondary text-light-primary text-sm font-bold rounded-[4px] hover:bg-white transition-colors"
              >
                {page.ctaLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('about', 'certifications')}
                className="px-5 py-3.5 border border-white/30 text-white text-sm font-semibold rounded-[4px] hover:bg-white/10 transition-colors"
              >
                View ISO Certificates
              </button>
            </div>
          </div>

          <div className="pt-8 border-t border-white/15">
            <p className="text-[11px] font-bold uppercase tracking-wider text-dark-secondary mb-3">
              Other International Markets We Serve Remotely
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {otherMarkets.map((m) => (
                <button
                  key={m.route}
                  type="button"
                  onClick={() => navigate(m.route)}
                  className="text-left p-4 rounded-[6px] bg-white/5 border border-white/15 hover:bg-white/10 transition-colors"
                >
                  <div className="text-sm font-bold text-white">{m.countryLabel}</div>
                  <div className="text-xs text-light-on-primary-container/80 mt-0.5">
                    {m.currencyLabel} • Remote Delivery →
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
