import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Maximize2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';

const CERTIFICATIONS = [
  {
    id: 'iso-9001',
    code: 'ISO 9001:2015',
    title: 'Quality Management System (QMS)',
    certNumber: '25-07-2016138',
    validUntil: '14/05/2029',
    issuer: 'Anglia Compliance Group',
    image: IMAGES.certIso9001,
    alt: 'Global Infosoft Inc ISO 9001:2015 Quality Management System Certificate of Registration',
  },
  {
    id: 'iso-27001',
    code: 'ISO 27001:2022',
    title: 'Information Security Management System',
    certNumber: '25-07-2016139',
    validUntil: '14/05/2029',
    issuer: 'Anglia Compliance Group',
    image: IMAGES.certIso27001,
    alt: 'Global Infosoft Inc ISO 27001:2022 Information Security Management System Certificate of Registration',
  },
  {
    id: 'iso-20000',
    code: 'ISO 20000-1:2018',
    title: 'IT Service Management',
    certNumber: '25-07-2016140',
    validUntil: '14/05/2029',
    issuer: 'Anglia Compliance Group',
    image: IMAGES.certIso20000,
    alt: 'Global Infosoft Inc ISO 20000-1:2018 IT Service Management Certificate of Registration',
  },
];

export const AboutPage: React.FC = () => {
  const { navigate, openDemoModal, settings, pageOverrides } = useApp();
  const override = pageOverrides.about;
  const [activeCertIndex, setActiveCertIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeCertIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCertIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveCertIndex((prev) =>
          prev === null ? null : (prev + 1) % CERTIFICATIONS.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setActiveCertIndex((prev) =>
          prev === null ? null : (prev - 1 + CERTIFICATIONS.length) % CERTIFICATIONS.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCertIndex]);

  const activeCert = activeCertIndex !== null ? CERTIFICATIONS[activeCertIndex] : null;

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

      {/* ISO Certifications & Licenses Showcase */}
      <section
        id="certifications"
        className="relative overflow-hidden py-16 lg:py-20 bg-light-surface border-b border-light-outline-variant/50"
      >
        <BrandWatermark variant="light" position="bottom-right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
                <ShieldCheck className="w-4 h-4" />
                Verified Credentials &amp; Compliance
              </p>
              <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary">
                ISO Certifications &amp; Licenses
              </h2>
              <p className="text-sm text-light-on-surface-variant mt-1.5 leading-relaxed">
                Independently assessed by Anglia Compliance Group for Software Development and IT
                Service Management — click any certificate to inspect it full size.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[6px] bg-white border border-light-outline-variant/70 text-xs font-semibold text-light-primary shrink-0 self-start md:self-auto">
              <ShieldCheck className="w-4 h-4 text-success" />
              Valid Through May 2029
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {CERTIFICATIONS.map((cert, index) => (
              <article
                key={cert.id}
                className="group bg-white border border-light-outline-variant/70 rounded-[10px] shadow-xs hover:shadow-xl hover:border-light-secondary/60 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setActiveCertIndex(index)}
                  aria-label={`View full ${cert.code} certificate`}
                  className="relative w-full bg-[#ededed] p-3 border-b border-light-outline-variant/60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary"
                >
                  <div className="bg-[#ededed] rounded-[4px] overflow-hidden aspect-[4/5] flex items-center justify-center">
                    <img
                      src={cert.image}
                      alt={cert.alt}
                      loading="lazy"
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block px-2.5 py-0.5 rounded-[4px] bg-light-secondary-container text-light-primary text-[11px] font-bold uppercase tracking-wider">
                        {cert.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveCertIndex(index)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-light-secondary hover:text-light-primary transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        View
                      </button>
                    </div>
                    <h3 className="font-headline font-semibold text-base text-light-primary mt-2">
                      {cert.title}
                    </h3>
                  </div>

                  <div className="pt-3 border-t border-light-outline-variant/40 flex items-center justify-between gap-2 text-[11px]">
                    <div className="text-light-on-surface-variant">
                      Cert No:{' '}
                      <span className="font-mono font-semibold text-light-primary">
                        {cert.certNumber}
                      </span>
                    </div>
                    <div className="font-semibold text-success whitespace-nowrap">
                      Valid till {cert.validUntil}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 Core Identity Cards */}
      <section className="py-16 lg:py-24 bg-white">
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
                  Verified registration details matching our ISO certificates and official communications.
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
                      Global Infosoft Inc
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

      {/* Full-Size Certificate Lightbox Modal */}
      {activeCert && activeCertIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/85 flex items-center justify-center p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveCertIndex(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="certificate-lightbox-title"
            className="bg-white rounded-[10px] border border-light-outline-variant shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-light-outline-variant/60 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                  {activeCert.code} • Cert No: {activeCert.certNumber}
                </span>
                <h3
                  id="certificate-lightbox-title"
                  className="font-headline font-semibold text-base text-light-primary truncate"
                >
                  {activeCert.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCertIndex(null)}
                aria-label="Close certificate preview"
                className="p-1.5 rounded-[4px] border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative flex-1 bg-light-surface-container-low p-4 sm:p-6 overflow-auto flex items-center justify-center">
              <button
                type="button"
                onClick={() =>
                  setActiveCertIndex(
                    (activeCertIndex - 1 + CERTIFICATIONS.length) % CERTIFICATIONS.length
                  )
                }
                aria-label="Previous certificate"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-light-outline-variant text-light-primary hover:bg-light-secondary-container shadow-sm absolute left-4 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <img
                src={activeCert.image}
                alt={activeCert.alt}
                className="max-h-[72vh] w-auto object-contain rounded-[6px] border border-light-outline-variant/70 bg-white shadow-md"
              />

              <button
                type="button"
                onClick={() =>
                  setActiveCertIndex((activeCertIndex + 1) % CERTIFICATIONS.length)
                }
                aria-label="Next certificate"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-light-outline-variant text-light-primary hover:bg-light-secondary-container shadow-sm absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3 border-t border-light-outline-variant/60 bg-white flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant">
              <span>
                Issued by <strong className="text-light-primary">{activeCert.issuer}</strong> •
                Valid until <strong className="text-success">{activeCert.validUntil}</strong>
              </span>
              <span className="font-mono text-[11px]">
                {activeCertIndex + 1} / {CERTIFICATIONS.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
