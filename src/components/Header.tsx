import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IMAGES, NAV_LINKS } from '../data/siteData';
import type { PageRoute } from '../types';
import { SafeImage } from './SafeImage';

export const Header: React.FC = () => {
  const { route, navigate, openDemoModal } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (target: PageRoute, e: React.MouseEvent) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(target);
  };

  const handleCtaClick = () => {
    setMobileOpen(false);
    if (route === 'contact') {
      const formEl = document.getElementById('contact-enquiry-form');
      if (formEl) {
        formEl.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    openDemoModal();
  };

  return (
    <header className="sticky top-0 z-50 h-20 bg-white/95 backdrop-blur border-b border-light-outline-variant/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
        <a
          href="#/"
          onClick={(e) => handleNavClick('home', e)}
          className="flex items-center gap-3 shrink-0 group focus:outline-none"
        >
          <div className="h-10 w-10 rounded-[6px] overflow-hidden bg-white flex items-center justify-center shrink-0">
            <SafeImage
              src={IMAGES.logo}
              alt="Global Infosoft Logo"
              loading="eager"
              watermark={false}
              className="h-10 w-10 object-contain"
              fallbackClassName="!bg-white !text-light-primary !p-0"
            />
          </div>
          <div className="leading-tight">
            <div className="font-headline font-bold text-lg text-light-primary tracking-tight group-hover:text-light-secondary transition-colors">
              Global Infosoft
            </div>
            <div className="text-[11px] font-medium text-light-on-surface-variant tracking-wide hidden sm:block">
              Software &amp; IT Solutions
            </div>
          </div>
        </a>

        <nav className="hidden xl:flex items-center gap-5 text-[13px] font-semibold">
          {NAV_LINKS.map((link) => {
            const isActive = route === link.route;
            return (
              <a
                key={link.route}
                href={link.route === 'home' ? '#/' : `#/${link.route}`}
                onClick={(e) => handleNavClick(link.route, e)}
                className={`py-1 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-light-secondary border-b-2 border-light-secondary'
                    : 'text-light-on-surface hover:text-light-secondary'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCtaClick}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 bg-light-primary text-white text-[13px] font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap"
          >
            {route === 'contact' ? 'Send Enquiry' : 'Get Instant Contact'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-[4px] border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="xl:hidden absolute left-0 right-0 top-20 bg-white border-b border-light-outline-variant shadow-lg px-4 sm:px-6 py-5 space-y-2 z-50">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {NAV_LINKS.map((link) => {
              const isActive = route === link.route;
              return (
                <a
                  key={link.route}
                  href={link.route === 'home' ? '#/' : `#/${link.route}`}
                  onClick={(e) => handleNavClick(link.route, e)}
                  className={`px-3 py-2.5 rounded-[4px] text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <a
              href="#/support"
              onClick={(e) => handleNavClick('support', e)}
              className={`px-3 py-2.5 rounded-[4px] text-sm font-semibold transition-colors ${
                route === 'support'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface hover:bg-light-surface-container-low'
              }`}
            >
              Online Support
            </a>
            <a
              href="#/payments"
              onClick={(e) => handleNavClick('payments', e)}
              className={`px-3 py-2.5 rounded-[4px] text-sm font-semibold transition-colors ${
                route === 'payments'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface hover:bg-light-surface-container-low'
              }`}
            >
              Payment Gateway
            </a>
          </div>
          <div className="pt-3 mt-2 border-t border-light-outline-variant/60 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleCtaClick}
              className="flex-1 px-5 py-2.5 bg-light-primary text-white text-sm font-semibold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer"
            >
              {route === 'contact' ? 'Send Enquiry' : 'Get Instant Contact'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('admin');
              }}
              className="px-5 py-2.5 border border-light-outline-variant text-light-primary text-sm font-semibold rounded-[4px] hover:bg-light-surface-container-low transition-colors cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
