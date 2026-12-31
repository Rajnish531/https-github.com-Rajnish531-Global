import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  INTERNATIONAL_LANDING_DATA,
  INTERNATIONAL_LANDING_ROUTES,
  type InternationalLandingRoute,
} from '../data/internationalLandingData';
import {
  SERVICE_LANDING_DATA,
  SERVICE_LANDING_ROUTES,
  type ServiceLandingRoute,
} from '../data/serviceLandingData';
import { PAGE_SEO_MAP } from '../data/siteData';
import {
  SUPPORT_FAQS,
  TECH_SUPPORT_REGION_DATA,
  TECH_SUPPORT_REGION_ROUTES,
  type TechSupportRegionRoute,
} from '../data/techSupportData';

const BASE_URL = 'https://www.globalinfosofts.com/';

const SOFTWARE_HREFLANG_ALTERNATES: { hreflang: string; href: string }[] = [
  { hreflang: 'x-default', href: BASE_URL },
  { hreflang: 'en-IN', href: BASE_URL },
  { hreflang: 'en-US', href: `${BASE_URL}software-development-for-usa` },
  { hreflang: 'en-CA', href: `${BASE_URL}software-development-for-canada` },
  { hreflang: 'en-GB', href: `${BASE_URL}software-development-for-uk` },
  { hreflang: 'en-AE', href: `${BASE_URL}software-development-for-uae` },
];

const SUPPORT_HREFLANG_ALTERNATES: { hreflang: string; href: string }[] = [
  { hreflang: 'x-default', href: `${BASE_URL}tech-support` },
  { hreflang: 'en-IN', href: `${BASE_URL}tech-support` },
  { hreflang: 'en-US', href: `${BASE_URL}tech-support/usa` },
  { hreflang: 'en-CA', href: `${BASE_URL}tech-support/canada` },
  { hreflang: 'en-AU', href: `${BASE_URL}tech-support/australia` },
  { hreflang: 'en-GB', href: `${BASE_URL}tech-support/uk` },
  { hreflang: 'en-AE', href: `${BASE_URL}tech-support/uae` },
];

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  document.querySelector(`meta[${attr}="${key}"]`)?.remove();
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

function setHreflangLinks(alternates: { hreflang: string; href: string }[] | null): void {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
  if (!alternates) return;
  for (const item of alternates) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', item.hreflang);
    link.setAttribute('href', item.href);
    document.head.appendChild(link);
  }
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
  const { route, isNotFound, seo, pageOverrides } = useApp();

  useEffect(() => {
    if (isNotFound) {
      document.title = 'Page Not Found | Global Infosoft';
      setMeta('name', 'description', 'The requested page could not be found on Global Infosoft.');
      setMeta('name', 'robots', 'noindex, nofollow');
      setMeta('property', 'og:title', 'Page Not Found | Global Infosoft');
      setMeta('name', 'twitter:title', 'Page Not Found | Global Infosoft');
      setHreflangLinks(null);
      setDynamicJsonLd(null);
      return;
    }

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
    // Do not emit <meta name="keywords"> — search engines ignore it.
    removeMeta('name', 'keywords');
    setMeta('name', 'robots', robots);

    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    if (seo.twitterHandle.trim()) {
      setMeta('name', 'twitter:site', seo.twitterHandle.trim());
    }

    // Consolidate /support onto canonical /tech-support to avoid duplicate indexing
    const routeSlug = route === 'support' ? 'tech-support' : override?.slug?.trim() || route;
    const canonicalUrl = route === 'home' ? BASE_URL : `${BASE_URL}${routeSlug}`;
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('name', 'twitter:url', canonicalUrl);
    setCanonical(canonicalUrl);

    const isInternationalLanding = INTERNATIONAL_LANDING_ROUTES.includes(
      route as InternationalLandingRoute
    );
    const isSupportRegion = TECH_SUPPORT_REGION_ROUTES.includes(route as TechSupportRegionRoute);
    const isSupportHub = route === 'tech-support' || route === 'support';

    if (route === 'home' || isInternationalLanding) {
      setHreflangLinks(SOFTWARE_HREFLANG_ALTERNATES);
    } else if (isSupportHub || isSupportRegion) {
      setHreflangLinks(SUPPORT_HREFLANG_ALTERNATES);
    } else {
      setHreflangLinks(null);
    }

    if (route === 'admin' || route === 'home') {
      setDynamicJsonLd(null);
      return;
    }

    if (isSupportHub) {
      setDynamicJsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
              { '@type': 'ListItem', position: 2, name: 'Remote Technical Support', item: `${BASE_URL}tech-support` },
            ],
          },
          {
            '@type': 'Service',
            name: 'Remote Technical Support & Computer Help',
            serviceType: 'Independent Remote Technical Support Services',
            description: PAGE_SEO_MAP['tech-support'].description,
            url: `${BASE_URL}tech-support`,
            provider: { '@id': `${BASE_URL}#organization` },
            areaServed: ['India', 'United States', 'Canada', 'Australia', 'United Kingdom', 'United Arab Emirates'],
          },
          {
            '@type': 'FAQPage',
            mainEntity: SUPPORT_FAQS.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ],
      });
      return;
    }

    if (isSupportRegion) {
      const reg = TECH_SUPPORT_REGION_DATA[route as TechSupportRegionRoute];
      setDynamicJsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
              { '@type': 'ListItem', position: 2, name: 'Remote Technical Support', item: `${BASE_URL}tech-support` },
              { '@type': 'ListItem', position: 3, name: reg.countryLabel, item: canonicalUrl },
            ],
          },
          {
            '@type': 'Service',
            name: reg.h1,
            serviceType: 'Independent Remote Technical Support Services',
            description: reg.metaDescription,
            url: canonicalUrl,
            inLanguage: reg.hreflang,
            provider: { '@id': `${BASE_URL}#organization` },
            areaServed: { '@type': 'Place', name: reg.countryLabel },
          },
          {
            '@type': 'FAQPage',
            mainEntity: reg.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ],
      });
      return;
    }

    if (isInternationalLanding) {
      const intl = INTERNATIONAL_LANDING_DATA[route as InternationalLandingRoute];
      setDynamicJsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
              { '@type': 'ListItem', position: 2, name: intl.countryLabel, item: canonicalUrl },
            ],
          },
          {
            '@type': 'Service',
            name: intl.h1,
            serviceType: 'Custom Software & Web Development Services',
            description: intl.metaDescription,
            url: canonicalUrl,
            inLanguage: intl.hreflang,
            provider: { '@id': `${BASE_URL}#organization` },
            areaServed: { '@type': 'Country', name: intl.countryLabel },
          },
          {
            '@type': 'FAQPage',
            mainEntity: intl.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ],
      });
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
              { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
              { '@type': 'ListItem', position: 2, name: 'Services', item: `${BASE_URL}services` },
              { '@type': 'ListItem', position: 3, name: svc.name, item: canonicalUrl },
            ],
          },
          {
            '@type': 'Service',
            name: svc.name,
            serviceType: svc.serviceType,
            description: svc.metaDescription,
            url: canonicalUrl,
            provider: { '@id': `${BASE_URL}#organization` },
            areaServed: [
              'India',
              'United States',
              'Canada',
              'United Kingdom',
              'United Arab Emirates',
              'Australia',
              'Europe',
            ],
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
        { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
        { '@type': 'ListItem', position: 2, name: title.split('–')[0].trim(), item: canonicalUrl },
      ],
    });
  }, [route, isNotFound, seo, pageOverrides]);

  return null;
};
