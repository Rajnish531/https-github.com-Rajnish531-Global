import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { BrandWatermark } from '../components/BrandWatermark';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import type { BlogArticle } from '../types';
import { sanitizeHtml } from '../utils/sanitizeHtml';

type TopicFilter = 'all' | 'hrm' | 'software' | 'digital' | 'support';

const TOPIC_TABS: { id: TopicFilter; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'hrm', label: 'HRM & Payroll' },
  { id: 'software', label: 'CRM & Custom Software' },
  { id: 'digital', label: 'Digital & SEO' },
  { id: 'support', label: 'IT Support' },
];

export const BlogPage: React.FC = () => {
  const { articles, navigate, addSubscriber, pageOverrides } = useApp();
  const [filter, setFilter] = useState<TopicFilter>('all');
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');
  const [activeArticle, setActiveArticle] = useState<BlogArticle | null>(null);

  const override = pageOverrides.blog;
  const publishedArticles = articles.filter((a) => a.status !== 'Draft');

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      const parts = hash.split('#');
      const slug = parts.length > 1 ? parts.slice(1).join('#').trim() : '';
      if (!slug) {
        setActiveArticle(null);
        return;
      }
      const match = articles.find((a) => a.status !== 'Draft' && (a.slug === slug || a.id === slug));
      if (match && match.contentHtml && match.contentHtml.trim()) {
        setActiveArticle(match);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [articles]);

  useEffect(() => {
    if (!activeArticle) return;
    const prevTitle = document.title;
    const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = descEl?.getAttribute('content') || '';
    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const prevCanonical = canonicalEl?.getAttribute('href') || '';
    const articleSlug = activeArticle.slug || activeArticle.id;
    const articleUrl = `https://www.globalinfosofts.com/blog#${articleSlug}`;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (window.location.hash.includes('#/blog#')) {
          window.history.replaceState(null, '', '/blog');
        }
        setActiveArticle(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    document.title = activeArticle.metaTitle || `${activeArticle.title} – Global Infosoft`;
    if (descEl && (activeArticle.metaDescription || activeArticle.excerpt)) {
      descEl.setAttribute('content', activeArticle.metaDescription || activeArticle.excerpt);
    }
    if (canonicalEl) {
      canonicalEl.setAttribute('href', articleUrl);
    }

    const parsedDate = Date.parse(activeArticle.date);
    const isoDate = Number.isNaN(parsedDate) ? '2026-12-01' : new Date(parsedDate).toISOString().split('T')[0];

    const scriptId = 'gi-jsonld-article';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    const ldScript = document.createElement('script');
    ldScript.id = scriptId;
    ldScript.type = 'application/ld+json';
    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: activeArticle.title,
      description: activeArticle.metaDescription || activeArticle.excerpt,
      datePublished: isoDate,
      dateModified: isoDate,
      mainEntityOfPage: articleUrl,
      image: activeArticle.image.startsWith('http')
        ? activeArticle.image
        : `https://www.globalinfosofts.com${activeArticle.image.startsWith('/') ? '' : '/'}${activeArticle.image}`,
      author: {
        '@type': 'Organization',
        name: 'Global Infosoft Inc',
        url: 'https://www.globalinfosofts.com/',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Global Infosoft Inc',
        url: 'https://www.globalinfosofts.com/',
      },
    });
    document.head.appendChild(ldScript);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.title = prevTitle;
      if (descEl) descEl.setAttribute('content', prevDesc);
      if (canonicalEl && prevCanonical) canonicalEl.setAttribute('href', prevCanonical);
      const stale = document.getElementById(scriptId);
      if (stale) stale.remove();
    };
  }, [activeArticle]);

  const featuredArticle = publishedArticles.find((a) => a.featured) || publishedArticles[0];
  const gridArticles = publishedArticles.filter((a) => {
    if (filter === 'all') return a.id !== featuredArticle?.id;
    return a.topic === filter;
  });

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || subscribing) return;
    setSubscribeError('');
    setSubscribing(true);
    try {
      await addSubscriber(email.trim());
      setSubscribed(true);
      setEmail('');
    } catch (err) {
      setSubscribeError(
        err instanceof Error ? err.message : 'Unable to save subscription. Please try again.'
      );
    } finally {
      setSubscribing(false);
    }
  };

  const openArticle = (article: BlogArticle) => {
    if (article.contentHtml && article.contentHtml.trim()) {
      const slug = article.slug || article.id;
      window.history.replaceState(null, '', `#/blog#${slug}`);
      setActiveArticle(article);
    } else {
      navigate(article.targetRoute, article.targetAnchor);
    }
  };

  const closeArticle = () => {
    if (window.location.hash.includes('#/blog#')) {
      window.history.replaceState(null, '', '#/blog');
    }
    setActiveArticle(null);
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
              {override?.title || 'Practical Guides for Business Software, Payroll & IT'}
            </h1>
            <p className="text-base sm:text-body-lg text-light-on-surface-variant leading-relaxed">
              {override?.subtitle ||
                'Clear operational advice on biometric attendance, custom ERP/CRM planning, SEO foundations, and proactive online technical support.'}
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
                  onClick={() => openArticle(featuredArticle)}
                  className="inline-flex items-center text-sm font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                >
                  {featuredArticle.contentHtml ? 'Read Full Article →' : featuredArticle.ctaLabel}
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
                    onClick={() => openArticle(article)}
                    className="mt-5 text-xs font-bold text-light-secondary hover:text-light-primary transition-colors self-start"
                  >
                    {article.contentHtml ? 'Read Full Article →' : article.ctaLabel}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {publishedArticles.length === 0 && (
            <div className="bg-white border border-light-outline-variant/70 rounded-[8px] p-10 text-center text-sm text-light-on-surface-variant">
              No published blog posts yet. Publish an article from the Admin Panel.
            </div>
          )}
        </div>
      </section>

      {/* Rich Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-light-primary/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeArticle();
          }}
        >
          <article className="bg-white rounded-[10px] border border-light-outline-variant shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-light-outline-variant/60 px-6 py-4 flex items-center justify-between gap-4 z-10">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-[4px] bg-light-secondary-container text-light-on-secondary-container font-bold uppercase tracking-wider">
                  {activeArticle.categoryLabel}
                </span>
                <span className="text-light-on-surface-variant">{activeArticle.date}</span>
              </div>
              <button
                type="button"
                onClick={closeArticle}
                aria-label="Close article"
                className="p-1.5 rounded-[4px] text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-[16/8] bg-light-surface-container-low overflow-hidden">
              <SafeImage src={activeArticle.image} alt={activeArticle.imageAlt} />
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <h2 className="font-headline font-semibold text-2xl sm:text-3xl text-light-primary leading-tight">
                {activeArticle.title}
              </h2>
              <p className="text-sm font-medium text-light-on-surface-variant leading-relaxed">
                {activeArticle.excerpt}
              </p>
              <hr className="border-light-outline-variant/60" />
              <div
                className="text-sm text-light-on-surface leading-relaxed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-light-primary [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-light-primary [&_h3]:mt-4 [&_h3]:mb-1.5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_blockquote]:border-l-4 [&_blockquote]:border-light-secondary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-light-on-surface-variant [&_blockquote]:my-4 [&_a]:text-light-secondary [&_a]:underline [&_img]:rounded-[6px] [&_img]:max-w-full [&_img]:my-4"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(activeArticle.contentHtml || '') }}
              />
            </div>
          </article>
        </div>
      )}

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
              <div className="w-full lg:w-auto space-y-2">
                <form
                  onSubmit={handleSubscribe}
                  className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto"
                >
                  <label htmlFor="blog-newsletter-email" className="sr-only">
                    Email address for newsletter
                  </label>
                  <input
                    id="blog-newsletter-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your work email"
                    className="sm:w-72 px-4 py-2.5 rounded-[4px] text-sm bg-white text-light-on-surface border-0"
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="px-6 py-2.5 bg-dark-secondary text-light-primary text-sm font-bold rounded-[4px] hover:bg-white disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    {subscribing ? 'Subscribing...' : 'Subscribe'}
                  </button>
                </form>
                {subscribeError && (
                  <p role="alert" className="text-xs font-semibold text-white/95 bg-light-error/30 border border-white/25 rounded-[4px] px-3 py-1.5">
                    {subscribeError}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
