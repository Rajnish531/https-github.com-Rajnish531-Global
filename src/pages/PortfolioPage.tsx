import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { PROCESS_STEPS } from '../data/siteData';

type CategoryFilter = 'all' | 'web' | 'custom' | 'apps';

const PORTFOLIO_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Categories' },
  { id: 'web', label: 'Websites & Ecommerce' },
  { id: 'custom', label: 'Custom Software & ERP' },
  { id: 'apps', label: 'Mobile & Business Apps' },
];

export const PortfolioPage: React.FC = () => {
  const { portfolio, openDemoModal, navigate, pageOverrides } = useApp();
  const override = pageOverrides.portfolio;
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const filtered =
    filter === 'all' ? portfolio : portfolio.filter((item) => item.category === filter);

  return (
    <div>
      {/* Header */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Portfolio
            </p>
            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary mb-4">
              {override?.title || 'Demonstration Showcases & Solution Architectures'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
              {override?.subtitle ||
                'Clearly labeled demonstration projects illustrating how Global Infosoft designs websites, e-commerce checkout, custom software, CRM/ERP workflows, mobile concepts, and biometric HRM systems. Verified client case studies added in the Admin Panel appear here automatically.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {PORTFOLIO_TABS.map((tab) => (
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

      {/* Portfolio Grid */}
      <section className="py-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {filtered.length === 0 ? (
            <div className="bg-white border border-light-outline-variant rounded-[8px] p-12 text-center">
              <p className="text-sm text-light-on-surface-variant">
                No portfolio items match this filter yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden">
                    <SafeImage src={item.image} alt={item.imageAlt} />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                          {item.kicker}
                        </span>
                        <span className="px-2 py-0.5 bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold rounded-[4px]">
                          {item.tag}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-light-primary mb-2">{item.title}</h2>
                      <p className="text-sm text-light-on-surface-variant leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDemoModal(item.kicker)}
                      className="mt-5 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                    >
                      Request Similar Build →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Dark Navy 4-Step How We Deliver Band */}
      <section className="relative overflow-hidden py-16 lg:py-24 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-2">
                How We Deliver
              </p>
              <h2 className="font-headline font-semibold text-3xl sm:text-headline-lg text-white">
                Structured Delivery From Requirement to Support
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-light-primary text-xs font-bold rounded-[4px] hover:bg-light-secondary-container transition-colors self-start md:self-auto"
            >
              Start a Project
              <ArrowRight className="w-4 h-4" />
            </button>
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
    </div>
  );
};
