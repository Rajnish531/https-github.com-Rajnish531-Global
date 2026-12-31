/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DemoModal } from './components/DemoModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { SeoHead } from './components/SeoHead';
import { AppProvider, useApp } from './context/AppContext';
import {
  SERVICE_LANDING_ROUTES,
  type ServiceLandingRoute,
} from './data/serviceLandingData';
import {
  INTERNATIONAL_LANDING_ROUTES,
  type InternationalLandingRoute,
} from './data/internationalLandingData';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { BlogPage } from './pages/BlogPage';
import { CareersPage } from './pages/CareersPage';
import { ContactPage } from './pages/ContactPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { HomePage } from './pages/HomePage';
import { IndustriesPage } from './pages/IndustriesPage';
import { InternationalLandingPage } from './pages/InternationalLandingPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProductsPage } from './pages/ProductsPage';
import { ServiceLandingPage } from './pages/ServiceLandingPage';
import { ServicesPage } from './pages/ServicesPage';
import { TechSupportHubPage } from './pages/TechSupportHubPage';
import {
  TECH_SUPPORT_REGION_ROUTES,
  type TechSupportRegionRoute,
} from './data/techSupportData';

const AppRouter: React.FC = () => {
  const { route, isNotFound, pages, isAdminAuthenticated, navigate } = useApp();

  if (route === 'admin' && !isNotFound) {
    return (
      <>
        <SeoHead />
        <AdminPage />
      </>
    );
  }

  const pageMeta = Array.isArray(pages) ? pages.find((p) => p.id === route) : undefined;
  const isUnpublishedDraft = Boolean(
    !isNotFound && !isAdminAuthenticated && pageMeta && pageMeta.published === false
  );

  let activePage: React.ReactNode;
  if (isNotFound) {
    activePage = (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-light-secondary">
          Error 404
        </p>
        <h1 className="font-headline font-semibold text-3xl sm:text-4xl text-light-primary">
          Page Not Found
        </h1>
        <p className="text-sm sm:text-base text-light-on-surface-variant max-w-xl mx-auto leading-relaxed">
          The page you are looking for does not exist or may have moved. Explore our software
          services or return to the homepage.
        </p>
        <div className="pt-3 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container cursor-pointer"
          >
            Back to Homepage
          </button>
          <button
            type="button"
            onClick={() => navigate('services')}
            className="px-5 py-2.5 border border-light-outline-variant bg-white text-light-primary text-xs font-semibold rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
          >
            View Services
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="px-5 py-2.5 border border-light-outline-variant bg-white text-light-primary text-xs font-semibold rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
          >
            Contact Us
          </button>
        </div>
      </section>
    );
  } else if (isUnpublishedDraft) {
    activePage = (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-light-secondary">
          Page Unpublished
        </p>
        <h1 className="font-headline font-semibold text-3xl text-light-primary">
          This Page Is Currently Unavailable
        </h1>
        <p className="text-sm text-light-on-surface-variant">
          The page you requested is currently saved as a draft by our team. Please explore our live
          services or return to the homepage.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-5 py-2.5 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container cursor-pointer"
          >
            Back to Homepage
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="px-5 py-2.5 border border-light-outline-variant bg-white text-light-primary text-xs font-semibold rounded-[4px] hover:bg-light-surface-container-low cursor-pointer"
          >
            Contact Us
          </button>
        </div>
      </section>
    );
  } else if (route === 'tech-support' || route === 'support') {
    activePage = <TechSupportHubPage />;
  } else if (TECH_SUPPORT_REGION_ROUTES.includes(route as TechSupportRegionRoute)) {
    activePage = <TechSupportHubPage regionRoute={route as TechSupportRegionRoute} />;
  } else if (SERVICE_LANDING_ROUTES.includes(route as ServiceLandingRoute)) {
    activePage = <ServiceLandingPage route={route as ServiceLandingRoute} />;
  } else if (INTERNATIONAL_LANDING_ROUTES.includes(route as InternationalLandingRoute)) {
    activePage = <InternationalLandingPage route={route as InternationalLandingRoute} />;
  } else {
    switch (route) {
      case 'about':
        activePage = <AboutPage />;
        break;
      case 'services':
        activePage = <ServicesPage />;
        break;
      case 'products':
        activePage = <ProductsPage />;
        break;
      case 'industries':
        activePage = <IndustriesPage />;
        break;
      case 'portfolio':
        activePage = <PortfolioPage />;
        break;
      case 'blog':
        activePage = <BlogPage />;
        break;
      case 'contact':
        activePage = <ContactPage />;
        break;
      case 'payments':
        activePage = <PaymentsPage />;
        break;
      case 'careers':
        activePage = <CareersPage />;
        break;
      case 'feedback':
        activePage = <FeedbackPage />;
        break;
      case 'home':
      default:
        activePage = <HomePage />;
        break;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <SeoHead />
      <Header />
      <main className="flex-1">{activePage}</main>
      <Footer />
      <DemoModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
