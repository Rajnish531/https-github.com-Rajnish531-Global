import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SERVICE_LANDING_DATA, SERVICE_LANDING_ROUTES, type ServiceLandingRoute } from '../data/serviceLandingData';
import { PAGE_SEO_MAP } from '../data/siteData';

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string): void {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function setDynamicJsonLd(payload: Record<string, unknown> | null): void {
  const id = 'gi-jsonld-dynamic';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!payload) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export const SeoHead: React.FC = () => {
  const { route, seo, pageOverrides } = useApp();

  useEffect(() => {
    const pageMeta = PAGE_SEO_MAP[route];
    const override = pageOverrides[route];
    const title =
      override?.metaTitle?.trim() || (route === 'home' ? seo.siteTitle : pageMeta.title);
    const description =
      override?.metaDescription?.trim() ||
      (route === 'home' ? seo.siteDescription : pageMeta.description);
    const robots = route === 'admin' ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', seo.keywords);
    setMeta('name', 'robots', robots);

    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    if (seo.twitterHandle.trim()) {
      setMeta('name', 'twitter:site', seo.twitterHandle.trim());
    }

    const baseUrl = 'https://www.globalinfosofts.com/';
    const routeSlug = override?.slug?.trim() || route;
    const canonicalUrl = route === 'home' ? baseUrl : `${baseUrl}#/${routeSlug}`;
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('name', 'twitter:url', canonicalUrl);
    setCanonical(canonicalUrl);

    if (route === 'admin' || route === 'home') {
      setDynamicJsonLd(null);
      return;
    }

    const isServiceLanding = SERVICE_LANDING_ROUTES.includes(route as ServiceLandingRoute);
    if (isServiceLanding) {
      const svc = SERVICE_LANDING_DATA[route as ServiceLandingRoute];
      setDynamicJsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
              { '@type': 'ListItem', position: 2, name: 'Services', item: `${baseUrl}#/services` },
              { '@type': 'ListItem', position: 3, name: svc.name, item: canonicalUrl },
            ],
          },
          {
            '@type': 'Service',
            name: svc.name,
            serviceType: svc.serviceType,
            description: svc.metaDescription,
            url: canonicalUrl,
            provider: { '@id': `${baseUrl}#organization` },
            areaServed: ['India', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Europe'],
          },
          {
            '@type': 'FAQPage',
            mainEntity: svc.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ],
      });
      return;
    }

    setDynamicJsonLd({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
        { '@type': 'ListItem', position: 2, name: title.split('–')[0].trim(), item: canonicalUrl },
      ],
    });
  }, [route, seo, pageOverrides]);

  return null;
};
