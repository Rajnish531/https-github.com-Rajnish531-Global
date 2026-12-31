import React from 'react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import type { PageRoute } from '../types';
import { BrandWatermark } from './BrandWatermark';
import { SafeImage } from './SafeImage';
import { getMailtoHref, getTelHref, getWhatsAppHref } from '../utils/contactLinks';

export const Footer: React.FC = () => {
  const { navigate, settings } = useApp();
  const phoneHref = getTelHref(settings.phone);
  const emailHref = getMailtoHref(settings.email);
  const whatsappHref = getWhatsAppHref(settings.whatsapp);

  const go = (target: PageRoute, anchor?: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(target, anchor);
  };

  return (
    <footer className="relative overflow-hidden bg-light-primary text-white pt-16 pb-10">
      <BrandWatermark variant="dark" position="bottom-right" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/15">
          {/* Brand Intro */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-[6px] overflow-hidden bg-white p-1 shrink-0 flex items-center justify-center shadow-xs">
                <SafeImage
                  src={IMAGES.logo}
                  alt="Global Infosoft Logo"
                  watermark={false}
                  className="h-8 w-8 object-contain"
                  fallbackClassName="!bg-white !text-light-primary !p-0"
                />
              </div>
              <span className="font-headline font-bold text-xl tracking-tight text-white">
                Global Infosoft
              </span>
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-dark-secondary mb-2">
              Innovating Digital Future
            </p>
            <p className="text-sm text-light-on-primary-container/85 leading-relaxed">
              ISO 9001, 27001 &amp; 20000-1 certified software development, websites, eCommerce,
              CRM/ERP, school software, SEO, and remote IT support from Jamshedpur, India.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-light-on-primary-container/85">
              <li>
                <a href="#/" onClick={go('home')} className="hover:text-white transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#/about"
                  onClick={go('about')}
                  className="hover:text-white transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="#/services"
                  onClick={go('services')}
                  className="hover:text-white transition-colors"
                >
                  Our Services
                </a>
              </li>
              <li>
                <a
                  href="#/products"
                  onClick={go('products')}
                  className="hover:text-white transition-colors"
                >
                  Software Products
                </a>
              </li>
              <li>
                <a
                  href="#/industries"
                  onClick={go('industries')}
                  className="hover:text-white transition-colors"
                >
                  Industries We Serve
                </a>
              </li>
              <li>
                <a
                  href="#/portfolio"
                  onClick={go('portfolio')}
                  className="hover:text-white transition-colors"
                >
                  Portfolio
                </a>
              </li>
              <li>
                <a
                  href="#/blog"
                  onClick={go('blog')}
                  className="hover:text-white transition-colors"
                >
                  Blog &amp; Insights
                </a>
              </li>
              <li>
                <a
                  href="#/careers"
                  onClick={go('careers')}
                  className="hover:text-white transition-colors"
                >
                  Careers
                </a>
              </li>
              <li>
                <a
                  href="#/support"
                  onClick={go('support')}
                  className="hover:text-white transition-colors"
                >
                  Online Support
                </a>
              </li>
              <li>
                <a
                  href="#/feedback"
                  onClick={go('feedback')}
                  className="hover:text-white transition-colors"
                >
                  Client Reviews &amp; Feedback
                </a>
              </li>
              <li>
                <a
                  href="#/payments"
                  onClick={go('payments')}
                  className="hover:text-white transition-colors"
                >
                  Payment Gateway
                </a>
              </li>
              <li>
                <a
                  href="#/admin"
                  onClick={go('admin')}
                  className="hover:text-white transition-colors"
                >
                  Admin Panel
                </a>
              </li>
            </ul>
          </div>

          {/* SEO Service Landing Pages */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-4">
              Core Services
            </h3>
            <ul className="space-y-2.5 text-sm text-light-on-primary-container/85">
              <li>
                <a
                  href="#/website-development"
                  onClick={go('website-development')}
                  className="hover:text-white transition-colors"
                >
                  Website Development
                </a>
              </li>
              <li>
                <a
                  href="#/custom-software-development"
                  onClick={go('custom-software-development')}
                  className="hover:text-white transition-colors"
                >
                  Custom Software Development
                </a>
              </li>
              <li>
                <a
                  href="#/laravel-development"
                  onClick={go('laravel-development')}
                  className="hover:text-white transition-colors"
                >
                  Laravel Development
                </a>
              </li>
              <li>
                <a
                  href="#/crm-erp-development"
                  onClick={go('crm-erp-development')}
                  className="hover:text-white transition-colors"
                >
                  CRM &amp; ERP Development
                </a>
              </li>
              <li>
                <a
                  href="#/ecommerce-development"
                  onClick={go('ecommerce-development')}
                  className="hover:text-white transition-colors"
                >
                  E-commerce Development
                </a>
              </li>
              <li>
                <a
                  href="#/mobile-app-development"
                  onClick={go('mobile-app-development')}
                  className="hover:text-white transition-colors"
                >
                  Mobile App Development
                </a>
              </li>
              <li>
                <a
                  href="#/school-management-software"
                  onClick={go('school-management-software')}
                  className="hover:text-white transition-colors"
                >
                  School Management Software
                </a>
              </li>
              <li>
                <a
                  href="#/digital-marketing"
                  onClick={go('digital-marketing')}
                  className="hover:text-white transition-colors"
                >
                  Digital Marketing &amp; SEO
                </a>
              </li>
              <li>
                <a
                  href="#/tech-support"
                  onClick={go('tech-support')}
                  className="hover:text-white transition-colors"
                >
                  Remote IT Support
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-4">
              Contact Information
            </h3>
            <ul className="space-y-3 text-sm text-light-on-primary-container/85">
              <li>
                <span className="block text-[11px] uppercase tracking-wider text-light-on-primary-container/50">
                  Address
                </span>
                <span>{settings.address}</span>
              </li>
              <li>
                <span className="block text-[11px] uppercase tracking-wider text-light-on-primary-container/50">
                  Phone
                </span>
                {phoneHref ? (
                  <a href={phoneHref} className="hover:text-white underline-offset-2 hover:underline transition-colors">
                    {settings.phone}
                  </a>
                ) : (
                  <span>{settings.phone}</span>
                )}
              </li>
              <li>
                <span className="block text-[11px] uppercase tracking-wider text-light-on-primary-container/50">
                  Email
                </span>
                {emailHref ? (
                  <a href={emailHref} className="hover:text-white underline-offset-2 hover:underline transition-colors">
                    {settings.email}
                  </a>
                ) : (
                  <span>{settings.email}</span>
                )}
              </li>
              <li>
                <span className="block text-[11px] uppercase tracking-wider text-light-on-primary-container/50">
                  WhatsApp
                </span>
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white underline-offset-2 hover:underline transition-colors"
                  >
                    {settings.whatsapp}
                  </a>
                ) : (
                  <span>{settings.whatsapp}</span>
                )}
              </li>
              <li className="pt-1">
                <a
                  href="#/contact"
                  onClick={go('contact')}
                  className="inline-flex items-center text-xs font-bold text-dark-secondary hover:text-white transition-colors"
                >
                  Open Contact Page →
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-light-on-primary-container/75">
          <p className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span>© 2026 Global Infosoft Inc.</span>
            <span className="text-light-on-primary-container/50">|</span>
            <span className="text-light-on-primary-container/70">Regions:</span>
            <a
              href="#/software-development-for-usa"
              onClick={go('software-development-for-usa')}
              className="hover:text-white underline-offset-2 hover:underline transition-colors"
            >
              USA
            </a>
            <span aria-hidden="true" className="text-light-on-primary-container/40">•</span>
            <a
              href="#/software-development-for-canada"
              onClick={go('software-development-for-canada')}
              className="hover:text-white underline-offset-2 hover:underline transition-colors"
            >
              Canada
            </a>
            <span aria-hidden="true" className="text-light-on-primary-container/40">•</span>
            <a
              href="#/software-development-for-uk"
              onClick={go('software-development-for-uk')}
              className="hover:text-white underline-offset-2 hover:underline transition-colors"
            >
              UK
            </a>
            <span aria-hidden="true" className="text-light-on-primary-container/40">•</span>
            <a
              href="#/software-development-for-uae"
              onClick={go('software-development-for-uae')}
              className="hover:text-white underline-offset-2 hover:underline transition-colors"
            >
              UAE
            </a>
          </p>
          <div className="flex items-center gap-6">
            <a
              href="#home#home-faqs"
              onClick={go('home', 'home-faqs')}
              className="hover:text-white transition-colors"
            >
              FAQs
            </a>
            <a
              href="#/contact#privacy"
              onClick={go('contact', 'privacy')}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="#/contact#terms"
              onClick={go('contact', 'terms')}
              className="hover:text-white transition-colors"
            >
              Terms &amp; Conditions
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
