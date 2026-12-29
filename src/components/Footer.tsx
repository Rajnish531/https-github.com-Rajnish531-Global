import React from 'react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/siteData';
import type { PageRoute } from '../types';
import { BrandWatermark } from './BrandWatermark';
import { SafeImage } from './SafeImage';

export const Footer: React.FC = () => {
  const { navigate, settings } = useApp();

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
            <p className="text-sm text-light-on-primary-container/80 leading-relaxed">
              Practical software development, HRM &amp; payroll platforms, business management
              systems, digital marketing, and reliable online technical support.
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

          {/* Software Products */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-dark-secondary mb-4">
              Software Products
            </h3>
            <ul className="space-y-2.5 text-sm text-light-on-primary-container/85">
              <li>
                <a
                  href="#/products#hrm-payroll"
                  onClick={go('products', 'hrm-payroll')}
                  className="hover:text-white transition-colors"
                >
                  HRM &amp; Payroll Software
                </a>
              </li>
              <li>
                <a
                  href="#/products#school"
                  onClick={go('products', 'school')}
                  className="hover:text-white transition-colors"
                >
                  School Management
                </a>
              </li>
              <li>
                <a
                  href="#/products#hotel"
                  onClick={go('products', 'hotel')}
                  className="hover:text-white transition-colors"
                >
                  Hotel Management
                </a>
              </li>
              <li>
                <a
                  href="#/products#warehouse"
                  onClick={go('products', 'warehouse')}
                  className="hover:text-white transition-colors"
                >
                  Warehouse Management
                </a>
              </li>
              <li>
                <a
                  href="#/products#parking"
                  onClick={go('products', 'parking')}
                  className="hover:text-white transition-colors"
                >
                  Parking Management
                </a>
              </li>
              <li>
                <a
                  href="#/products#travel"
                  onClick={go('products', 'travel')}
                  className="hover:text-white transition-colors"
                >
                  Travel Management
                </a>
              </li>
              <li>
                <a
                  href="#/products#restaurant"
                  onClick={go('products', 'restaurant')}
                  className="hover:text-white transition-colors"
                >
                  Restaurant Management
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
                <span>{settings.phone}</span>
              </li>
              <li>
                <span className="block text-[11px] uppercase tracking-wider text-light-on-primary-container/50">
                  Email
                </span>
                <span>{settings.email}</span>
              </li>
              <li>
                <span className="block text-[11px] uppercase tracking-wider text-light-on-primary-container/50">
                  WhatsApp
                </span>
                <span>{settings.whatsapp}</span>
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

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-light-on-primary-container/70">
          <p>
            © 2026 Global Infosoft. All rights reserved.{' '}
            <span className="text-light-on-primary-container/55">
              Serving India • USA • Canada • UK (London) • UAE
            </span>
          </p>
          <div className="flex items-center gap-6">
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
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
