import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { INDUSTRIES } from '../data/siteData';

type SectorFilter = 'all' | 'workforce' | 'hospitality' | 'commerce';

const FILTER_TABS: { id: SectorFilter; label: string }[] = [
  { id: 'all', label: 'All 9 Sectors' },
  { id: 'workforce', label: 'Workforce & Enterprise' },
  { id: 'hospitality', label: 'Hospitality & Travel' },
  { id: 'commerce', label: 'Logistics & Retail' },
];

export const IndustriesPage: React.FC = () => {
  const { navigate, openDemoModal, pageOverrides } = useApp();
  const override = pageOverrides.industries;
  const [filter, setFilter] = useState<SectorFilter>('all');

  const filtered =
    filter === 'all' ? INDUSTRIES : INDUSTRIES.filter((item) => item.sector === filter);

  return (
    <div>
      {/* Header */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Industries We Serve
            </p>
            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary mb-4">
              {override?.title || 'Industry-Ready Software Across 9 Core Sectors'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
              {override?.subtitle ||
                'Every industry handles records, schedules, billing, and attendance differently. Explore how Global Infosoft adapts core software suites for your sector.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-4 py-2 text-xs font-bold rounded-[4px] border transition-colors ${
                  filter === tab.id
                    ? 'bg-light-primary text-white border-light-primary'
                    : 'bg-white text-light-on-surface border-light-outline-variant hover:border-light-primary/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="py-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((ind) => (
              <article
                key={ind.id}
                className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden">
                  <SafeImage src={ind.image} alt={ind.imageAlt} />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-light-secondary mb-1">
                      {ind.category}
                    </p>
                    <h2 className="text-lg font-bold text-light-primary mb-2">{ind.pageTitle}</h2>
                    <p className="text-sm text-light-on-surface-variant leading-relaxed">
                      {ind.pageDesc}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-light-outline-variant/40 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => navigate(ind.targetRoute, ind.targetAnchor)}
                      className="text-xs font-bold text-light-secondary hover:text-light-primary transition-colors"
                    >
                      {ind.linkLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDemoModal(`${ind.category} Software Solution`)}
                      className="text-xs font-semibold text-light-on-surface-variant hover:text-light-primary transition-colors"
                    >
                      Instant Contact
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Dark Navy CTA Band */}
      <section className="relative overflow-hidden py-16 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="font-headline font-semibold text-3xl text-white mb-2">
              Need a Custom Workflow for Your Sector?
            </h2>
            <p className="text-sm text-light-on-primary-container/85">
              We tailor modules, reports, biometric device integrations, and user roles around your
              exact operating requirements.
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
              onClick={() => navigate('contact')}
              className="px-6 py-3 border border-white/30 text-white text-sm font-semibold rounded-[4px] hover:bg-white/10 transition-colors"
            >
              Contact Sales
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
