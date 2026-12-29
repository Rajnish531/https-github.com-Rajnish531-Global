import type { PageRoute } from '../types';
import { IMAGES } from './siteData';

export type InternationalLandingRoute =
  | 'software-development-for-usa'
  | 'software-development-for-canada'
  | 'software-development-for-uk'
  | 'software-development-for-uae';

export interface RegionalFaqItem {
  question: string;
  answer: string;
}

export interface RegionalServiceCard {
  title: string;
  description: string;
  route: PageRoute;
  cta: string;
}

export interface InternationalLandingConfig {
  route: InternationalLandingRoute;
  countryLabel: string;
  hreflang: 'en-US' | 'en-CA' | 'en-GB' | 'en-AE';
  dialectNote: string;
  currencyLabel: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  transparencyHeading: string;
  transparencyBody: string;
  marketHeading: string;
  marketParagraphs: string[];
  timeZoneHeading: string;
  timeZoneDetails: { label: string; value: string }[];
  servicesHeading: string;
  services: RegionalServiceCard[];
  benefits: { title: string; description: string }[];
  deliverySteps: { step: string; title: string; detail: string }[];
  faqs: RegionalFaqItem[];
  image: string;
  imageAlt: string;
  ctaHeading: string;
  ctaBody: string;
  ctaLabel: string;
  defaultInterest: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
}

export const INTERNATIONAL_LANDING_ROUTES: InternationalLandingRoute[] = [
  'software-development-for-usa',
  'software-development-for-canada',
  'software-development-for-uk',
  'software-development-for-uae',
];

export const INTERNATIONAL_LANDING_DATA: Record<
  InternationalLandingRoute,
  InternationalLandingConfig
> = {
  'software-development-for-usa': {
    route: 'software-development-for-usa',
    countryLabel: 'United States',
    hreflang: 'en-US',
    dialectNote: 'American English',
    currencyLabel: 'USD ($)',
    metaTitle: 'Custom Software Development Company USA | Global Infosoft',
    metaDescription:
      'India-based offshore custom software development company serving USA businesses remotely. Web apps, CRM/ERP, e-commerce, and Laravel engineering billed in USD.',
    eyebrow: 'United States • Remote Delivery from India',
    h1: 'Custom Software Development Company for USA Businesses',
    intro:
      'Global Infosoft Inc delivers reliable software development services for USA startups, mid-sized companies, and operational teams — engineered remotely from our ISO-certified office in Jamshedpur, India with transparent USD milestone billing.',
    transparencyHeading: 'India-Based Engineering Team — Direct Remote Delivery',
    transparencyBody:
      'Global Infosoft Inc operates from Jamshedpur, Jharkhand, India and partners with United States clients entirely through remote delivery. We do not maintain a local US storefront, US phone line, or regional sales office; all discovery calls, sprint reviews, code handovers, and support tickets are handled directly by our engineering team.',
    marketHeading: 'Built for How US Small & Mid-Sized Businesses Operate',
    marketParagraphs: [
      'Growing US businesses often outgrow scattered spreadsheets, disconnected SaaS subscriptions, and rigid off-the-shelf templates. Our offshore software development company USA model gives you direct access to full-stack developers who build custom web applications, automated workflows, and internal portals aligned with your exact operating rules.',
      'Whether you need ecommerce website development USA capabilities with modern checkout flows, custom CRM software development USA pipelines for your sales reps, or a dedicated Laravel development company USA partner to modernize a legacy PHP application, we scope clear deliverables before work begins.',
    ],
    timeZoneHeading: 'US Time-Zone Coordination & Billing',
    timeZoneDetails: [
      {
        label: 'Scheduled Overlap',
        value: 'Morning EST/CST and early PST video check-ins arranged in advance with IST engineering hours.',
      },
      {
        label: 'Billing Currency',
        value: 'Transparent milestone proposals quoted in USD (standard 40% kickoff, 40% staging, 20% launch).',
      },
      {
        label: 'Communication Stack',
        value: 'Written status updates via email, shared staging links, Git pull requests, and ticket tracking.',
      },
      {
        label: 'Source Code Ownership',
        value: 'Full repository, database schema, and deployment documentation transfer upon final milestone completion.',
      },
    ],
    servicesHeading: 'Software Development Services for US Organizations',
    services: [
      {
        title: 'Web Development Services USA',
        description:
          'Fast, mobile-responsive corporate websites and lead-generation portals built with clean semantic markup, analytics readiness, and technical SEO foundations.',
        route: 'website-development',
        cta: 'Explore Web Development',
      },
      {
        title: 'Custom CRM & ERP Software Development',
        description:
          'Unify sales pipelines, quoting, inventory tracking, purchase orders, and executive reporting in one custom platform without per-seat license sprawl.',
        route: 'crm-erp-development',
        cta: 'Explore CRM & ERP',
      },
      {
        title: 'Laravel & Custom Web Applications',
        description:
          'Modernize aging PHP systems or launch SaaS MVPs, customer portals, and business automation software tailored to US workflows.',
        route: 'laravel-development',
        cta: 'Explore Laravel Engineering',
      },
      {
        title: 'Ecommerce Website Development USA',
        description:
          'Custom retail and B2B online storefronts with structured product catalogs, flexible shipping rules, tax setup, and smooth checkout UX.',
        route: 'ecommerce-development',
        cta: 'Explore E-commerce',
      },
    ],
    benefits: [
      {
        title: 'Cost-Effective Offshore Outsourcing',
        description:
          'Stretch your software development outsourcing USA budget further with senior-led engineering from India and zero surprise retainer bloat.',
      },
      {
        title: 'Documented Security & Quality Standards',
        description:
          'Our Jamshedpur operations hold verified ISO 9001:2015, ISO 27001:2022, and ISO 20000-1:2018 certificates covering software delivery and IT service management.',
      },
      {
        title: 'Clear Fixed & Milestone Proposals',
        description:
          'Every project lists included features, revision rounds, third-party exclusions, and launch timelines in plain English before any deposit is invoiced.',
      },
      {
        title: 'Long-Term Maintenance Options',
        description:
          'Post-launch warranties (30–60 days) transition smoothly into optional monthly remote support retainers for upgrades, monitoring, and enhancements.',
      },
    ],
    deliverySteps: [
      {
        step: '01',
        title: 'Discovery & Scope Review',
        detail: 'Share goals via email or scheduled video call; we document user roles, workflows, integrations, and USD estimate.',
      },
      {
        step: '02',
        title: 'UI Wireframes & Architecture',
        detail: 'Approve interactive screen layouts, database structure, and milestone schedule before full engineering starts.',
      },
      {
        step: '03',
        title: 'Iterative Staging Builds',
        detail: 'Review working features on a private staging URL at each milestone with clear feedback and revision rounds.',
      },
      {
        step: '04',
        title: 'QA, Launch & Handover',
        detail: 'Cross-device testing, production deployment to your cloud host, admin training, and post-launch warranty support.',
      },
    ],
    faqs: [
      {
        question: 'Does Global Infosoft have a physical office in the United States?',
        answer:
          'No. Global Infosoft Inc is registered and operates strictly in Jamshedpur, Jharkhand, India. All US client engagements are delivered remotely using email, scheduled video calls, staging environments, and shared project documentation.',
      },
      {
        question: 'How do you handle communication across US and India time zones?',
        answer:
          'We schedule live discovery calls, sprint demos, and handover sessions during agreed overlap windows (commonly morning Eastern/Central time or late evening India time), supported by concise asynchronous written updates so work keeps moving without waiting on meetings.',
      },
      {
        question: 'Can we pay in USD with milestone protection?',
        answer:
          'Yes. International quotes are provided in USD with milestone billing (standard 40% kickoff advance, 40% after staging approval, and 20% before production launch). Applicable third-party hosting, domain, or API fees are itemized separately.',
      },
      {
        question: 'Who owns the source code once our custom software is complete?',
        answer:
          'Once final milestone payment clears, your organization receives full ownership of the custom source code, database schema, and agreed documentation. You can host the platform on your own AWS, DigitalOcean, or preferred US cloud account.',
      },
    ],
    image: IMAGES.solutionCustomDev,
    imageAlt: 'Software engineer building a custom web application for United States business clients',
    ctaHeading: 'Planning a Custom Software or Web Project for Your US Business?',
    ctaBody:
      'Send your workflow goals, timeline, and required integrations. Our engineering team in India will reply with a practical technical approach and clear USD estimate.',
    ctaLabel: 'Request a USD Project Estimate',
    defaultInterest: 'Custom Software Development',
    primaryKeyword: 'custom software development company USA',
    secondaryKeywords: [
      'software development services USA',
      'offshore software development company USA',
      'web development services USA',
      'ecommerce website development USA',
      'custom CRM software development USA',
      'ERP software development USA',
    ],
  },

  'software-development-for-canada': {
    route: 'software-development-for-canada',
    countryLabel: 'Canada',
    hreflang: 'en-CA',
    dialectNote: 'Canadian English',
    currencyLabel: 'CAD / USD',
    metaTitle: 'Custom Software Development Company Canada | Global Infosoft',
    metaDescription:
      'India-based offshore software development partner for Canadian SMEs and organisations. Web design, CRM/ERP, Laravel, and school software delivered remotely.',
    eyebrow: 'Canada • Remote Delivery from India',
    h1: 'Custom Software Development Company for Canada',
    intro:
      'Global Infosoft Inc provides practical software development services for Canadian organisations looking to streamline operations, modernise legacy websites, or launch custom business applications — delivered remotely from Jamshedpur, India.',
    transparencyHeading: 'Clear Remote Delivery Model from India',
    transparencyBody:
      'Global Infosoft Inc is headquartered in Jamshedpur, Jharkhand, India. We do not operate a physical branch office, Canadian phone line, or local address in Canada. Every Canadian engagement runs transparently online with written scopes, staging previews, and direct access to the engineers writing your code.',
    marketHeading: 'Practical Offshore Engineering for Canadian SMEs & Institutions',
    marketParagraphs: [
      'Across retail, manufacturing, logistics, hospitality, and education, Canadian organisations often need focused software without the overhead of large domestic agency retainers. Our offshore software development Canada approach pairs structured project planning with clean, maintainable code built to run smoothly on your preferred cloud infrastructure.',
      'From responsive website design and development Canada projects to bespoke CRM software development Canada workflows, inventory-connected ERP platforms, and dedicated school management software Canada portals, we tailor every build around real day-to-day users.',
    ],
    timeZoneHeading: 'Canadian Collaboration & Commercial Terms',
    timeZoneDetails: [
      {
        label: 'Time-Zone Overlap',
        value: 'Planned morning EST/CST and early PST video meetings coordinated with our India engineering schedule.',
      },
      {
        label: 'Currency Clarity',
        value: 'Proposals itemized clearly in CAD equivalent or USD with standard 40 / 40 / 20 milestone billing.',
      },
      {
        label: 'Bilingual Readiness',
        value: 'Website and application architectures can be structured for English/French (i18n) content when requested.',
      },
      {
        label: 'Remote Handover',
        value: 'Recorded walkthroughs, written admin documentation, and full Git repository handover at launch.',
      },
    ],
    servicesHeading: 'Core Solutions for Canadian Businesses',
    services: [
      {
        title: 'Web Development Company Canada',
        description:
          'Responsive business websites and ecommerce development company Canada storefronts built for fast mobile loading, accessibility, and search clarity.',
        route: 'website-development',
        cta: 'Explore Website Development',
      },
      {
        title: 'CRM & ERP Software Development Canada',
        description:
          'Replace manual spreadsheets with centralised sales tracking, warehouse inventory, purchasing workflows, and multi-branch management dashboards.',
        route: 'crm-erp-development',
        cta: 'Explore CRM & ERP',
      },
      {
        title: 'Laravel Development Services Canada',
        description:
          'Clean PHP/Laravel backends, API integrations, custom client portals, and ongoing upgrades for existing business web applications.',
        route: 'laravel-development',
        cta: 'Explore Laravel Services',
      },
      {
        title: 'School Management Software Canada',
        description:
          'Structured student records, admissions, attendance tracking, fee scheduling, and staff administration designed for independent schools and training centres.',
        route: 'school-management-software',
        cta: 'Explore School Software',
      },
    ],
    benefits: [
      {
        title: 'Predictable Offshore Economics',
        description:
          'Access experienced full-stack engineering for custom application development Canada initiatives without heavy multi-layer agency fees.',
      },
      {
        title: 'ISO-Certified Delivery Discipline',
        description:
          'Processes aligned with our verified ISO 9001:2015, ISO 27001:2022, and ISO 20000-1:2018 certificates in India.',
      },
      {
        title: 'Maintainable Open-Stack Code',
        description:
          'We favour widely supported technologies — React, TypeScript, Laravel, Node.js, MySQL, and PostgreSQL — so your team is never locked in.',
      },
      {
        title: 'Written Scope & Honest Timelines',
        description:
          'Included modules, revision rounds, third-party hosting exclusions, and realistic delivery schedules are agreed before kickoff.',
      },
    ],
    deliverySteps: [
      {
        step: '01',
        title: 'Requirements & Proposal',
        detail: 'Outline your business goals, user roles, and target launch window; receive a plain-language scope and quote.',
      },
      {
        step: '02',
        title: 'Design & Workflow Approval',
        detail: 'Review clean wireframes and data structure before development begins to avoid costly mid-build rework.',
      },
      {
        step: '03',
        title: 'Milestone Development',
        detail: 'Test live features on a private staging link with structured feedback rounds across each agreed milestone.',
      },
      {
        step: '04',
        title: 'Deployment & Post-Launch Care',
        detail: 'Launch on your chosen hosting environment with staff onboarding, warranty coverage, and optional remote support.',
      },
    ],
    faqs: [
      {
        question: 'Are you physically located in Canada?',
        answer:
          'No. Global Infosoft Inc operates solely from Jamshedpur, Jharkhand, India and serves Canadian clients remotely. We communicate openly through email, scheduled video calls, and private staging environments.',
      },
      {
        question: 'Can you support bilingual English and French websites or apps?',
        answer:
          'Yes. When specified during project scoping, we structure websites and custom software with internationalisation (i18n) support so your organisation can manage English and French content cleanly.',
      },
      {
        question: 'How do you scope custom software pricing for Canadian projects?',
        answer:
          'We prepare a written proposal in USD (or CAD guide equivalent) broken down by feature module, revision rounds, and timeline. Standard billing follows a 40% kickoff, 40% staging approval, and 20% launch schedule.',
      },
      {
        question: 'What happens if we need ongoing support after launch?',
        answer:
          'New deployments include a post-launch bug-fix warranty (30–60 days depending on scope). Ongoing updates, backups, security patches, and small enhancements can be covered under an optional monthly remote support retainer.',
      },
    ],
    image: IMAGES.serviceCrm,
    imageAlt: 'Business operations dashboard showing custom CRM and ERP software for Canadian organisations',
    ctaHeading: 'Discuss Your Canadian Web or Custom Software Project',
    ctaBody:
      'Share your project outline and preferred meeting window. Our India-based engineering team will respond with practical recommendations and a transparent milestone estimate.',
    ctaLabel: 'Request a Canada Project Estimate',
    defaultInterest: 'Custom Software Development',
    primaryKeyword: 'custom software development company Canada',
    secondaryKeywords: [
      'software development services Canada',
      'offshore software development Canada',
      'web development company Canada',
      'CRM software development Canada',
      'ERP software development Canada',
      'school management software Canada',
    ],
  },

  'software-development-for-uk': {
    route: 'software-development-for-uk',
    countryLabel: 'United Kingdom',
    hreflang: 'en-GB',
    dialectNote: 'British English',
    currencyLabel: 'GBP (£) / USD',
    metaTitle: 'Bespoke Software Development Company UK | Global Infosoft',
    metaDescription:
      'India-based bespoke software development company serving UK organisations remotely. Web design, e-commerce, CRM/ERP, Laravel, and school software with GMT/BST overlap.',
    eyebrow: 'United Kingdom • Remote Delivery from India',
    h1: 'Bespoke Software Development Company for the UK',
    intro:
      'Global Infosoft Inc partners with UK SMEs, agencies, and institutions to deliver bespoke web application development, responsive websites, and business automation software — built remotely from our ISO-certified engineering centre in Jamshedpur, India.',
    transparencyHeading: 'Honest Offshore Partnership — Based in India',
    transparencyBody:
      'Global Infosoft Inc is registered and operates from Jamshedpur, Jharkhand, India. We do not operate a UK branch office, London address, or UK telephone line. UK organisations work directly with our India-based delivery team during convenient GMT/BST morning overlap hours.',
    marketHeading: 'Tailored Digital Systems for UK Organisations',
    marketParagraphs: [
      'British businesses increasingly look beyond expensive local retainers to reliable offshore software development company UK partners who communicate clearly and respect commercial deadlines. Our engineering team specialises in turning complex manual processes into dependable bespoke software systems you own outright.',
      'Whether you require ecommerce website development UK storefronts, bespoke CRM software development UK tools for sales and account teams, a Laravel development company UK partner for long-term application upkeep, or school management software UK administration portals, we focus on clean architecture and straightforward maintenance.',
    ],
    timeZoneHeading: 'UK Time-Zone Overlap & Delivery Standards',
    timeZoneDetails: [
      {
        label: 'GMT / BST Overlap',
        value: '4.5–5.5 hours of natural daily overlap with India makes live stand-ups and reviews straightforward.',
      },
      {
        label: 'Data Minimisation',
        value: 'Role-based access, encrypted transport (HTTPS), and minimal data collection aligned with practical privacy hygiene.',
      },
      {
        label: 'Commercial Terms',
        value: 'Itemised proposals quoted in GBP guide equivalent or USD with 40 / 40 / 20 milestone billing.',
      },
      {
        label: 'Full Handover',
        value: 'Complete source code ownership, database documentation, and deployment guides transferred on completion.',
      },
    ],
    servicesHeading: 'Key Services for UK Businesses',
    services: [
      {
        title: 'Web Design & Development Company UK',
        description:
          'Fast, accessible corporate websites and technical SEO architecture built to turn search visitors into genuine enquiries.',
        route: 'website-development',
        cta: 'View Web Development',
      },
      {
        title: 'Bespoke CRM & ERP Development UK',
        description:
          'Centralise enquiries, quoting, stock control, invoicing workflows, and reporting inside one bespoke management platform.',
        route: 'crm-erp-development',
        cta: 'View CRM & ERP',
      },
      {
        title: 'Ecommerce Website Development UK',
        description:
          'Structured online catalogues, multi-rate shipping rules, checkout optimisation, and maintainable admin controls for UK retailers.',
        route: 'ecommerce-development',
        cta: 'View E-commerce',
      },
      {
        title: 'Laravel Development Company UK',
        description:
          'Bespoke Laravel applications, REST APIs, database migrations, and reliable upgrades for legacy PHP platforms.',
        route: 'laravel-development',
        cta: 'View Laravel Development',
      },
    ],
    benefits: [
      {
        title: 'Comfortable UK Working Overlap',
        description:
          'Morning UK hours align directly with our afternoon team in India, enabling responsive feedback without late-night scheduling.',
      },
      {
        title: 'Verified ISO Certifications',
        description:
          'Independent audits from Anglia Compliance Group certify our Jamshedpur office to ISO 9001:2015, ISO 27001:2022, and ISO 20000-1:2018.',
      },
      {
        title: 'Bespoke Fit Without SaaS Lock-In',
        description:
          'Build exactly the approval flows, exports, and permissions your organisation needs — hosted on your own UK or European cloud region.',
      },
      {
        title: 'Transparent Proposals & Policies',
        description:
          'Every quotation clarifies inclusions, exclusions, revision limits, hosting charges, and warranty duration prior to commencement.',
      },
    ],
    deliverySteps: [
      {
        step: '01',
        title: 'Initial Enquiry & Scoping',
        detail: 'Share your brief or arrange a morning GMT/BST video call; we prepare a clear milestone plan and estimate.',
      },
      {
        step: '02',
        title: 'Wireframes & Technical Plan',
        detail: 'Approve user journeys, interface layouts, and database design before development commences.',
      },
      {
        step: '03',
        title: 'Staging Reviews',
        detail: 'Inspect working increments on a private staging server and approve each milestone in plain stages.',
      },
      {
        step: '04',
        title: 'Testing, Go-Live & Support',
        detail: 'Complete cross-browser checks, deploy to your chosen host, train your team, and provide warranty support.',
      },
    ],
    faqs: [
      {
        question: 'Does Global Infosoft have a UK office?',
        answer:
          'No. Global Infosoft Inc operates solely from Jamshedpur, Jharkhand, India. All UK projects are delivered remotely, with convenient morning GMT/BST overlap for live calls, reviews, and technical support.',
      },
      {
        question: 'Can you host our bespoke application inside the UK or Europe?',
        answer:
          'Yes. You retain full control over hosting and can choose UK or EU cloud data centres (such as AWS London, Azure UK South, or DigitalOcean London). We configure deployment scripts and documentation for your chosen environment.',
      },
      {
        question: 'Are you GDPR-certified or a UK-registered solicitor?',
        answer:
          'We do not claim legal accreditation or third-party GDPR certification. Technically, we build role-based permissions, encrypted HTTPS transport, minimal form data capture, and export/deletion workflows so your organisation can implement its own compliance policies cleanly.',
      },
      {
        question: 'How do payments and revisions work for UK engagements?',
        answer:
          'Proposals outline exact deliverables, included revision rounds, exclusions (such as domain, hosting, and payment gateway fees), and 40 / 40 / 20 milestone billing in USD or GBP guide equivalent. Deposits are refundable only prior to commencement.',
      },
    ],
    image: IMAGES.serviceEcommerce,
    imageAlt: 'Online catalogue and bespoke web application interface built for UK organisations',
    ctaHeading: 'Planning a Bespoke Software or Website Project in the UK?',
    ctaBody:
      'Send your brief to our engineering team in India. We will reply with a practical technical plan, realistic timeline, and transparent quotation.',
    ctaLabel: 'Request a UK Project Proposal',
    defaultInterest: 'Custom Software Development',
    primaryKeyword: 'bespoke software development company UK',
    secondaryKeywords: [
      'software development company UK',
      'offshore software development company UK',
      'web development company UK',
      'ecommerce website development UK',
      'CRM software development UK',
      'Laravel development company UK',
    ],
  },

  'software-development-for-uae': {
    route: 'software-development-for-uae',
    countryLabel: 'United Arab Emirates',
    hreflang: 'en-AE',
    dialectNote: 'International English',
    currencyLabel: 'AED / USD',
    metaTitle: 'Software Development Company UAE & Dubai | Global Infosoft',
    metaDescription:
      'India-based software development company serving Dubai, Abu Dhabi & UAE remotely. Custom web apps, CRM/ERP, mobile apps, e-commerce, and IT support with 1.5-hour overlap.',
    eyebrow: 'United Arab Emirates • Dubai, Abu Dhabi & Remote',
    h1: 'Software Development Company for UAE & Dubai Businesses',
    intro:
      'Global Infosoft Inc supports companies across Dubai, Abu Dhabi, Sharjah, and the wider UAE with custom software development, modern websites, mobile applications, and remote IT support — delivered directly from our ISO-certified office in Jamshedpur, India.',
    transparencyHeading: 'Direct India–UAE Remote Engineering Team',
    transparencyBody:
      'Global Infosoft Inc is registered and operates from Jamshedpur, Jharkhand, India. We do not maintain a physical office, free-zone license, or local telephone number in Dubai or Abu Dhabi. Our 1.5-hour time difference with the UAE allows nearly full-day live coordination over email, video calls, and shared staging portals.',
    marketHeading: 'Digital Platforms Tailored for Fast-Moving UAE Enterprises',
    marketParagraphs: [
      'Whether you operate in trading, logistics, hospitality, education, retail, or professional services, UAE businesses expect sharp presentation, fast mobile experiences, and responsive technical collaboration. Our web development company Dubai and custom software development UAE capabilities help you automate internal workflows and present a credible digital brand to international buyers.',
      'From responsive corporate websites and ecommerce development company UAE storefronts to custom CRM software development Dubai systems, mobile app development Dubai builds, and ongoing IT support services UAE retainers, every project is scoped clearly before development starts.',
    ],
    timeZoneHeading: 'India–UAE Collaboration Advantage',
    timeZoneDetails: [
      {
        label: 'Nearly Full-Day Overlap',
        value: 'Only 1.5 hours separates GST (UAE) and IST (India), enabling same-day feedback, reviews, and support.',
      },
      {
        label: 'Multilingual & RTL Ready',
        value: 'Layouts and CMS content structures can be engineered for English/Arabic (RTL) switching when included in scope.',
      },
      {
        label: 'Transparent Billing',
        value: 'Clear proposals quoted in USD (with AED reference guide) using 40 / 40 / 20 milestone billing.',
      },
      {
        label: 'Remote Technical Support',
        value: 'Scheduled website updates, SSL/backup checks, and application troubleshooting via ticketed remote support.',
      },
    ],
    servicesHeading: 'Technology Solutions for Dubai & UAE Clients',
    services: [
      {
        title: 'Web Development Company Dubai & UAE',
        description:
          'Modern, mobile-first business websites, multilingual architecture readiness, and clean technical SEO built for lead generation across the Gulf.',
        route: 'website-development',
        cta: 'Explore Web Development',
      },
      {
        title: 'Custom CRM & ERP Software UAE',
        description:
          'Centralize sales pipelines, quotations, warehouse stock, staff attendance, and executive reporting in tailored business automation software.',
        route: 'crm-erp-development',
        cta: 'Explore CRM & ERP',
      },
      {
        title: 'Mobile App Development Dubai',
        description:
          'Practical Android and iOS applications for customer bookings, field operations, service requests, and management dashboards.',
        route: 'mobile-app-development',
        cta: 'Explore Mobile Apps',
      },
      {
        title: 'IT Support Services UAE',
        description:
          'ISO 20000-1 aligned remote maintenance, performance tuning, security updates, and troubleshooting for websites and custom software.',
        route: 'tech-support',
        cta: 'Explore Remote IT Support',
      },
    ],
    benefits: [
      {
        title: 'Same-Day Working Rhythm',
        description:
          'The 1.5-hour time difference between India and the UAE keeps communication fast, responsive, and easy to schedule.',
      },
      {
        title: 'ISO-Certified Engineering Quality',
        description:
          'Our Jamshedpur team operates under verified ISO 9001:2015, ISO 27001:2022, and ISO 20000-1:2018 certificates.',
      },
      {
        title: 'Built for Growth & Automation',
        description:
          'Replace fragmented spreadsheets with integrated school management software UAE suites, e-commerce catalogs, or custom ERP workflows.',
      },
      {
        title: 'Clear Deliverables & Exclusions',
        description:
          'Hosting, domains, SMS/payment gateway fees, and optional Arabic translation content are clearly itemized up front.',
      },
    ],
    deliverySteps: [
      {
        step: '01',
        title: 'Brief & Same-Day Call',
        detail: 'Send requirements or schedule a live call during standard UAE/India workday hours for scope review.',
      },
      {
        step: '02',
        title: 'UI Preview & Architecture',
        detail: 'Approve responsive layouts (including optional English/Arabic RTL direction) and milestone schedule.',
      },
      {
        step: '03',
        title: 'Iterative Staging Delivery',
        detail: 'Track working modules on a private staging URL with clear feedback cycles at every stage.',
      },
      {
        step: '04',
        title: 'Launch & Remote Care',
        detail: 'Deploy to your preferred UAE or global cloud host with handover training and ongoing IT support options.',
      },
    ],
    faqs: [
      {
        question: 'Do you have a local office in Dubai or Abu Dhabi?',
        answer:
          'No. Global Infosoft Inc operates solely from Jamshedpur, Jharkhand, India and delivers all UAE engagements remotely. Because India and the UAE are only 1.5 hours apart, live meetings and daily updates work seamlessly.',
      },
      {
        question: 'Can you build Arabic and English (RTL) websites or software?',
        answer:
          'Yes. When requested in scope, we architect responsive interfaces for bidirectional (LTR/RTL) layouts so your team can publish English and Arabic content cleanly. Professional Arabic copywriting/translation can be supplied by your team or quoted separately.',
      },
      {
        question: 'Which industries in the UAE do you support?',
        answer:
          'Our software architecture supports trading and distribution, hospitality, travel agencies, restaurants, schools and training institutes, logistics warehouses, retail e-commerce, and service SMEs.',
      },
      {
        question: 'How is billing structured for UAE clients?',
        answer:
          'Proposals are quoted transparently in USD (with AED indicative reference) under a 40% kickoff advance, 40% staging approval, and 20% launch milestone structure. Hosting, domains, SMS, and payment gateway accounts remain in your company name.',
      },
    ],
    image: IMAGES.industryCorporate,
    imageAlt: 'Global team collaborating on custom software and mobile solutions for UAE and Dubai businesses',
    ctaHeading: 'Start Your Dubai or UAE Software Project With Our Team',
    ctaBody:
      'Share your website, CRM/ERP, mobile app, or remote IT support requirements. We will reply during UAE/India workday hours with a clear technical plan and quotation.',
    ctaLabel: 'Request a UAE Project Estimate',
    defaultInterest: 'Custom Software Development',
    primaryKeyword: 'software development company UAE',
    secondaryKeywords: [
      'custom software development UAE',
      'software development company Dubai',
      'web development company Dubai',
      'ecommerce development company UAE',
      'custom CRM software development Dubai',
      'mobile app development Dubai',
    ],
  },
};
