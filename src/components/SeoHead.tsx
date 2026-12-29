import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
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
  }, [route, seo, pageOverrides]);

  return null;
};
