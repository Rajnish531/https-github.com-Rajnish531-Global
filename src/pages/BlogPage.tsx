import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

type TopicFilter = 'all' | 'hrm' | 'software' | 'digital' | 'support';

const TOPIC_TABS: { id: TopicFilter; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'hrm', label: 'HRM & Payroll' },
  { id: 'software', label: 'CRM & Custom Software' },
  { id: 'digital', label: 'Digital & SEO' },
  { id: 'support', label: 'IT Support' },
];

export const BlogPage: React.FC = () => {
  const { articles, navigate, addSubscriber } = useApp();
  const [filter, setFilter] = useState<TopicFilter>('all');
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const featuredArticle = articles.find((a) => a.featured) || articles[0];
  const gridArticles = articles.filter((a) => {
    if (filter === 'all') return a.id !== featuredArticle?.id;
    return a.topic === filter;
  });

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    addSubscriber(email.trim());
    setSubscribed(true);
    setEmail('');
  };

  return (
    <div>
      {/* Header */}
      <section className="bg-white border-b border-light-outline-variant/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-light-secondary mb-2">
              Blog &amp; Insights
            </p>
            <h1 className="font-headline font-semibold text-3xl sm:text-display-md text-light-primary mb-4">
              Practical Guides for Business Software, Payroll &amp; IT
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
              Clear operational advice on biometric attendance, custom ERP/CRM planning, SEO
              foundations, and proactive online technical support.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {TOPIC_TABS.map((tab) => (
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

      {/* Featured Article Split Card */}
      {filter === 'all' && featuredArticle && (
        <section className="pt-14 pb-6 bg-light-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <article className="bg-white border border-light-outline-variant rounded-[8px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xs">
              <div className="lg:col-span-6 min-h-[260px] bg-light-surface-container-low">
                <SafeImage
                  src={featuredArticle.image}
                  alt={featuredArticle.imageAlt}
                  loading="eager"
                />
              </div>
              <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="px-2.5 py-1 bg-light-secondary-container text-light-on-secondary-container text-[11px] font-bold uppercase tracking-wider rounded-[4px]">
                      Featured Guide
                    </span>
                    <span className="text-xs font-medium text-light-on-surface-variant">
                      {featuredArticle.date}
                    </span>
                  </div>
                  <h2 className="font-headline font-semibold text-2xl sm:text-headline-md text-light-primary mb-3">
                    {featuredArticle.title}
                  </h2>
                  <p className="text-sm text-light-on-surface-variant leading-relaxed">
                    {featuredArticle.excerpt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(featuredArticle.targetRoute, featuredArticle.targetAnchor)}
                  className="inline-flex items-center text-sm font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                >
                  {featuredArticle.ctaLabel}
                </button>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* Article Grid */}
      <section className="py-12 pb-16 bg-light-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gridArticles.map((article) => (
              <article
                key={article.id}
                className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden">
                  <SafeImage src={article.image} alt={article.imageAlt} />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-2">
                      <span className="text-light-secondary font-bold uppercase tracking-wider">
                        {article.categoryLabel}
                      </span>
                      <span className="text-light-on-surface-variant font-medium">
                        {article.date}
                      </span>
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

      {/* Newsletter Strip */}
      <section className="relative overflow-hidden py-14 bg-light-primary text-white">
        <BrandWatermark variant="dark" position="right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-1">
                Newsletter
              </p>
              <h2 className="font-headline font-semibold text-2xl text-white">
                Receive Practical Product Updates &amp; IT Tips
              </h2>
            </div>

            {subscribed ? (
              <div className="inline-flex items-center gap-2.5 px-5 py-3 bg-white/10 border border-white/20 rounded-[4px] text-sm font-semibold text-white">
                <CheckCircle2 className="w-5 h-5 text-dark-secondary shrink-0" />
                <span>You are subscribed to Global Infosoft updates.</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto"
              >
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your work email"
                  className="sm:w-72 px-4 py-2.5 rounded-[4px] text-sm bg-white text-light-on-surface border-0"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-dark-secondary text-light-primary text-sm font-bold rounded-[4px] hover:bg-white transition-colors whitespace-nowrap"
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
