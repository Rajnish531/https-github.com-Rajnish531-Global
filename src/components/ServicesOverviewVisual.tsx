import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Code2,
  Download,
  Fingerprint,
  Headset,
  Layers,
  Megaphone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';

const SOFTWARE_TAGS = [
  'Website Dev',
  'Ecommerce',
  'Custom Software',
  'CRM',
  'ERP',
  'Mobile Apps',
];

const PRODUCT_TAGS = [
  'HRM & Payroll',
  'School',
  'Hotel',
  'Warehouse',
  'Parking',
  'Travel',
  'Restaurant',
];

function buildOverviewBrochureText(): string {
  return [
    'GLOBAL INFOSOFT — COMPLETE SERVICES & SOFTWARE OVERVIEW',
    '=======================================================',
    '',
    'One trusted technology partner helping organizations build custom',
    'digital platforms, manage daily operations, grow online reach,',
    'and support teams reliably.',
    '',
    '1. SOFTWARE DEVELOPMENT (6 SERVICES)',
    '   - Website Development',
    '   - Ecommerce Development',
    '   - Custom Software Development',
    '   - CRM Development',
    '   - ERP Development',
    '   - Mobile App Development (Android & iOS)',
    '',
    '2. BUSINESS SOFTWARE SUITE (7 READY PRODUCTS)',
    '   - HRM & Payroll Management (Fingerprint, Face ID & Card Biometrics)',
    '   - School Management Software',
    '   - Hotel Management Software',
    '   - Warehouse Management Software',
    '   - Parking Management Software',
    '   - Travel Management Software',
    '   - Restaurant Management Software',
    '',
    '3. DIGITAL MARKETING & SEO (2 SERVICES)',
    '   - Digital Marketing Campaigns & Social Outreach',
    '   - Technical & On-Page SEO Services',
    '',
    '4. ONLINE TECHNICAL SUPPORT (1 DEDICATED DESK)',
    '   - Remote Troubleshooting, Biometric Sync, Updates, Backups & Maintenance',
    '',
    'INDUSTRIES SERVED (9 SECTORS)',
    'Education | Hospitality | Manufacturing | Healthcare | Logistics |',
    'Corporate Businesses | Retail | Restaurants | Travel & Tourism',
  ].join('\n');
}

export const ServicesOverviewVisual: React.FC = () => {
  const { navigate } = useApp();
  const [activePillar, setActivePillar] = useState(0);
  const [hoveredPillar, setHoveredPillar] = useState<number | null>(null);
  const [downloadState, setDownloadState] = useState<'idle' | 'downloading' | 'done'>('idle');

  // Auto-cycle glowing spotlight across the 4 service pillars
  useEffect(() => {
    if (hoveredPillar !== null) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActivePillar((prev) => (prev + 1) % 4);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [hoveredPillar]);

  const displayedPillar = hoveredPillar !== null ? hoveredPillar : activePillar;

  const handleDownloadOverview = () => {
    if (downloadState === 'downloading') return;
    setDownloadState('downloading');

    window.setTimeout(() => {
      const blob = new Blob([buildOverviewBrochureText()], {
        type: 'text/plain;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Global-Infosoft-Services-Overview.txt';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setDownloadState('done');
      window.setTimeout(() => setDownloadState('idle'), 2400);
    }, 650);
  };

  return (
    <div
      role="region"
      aria-label="Global Infosoft complete services and company overview"
      className="relative rounded-[12px] overflow-hidden border border-dark-secondary/35 shadow-2xl bg-light-primary text-white"
    >
      {/* Continuous animated top shimmer accent bar */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[3px] z-30 animate-shimmer-bar"
      />

      {/* Bespoke generated navy & cyan enterprise network background */}
      <img
        src={IMAGES.heroOverviewBg}
        alt=""
        aria-hidden="true"
        loading="eager"
        className="absolute inset-0 w-full h-full object-cover opacity-90"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-light-primary/75 via-light-primary-container/55 to-[#003544]/78"
      />

      {/* Continuous sweeping diagonal scan light beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-transparent via-dark-secondary/20 to-transparent animate-scan-beam z-[1]"
      />

      {/* Slowly spinning orbital ring behind watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 sm:w-80 sm:h-80 rounded-full border border-dashed border-dark-secondary/25 animate-spin-slow z-[1]"
      />

      {/* Subtle brand logo watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 sm:w-64 sm:h-64 opacity-[0.1] mix-blend-screen z-[1]"
      >
        <img src={IMAGES.logo} alt="" className="w-full h-full object-contain" draggable={false} />
      </div>

      {/* Crisp interactive overview layout */}
      <div className="relative z-10 p-5 sm:p-6 space-y-4">
        {/* Top identity header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 shrink-0">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-[8px] border border-dark-secondary/70 animate-pulse-ring"
              />
              <div className="relative w-10 h-10 rounded-[8px] bg-white p-1.5 shadow-sm flex items-center justify-center">
                <img
                  src={IMAGES.logo}
                  alt="Global Infosoft"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </div>
            </div>
            <div>
              <div className="font-headline font-bold text-base leading-tight text-white">
                Global Infosoft
              </div>
              <div className="text-[11px] font-medium text-dark-secondary tracking-wide">
                Complete IT &amp; Software Ecosystem
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-white/12 border border-dark-secondary/40 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-xs animate-float-slow">
            <Sparkles className="w-3 h-3 text-dark-secondary animate-subtle-glow" />
            15 Services • 7 Products
          </span>
        </div>

        {/* Concise company overview line */}
        <p className="text-xs sm:text-[13px] leading-relaxed text-light-on-primary-container/95">
          One trusted technology partner helping organizations{' '}
          <span className="font-semibold text-white">build</span> custom digital platforms,{' '}
          <span className="font-semibold text-white">manage</span> daily operations,{' '}
          <span className="font-semibold text-white">grow</span> online reach, and{' '}
          <span className="font-semibold text-white">support</span> teams reliably.
        </p>

        {/* 2x2 Pillar Overview Grid with automatic cycling spotlight */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Pillar 1: Software Development (6) */}
          <button
            type="button"
            onMouseEnter={() => setHoveredPillar(0)}
            onMouseLeave={() => setHoveredPillar(null)}
            onClick={() => navigate('services', 'website-dev')}
            className={`group text-left rounded-[8px] p-3.5 backdrop-blur-xs transition-all duration-300 flex flex-col justify-between gap-2.5 border ${
              displayedPillar === 0
                ? 'bg-white/[0.17] border-dark-secondary scale-[1.02] animate-pillar-active'
                : 'bg-white/[0.08] border-white/15 hover:bg-white/[0.15]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-[6px] bg-dark-secondary/20 text-dark-secondary flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110">
                  <Code2 className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-white leading-tight">
                    Software Development
                  </div>
                  <div className="text-[10px] text-light-on-primary-container/75">
                    6 custom build services
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-white/60 group-hover:text-dark-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SOFTWARE_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded-[3px] bg-light-primary/65 border border-white/12 text-[10px] font-medium text-white/95"
                >
                  {tag}
                </span>
              ))}
            </div>
          </button>

          {/* Pillar 2: Business Software Products (7) */}
          <button
            type="button"
            onMouseEnter={() => setHoveredPillar(1)}
            onMouseLeave={() => setHoveredPillar(null)}
            onClick={() => navigate('products')}
            className={`group text-left rounded-[8px] p-3.5 backdrop-blur-xs transition-all duration-300 flex flex-col justify-between gap-2.5 border ${
              displayedPillar === 1
                ? 'bg-white/[0.17] border-dark-secondary scale-[1.02] animate-pillar-active'
                : 'bg-white/[0.08] border-white/15 hover:bg-white/[0.15]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-[6px] bg-dark-secondary/20 text-dark-secondary flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110">
                  <Layers className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-white leading-tight">
                    Business Software Suite
                  </div>
                  <div className="text-[10px] text-light-on-primary-container/75">
                    7 ready-to-deploy products
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-white/60 group-hover:text-dark-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRODUCT_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded-[3px] bg-light-primary/65 border border-white/12 text-[10px] font-medium text-white/95"
                >
                  {tag}
                </span>
              ))}
            </div>
          </button>

          {/* Pillar 3: Digital Marketing & SEO (2) */}
          <button
            type="button"
            onMouseEnter={() => setHoveredPillar(2)}
            onMouseLeave={() => setHoveredPillar(null)}
            onClick={() => navigate('services', 'digital-marketing')}
            className={`group text-left rounded-[8px] p-3.5 backdrop-blur-xs transition-all duration-300 flex flex-col justify-between gap-2 border ${
              displayedPillar === 2
                ? 'bg-white/[0.17] border-dark-secondary scale-[1.02] animate-pillar-active'
                : 'bg-white/[0.08] border-white/15 hover:bg-white/[0.15]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-[6px] bg-dark-secondary/20 text-dark-secondary flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110">
                  <Megaphone className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-white leading-tight">
                    Digital Marketing &amp; SEO
                  </div>
                  <div className="text-[10px] text-light-on-primary-container/75">
                    Growth &amp; search visibility
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-white/60 group-hover:text-dark-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </div>
            <p className="text-[11px] leading-snug text-light-on-primary-container/90">
              Targeted campaigns, social outreach, and technical SEO to drive steady organic
              enquiries.
            </p>
          </button>

          {/* Pillar 4: Online Technical Support (1) */}
          <button
            type="button"
            onMouseEnter={() => setHoveredPillar(3)}
            onMouseLeave={() => setHoveredPillar(null)}
            onClick={() => navigate('support')}
            className={`group text-left rounded-[8px] p-3.5 backdrop-blur-xs transition-all duration-300 flex flex-col justify-between gap-2 border ${
              displayedPillar === 3
                ? 'bg-dark-secondary/25 border-dark-secondary scale-[1.02] animate-pillar-active'
                : 'bg-dark-secondary/14 border-dark-secondary/35 hover:bg-dark-secondary/22'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-[6px] bg-dark-secondary/25 text-dark-secondary flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110">
                  <Headset className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-white leading-tight">
                    Online Technical Support
                  </div>
                  <div className="text-[10px] text-dark-secondary/95">
                    Dedicated remote assistance
                  </div>
                </div>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-dark-secondary/85 group-hover:text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </div>
            <p className="text-[11px] leading-snug text-light-on-primary-container/95">
              Remote troubleshooting, biometric device sync, updates, backups, and ongoing
              maintenance.
            </p>
          </button>
        </div>

        {/* Bottom capability trust strip + interactive Download Overview button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/15 text-[10px] sm:text-[11px] text-light-on-primary-container/90">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <Fingerprint className="w-3.5 h-3.5 text-dark-secondary shrink-0" />
              Biometric Ready
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-dark-secondary shrink-0" />
              9 Industries Served
            </span>
          </div>

          <button
            type="button"
            onClick={handleDownloadOverview}
            className="relative overflow-hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-white/12 hover:bg-dark-secondary hover:text-light-primary border border-dark-secondary/55 text-[11px] font-bold text-white transition-all duration-200"
          >
            {downloadState === 'downloading' && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-dark-secondary/45 animate-[shimmerBar_0.65s_linear_forwards] w-full"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {downloadState === 'done' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Downloaded
                </>
              ) : (
                <>
                  <Download
                    className={`w-3.5 h-3.5 ${
                      downloadState === 'downloading' ? 'animate-bounce' : ''
                    }`}
                  />
                  {downloadState === 'downloading' ? 'Preparing...' : 'Download Overview'}
                </>
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
