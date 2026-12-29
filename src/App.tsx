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
  const { route } = useApp();

  if (route === 'admin') {
    return (
      <>
        <SeoHead />
        <AdminPage />
      </>
    );
  }

  let activePage: React.ReactNode;
  if (route === 'tech-support' || route === 'support') {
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
