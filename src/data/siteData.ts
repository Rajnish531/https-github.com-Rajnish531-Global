import type {
  BlogArticle,
  EnquiryItem,
  PageRoute,
  PageVisibilityItem,
  PortfolioItem,
  SeoSettings,
  SiteSettings,
  SupportTicket,
} from '../types';

export const IMAGES = {
  logo: '/assets/aistudio/file_8e337cb6.png',
  heroWorkplace: '/assets/images/hero_workplace.jpg',
  aboutOfficeTeam: '/assets/images/about_office_team.jpg',
  aboutCollaboration: '/assets/images/about_collaboration.jpg',
  careersHero: '/assets/images/careers_hiring_hero.jpg',
  certIso9001: '/assets/aistudio/Screenshot_2026-12-14_145251_103f525d.png',
  certIso27001: '/assets/aistudio/Screenshot_2026-12-14_145339_03c66d16.png',
  certIso20000: '/assets/aistudio/Screenshot_2026-12-14_145443_60583c5c.png',
  solutionCustomDev: '/assets/images/solution_custom_dev.jpg',
  solutionAttendance: '/assets/images/solution_attendance.jpg',
  onlineTechSupport: '/assets/images/online_tech_support.jpg',
  blogTechnology: '/assets/images/blog_technology.jpg',
  blogTechnologyAlt: '/assets/images/blog_technology.jpg',
  industryEducation: '/assets/images/industry_education.jpg',
  industryHospitality: '/assets/images/industry_hospitality.jpg',
  industryManufacturing: '/assets/images/industry_manufacturing.jpg',
  industryHealthcare: '/assets/images/industry_healthcare.jpg',
  industryWarehouse: '/assets/images/industry_warehouse.jpg',
  industryCorporate: '/assets/images/industry_corporate.jpg',
  serviceWebsiteDev: '/assets/images/service_website_dev.jpg',
  serviceEcommerce: '/assets/images/service_ecommerce.jpg',
  serviceCrm: '/assets/images/service_crm.jpg',
  serviceErp: '/assets/images/service_erp.jpg',
  serviceMobileApp: '/assets/images/service_mobile_app.jpg',
  serviceDigitalMarketing: '/assets/images/service_digital_marketing.jpg',
  serviceSeo: '/assets/images/service_seo.jpg',
  serviceParking: '/assets/images/service_parking.jpg',
  serviceTravel: '/assets/images/service_travel.jpg',
  serviceRestaurant: '/assets/images/service_restaurant.jpg',
  serviceTechSupport: '/assets/images/service_tech_support.jpg',
  heroOverviewBg: '/assets/images/hero_overview_bg.jpg',
  heroWorldMap: '/assets/images/hero_world_map.jpg',
} as const;

export const NAV_LINKS: { route: PageRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'about', label: 'About Us' },
  { route: 'support', label: 'Online Technical Support' },
  { route: 'services', label: 'Services' },
  { route: 'products', label: 'Products' },
  { route: 'industries', label: 'Industries' },
  { route: 'portfolio', label: 'Portfolio' },
  { route: 'blog', label: 'Blog' },
  { route: 'careers', label: 'Careers' },
  { route: 'contact', label: 'Contact' },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  email: '[contact@globalinfosoft.com]',
  supportEmail: '[support@globalinfosoft.com]',
  phone: '[Phone Number Placeholder]',
  supportPhone: '[Support Phone Placeholder]',
  whatsapp: '[WhatsApp Number Placeholder]',
  videoCallLink: '[Google Meet / Zoom Booking Link]',
  address: '[Office Address Placeholder]',
  supportHours: '[Support Hours Placeholder]',
  founded: '[Year Founded Placeholder]',
  leadership: '[Founder / Leadership Name Placeholder]',
};

export interface ServiceItem {
  id: string;
  group: 'software' | 'marketing' | 'support' | 'business';
  title: string;
  shortDesc: string;
  fullDesc: string;
  iconName: string;
  bgImage: string;
  ctaLabel: string;
  targetRoute: PageRoute;
  targetAnchor?: string;
  kicker?: string;
}

export const ALL_SERVICES: ServiceItem[] = [
  {
    id: 'website-dev',
    group: 'software',
    title: 'Website Development',
    shortDesc:
      'Clean, responsive corporate and business websites built for clear communication, fast loading, and easy enquiry capture.',
    fullDesc:
      'Responsive corporate websites, landing pages, and content portals designed for clear messaging and fast performance across desktop and mobile.',
    iconName: 'globe',
    bgImage: IMAGES.serviceWebsiteDev,
    ctaLabel: 'Request Proposal',
    targetRoute: 'contact',
  },
  {
    id: 'ecommerce-dev',
    group: 'software',
    title: 'Ecommerce Development',
    shortDesc:
      'Reliable online storefronts with product catalogs, inventory tracking, checkout workflows, and order management.',
    fullDesc:
      'Online storefronts with organized product catalogs, cart and payment flows, inventory tracking, and order notifications.',
    iconName: 'shopping-cart',
    bgImage: IMAGES.serviceEcommerce,
    ctaLabel: 'Request Proposal',
    targetRoute: 'contact',
  },
  {
    id: 'custom-dev',
    group: 'software',
    title: 'Custom Software Development',
    shortDesc:
      'Tailored web and desktop applications built around your exact internal processes, reporting needs, and user roles.',
    fullDesc:
      "Purpose-built web and desktop software engineered around your company's internal workflows, permissions, and reporting.",
    iconName: 'code',
    bgImage: IMAGES.solutionCustomDev,
    ctaLabel: 'Request Proposal',
    targetRoute: 'contact',
  },
  {
    id: 'crm-dev',
    group: 'software',
    title: 'CRM Development',
    shortDesc:
      'Customer relationship systems to track leads, follow-ups, client communications, and sales pipelines in one place.',
    fullDesc:
      'Centralized customer and lead management systems to track enquiries, follow-ups, quotations, and sales team activity.',
    iconName: 'network',
    bgImage: IMAGES.serviceCrm,
    ctaLabel: 'Request Proposal',
    targetRoute: 'contact',
  },
  {
    id: 'erp-dev',
    group: 'software',
    title: 'ERP Development',
    shortDesc:
      'Integrated enterprise resource planning connecting finance, inventory, purchasing, and operations across departments.',
    fullDesc:
      'Unified enterprise resource planning linking purchasing, inventory, billing, HR, and operational reporting.',
    iconName: 'landmark',
    bgImage: IMAGES.serviceErp,
    ctaLabel: 'Request Proposal',
    targetRoute: 'contact',
  },
  {
    id: 'mobile-dev',
    group: 'software',
    title: 'Mobile App Development',
    shortDesc:
      'Practical Android and iOS applications for field staff, customer bookings, and on-the-go business management.',
    fullDesc:
      'Android and iOS mobile apps for customer service, field operations, attendance check-ins, and business dashboards.',
    iconName: 'smartphone',
    bgImage: IMAGES.serviceMobileApp,
    ctaLabel: 'Request Proposal',
    targetRoute: 'contact',
  },
  {
    id: 'digital-marketing',
    group: 'marketing',
    kicker: 'Digital Marketing',
    title: 'Digital Marketing',
    shortDesc:
      'Targeted online campaigns, content planning, and social media outreach to help businesses reach the right customers.',
    fullDesc:
      'Structured online campaigns, social media management, and audience targeting focused on measurable business enquiries.',
    iconName: 'megaphone',
    bgImage: IMAGES.serviceDigitalMarketing,
    ctaLabel: 'Discuss Campaigns',
    targetRoute: 'contact',
  },
  {
    id: 'seo',
    group: 'marketing',
    kicker: 'Search Visibility',
    title: 'SEO Services',
    shortDesc:
      'On-page optimization, technical site structure, and search visibility improvements to attract steady organic enquiries.',
    fullDesc:
      'Technical site audits, keyword structure, and content improvements to help customers find your business organically.',
    iconName: 'search',
    bgImage: IMAGES.serviceSeo,
    ctaLabel: 'Discuss SEO',
    targetRoute: 'contact',
  },
  {
    id: 'tech-support',
    group: 'support',
    kicker: 'Technical Support',
    title: 'Online Technical Support',
    shortDesc:
      'Remote troubleshooting, software updates, user assistance, and system maintenance to keep your team working without interruption.',
    fullDesc:
      'Remote diagnostics, software updates, staff guidance, and ongoing maintenance to keep your systems dependable.',
    iconName: 'headset',
    bgImage: IMAGES.serviceTechSupport,
    ctaLabel: 'Explore Support',
    targetRoute: 'support',
  },
  {
    id: 'school-sw',
    group: 'business',
    title: 'School Management Software',
    shortDesc:
      'Manage student admissions, attendance, fee collection, exam records, and daily school administration.',
    fullDesc:
      'Student admissions, attendance, fee billing, exams, and administrative reporting.',
    iconName: 'graduation-cap',
    bgImage: IMAGES.industryEducation,
    ctaLabel: 'View Product Details',
    targetRoute: 'products',
    targetAnchor: 'school',
  },
  {
    id: 'hotel-sw',
    group: 'business',
    title: 'Hotel Management Software',
    shortDesc:
      'Handle room reservations, guest check-ins, housekeeping status, billing, and front-desk operations.',
    fullDesc:
      'Room bookings, guest check-in/out, billing, and front-desk coordination.',
    iconName: 'hotel',
    bgImage: IMAGES.industryHospitality,
    ctaLabel: 'View Product Details',
    targetRoute: 'products',
    targetAnchor: 'hotel',
  },
  {
    id: 'warehouse-sw',
    group: 'business',
    title: 'Warehouse Management Software',
    shortDesc:
      'Track stock levels, incoming shipments, dispatch logs, and product locations across storage facilities.',
    fullDesc:
      'Inventory levels, stock movement logs, and product dispatch tracking.',
    iconName: 'warehouse',
    bgImage: IMAGES.industryWarehouse,
    ctaLabel: 'View Product Details',
    targetRoute: 'products',
    targetAnchor: 'warehouse',
  },
  {
    id: 'parking-sw',
    group: 'business',
    title: 'Parking Management Software',
    shortDesc:
      'Record vehicle entry and exit, slot availability, ticket billing, and daily parking facility reports.',
    fullDesc:
      'Vehicle entry/exit logging, slot tracking, billing, and daily reports.',
    iconName: 'car',
    bgImage: IMAGES.serviceParking,
    ctaLabel: 'View Product Details',
    targetRoute: 'products',
    targetAnchor: 'parking',
  },
  {
    id: 'travel-sw',
    group: 'business',
    title: 'Travel Management Software',
    shortDesc:
      'Organize travel bookings, itineraries, customer profiles, vendor reservations, and agency invoicing.',
    fullDesc:
      'Travel bookings, customer profiles, reservations, and agency invoicing.',
    iconName: 'plane',
    bgImage: IMAGES.serviceTravel,
    ctaLabel: 'View Product Details',
    targetRoute: 'products',
    targetAnchor: 'travel',
  },
  {
    id: 'restaurant-sw',
    group: 'business',
    title: 'Restaurant Management Software',
    shortDesc:
      'Streamline table bookings, kitchen orders, menu updates, POS billing, and daily restaurant sales.',
    fullDesc:
      'Order management, menu items, table bookings, and daily billing.',
    iconName: 'utensils',
    bgImage: IMAGES.serviceRestaurant,
    ctaLabel: 'View Product Details',
    targetRoute: 'products',
    targetAnchor: 'restaurant',
  },
];

export const HRM_FEATURES = [
  'Employee Management',
  'Attendance Management',
  'Fingerprint Device Integration',
  'Face Recognition Integration',
  'Card-Based Attendance',
  'Leave Management',
  'Employee In/Out Tracking',
  'Payroll Management',
  'Daily Reports',
  'Custom Notifications',
];

export const SOFTWARE_PRODUCTS = [
  {
    id: 'school',
    category: 'Education',
    title: 'School Management Software',
    description:
      'A software solution to help schools manage student records, attendance, fees, examinations and daily administrative activities.',
    image: IMAGES.industryEducation,
    imageAlt: 'School administrator managing student records',
    iconName: 'graduation-cap',
  },
  {
    id: 'hotel',
    category: 'Hospitality',
    title: 'Hotel Management Software',
    description:
      'Manage room bookings, guest information, reservations, billing and day-to-day hotel operations.',
    image: IMAGES.industryHospitality,
    imageAlt: 'Hotel front desk managing guest reservations',
    iconName: 'hotel',
  },
  {
    id: 'warehouse',
    category: 'Logistics',
    title: 'Warehouse Management Software',
    description:
      'Manage inventory, stock movements, product records and warehouse activities more efficiently.',
    image: IMAGES.industryWarehouse,
    imageAlt: 'Warehouse coordinator scanning inventory',
    iconName: 'warehouse',
  },
  {
    id: 'parking',
    category: '05 • Facility Operations',
    badgeTitle: 'Gate Entry & Billing',
    badgeMeta: 'Active Bays',
    title: 'Parking Management Software',
    description:
      'Manage vehicle entry and exit, parking records, billing and daily parking operations.',
    iconName: 'car',
  },
  {
    id: 'travel',
    category: '06 • Travel Agencies',
    badgeTitle: 'Itineraries & Bookings',
    title: 'Travel Management Software',
    description:
      'Manage travel bookings, customer information, reservations and travel-related business activities.',
    iconName: 'plane',
  },
  {
    id: 'restaurant',
    category: '07 • Food & Dining',
    badgeTitle: 'POS Orders & Tables',
    title: 'Restaurant Management Software',
    description:
      'Manage restaurant orders, menu items, billing, table bookings and daily restaurant operations.',
    iconName: 'utensils',
  },
];

export interface IndustryItem {
  id: string;
  sector: 'workforce' | 'hospitality' | 'commerce';
  category: string;
  homeTitle: string;
  pageTitle: string;
  homeDesc: string;
  pageDesc: string;
  image: string;
  imageAlt: string;
  linkLabel: string;
  targetRoute: PageRoute;
  targetAnchor?: string;
}

export const INDUSTRIES: IndustryItem[] = [
  {
    id: 'education',
    sector: 'workforce',
    category: 'Education',
    homeTitle: 'Education',
    pageTitle: 'Schools, Colleges & Institutes',
    homeDesc: 'Student records, fee management, attendance, and school administration portals.',
    pageDesc:
      'Manage student admissions, fee collection, exam records, staff attendance, and parent notifications from one unified portal.',
    image: IMAGES.industryEducation,
    imageAlt: 'School administration office using Global Infosoft software',
    linkLabel: 'School Software →',
    targetRoute: 'products',
    targetAnchor: 'school',
  },
  {
    id: 'hospitality',
    sector: 'hospitality',
    category: 'Hospitality',
    homeTitle: 'Hospitality',
    pageTitle: 'Hotels & Resorts',
    homeDesc: 'Room reservations, guest billing, and front-desk management for hotels.',
    pageDesc:
      'Streamline room bookings, guest check-in and check-out, housekeeping coordination, shift attendance, and daily front-desk billing.',
    image: IMAGES.industryHospitality,
    imageAlt: 'Hotel front-desk team managing guest check-in',
    linkLabel: 'Hotel Software →',
    targetRoute: 'products',
    targetAnchor: 'hotel',
  },
  {
    id: 'manufacturing',
    sector: 'workforce',
    category: 'Manufacturing',
    homeTitle: 'Manufacturing',
    pageTitle: 'Factories & Production Units',
    homeDesc: 'Shift-based biometric attendance, ERP workflows, and plant workforce reporting.',
    pageDesc:
      'Connect fingerprint and face-recognition devices across plant gates to multi-shift HRM, overtime payroll, and ERP production reporting.',
    image: IMAGES.industryManufacturing,
    imageAlt: 'Manufacturing supervisor tracking plant operations',
    linkLabel: 'HRM & Biometrics →',
    targetRoute: 'products',
    targetAnchor: 'hrm-payroll',
  },
  {
    id: 'healthcare',
    sector: 'workforce',
    category: 'Healthcare',
    homeTitle: 'Healthcare',
    pageTitle: 'Clinics & Hospitals',
    homeDesc: 'Staff scheduling, attendance tracking, and clinic management software.',
    pageDesc:
      'Coordinate rotating nurse and doctor shifts, card-based or biometric attendance tracking, leave approvals, and custom clinic administration portals.',
    image: IMAGES.industryHealthcare,
    imageAlt: 'Healthcare clinic coordinator managing staff schedules',
    linkLabel: 'Workforce Suite →',
    targetRoute: 'products',
    targetAnchor: 'hrm-payroll',
  },
  {
    id: 'logistics',
    sector: 'commerce',
    category: 'Logistics & Warehousing',
    homeTitle: 'Logistics and Warehousing',
    pageTitle: 'Distribution & Storage Hubs',
    homeDesc: 'Inventory control, stock movement tracking, and warehouse dispatch systems.',
    pageDesc:
      'Track real-time stock movement, incoming shipments, dispatch logs, and warehouse staff attendance across multiple storage locations.',
    image: IMAGES.industryWarehouse,
    imageAlt: 'Warehouse staff tracking inventory and dispatches',
    linkLabel: 'Warehouse Software →',
    targetRoute: 'products',
    targetAnchor: 'warehouse',
  },
  {
    id: 'corporate',
    sector: 'workforce',
    category: 'Corporate Businesses',
    homeTitle: 'Corporate Businesses',
    pageTitle: 'Offices & Service Enterprises',
    homeDesc: 'HRM, payroll, CRM, and custom web portals for growing office teams.',
    pageDesc:
      'Unify HRM and payroll, CRM lead pipelines, corporate websites, and ongoing online technical support under one reliable partner.',
    image: IMAGES.industryCorporate,
    imageAlt: 'Corporate office team collaborating on digital operations',
    linkLabel: 'Corporate Services →',
    targetRoute: 'services',
  },
  {
    id: 'retail',
    sector: 'commerce',
    category: 'Retail',
    homeTitle: 'Retail',
    pageTitle: 'Retail Chains & Online Stores',
    homeDesc: 'Ecommerce storefronts, multi-branch staff attendance, and inventory visibility.',
    pageDesc:
      'Launch fast ecommerce storefronts, sync multi-branch store inventory, track retail staff shifts, and grow online visibility with SEO.',
    image: IMAGES.aboutCollaboration,
    imageAlt: 'Retail and ecommerce operations team reviewing store data',
    linkLabel: 'Ecommerce Solutions →',
    targetRoute: 'services',
    targetAnchor: 'ecommerce-dev',
  },
  {
    id: 'restaurants',
    sector: 'hospitality',
    category: 'Restaurants',
    homeTitle: 'Restaurants',
    pageTitle: 'Restaurants, Cafes & Catering',
    homeDesc: 'Table reservations, order ticketing, menu control, and daily billing.',
    pageDesc:
      'Manage table reservations, kitchen order routing, menu updates, POS billing, and daily outlet settlement reports cleanly.',
    image: IMAGES.heroWorkplace,
    imageAlt: 'Restaurant and hospitality operations management',
    linkLabel: 'Restaurant Software →',
    targetRoute: 'products',
    targetAnchor: 'restaurant',
  },
  {
    id: 'travel',
    sector: 'hospitality',
    category: 'Travel & Tourism',
    homeTitle: 'Travel and Tourism',
    pageTitle: 'Travel Agencies & Tour Operators',
    homeDesc: 'Booking management, customer records, and itinerary coordination tools.',
    pageDesc:
      'Organize itinerary bookings, customer profiles, vendor reservations, agency invoicing, and parking or fleet coordination.',
    image: IMAGES.aboutOfficeTeam,
    imageAlt: 'Travel and tourism agency coordinators',
    linkLabel: 'Travel Software →',
    targetRoute: 'products',
    targetAnchor: 'travel',
  },
];

export const PROCESS_STEPS = [
  {
    step: 'Step 01',
    shortStep: 'Step 1',
    title: 'Understand Your Requirements',
    description:
      'We discuss your business goals, daily challenges, and technical needs in plain terms.',
  },
  {
    step: 'Step 02',
    shortStep: 'Step 2',
    title: 'Plan and Design the Solution',
    description:
      'We map the architecture, user screens, and workflows before writing production code.',
  },
  {
    step: 'Step 03',
    shortStep: 'Step 3',
    title: 'Development and Implementation',
    description:
      'Our team builds, tests, deploys, and trains your staff so adoption is smooth.',
  },
  {
    step: 'Step 04',
    shortStep: 'Step 4',
    title: 'Support and Maintenance',
    description:
      'We remain available for updates, troubleshooting, and future feature additions.',
  },
];

export const WHY_CHOOSE_PILLARS = [
  {
    title: 'Customized Software Solutions',
    description:
      "Software shaped around your company's actual workflows, forms, and reporting rules.",
  },
  {
    title: 'Business-Focused Development',
    description:
      'Every feature is designed to save staff time and reduce manual errors in daily work.',
  },
  {
    title: 'Multiple Technology Services',
    description:
      'Work with one partner for websites, custom apps, business software, and digital marketing.',
  },
  {
    title: 'Practical Solutions for Business Needs',
    description:
      'Straightforward interfaces that your team can learn quickly without unnecessary complexity.',
  },
  {
    title: 'Professional Technical Support',
    description:
      'Responsive online support when your team needs help with setup, users, or troubleshooting.',
  },
  {
    title: 'Ongoing Maintenance',
    description:
      'Regular updates, security checks, and system upkeep to keep operations running smoothly.',
  },
  {
    title: 'Customer-Focused Approach',
    description:
      'Honest recommendations, realistic timelines, and attentive service from initial enquiry through post-launch support.',
    spanFull: true,
  },
];

export const INITIAL_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'pf-web',
    category: 'web',
    kicker: 'Website Projects',
    title: '[Website Project Title Placeholder]',
    description:
      '[Replace with verified corporate website screenshot, client industry, responsive layout scope, and enquiry conversion summary.]',
    tag: 'Web / SEO',
    image: IMAGES.heroWorkplace,
    imageAlt: 'Corporate website project showcase preview',
  },
  {
    id: 'pf-ecom',
    category: 'web',
    kicker: 'Ecommerce Projects',
    title: '[Ecommerce Store Title Placeholder]',
    description:
      '[Replace with verified online store screenshot, product catalog structure, payment gateway, and order tracking integration notes.]',
    tag: 'Ecommerce',
    image: IMAGES.aboutCollaboration,
    imageAlt: 'Ecommerce storefront project showcase preview',
  },
  {
    id: 'pf-custom',
    category: 'custom',
    kicker: 'Custom Software',
    title: '[Custom Application Title Placeholder]',
    description:
      '[Replace with verified bespoke web or desktop application details, user permissions, and operational workflow goals.]',
    tag: 'Custom App',
    image: IMAGES.solutionCustomDev,
    imageAlt: 'Custom software engineering project preview',
  },
  {
    id: 'pf-crm',
    category: 'custom',
    kicker: 'CRM & ERP Solutions',
    title: '[CRM / ERP Deployment Placeholder]',
    description:
      '[Replace with verified CRM or ERP implementation overview, connected departments, and reporting dashboards.]',
    tag: 'CRM / ERP',
    image: IMAGES.industryCorporate,
    imageAlt: 'CRM and ERP deployment preview',
  },
  {
    id: 'pf-mobile',
    category: 'apps',
    kicker: 'Mobile Applications',
    title: '[Mobile App Project Placeholder]',
    description:
      '[Replace with verified Android and iOS app screens, target users, field check-in features, and core functionality.]',
    tag: 'Android / iOS',
    image: IMAGES.aboutOfficeTeam,
    imageAlt: 'Mobile application development preview',
  },
  {
    id: 'pf-suite',
    category: 'apps',
    kicker: 'Business Software',
    title: '[Business Software Rollout Placeholder]',
    description:
      '[Replace with verified HRM & Payroll, School, Hotel, or Warehouse software deployment example and biometric hardware setup.]',
    tag: 'HRM / Suite',
    image: IMAGES.solutionAttendance,
    imageAlt: 'HRM and biometric attendance software rollout',
  },
];

export const INITIAL_BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'blog-featured',
    topic: 'hrm',
    featured: true,
    date: '18 Dec 2026',
    categoryLabel: 'HRM & Payroll',
    title: 'Connecting Biometric Attendance Directly to Monthly Payroll',
    excerpt:
      'How integrating fingerprint, face recognition, and card-based terminals removes manual timesheet errors for HR teams, speeds up month-end salary processing, and gives managers clear daily in/out visibility.',
    image: IMAGES.solutionAttendance,
    imageAlt: 'Biometric attendance device synced with payroll',
    ctaLabel: 'Explore HRM & Payroll →',
    targetRoute: 'products',
    targetAnchor: 'hrm-payroll',
  },
  {
    id: 'blog-1',
    topic: 'software',
    date: '11 Dec 2026',
    categoryLabel: 'CRM & ERP',
    title: 'When to Choose Custom Software Over Off-the-Shelf Tools',
    excerpt:
      'Practical signs your growing business needs tailored CRM, ERP, or industry-specific automation instead of disconnected spreadsheets.',
    image: IMAGES.blogTechnology,
    imageAlt: 'Evaluating custom software versus off-the-shelf tools',
    ctaLabel: 'Read More →',
    targetRoute: 'services',
    targetAnchor: 'custom-dev',
  },
  {
    id: 'blog-2',
    topic: 'digital',
    date: '04 Dec 2026',
    categoryLabel: 'Digital & SEO',
    title: 'Building an Ecommerce & SEO Foundation That Converts',
    excerpt:
      'Simple technical and content habits that help business websites and online stores attract steady organic enquiries.',
    image: IMAGES.aboutCollaboration,
    imageAlt: 'Building an ecommerce and SEO foundation',
    ctaLabel: 'Read More →',
    targetRoute: 'services',
    targetAnchor: 'seo',
  },
  {
    id: 'blog-3',
    topic: 'support',
    date: '27 Nov 2026',
    categoryLabel: 'IT Support',
    title: 'Why Routine Software Maintenance Prevents Costly Downtime',
    excerpt:
      'Scheduled backups, attendance device health checks, and timely software updates keep daily operations running smoothly.',
    image: IMAGES.onlineTechSupport,
    imageAlt: 'Proactive online technical support and system maintenance',
    ctaLabel: 'Explore Support →',
    targetRoute: 'support',
  },
  {
    id: 'blog-4',
    topic: 'software',
    date: '19 Nov 2026',
    categoryLabel: 'Operations',
    title: 'Simplifying Stock Movement & Dispatch Logs in Warehouses',
    excerpt:
      'How structured warehouse management software gives operations teams clear visibility into stock levels and daily dispatches.',
    image: IMAGES.industryWarehouse,
    imageAlt: 'Warehouse inventory tracking software',
    ctaLabel: 'Warehouse Software →',
    targetRoute: 'products',
    targetAnchor: 'warehouse',
  },
  {
    id: 'blog-5',
    topic: 'hrm',
    date: '10 Nov 2026',
    categoryLabel: 'HRM & Payroll',
    title: 'Managing Rotating Shifts Across Multiple Branches',
    excerpt:
      'Configuring leave policies, late-arrival rules, and centralized attendance reports for multi-location teams.',
    image: IMAGES.industryManufacturing,
    imageAlt: 'Multi-shift attendance tracking for factories',
    ctaLabel: 'View HRM Suite →',
    targetRoute: 'products',
    targetAnchor: 'hrm-payroll',
  },
  {
    id: 'blog-6',
    topic: 'digital',
    date: '02 Nov 2026',
    categoryLabel: 'Business Software',
    title: 'Moving School & Hospitality Records to One Central System',
    excerpt:
      'Replacing paper registers with clean digital workflows for admissions, room bookings, billing, and daily reporting.',
    image: IMAGES.industryEducation,
    imageAlt: 'Digital portals for schools and institutions',
    ctaLabel: 'View All Products →',
    targetRoute: 'products',
  },
];

export const INITIAL_ENQUIRIES: EnquiryItem[] = [
  {
    id: 'enq-1',
    contact: '[Sample Lead Placeholder A]',
    interest: 'HRM & Payroll Management Software',
    channel: 'WhatsApp',
    status: 'New',
    createdAt: '2026-12-27',
  },
  {
    id: 'enq-2',
    contact: '[Sample Lead Placeholder B]',
    interest: 'Custom Software & ERP Integration',
    channel: 'Video Call',
    status: 'Scheduled',
    createdAt: '2026-12-26',
  },
  {
    id: 'enq-3',
    contact: '[Sample Support Placeholder C]',
    interest: 'Fingerprint Attendance Device Sync',
    channel: 'Email',
    status: 'Replied',
    createdAt: '2026-12-25',
  },
  {
    id: 'enq-4',
    contact: '[Sample Lead Placeholder D]',
    interest: 'Ecommerce & SEO',
    channel: 'Email',
    status: 'Replied',
    createdAt: '2026-12-24',
  },
];

export const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: '#SUP-101',
    system: 'Biometric Attendance Sync',
    channel: 'WhatsApp',
    status: 'Open',
    createdAt: '2026-12-27',
  },
  {
    id: '#SUP-102',
    system: 'School Portal Fee Report',
    channel: 'Video Call',
    status: 'Open',
    createdAt: '2026-12-26',
  },
  {
    id: '#SUP-103',
    system: 'Website SSL & Backup Check',
    channel: 'Email',
    status: 'Open',
    createdAt: '2026-12-25',
  },
];

export const INITIAL_PAGES: PageVisibilityItem[] = [
  {
    id: 'home',
    title: 'Home',
    primaryFunction: 'Corporate landing, services, HRM suite & enquiry',
    published: true,
  },
  {
    id: 'about',
    title: 'About Us',
    primaryFunction: 'Who We Are, Mission, Vision & Approach',
    published: true,
  },
  {
    id: 'services',
    title: 'Our Services',
    primaryFunction: '15 IT services & 3 engagement pricing tiers',
    published: true,
  },
  {
    id: 'support',
    title: 'Online Technical Support',
    primaryFunction: 'Support capabilities, pricing & ticket intake',
    published: true,
  },
  {
    id: 'products',
    title: 'Our Software Products',
    primaryFunction: '7 business software products & license tiers',
    published: true,
  },
  {
    id: 'industries',
    title: 'Industries We Serve',
    primaryFunction: '9 industry sectors with category filtering',
    published: true,
  },
  {
    id: 'portfolio',
    title: 'Portfolio',
    primaryFunction: '6 category showcase slots & delivery steps',
    published: true,
  },
  {
    id: 'blog',
    title: 'Blog & Insights',
    primaryFunction: 'Featured guide, 6 articles & newsletter',
    published: true,
  },
  {
    id: 'contact',
    title: 'Contact Us',
    primaryFunction: 'Enquiry form, WhatsApp, Video Call, Email & Map',
    published: true,
  },
  {
    id: 'careers',
    title: 'Careers',
    primaryFunction: 'Open positions, company benefits & job application form',
    published: true,
  },
];

export const SELECTABLE_SERVICES = [
  'Website Development',
  'Ecommerce Development',
  'Custom Software Development',
  'CRM Development',
  'ERP Development',
  'Mobile App Development',
  'Digital Marketing',
  'SEO Services',
  'Online Technical Support',
  'School Management Software',
  'Hotel Management Software',
  'Warehouse Management Software',
  'Parking Management Software',
  'Travel Management Software',
  'Restaurant Management Software',
];

export const DEFAULT_SEO: SeoSettings = {
  siteTitle: 'Global Infosoft – Software, HRM & IT Solutions Worldwide',
  siteDescription:
    'Custom software, websites, HRM & payroll, ERP, CRM, SEO, and online IT support serving India, USA, Canada, UK, and UAE. Get instant contact today.',
  keywords:
    'Global Infosoft, custom software development, website development, ecommerce, HRM payroll, biometric attendance, ERP, CRM, mobile apps, digital marketing, SEO, online technical support, India, USA, Canada, UK, London, UAE, Dubai',
  targetCountries: ['India', 'United States', 'Canada', 'United Kingdom (London)', 'UAE (Dubai)'],
  twitterHandle: '@globalinfosoft',
};

export const PAGE_SEO_MAP: Record<PageRoute, { title: string; description: string }> = {
  home: {
    title: DEFAULT_SEO.siteTitle,
    description: DEFAULT_SEO.siteDescription,
  },
  about: {
    title: 'About Global Infosoft – Software & IT Partner',
    description:
      'Learn about Global Infosoft, our engineering mission, practical delivery approach, and global software support across India, USA, Canada, UK, and UAE.',
  },
  services: {
    title: '15 IT & Software Services – Global Infosoft',
    description:
      'Explore website, ecommerce, custom software, ERP, CRM, mobile app development, digital marketing, SEO, and remote IT support from Global Infosoft.',
  },
  products: {
    title: 'HRM, Payroll & Business Software – Global Infosoft',
    description:
      'Deploy ready-to-use HRM & payroll with biometrics plus school, hotel, warehouse, parking, travel, and restaurant management software worldwide.',
  },
  industries: {
    title: '9 Industries Served – Global Infosoft Solutions',
    description:
      'See how Global Infosoft serves education, hospitality, manufacturing, healthcare, logistics, corporate, retail, restaurant, and travel businesses.',
  },
  portfolio: {
    title: 'Project Portfolio & Case Studies – Global Infosoft',
    description:
      'Review website, ecommerce, custom software, ERP, CRM, mobile app, and HRM & payroll rollouts delivered by Global Infosoft across global markets.',
  },
  blog: {
    title: 'Tech Blog & Software Insights – Global Infosoft',
    description:
      'Practical guides on biometric HRM & payroll, custom ERP/CRM strategy, ecommerce SEO, warehouse tracking, and proactive IT maintenance.',
  },
  contact: {
    title: 'Contact Global Infosoft – Get Instant Contact',
    description:
      'Reach Global Infosoft via email, WhatsApp, or video call for custom software, HRM, SEO, and technical support across India, USA, Canada, UK, and UAE.',
  },
  support: {
    title: 'Online Technical Support Desk – Global Infosoft',
    description:
      'Fast remote troubleshooting, biometric device sync, updates, backups, and ongoing maintenance plans. Submit a support ticket with live tracking.',
  },
  payments: {
    title: 'Online Payment Gateway – Global Infosoft',
    description:
      'Pay securely for Global Infosoft software licenses, technical support plans, or project invoices with instant receipt reference confirmation.',
  },
  careers: {
    title: 'Careers at Global Infosoft – Join Our Global Team',
    description:
      'Explore open roles in software engineering, UI/UX design, SEO, digital marketing, technical support, and business development at Global Infosoft.',
  },
  admin: {
    title: 'Admin Console – Global Infosoft',
    description: 'Secure internal management console for Global Infosoft website operations.',
  },
};

