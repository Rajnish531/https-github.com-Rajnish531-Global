import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Globe2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { useApp } from '../context/AppContext';
import { SERVICE_LANDING_DATA, type ServiceLandingRoute } from '../data/serviceLandingData';

interface ServiceLandingPageProps {
  route: ServiceLandingRoute;
}

export const ServiceLandingPage: React.FC<ServiceLandingPageProps> = ({ route }) => {
  const { navigate, openDemoModal } = useApp();
  const data = SERVICE_LANDING_DATA[route];
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-light-surface text-light-on-surface">
      {/* Breadcrumb + Hero */}
      <section className="relative overflow-hidden bg-light-primary-container text-white border-b border-[#C79A62]/25">
        <BrandWatermark variant="dark" position="right" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] animate-shimmer-bar"
        />
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 relative z-10">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[12px] text-[#E6D6BC]">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hover:text-white transition-colors"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 opacity-65" />
            <button
              type="button"
              onClick={() => navigate('services')}
              className="hover:text-white transition-colors"
            >
              Services
            </button>
            <ChevronRight className="w-3.5 h-3.5 opacity-65" />
            <span className="text-white font-semibold">{data.name}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C79A62]">
                {data.eyebrow}
              </p>
              <h1 className="font-headline text-[30px] sm:text-[40px] lg:text-[46px] font-semibold leading-[1.12] tracking-tight text-white">
                {data.h1}
              </h1>
              <p className="text-[15.5px] sm:text-[17px] leading-relaxed text-[#F3EBDD]/90 max-w-2xl">
                {data.intro}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('home', 'home-enquiry-form')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[6px] bg-[#C79A62] hover:bg-[#B8894F] text-[#241910] text-[14px] font-semibold transition-colors shadow-sm"
                >
                  <span>Get a Free Project Estimate</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    route === 'tech-support'
                      ? navigate('support')
                      : openDemoModal(data.defaultInterest)
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-[6px] border border-[#F3EBDD]/35 hover:border-white text-white text-[14px] font-semibold transition-colors"
                >
                  <span>{route === 'tech-support' ? 'Open Support Desk' : 'Talk to an Expert'}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-[12px] text-[#E6D6BC]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#C79A62]" />
                  ISO 9001 · 27001 · 20000-1 Certified
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe2 className="w-4 h-4 text-[#C79A62]" />
                  India · UK · USA · Canada · Australia · Europe
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[12px] overflow-hidden border border-[#C79A62]/35 bg-[#2F0F21] shadow-2xl">
                <img
                  src={data.image}
                  alt={data.imageAlt}
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Overview & Business Benefits */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-light-secondary">
              Business Value
            </p>
            <h2 className="font-headline text-[26px] sm:text-[32px] font-semibold text-light-primary leading-tight">
              {data.overviewHeading}
            </h2>
            {data.overviewBody.map((para, i) => (
              <p key={i} className="text-[15px] leading-relaxed text-light-on-surface-variant">
                {para}
              </p>
            ))}
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.benefits.map((b) => (
              <div
                key={b.title}
                className="p-5 rounded-[10px] bg-white border border-light-outline-variant shadow-xs"
              >
                <h3 className="text-[16px] font-semibold text-light-primary mb-2">
                  {b.title}
                </h3>
                <p className="text-[13.5px] leading-relaxed text-light-on-surface-variant">
                  {b.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Features & Tech Stack */}
      <section className="bg-white border-y border-light-outline-variant/80">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-18 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-light-secondary mb-2">
              Included Capabilities
            </p>
            <h2 className="font-headline text-[24px] sm:text-[30px] font-semibold text-light-primary mb-6">
              Core Features We Deliver
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 p-3 rounded-[8px] bg-light-surface/70 border border-light-outline-variant/65 text-[13.5px] text-light-on-surface"
                >
                  <CheckCircle2 className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="p-6 rounded-[12px] bg-light-surface border border-light-outline-variant">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-light-secondary mb-2">
                Technology Stack
              </p>
              <h3 className="font-headline text-[20px] font-semibold text-light-primary mb-4">
                Platforms & Tools
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="px-3 py-1.5 rounded-[6px] bg-white border border-light-outline-variant text-[12.5px] font-medium text-light-on-surface"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-[12px] bg-light-primary text-white">
              <div className="flex items-center gap-2 text-[#C79A62] text-[11px] font-bold uppercase tracking-[0.12em] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{data.relatedCaseStudy.label}</span>
              </div>
              <h3 className="font-headline text-[19px] font-semibold text-white mb-2">
                {data.relatedCaseStudy.title}
              </h3>
              <p className="text-[13px] text-[#F3EBDD]/90 mb-2">
                <strong className="text-white">Objective:</strong> {data.relatedCaseStudy.objective}
              </p>
              <p className="text-[13px] text-[#F3EBDD]/90 mb-3">
                <strong className="text-white">Approach:</strong> {data.relatedCaseStudy.solution}
              </p>
              <p className="text-[11.5px] text-[#C79A62] font-medium mb-1">
                {data.relatedCaseStudy.stack}
              </p>
              <p className="text-[11px] text-[#F3EBDD]/70 italic">
                {data.relatedCaseStudy.note}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="text-center mb-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-light-secondary mb-2">
            Common Questions
          </p>
          <h2 className="font-headline text-[26px] sm:text-[32px] font-semibold text-light-primary">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="space-y-3">
          {data.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.question}
                className="rounded-[10px] bg-white border border-light-outline-variant overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-light-primary hover:bg-light-surface/50 transition-colors"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-light-secondary transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-[14px] leading-relaxed text-light-on-surface-variant border-t border-light-outline-variant/50 pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Related Internal Links */}
      <section className="bg-light-surface-container-low border-t border-light-outline-variant/80">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="font-headline text-[22px] font-semibold text-light-primary mb-5">
            Explore Related Solutions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.relatedRoutes.map((rel) => (
              <button
                key={rel.route + rel.label}
                type="button"
                onClick={() => navigate(rel.route)}
                className="text-left p-5 rounded-[10px] bg-white border border-light-outline-variant hover:border-light-primary transition-colors group"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[15px] font-semibold text-light-primary group-hover:text-light-secondary transition-colors">
                    {rel.label}
                  </span>
                  <ArrowRight className="w-4 h-4 text-light-secondary shrink-0" />
                </div>
                <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
                  {rel.summary}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Enquiry CTA */}
      <section className="bg-light-primary-container text-white border-t border-[#C79A62]/25">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C79A62] mb-1.5">
              Start a Conversation
            </p>
            <h2 className="font-headline text-[24px] sm:text-[30px] font-semibold text-white">
              Ready to plan your {data.name.toLowerCase()} project?
            </h2>
            <p className="text-[14px] text-[#F3EBDD]/85 mt-1">
              Email <a href="mailto:info@globalinfosofts.com" className="underline text-[#C79A62]">info@globalinfosofts.com</a> or send your requirements for a clear project estimate.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openDemoModal(data.defaultInterest)}
              className="px-5 py-3 rounded-[6px] bg-[#C79A62] hover:bg-[#B8894F] text-[#241910] text-[14px] font-semibold transition-colors"
            >
              {data.ctaLabel}
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="px-5 py-3 rounded-[6px] border border-[#F3EBDD]/35 hover:border-white text-white text-[14px] font-semibold transition-colors"
            >
              Contact Us
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
