import type { PageRoute } from '../types';
import { IMAGES } from './siteData';

export type ServiceLandingRoute =
  | 'website-development'
  | 'custom-software-development'
  | 'crm-erp-development'
  | 'ecommerce-development'
  | 'mobile-app-development'
  | 'school-management-software'
  | 'digital-marketing'
  | 'tech-support'
  | 'laravel-development';

export interface ServiceFaqItem {
  question: string;
  answer: string;
}

export interface ServiceLandingConfig {
  route: ServiceLandingRoute;
  name: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  overviewHeading: string;
  overviewBody: string[];
  serviceType: string;
  keywords: string[];
  image: string;
  imageAlt: string;
  benefits: { title: string; description: string }[];
  features: string[];
  technologies: string[];
  faqs: ServiceFaqItem[];
  relatedCaseStudy: {
    title: string;
    label: string;
    objective: string;
    solution: string;
    stack: string;
    note: string;
  };
  relatedRoutes: { route: PageRoute; label: string; summary: string }[];
  ctaLabel: string;
  defaultInterest: string;
}

export const SERVICE_LANDING_ROUTES: ServiceLandingRoute[] = [
  'website-development',
  'custom-software-development',
  'crm-erp-development',
  'ecommerce-development',
  'mobile-app-development',
  'school-management-software',
  'digital-marketing',
  'tech-support',
  'laravel-development',
];

export const SERVICE_LANDING_DATA: Record<ServiceLandingRoute, ServiceLandingConfig> = {
  'website-development': {
    route: 'website-development',
    name: 'Website Development',
    metaTitle: 'Website Development Company & Design Services | Global Infosoft',
    metaDescription:
      'Responsive business website development, professional website design, and custom CMS portals built for speed, SEO readiness, and qualified enquiries worldwide.',
    eyebrow: 'Web Engineering • Global SMEs & Startups',
    h1: 'Website Development Company for Business Growth & Enquiries',
    intro:
      'Global Infosoft delivers professional website design and development services — responsive corporate websites, startup sites, and custom CMS portals built from Jamshedpur, India for domestic and international clients.',
    overviewHeading: 'Structured Websites That Support Business Growth',
    overviewBody: [
      'A business website should explain what you offer within seconds, work reliably on mobile phones, and make it straightforward for qualified prospects to request a quotation or book a call.',
      'Our team builds clean semantic markup, accessible navigation, structured metadata, and maintainable CMS controls so your website stays easy to update as your company grows across India, the USA, Canada, the UK, and the UAE.',
    ],
    serviceType: 'Website Development Services',
    keywords: [
      'website development company',
      'business website development',
      'professional website design',
      'custom website development',
      'responsive website development',
    ],
    image: IMAGES.serviceWebsiteDev,
    imageAlt: 'Global Infosoft developer building a responsive business website',
    benefits: [
      {
        title: 'Clear Conversion Paths',
        description:
          'Every service page guides visitors naturally toward enquiry forms, WhatsApp contact, or a scheduled consultation.',
      },
      {
        title: 'Technical SEO Foundations',
        description:
          'Proper heading hierarchy, canonical tags, clean URLs, alt attributes, and JSON-LD schema are planned during build rather than bolted on later.',
      },
      {
        title: 'Mobile-First Usability',
        description:
          'Layouts adapt cleanly across smartphones, tablets, laptops, and large monitors without horizontal overflow or tiny buttons.',
      },
      {
        title: 'Performance & Maintainability',
        description:
          'Lightweight assets, caching headers, and modular code help pages load quickly and stay simple to maintain over time.',
      },
    ],
    features: [
      'Responsive Corporate & SME Website Design',
      'Custom CMS & Admin Content Controls',
      'Multi-Page Service Landing Architecture',
      'Lead Capture & Spam-Protected Enquiry Forms',
      'On-Page SEO Metadata, Sitemap & Schema Markup',
      'SSL Readiness, Security Headers & Caching Setup',
      'WhatsApp, Email & Consultation Booking Integration',
      'Google Analytics / Search Console Readiness',
    ],
    technologies: ['React', 'TypeScript', 'Laravel / PHP', 'WordPress', 'MySQL', 'Tailwind CSS', 'HTML5 / CSS3', 'REST APIs'],
    faqs: [
      {
        question: 'How long does it take to build a professional business website?',
        answer:
          'A focused corporate website with 5 to 10 pages typically takes 2 to 4 weeks once content and approvals are ready. Larger custom portals or multilingual sites are scoped with clear milestone timelines before development begins.',
      },
      {
        question: 'Will our website be mobile-friendly and ready for Google Search?',
        answer:
          'Yes. Every website we deliver is tested across mobile and desktop screens and includes semantic headings, meta titles, descriptions, canonical URLs, XML sitemap support, and alt text fields.',
      },
      {
        question: 'Can we update pages and blog posts ourselves after launch?',
        answer:
          'Yes. Depending on your needs, we build websites on Laravel CMS, WordPress, or a custom admin dashboard so your team can publish updates without editing source code.',
      },
    ],
    relatedCaseStudy: {
      title: 'Corporate Service Portal Architecture',
      label: 'Demonstration Showcase',
      objective: 'Replace an outdated static brochure site with a structured multi-service platform capable of capturing regional and international leads.',
      solution: 'Engineered responsive service landing pages, structured FAQ sections, technical SEO metadata, and a validated enquiry workflow connected to an internal admin panel.',
      stack: 'React • TypeScript • Laravel / Express • Tailwind CSS',
      note: 'Reference demonstration architecture illustrating our delivery standard (no fabricated client metrics).',
    },
    relatedRoutes: [
      { route: 'ecommerce-development', label: 'E-commerce Development', summary: 'Online storefronts with catalog & payment workflows.' },
      { route: 'digital-marketing', label: 'Digital Marketing & SEO', summary: 'Technical SEO and content strategies for organic visibility.' },
      { route: 'custom-software-development', label: 'Custom Software Development', summary: 'Tailored portals beyond standard brochure websites.' },
    ],
    ctaLabel: 'Request Website Estimate',
    defaultInterest: 'Website Development',
  },

  'custom-software-development': {
    route: 'custom-software-development',
    name: 'Custom Software Development',
    metaTitle: 'Bespoke & Custom Software Development Services | Global Infosoft',
    metaDescription:
      'ISO-certified bespoke and custom software development services for growing businesses. Workflow automation, custom web applications, APIs, and outsourcing from India.',
    eyebrow: 'Bespoke Engineering • ISO 9001 & 27001 Certified',
    h1: 'Bespoke & Custom Software Development for Growing Businesses',
    intro:
      'When spreadsheets and generic off-the-shelf tools slow your operations down, Global Infosoft engineers dependable custom business software solutions around your rules, user roles, and reporting needs.',
    overviewHeading: 'Software Shaped Around How Your Team Actually Works',
    overviewBody: [
      'Growing organizations frequently juggle disconnected spreadsheets, manual approvals, and duplicated data entry. Bespoke software development unifies those tasks inside one secure system with clear permissions and auditability.',
      'As an ISO 9001:2015, ISO 27001:2022, and ISO 20000-1:2018 certified team in Jamshedpur, India, we deliver affordable custom software development for small businesses and enterprise software solutions through structured milestone outsourcing.',
    ],
    serviceType: 'Custom Software Development Services',
    keywords: [
      'custom software development',
      'bespoke software development',
      'business software development',
      'enterprise software solutions',
      'software development outsourcing',
    ],
    image: IMAGES.solutionCustomDev,
    imageAlt: 'Software engineering team planning a custom web application',
    benefits: [
      {
        title: 'Eliminate Repetitive Manual Work',
        description:
          'Automate approvals, reminders, document generation, and status tracking so staff spend less time reconciling spreadsheets.',
      },
      {
        title: 'Role-Based Access & Security',
        description:
          'Control exactly who can view, edit, approve, or export sensitive business data with structured authentication and server-side validation.',
      },
      {
        title: 'Scalable Modular Architecture',
        description:
          'Start with your core operational bottleneck today and add modules, integrations, or branches cleanly as requirements evolve.',
      },
      {
        title: 'Direct Ownership & Support',
        description:
          'Clear documentation, realistic maintenance plans, and direct technical support from the team that built your system.',
      },
    ],
    features: [
      'Requirement Discovery & Workflow Mapping',
      'Custom Web Portals & Internal Dashboards',
      'Laravel / PHP & Node.js Backend APIs',
      'Multi-Role Permissions & Approval Workflows',
      'Payment Gateway & Third-Party API Integrations',
      'Automated PDF Invoices, Receipts & Reports',
      'Data Migration from Excel / Legacy Tools',
      'Post-Launch Maintenance & SLA Support',
    ],
    technologies: ['Laravel', 'PHP', 'React', 'TypeScript', 'Node.js', 'MySQL', 'PostgreSQL', 'REST APIs'],
    faqs: [
      {
        question: 'When does custom software make more sense than an off-the-shelf tool?',
        answer:
          'Custom software is usually the stronger investment when your team relies on workarounds across multiple apps, needs specialized approval or billing rules, or wants to eliminate recurring per-user license fees as headcount grows.',
      },
      {
        question: 'How do you handle security and confidentiality?',
        answer:
          'Our engineering practices align with ISO 27001:2022 information security principles: parameterized database queries, input validation, least-privilege roles, hashed credentials, and clean environment-based secret management.',
      },
      {
        question: 'Do you support international clients outside India?',
        answer:
          'Yes. We work remotely with SMEs and enterprises across India, the United Kingdom, the United States, Canada, Australia, and Europe using structured milestone updates and video reviews.',
      },
    ],
    relatedCaseStudy: {
      title: 'Multi-Role Business Operations & Billing Platform',
      label: 'Demonstration Showcase',
      objective: 'Consolidate enquiries, support tickets, payment records, content management, and role-based administration inside one web portal.',
      solution: 'Designed modular frontend dashboards, validated form workflows, CSV reporting exports, and clean backend API routes suitable for shared hosting or cloud deployment.',
      stack: 'React • TypeScript • Node.js / Express • Laravel • MySQL',
      note: 'Reference demonstration blueprint reflecting our production software patterns.',
    },
    relatedRoutes: [
      { route: 'laravel-development', label: 'Laravel Development', summary: 'Dedicated Laravel web applications, APIs & PHP modernization.' },
      { route: 'crm-erp-development', label: 'CRM & ERP Development', summary: 'Lead pipelines, inventory, purchasing & cross-department reporting.' },
      { route: 'tech-support', label: 'Online Technical Support', summary: 'Ongoing updates, troubleshooting, and system upkeep.' },
    ],
    ctaLabel: 'Scope Your Custom Software',
    defaultInterest: 'Custom Software Development',
  },

  'crm-erp-development': {
    route: 'crm-erp-development',
    name: 'CRM & ERP Development',
    metaTitle: 'CRM & ERP Software Development Company India | Global Infosoft',
    metaDescription:
      'Custom CRM and ERP software development in India for SMEs, distributors, and manufacturers. Unify sales leads, inventory, purchasing, HRM, and reporting.',
    eyebrow: 'Enterprise Operations • CRM, ERP & Workflow Automation',
    h1: 'Custom CRM & ERP Systems That Connect Sales, Stock & Finance',
    intro:
      'Replace fragmented tools with a unified CRM or ERP built around your pipeline stages, purchasing rules, warehouse stock movement, invoicing, and department reports.',
    overviewHeading: 'Real Visibility Across Departments Without Unnecessary Bloat',
    overviewBody: [
      'Large off-the-shelf ERP packages often force smaller teams to pay for dozens of unused screens while still struggling to fit their actual workflow. Our approach focuses on the exact modules your operations rely on daily.',
      'Whether you need a focused CRM for lead follow-ups or a multi-branch ERP connecting manufacturing, inventory, HRM, and accounting exports, we build clear interfaces your staff can adopt rapidly.',
    ],
    serviceType: 'CRM & ERP Software Development',
    keywords: [
      'CRM Software Development Company India',
      'ERP Software Development Company India',
      'Custom CRM for Small Businesses',
      'ERP for Manufacturing',
    ],
    image: IMAGES.serviceErp,
    imageAlt: 'Business operations team reviewing CRM and ERP dashboards',
    benefits: [
      {
        title: 'Zero Missed Sales Follow-Ups',
        description:
          'Capture enquiries from websites, WhatsApp, and manual calls into a single pipeline with clear ownership and reminder tracking.',
      },
      {
        title: 'Accurate Stock & Purchasing',
        description:
          'Track raw materials, finished goods, purchase orders, vendor records, and dispatches across branches without guesswork.',
      },
      {
        title: 'Faster Management Reporting',
        description:
          'Export daily sales, outstanding invoices, attendance, and production summaries on demand instead of waiting for manual spreadsheets.',
      },
      {
        title: 'Smooth Team Adoption',
        description:
          'Clean role-specific views ensure sales reps, storekeepers, accountants, and executives only see the actions relevant to their role.',
      },
    ],
    features: [
      'Lead Capture, Pipeline & Quotation Tracking',
      'Follow-Up Reminders & Client Communication Logs',
      'Inventory, Stock Transfer & Dispatch Control',
      'Purchase Orders, Vendor & Billing Modules',
      'Manufacturing Work Orders & Shift Reporting',
      'HRM, Leave & Biometric Attendance Sync',
      'Role-Based Permissions & Activity Logs',
      'CSV / PDF Exportable Management Reports',
    ],
    technologies: ['Laravel', 'MySQL', 'PostgreSQL', 'React', 'TypeScript', 'Node.js', 'REST APIs', 'Biometric SDKs'],
    faqs: [
      {
        question: 'Can we launch with CRM first and add ERP modules later?',
        answer:
          'Yes. Most SMEs prefer a phased rollout—starting with lead management or inventory control—and adding billing, purchasing, or HRM modules once staff are comfortable.',
      },
      {
        question: 'Can your ERP connect with biometric attendance machines?',
        answer:
          'Yes. We integrate fingerprint, face-recognition, and card-based attendance devices directly with shift rules, leave tracking, and payroll exports.',
      },
      {
        question: 'Will our existing Excel customer and stock sheets be migrated?',
        answer:
          'Yes. During onboarding we clean, map, and import your existing spreadsheets into structured database tables so your team starts with live business data.',
      },
    ],
    relatedCaseStudy: {
      title: 'Unified CRM, Inventory & Service Desk Suite',
      label: 'Demonstration Showcase',
      objective: 'Link incoming customer leads, order billing, technical support tickets, and follow-up statuses across sales and service teams.',
      solution: 'Structured status workflows, searchable records, CSV report exports, and centralized admin settings for multi-team visibility.',
      stack: 'Laravel / Node.js • React • MySQL • Tailwind CSS',
      note: 'Demonstration workflow representing a modular SME CRM/ERP implementation.',
    },
    relatedRoutes: [
      { route: 'products', label: 'HRM & Payroll Suite', summary: 'Ready-to-deploy attendance, biometric sync, and payroll modules.' },
      { route: 'custom-software-development', label: 'Custom Software Development', summary: 'Bespoke engineering for specialized internal workflows.' },
      { route: 'industries', label: 'Manufacturing & Logistics', summary: 'Industry workflows for plants, warehouses, and distributors.' },
    ],
    ctaLabel: 'Plan Your CRM / ERP',
    defaultInterest: 'CRM / ERP Development',
  },

  'ecommerce-development': {
    route: 'ecommerce-development',
    name: 'E-commerce Development',
    metaTitle: 'E-commerce Development Company | Online Stores | Global Infosoft',
    metaDescription:
      'Custom e-commerce website development with product catalogs, Cashfree, PayU & PayPal payment integration, inventory management, and technical SEO.',
    eyebrow: 'Digital Commerce • Storefronts & Payment Integrations',
    h1: 'E-commerce Development Engineered for Smooth Checkout & Growth',
    intro:
      'Launch fast, trustworthy online stores designed for clear product discovery, reliable payment processing, simple inventory control, and search engine visibility.',
    overviewHeading: 'Online Stores Built for Buyers and Store Operators Alike',
    overviewBody: [
      'Successful online stores remove friction on both sides: shoppers need crisp product photography, mobile-friendly navigation, and safe checkout, while your team needs straightforward order status updates, stock tracking, and invoice generation.',
      'We build custom e-commerce storefronts and B2B ordering portals with flexible payment gateway integration—including Cashfree, PayU, and PayPal—tailored to Indian and international markets.',
    ],
    serviceType: 'E-commerce Development Services',
    keywords: [
      'E-commerce Development Company',
      'Online Store Development India',
      'Cashfree PayU E-commerce Integration',
    ],
    image: IMAGES.serviceEcommerce,
    imageAlt: 'Online e-commerce store catalog and checkout workflow preview',
    benefits: [
      {
        title: 'Frictionless Mobile Checkout',
        description:
          'Clean cart and checkout steps built for smartphone buyers reduce abandonment and support UPI, cards, net banking, and international payments.',
      },
      {
        title: 'Organized Catalog & Inventory',
        description:
          'Manage categories, variants, pricing, stock alerts, and order fulfillment from a single administrative backend.',
      },
      {
        title: 'SEO-Ready Product Architecture',
        description:
          'Clean URLs, descriptive titles, meta descriptions, image alt tags, and crawlable category structures help search engines index your catalog.',
      },
      {
        title: 'Built for India & Global Sales',
        description:
          'Support multi-currency workflows, GST-ready invoicing structures, and domestic or international shipping notifications.',
      },
    ],
    features: [
      'Responsive Product Catalog & Search Filtering',
      'Variant, SKU & Real-Time Inventory Management',
      'Cashfree, PayU & PayPal Payment Gateway Setup',
      'Order Tracking, Status Alerts & Invoice PDFs',
      'Coupons, Bulk Pricing & B2B Quote Requests',
      'Technical SEO & Schema Markup Readiness',
      'SSL Security, Input Validation & Admin Roles',
      'Post-Launch Store Maintenance & Support',
    ],
    technologies: ['React', 'Laravel / PHP', 'WooCommerce', 'Node.js', 'MySQL', 'Cashfree / PayU / PayPal APIs', 'Tailwind CSS'],
    faqs: [
      {
        question: 'Which payment gateways can you integrate?',
        answer:
          'We integrate major Indian and international gateways including Cashfree, PayU, and PayPal—supporting UPI, credit/debit cards, net banking, and bank transfer workflows—subject to your approved merchant account.',
      },
      {
        question: 'Can you build B2B wholesale ordering portals as well as B2C stores?',
        answer:
          'Yes. We can configure trade login accounts, tier-based pricing, minimum order quantities, quotation workflows, and invoice billing alongside standard retail checkout.',
      },
      {
        question: 'Do you assist with shipping notifications and order management?',
        answer:
          'Yes. Admin order screens include payment status updates, dispatch tracking numbers, customer email updates, and exportable sales summaries.',
      },
    ],
    relatedCaseStudy: {
      title: 'Multi-Gateway Store & Order Management Flow',
      label: 'Demonstration Showcase',
      objective: 'Provide customers with a clear online payment experience while giving admins full visibility over transactions, statuses, and exports.',
      solution: 'Implemented selectable payment methods (card, UPI, net banking, transfer), configurable gateway profiles (Cashfree, PayU, PayPal), CSV exports, and receipt references.',
      stack: 'React • TypeScript • Node.js • Payment Gateway SDKs',
      note: 'Demonstration payment flow matching our current live billing interface.',
    },
    relatedRoutes: [
      { route: 'website-development', label: 'Website Development', summary: 'Corporate and brand websites built for speed and clarity.' },
      { route: 'digital-marketing', label: 'Digital Marketing & SEO', summary: 'Drive qualified organic shoppers to product and category pages.' },
      { route: 'payments', label: 'Payment Gateway Demo', summary: 'Preview our Cashfree, PayU & PayPal checkout workflow.' },
    ],
    ctaLabel: 'Start Your Online Store',
    defaultInterest: 'Ecommerce Development',
  },

  'mobile-app-development': {
    route: 'mobile-app-development',
    name: 'Mobile App Development',
    metaTitle: 'Mobile App Development Services | Android & iOS | Global Infosoft',
    metaDescription:
      'Practical Android and iOS mobile app development for field teams, customer bookings, attendance check-ins, and business dashboards connected to your backend.',
    eyebrow: 'Mobile Engineering • Android & iOS Applications',
    h1: 'Mobile App Development for Field Teams & Connected Customers',
    intro:
      'Extend your business operations to Android and iOS with dependable mobile apps built for customer bookings, sales tracking, employee attendance, and real-time operational updates.',
    overviewHeading: 'Mobile Tools Designed Around Real Field Workflows',
    overviewBody: [
      'When staff or customers interact with your business away from a desktop, slow web pages get ignored. A focused mobile application puts essential forms, notifications, and live status checks right in their hand.',
      'We design mobile interfaces connected cleanly to your existing web portal, CRM, ERP, or HRM database so data flows automatically without double entry.',
    ],
    serviceType: 'Mobile Application Development',
    keywords: [
      'Mobile App Development Company India',
      'Android and iOS App Development',
      'Business Mobile App Development',
    ],
    image: IMAGES.serviceMobileApp,
    imageAlt: 'Mobile application interface designed for Android and iOS business users',
    benefits: [
      {
        title: 'Faster Field Reporting',
        description:
          'Sales reps, technicians, and delivery staff submit updates, photos, and check-ins instantly from site instead of waiting until evening.',
      },
      {
        title: 'Unified Web & Mobile Data',
        description:
          'Mobile apps sync directly with your central web API so office teams and management see live progress immediately.',
      },
      {
        title: 'Clean, Accessible UI',
        description:
          'Large tap targets, intuitive screens, and offline-resilient design keep apps usable even on variable mobile networks.',
      },
      {
        title: 'End-to-End Release Support',
        description:
          'We guide architecture, testing, store submission checklists, and ongoing OS compatibility updates after launch.',
      },
    ],
    features: [
      'Android & iOS Cross-Platform Development',
      'Field Staff Check-In & Task Management',
      'Customer Booking & Service Status Portals',
      'Push Notifications & Automated Alerts',
      'Secure Token-Based API Authentication',
      'HRM Leave, Attendance & Payslip Access',
      'Admin Web Dashboard & Analytics Sync',
      'Maintenance & Version Upgrade Support',
    ],
    technologies: ['React Native', 'Flutter', 'TypeScript', 'Laravel APIs', 'Node.js', 'REST / JSON', 'MySQL'],
    faqs: [
      {
        question: 'Should we build native apps or a cross-platform app?',
        answer:
          'For most SMEs and internal business apps, cross-platform engineering (React Native or Flutter) delivers both Android and iOS builds from one codebase—reducing development and maintenance cost significantly.',
      },
      {
        question: 'Can a mobile app connect to our existing website or ERP?',
        answer:
          'Yes. As long as your existing system exposes or can add secure REST APIs, our mobile app can authenticate users and exchange real-time records with it.',
      },
      {
        question: 'Do you help with Google Play Store and Apple App Store publishing?',
        answer:
          'Yes. We prepare store-ready builds, privacy declarations, and submission guidance using your organization’s own developer accounts.',
      },
    ],
    relatedCaseStudy: {
      title: 'Field Workforce & Attendance Companion Concept',
      label: 'Demonstration Showcase',
      objective: 'Allow field staff to log daily attendance, view assigned tasks, and receive manager notifications from smartphones.',
      solution: 'Structured mobile-first workflows backed by secure REST APIs syncing seamlessly with an HRM and task management dashboard.',
      stack: 'React Native / Flutter • REST API • Laravel / Node.js',
      note: 'Demonstration concept illustrating our mobile-to-backend integration approach.',
    },
    relatedRoutes: [
      { route: 'custom-software-development', label: 'Custom Software Development', summary: 'Backends, APIs, and admin portals powering mobile apps.' },
      { route: 'crm-erp-development', label: 'CRM & ERP Development', summary: 'Equip mobile sales teams with live pipeline data.' },
      { route: 'products', label: 'HRM & Payroll Suite', summary: 'Attendance, leave, and shift management software.' },
    ],
    ctaLabel: 'Discuss Your Mobile App',
    defaultInterest: 'Mobile App Development',
  },

  'school-management-software': {
    route: 'school-management-software',
    name: 'School Management Software',
    metaTitle: 'School Management Software India | Global Infosoft',
    metaDescription:
      'Complete school management software in India for admissions, student records, attendance, fee collection, examinations, staff payroll, and parent communication.',
    eyebrow: 'Education Suite • Schools, Colleges & Institutes',
    h1: 'School Management Software That Simplifies Daily Campus Operations',
    intro:
      'Bring student admissions, daily attendance, fee billing, exam records, staff payroll, and parent announcements together in one dependable, easy-to-learn digital platform.',
    overviewHeading: 'Built for Administrators, Teachers, Parents & Accounts Teams',
    overviewBody: [
      'Managing registers, fee receipts, exam mark sheets, and staff leave across paper files drains valuable administrative hours every term. Our school management software organizes academic and financial records cleanly in one place.',
      'Designed for K-12 schools, colleges, and coaching institutes in India and international education markets, the platform can be deployed with role-based logins and tailored fee or grading structures.',
    ],
    serviceType: 'School Management Software',
    keywords: [
      'School Management Software India',
      'School ERP Jamshedpur',
      'Student Fee and Attendance Software',
    ],
    image: IMAGES.industryEducation,
    imageAlt: 'School administrator managing admissions, attendance, and fee records digitally',
    benefits: [
      {
        title: 'Accurate Fee & Receipt Tracking',
        description:
          'Generate structured fee schedules, track paid and pending installments, issue receipts, and review daily collection summaries effortlessly.',
      },
      {
        title: 'Faster Attendance & Leave Workflows',
        description:
          'Record student and teacher attendance daily with optional biometric fingerprint, face recognition, or card-device integration.',
      },
      {
        title: 'Organized Exams & Report Cards',
        description:
          'Maintain class-wise subjects, mark entry permissions, and printable term results without repetitive manual calculations.',
      },
      {
        title: 'Role-Based Security & Support',
        description:
          'Separate views for principals, accountants, teachers, and front-desk staff keep sensitive records protected and backed by online technical support.',
      },
    ],
    features: [
      'Student Admissions & Digital Profiles',
      'Class, Section & Subject Timetables',
      'Daily Student & Staff Attendance Logs',
      'Optional Biometric Device Synchronization',
      'Fee Structure, Online Receipts & Dues Reports',
      'Examination Schedules & Marksheet Generation',
      'Staff HRM, Leave & Monthly Payroll',
      'Notice Board & Parent Notification Workflows',
    ],
    technologies: ['Laravel', 'React', 'MySQL', 'Biometric SDKs', 'PDF Reporting', 'Cashfree / PayU Optional'],
    faqs: [
      {
        question: 'Can the software handle custom fee structures and discounts?',
        answer:
          'Yes. Fee heads, class-wise schedules, transport/hostel add-ons, installment dates, and scholarship or sibling concessions can be configured for your institution.',
      },
      {
        question: 'Does it support teacher biometric attendance and payroll?',
        answer:
          'Yes. Our HRM and payroll engine integrates cleanly with school administration so staff attendance feeds directly into monthly salary calculations.',
      },
      {
        question: 'Do you provide staff training and ongoing technical support?',
        answer:
          'Yes. Every deployment includes structured onboarding sessions for office staff and teachers, plus ongoing remote support plans for updates and troubleshooting.',
      },
    ],
    relatedCaseStudy: {
      title: 'Unified Campus Administration Portal',
      label: 'Demonstration Showcase',
      objective: 'Replace disconnected paper registers and Excel fee trackers with a single reliable campus management system.',
      solution: 'Structured admissions, class rosters, attendance tracking, fee receipt ledgers, and staff payroll inside a role-based web portal.',
      stack: 'Laravel • MySQL • React • PDF Receipt Engine',
      note: 'Demonstration showcase illustrating our school software capabilities.',
    },
    relatedRoutes: [
      { route: 'products', label: 'All Software Products', summary: 'Explore HRM & Payroll, Hotel, Warehouse, Parking & Restaurant suites.' },
      { route: 'tech-support', label: 'Online Technical Support', summary: 'Remote assistance for staff, backups, and biometric devices.' },
      { route: 'industries', label: 'Education Industry Overview', summary: 'How we support schools, colleges, and training centers.' },
    ],
    ctaLabel: 'Request School Software Demo',
    defaultInterest: 'School Management Software',
  },

  'digital-marketing': {
    route: 'digital-marketing',
    name: 'Digital Marketing & SEO',
    metaTitle: 'Digital Marketing & SEO Services India | Global Infosoft',
    metaDescription:
      'Ethical technical SEO, local search optimization, content marketing, and targeted digital campaigns built to attract qualified business enquiries worldwide.',
    eyebrow: 'Search Visibility • Technical SEO & Content Strategy',
    h1: 'Digital Marketing & Technical SEO Focused on Qualified Enquiries',
    intro:
      'Strengthen your visibility on Google Search with clean technical SEO, local Jamshedpur & India targeting, helpful service content, and structured campaigns—without spam tactics or unrealistic promises.',
    overviewHeading: 'Sustainable Organic Growth Built on Technical Foundations',
    overviewBody: [
      'Sustainable search rankings start with a fast, crawlable website, clear service landing pages, accurate local business details, and helpful articles written for real buyer questions.',
      'We avoid keyword stuffing, fabricated reviews, or guaranteed-ranking claims. Instead, we build transparent on-page SEO, Google Business Profile readiness, content roadmaps, and measurable enquiry tracking.',
    ],
    serviceType: 'Digital Marketing & SEO Services',
    keywords: [
      'SEO Services India',
      'Digital Marketing Company Jamshedpur',
      'Local SEO and Technical SEO Services',
    ],
    image: IMAGES.serviceSeo,
    imageAlt: 'SEO specialist analyzing website structure and organic search visibility',
    benefits: [
      {
        title: 'Technical Crawlability Audits',
        description:
          'Identify broken links, duplicate titles, missing meta descriptions, slow scripts, sitemap gaps, and canonical issues blocking indexing.',
      },
      {
        title: 'Search-Intent Landing Pages',
        description:
          'Map commercial keywords cleanly to dedicated service pages so visitors land directly on the solution they searched for.',
      },
      {
        title: 'Local & International SEO',
        description:
          'Align NAP consistency for Google Business Profile locally while structuring multi-region metadata for global SME audiences.',
      },
      {
        title: 'Transparent Reporting',
        description:
          'Track real work completed—content published, technical fixes shipped, and enquiry conversions—once your analytics tools are connected.',
      },
    ],
    features: [
      'Full Technical SEO & On-Page Audits',
      'Keyword Mapping & Search Intent Research',
      'Unique Title, Meta, Canonical & Schema Setup',
      'XML Sitemap, Robots.txt & Redirect Checks',
      'Google Business Profile Optimization Checklist',
      'SEO Blog & Service Landing Page Writing',
      'Internal Linking & Content Structure Planning',
      'Social Media & Paid Campaign Coordination',
    ],
    technologies: ['Google Search Console', 'GA4', 'Schema.org JSON-LD', 'Core Web Vitals', 'XML Sitemaps', 'Technical Audits'],
    faqs: [
      {
        question: 'Can you guarantee #1 Google rankings?',
        answer:
          'No ethical SEO partner can guarantee #1 rankings, because search algorithms evaluate many factors beyond any agency’s direct control. We focus on technical quality, original helpful content, local accuracy, and strong conversion paths.',
      },
      {
        question: 'How long before SEO improvements show results?',
        answer:
          'Technical fixes and indexing updates are typically reflected within weeks, while competitive organic keyword growth usually compounds over 3 to 6 months of consistent content and authority building.',
      },
      {
        question: 'Do you optimize for both local Jamshedpur searches and international markets?',
        answer:
          'Yes. We structure local business details and regional pages alongside broader India and international service pages so each query matches relevant, non-duplicate content.',
      },
    ],
    relatedCaseStudy: {
      title: 'Technical SEO & Service Architecture Overhaul',
      label: 'Demonstration Showcase',
      objective: 'Eliminate thin duplicate pages and missing structured data across a corporate IT website.',
      solution: 'Deployed 8 dedicated service landing pages, 10 original SEO guides with internal links, Organization/LocalBusiness/Service JSON-LD, XML sitemap, and canonical HTTPS/WWW redirects.',
      stack: 'JSON-LD • Sitemaps • Semantic HTML • .htaccess 301',
      note: 'Represents the live technical SEO framework implemented inside this very project.',
    },
    relatedRoutes: [
      { route: 'website-development', label: 'Website Development', summary: 'Fast, responsive websites built with SEO foundations.' },
      { route: 'blog', label: 'SEO & Software Guides', summary: 'Explore 10 in-depth articles with actionable IT insights.' },
      { route: 'contact', label: 'Request SEO Audit', summary: 'Share your domain for an initial technical visibility review.' },
    ],
    ctaLabel: 'Request an SEO Review',
    defaultInterest: 'SEO Services',
  },

  'tech-support': {
    route: 'tech-support',
    name: 'Remote IT & Technical Support',
    metaTitle: 'Remote IT Support Services | Online Tech Support | Global Infosoft',
    metaDescription:
      'ISO 20000-1:2018 certified remote IT support and online technical assistance for websites, servers, custom software, biometric devices, and backups worldwide.',
    eyebrow: 'ISO 20000-1:2018 Certified • Remote IT Service Management',
    h1: 'Dependable Remote IT Support & Ongoing Software Maintenance',
    intro:
      'Keep your business websites, software applications, biometric attendance devices, and daily team operations running smoothly with responsive remote technical support and proactive maintenance.',
    overviewHeading: 'Structured Support When Your Team Needs Answers Quickly',
    overviewBody: [
      'Downtime, broken SSL certificates, failed backups, or out-of-sync attendance machines disrupt daily productivity. Our ISO 20000-1:2018 IT Service Management alignment emphasizes clear ticketing, root-cause troubleshooting, and routine preventive checks.',
      'We support both systems built by Global Infosoft and third-party business websites or applications across India, the UK, USA, Canada, Australia, and Europe.',
    ],
    serviceType: 'Remote IT Support Services',
    keywords: [
      'Remote IT Support Services',
      'Website Security and Maintenance',
      'Online Technical Support India UK USA',
    ],
    image: IMAGES.serviceTechSupport,
    imageAlt: 'Technical support specialist delivering remote IT troubleshooting',
    benefits: [
      {
        title: 'Structured Ticket Tracking',
        description:
          'Log issues with clear urgency levels and track open versus resolved status instead of losing requests inside long email threads.',
      },
      {
        title: 'Security & Backup Hygiene',
        description:
          'Scheduled updates, SSL renewal monitoring, malware checks, and verified backups protect your business from avoidable outages.',
      },
      {
        title: 'Biometric & Software Diagnostics',
        description:
          'Troubleshoot attendance terminal sync errors, payroll export discrepancies, login issues, and database bottlenecks remotely.',
      },
      {
        title: 'Flexible Retainer or Per-Ticket Help',
        description:
          'Choose ongoing monthly maintenance coverage or one-time remote assistance depending on your team’s workload.',
      },
    ],
    features: [
      'Remote Website & CMS Troubleshooting',
      'Security Header, SSL & Update Maintenance',
      'Database & Automated Backup Verification',
      'Biometric Attendance Device Sync Assistance',
      'Custom Software Bug Fixes & Enhancements',
      'User Onboarding & Staff Guidance Sessions',
      'Server / cPanel Configuration Assistance',
      'Multi-Time-Zone Ticket Intake & Escalation',
    ],
    technologies: ['Linux / cPanel', 'SSL / TLS', 'Laravel / PHP', 'Node.js', 'MySQL Backups', 'Remote Diagnostics'],
    faqs: [
      {
        question: 'Can you maintain a website or software that another vendor built?',
        answer:
          'Yes. After a short technical audit to confirm hosting access, code health, and backup readiness, we can take over routine maintenance, security updates, and troubleshooting.',
      },
      {
        question: 'How do clients raise a technical support request?',
        answer:
          'You can submit a ticket directly from our Online Technical Support page, email info@globalinfosofts.com, or request a scheduled remote screen-share session.',
      },
      {
        question: 'Do you support international business hours?',
        answer:
          'We coordinate remote maintenance windows and scheduled support calls across India, UK, Europe, USA, Canada, and Australia.',
      },
    ],
    relatedCaseStudy: {
      title: 'IT Service Desk & Maintenance Workflow',
      label: 'Demonstration Showcase',
      objective: 'Provide businesses with one structured hub for raising, tracking, and resolving technical incidents quickly.',
      solution: 'Implemented urgency-tagged ticket submission, live open/resolved status management in Admin, and documented security/backup checklists.',
      stack: 'Ticket Desk • Email / Remote Session • Security Headers',
      note: 'Integrated directly with the Online Technical Support portal on this website.',
    },
    relatedRoutes: [
      { route: 'support', label: 'Submit Support Ticket', summary: 'Open the interactive support desk and ticket tracker.' },
      { route: 'website-development', label: 'Website Development', summary: 'Upgrade slow or vulnerable legacy websites.' },
      { route: 'about', label: 'ISO 20000-1 Certification', summary: 'View our verified IT Service Management certificate.' },
    ],
    ctaLabel: 'Open Support Desk',
    defaultInterest: 'Online Technical Support',
  },

  'laravel-development': {
    route: 'laravel-development',
    name: 'Laravel Development',
    metaTitle: 'Laravel Development Company & Web App Services | Global Infosoft',
    metaDescription:
      'Custom Laravel development company in India building secure web applications, REST APIs, SaaS portals, and PHP upgrades for USA, Canada, UK, UAE & India clients.',
    eyebrow: 'PHP & Laravel Engineering • APIs, Portals & Modernization',
    h1: 'Laravel Development Company for Secure Web Applications',
    intro:
      'Global Infosoft builds maintainable Laravel web applications, customer portals, REST APIs, and custom admin backends — helping businesses modernize legacy PHP systems and launch reliable software faster.',
    overviewHeading: 'Clean Laravel Architecture Built for Long-Term Maintenance',
    overviewBody: [
      'Laravel remains one of the most dependable PHP frameworks for business dashboards, multi-role portals, CRM/ERP modules, and API-driven applications because of its structured routing, authentication, queues, and database migration tooling.',
      'Our Laravel developers follow clear MVC conventions, parameterized Eloquent queries, automated validation, and documented deployment workflows so internal teams or future maintainers can extend your application without rewriting it.',
    ],
    serviceType: 'Laravel Web Application Development Services',
    keywords: [
      'Laravel development company',
      'Laravel web application development',
      'Laravel developers',
      'custom Laravel development',
      'Laravel web application development services',
    ],
    image: IMAGES.heroWorkplace,
    imageAlt: 'Laravel developer building a custom PHP web application and REST API backend',
    benefits: [
      {
        title: 'Structured Security Practices',
        description:
          'Built-in CSRF protection, hashed authentication, role-based middleware, and parameterized Eloquent queries reduce common web vulnerabilities.',
      },
      {
        title: 'Seamless API & Gateway Integrations',
        description:
          'Connect Cashfree, PayU, PayPal, CRM webhooks, SMS providers, email relays, and mobile apps through clean RESTful Laravel endpoints.',
      },
      {
        title: 'Legacy PHP Upgrade Paths',
        description:
          'Migrate aging Core PHP or outdated Laravel codebases onto supported PHP 8.x and modern Laravel releases with minimal operational disruption.',
      },
      {
        title: 'Full Source Code Ownership',
        description:
          'Clean Git repositories, environment templates, database seeders, and deployment notes handed directly to your organization.',
      },
    ],
    features: [
      'Custom Laravel Web Application Development',
      'REST API Design & Third-Party Integrations',
      'Multi-Tenant SaaS & Client Portal Engineering',
      'Legacy PHP to Modern Laravel Migration',
      'Role-Based Admin Panels & Approval Workflows',
      'MySQL / PostgreSQL Schema Design & Optimization',
      'Background Queues, Scheduled Jobs & Notifications',
      'Post-Launch Maintenance & Version Upgrades',
    ],
    technologies: ['Laravel', 'PHP 8.x', 'MySQL', 'PostgreSQL', 'REST APIs', 'React / Livewire', 'Tailwind CSS', 'Linux / cPanel'],
    faqs: [
      {
        question: 'When should we choose custom Laravel development over WordPress?',
        answer:
          'WordPress works well for content-heavy marketing sites and simple blogs. Custom Laravel development is the better fit when you need multi-role user dashboards, complex business rules, custom billing workflows, inventory logic, or API integrations powering mobile apps.',
      },
      {
        question: 'Can you upgrade or maintain an existing Laravel application?',
        answer:
          'Yes. We audit your current Laravel version, PHP runtime, composer dependencies, database queries, and security headers before proposing a phased upgrade and bug-fix plan.',
      },
      {
        question: 'Can international teams hire your Laravel developers remotely?',
        answer:
          'Yes. We provide milestone-based custom Laravel development services for businesses across the USA, Canada, UK, UAE, and India using scheduled video calls, Git workflows, and private staging servers.',
      },
    ],
    relatedCaseStudy: {
      title: 'Custom Laravel Business Portal Blueprint',
      label: 'Demonstration Showcase',
      objective: 'Replace fragmented spreadsheets and an aging PHP admin panel with a clean Laravel portal supporting role-based access, approvals, and API reporting.',
      solution: 'Structured Eloquent models, REST endpoints, queued email alerts, validated forms, and automated CSV/PDF exports deployable on standard Linux cloud or cPanel hosting.',
      stack: 'Laravel • PHP 8.x • MySQL • Tailwind CSS • REST APIs',
      note: 'Reference demonstration blueprint reflecting our Laravel engineering standard.',
    },
    relatedRoutes: [
      { route: 'custom-software-development', label: 'Custom Software Development', summary: 'Broader bespoke systems and workflow automation planning.' },
      { route: 'crm-erp-development', label: 'CRM & ERP Development', summary: 'Custom sales pipelines, inventory, and operations platforms.' },
      { route: 'ecommerce-development', label: 'E-commerce Development', summary: 'Custom online stores, catalogs, and payment workflows.' },
    ],
    ctaLabel: 'Request Laravel Estimate',
    defaultInterest: 'Custom Software Development',
  },
};
