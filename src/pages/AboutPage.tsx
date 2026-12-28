import React from 'react';
import { ArrowRight, Building2, Calendar, MapPin, Users } from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';

export const AboutPage: React.FC = () => {
  const { navigate, openDemoModal, settings, pageOverrides } = useApp();
  const override = pageOverrides.about;

  return (
    <div>
      {/* Header */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              About Us
            </p>
            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary mb-4">
              {override?.title || 'Dependable Software Engineering for Everyday Business Growth'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
              {override?.subtitle ||
                'Global Infosoft partners with organizations to build practical websites, tailored management systems, HRM & payroll software, digital marketing workflows, and responsive online technical support.'}
            </p>
          </div>

          <div className="rounded-[8px] overflow-hidden border border-light-outline-variant/70 aspect-[21/9] bg-light-surface-container-low">
            <SafeImage
              src={override?.heroImage || IMAGES.aboutOfficeTeam}
              alt="Global Infosoft software engineering and support team"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* 5 Core Identity Cards */}
      <section className="py-16 lg:py-24 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-7">
            <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
              01 • Identity
            </span>
            <h2 className="text-xl font-bold text-light-primary mt-2 mb-3">Who We Are</h2>
            <p className="text-sm text-light-on-surface-variant leading-relaxed">
              Global Infosoft is a software development and IT solutions company focused on clear
              architecture, reliable execution, and long-term customer relationships across
              commercial, educational, hospitality, and industrial sectors.
            </p>
          </div>

          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-7">
            <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
              02 • Capabilities
            </span>
            <h2 className="text-xl font-bold text-light-primary mt-2 mb-3">What We Do</h2>
            <p className="text-sm text-light-on-surface-variant leading-relaxed">
              We deliver 15 core IT services and 7 ready-to-deploy software products spanning
              corporate websites, ecommerce, custom ERP/CRM, HRM &amp; payroll with biometric
              hardware integration, digital marketing, SEO, and online technical support.
            </p>
          </div>

          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-7">
            <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
              03 • Purpose
            </span>
            <h2 className="text-xl font-bold text-light-primary mt-2 mb-3">Our Mission</h2>
            <p className="text-sm text-light-on-surface-variant leading-relaxed">
              To simplify daily business operations through straightforward software, dependable
              integration, and attentive support that empowers teams to work faster and with fewer
              manual errors.
            </p>
          </div>

          <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-7">
            <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
              04 • Long-Term Goal
            </span>
            <h2 className="text-xl font-bold text-light-primary mt-2 mb-3">Our Vision</h2>
            <p className="text-sm text-light-on-surface-variant leading-relaxed">
              To be recognized as a practical, trustworthy technology partner for businesses seeking
              scalable digital systems and responsive ongoing technical care.
            </p>
          </div>

          <div className="md:col-span-2 bg-white border border-light-outline-variant/70 rounded-[8px] p-7">
            <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
              05 • How We Work
            </span>
            <h2 className="text-xl font-bold text-light-primary mt-2 mb-3">Our Approach</h2>
            <p className="text-sm text-light-on-surface-variant leading-relaxed max-w-2xl">
              Every project begins with understanding real operational challenges in plain language.
              We plan clear screens and workflows before development, test thoroughly before
              deployment, train your staff for confident adoption, and remain accessible for remote
              maintenance and updates.
            </p>
          </div>
        </div>
      </section>

      {/* Company Profile Card */}
      <section className="py-16 bg-white border-y border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-[8px] p-7 sm:p-9 space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-1">
                  Company Profile
                </p>
                <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                  Global Infosoft Overview
                </h2>
                <p className="text-xs text-light-on-surface-variant mt-1">
                  Editable placeholder fields synced with Admin Contact &amp; Settings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-4 bg-white border border-light-outline-variant/60 rounded-[6px] flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                      Legal Name
                    </div>
                    <div className="text-sm font-semibold text-light-primary mt-0.5">
                      Global Infosoft
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-white border border-light-outline-variant/60 rounded-[6px] flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                      Year Founded
                    </div>
                    <div className="text-sm font-semibold text-light-primary mt-0.5">
                      {settings.founded}
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-white border border-light-outline-variant/60 rounded-[6px] flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                      Office Address
                    </div>
                    <div className="text-sm font-semibold text-light-primary mt-0.5">
                      {settings.address}
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-white border border-light-outline-variant/60 rounded-[6px] flex items-start gap-3">
                  <Users className="w-5 h-5 text-light-secondary shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                      Leadership
                    </div>
                    <div className="text-sm font-semibold text-light-primary mt-0.5">
                      {settings.leadership}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[8px] overflow-hidden border border-light-outline-variant/70 aspect-[4/3] bg-light-surface-container-low">
                <SafeImage
                  src={IMAGES.aboutCollaboration}
                  alt="Global Infosoft collaborating with enterprise clients"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Navy CTA Band */}
      <section className="relative overflow-hidden py-16 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="font-headline font-semibold text-3xl text-white mb-2">
              Ready to Discuss Your Next Software Project?
            </h2>
            <p className="text-sm text-light-on-primary-container/85">
              Explore our full service catalog or schedule a live walkthrough tailored to your
              business workflow.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openDemoModal()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-light-primary text-sm font-bold rounded-[4px] hover:bg-light-secondary-container transition-colors"
            >
              Get Instant Contact
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('services')}
              className="px-6 py-3 border border-white/30 text-white text-sm font-semibold rounded-[4px] hover:bg-white/10 transition-colors"
            >
              View Our Services
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
