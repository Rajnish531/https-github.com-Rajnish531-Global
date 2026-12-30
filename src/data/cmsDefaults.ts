import type {
  HomeSectionConfig,
  JobOpening,
  MediaAsset,
  PaymentGatewayConfig,
} from '../types.ts';
import { IMAGES } from './siteData.ts';

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
	{
		id: "hero",
		label: "Hero Banner & Global Map",
		visible: true
	},
	{
		id: "about",
		label: "About Global Infosoft Strip",
		visible: true
	},
	{
		id: "services",
		label: "Our Services Grid (15)",
		visible: true
	},
	{
		id: "products",
		label: "Software Products & HRM Suite",
		visible: true
	},
	{
		id: "why",
		label: "Why Choose Global Infosoft",
		visible: true
	},
	{
		id: "industries",
		label: "Industries We Serve (9)",
		visible: true
	},
	{
		id: "process",
		label: "Our Working Process Band",
		visible: true
	},
	{
		id: "portfolio",
		label: "Portfolio Highlights",
		visible: true
	},
	{
		id: "cta",
		label: "Client Enquiry Section",
		visible: true
	},
	{
		id: "blog",
		label: "Latest Blog & Insights",
		visible: true
	}
];
export const INITIAL_MEDIA_LIBRARY: MediaAsset[] = [
	{
		id: "media-logo",
		name: "Global Infosoft Logo",
		url: IMAGES.logo,
		alt: "Global Infosoft official transparent brand logo",
		category: "brand",
		mimeType: "image/png",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-world-map",
		name: "Global Reach World Map",
		url: IMAGES.heroWorldMap,
		alt: "Global Infosoft service network across Canada, USA, UK, UAE, and India",
		category: "hero",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-hero-bg",
		name: "Hero Tech Background",
		url: IMAGES.heroOverviewBg,
		alt: "Modern navy digital network technology background",
		category: "hero",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-hero-workplace",
		name: "Modern Corporate Workplace",
		url: IMAGES.heroWorkplace,
		alt: "Global Infosoft engineering team working in a modern corporate office",
		category: "hero",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-about-team",
		name: "Office Team Collaboration",
		url: IMAGES.aboutOfficeTeam,
		alt: "Software specialists collaborating on client project delivery",
		category: "brand",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-about-collab",
		name: "Strategy Workshop",
		url: IMAGES.aboutCollaboration,
		alt: "Product planning and software architecture workshop",
		category: "brand",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-careers-hero",
		name: "Careers & Job Interview",
		url: IMAGES.careersHero,
		alt: "Hiring manager interviewing a software developer candidate with resume",
		category: "hero",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-29",
		isBuiltIn: true
	},
	{
		id: "media-cert-iso9001",
		name: "ISO 9001:2015 Certificate",
		url: IMAGES.certIso9001,
		alt: "Global Infosoft Inc ISO 9001:2015 Quality Management System Certificate",
		category: "brand",
		mimeType: "image/png",
		uploadedAt: "2026-12-29",
		isBuiltIn: true
	},
	{
		id: "media-cert-iso27001",
		name: "ISO 27001:2022 Certificate",
		url: IMAGES.certIso27001,
		alt: "Global Infosoft Inc ISO 27001:2022 Information Security Management Certificate",
		category: "brand",
		mimeType: "image/png",
		uploadedAt: "2026-12-29",
		isBuiltIn: true
	},
	{
		id: "media-cert-iso20000",
		name: "ISO 20000-1:2018 Certificate",
		url: IMAGES.certIso20000,
		alt: "Global Infosoft Inc ISO 20000-1:2018 IT Service Management Certificate",
		category: "brand",
		mimeType: "image/png",
		uploadedAt: "2026-12-29",
		isBuiltIn: true
	},
	{
		id: "media-custom-dev",
		name: "Custom Software Engineering",
		url: IMAGES.solutionCustomDev,
		alt: "Custom web and enterprise software engineering workspace",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-attendance",
		name: "Biometric Attendance & HRM",
		url: IMAGES.solutionAttendance,
		alt: "Biometric fingerprint attendance device synced with HRM payroll",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-tech-support",
		name: "Online Technical Support",
		url: IMAGES.serviceTechSupport,
		alt: "Remote IT specialist providing online technical support",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-website-dev",
		name: "Website Development",
		url: IMAGES.serviceWebsiteDev,
		alt: "Responsive corporate website development showcase",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-ecommerce",
		name: "Ecommerce Development",
		url: IMAGES.serviceEcommerce,
		alt: "Modern online storefront and ecommerce checkout workflow",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-crm",
		name: "CRM Development",
		url: IMAGES.serviceCrm,
		alt: "Sales pipeline and customer relationship management dashboard",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-erp",
		name: "ERP Development",
		url: IMAGES.serviceErp,
		alt: "Integrated enterprise resource planning operations screen",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-mobile",
		name: "Mobile App Development",
		url: IMAGES.serviceMobileApp,
		alt: "Android and iOS mobile app interface design and build",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-marketing",
		name: "Digital Marketing",
		url: IMAGES.serviceDigitalMarketing,
		alt: "Digital marketing campaign analytics and outreach planning",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-seo",
		name: "SEO Services",
		url: IMAGES.serviceSeo,
		alt: "Search engine optimization strategy and ranking analytics",
		category: "service",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-ind-edu",
		name: "Education & School Software",
		url: IMAGES.industryEducation,
		alt: "Modern school campus using digital management software",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-ind-hotel",
		name: "Hospitality & Hotel Software",
		url: IMAGES.industryHospitality,
		alt: "Hotel front desk managing guest reservations digitally",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-ind-mfg",
		name: "Manufacturing & Factory",
		url: IMAGES.industryManufacturing,
		alt: "Manufacturing facility running shift attendance and ERP software",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-ind-health",
		name: "Healthcare Systems",
		url: IMAGES.industryHealthcare,
		alt: "Healthcare administrators using digital clinic management tools",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-ind-warehouse",
		name: "Warehouse & Logistics",
		url: IMAGES.industryWarehouse,
		alt: "Warehouse inventory tracking and dispatch management system",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-ind-corp",
		name: "Corporate Offices",
		url: IMAGES.industryCorporate,
		alt: "Enterprise corporate offices supported by Global Infosoft",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-parking",
		name: "Parking Management",
		url: IMAGES.serviceParking,
		alt: "Automated parking slot and ticket management software",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-travel",
		name: "Travel Management",
		url: IMAGES.serviceTravel,
		alt: "Travel agency booking and itinerary coordination platform",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	},
	{
		id: "media-restaurant",
		name: "Restaurant Management",
		url: IMAGES.serviceRestaurant,
		alt: "Restaurant POS billing and kitchen order management system",
		category: "industry",
		mimeType: "image/jpeg",
		uploadedAt: "2026-12-20",
		isBuiltIn: true
	}
];
export const DEFAULT_PAYMENT_GATEWAY: PaymentGatewayConfig = {
	provider: "cashfree",
	mode: "test",
	currency: "INR",
	merchantName: "Global Infosoft",
	publicKeyId: "",
	upiId: "",
	bankName: "",
	bankAccountNumber: "",
	bankIfscSwift: "",
	enabledMethods: {
		card: true,
		upi: true,
		netbanking: true,
		transfer: true
	},
	autoInvoicePrefix: "TXN-2026"
};
export const INITIAL_JOB_OPENINGS: JobOpening[] = [
	{
		id: "job-fullstack",
		title: "Full-Stack React & Node.js Developer",
		department: "Engineering",
		location: "Remote (India / Global)",
		workMode: "Remote",
		employmentType: "Full-Time",
		experience: "2–5 Years",
		summary: "Build scalable custom software, ERP/CRM portals, and HRM & payroll modules using React, TypeScript, Node.js, and PostgreSQL.",
		requirements: [
			"Strong TypeScript, React, and REST API experience",
			"Hands-on SQL database design (PostgreSQL / Supabase)",
			"Clean UI implementation and Git collaboration skills"
		],
		active: true,
		postedAt: "2026-12-20"
	},
	{
		id: "job-hrm-support",
		title: "Technical Support & Biometric Specialist",
		department: "Technical Support",
		location: "India / Remote",
		workMode: "Hybrid",
		employmentType: "Full-Time",
		experience: "1–3 Years",
		summary: "Help business clients configure biometric attendance devices, troubleshoot HRM & payroll sync issues, and deliver smooth onboarding.",
		requirements: [
			"Comfort diagnosing Windows, web portals, and attendance device syncs",
			"Clear communication over WhatsApp, email, and video call",
			"Basic SQL or API troubleshooting familiarity is a plus"
		],
		active: true,
		postedAt: "2026-12-18"
	},
	{
		id: "job-uiux",
		title: "UI/UX Designer (Web & SaaS Dashboards)",
		department: "Product & Design",
		location: "Remote (Global)",
		workMode: "Remote",
		employmentType: "Full-Time",
		experience: "2–4 Years",
		summary: "Design intuitive corporate websites, ecommerce flows, and clean SaaS admin interfaces across web and mobile screens.",
		requirements: [
			"Portfolio showcasing responsive web & dashboard UI work",
			"Proficiency with Figma components and design systems",
			"Understanding of Tailwind CSS or front-end constraints"
		],
		active: true,
		postedAt: "2026-12-15"
	},
	{
		id: "job-seo",
		title: "SEO & Digital Marketing Executive",
		department: "Marketing & SEO",
		location: "India / UAE / Remote",
		workMode: "Remote",
		employmentType: "Full-Time",
		experience: "1–4 Years",
		summary: "Drive multi-country organic search growth, on-page SEO audits, and lead-generation campaigns for software and ecommerce clients.",
		requirements: [
			"Practical experience with technical SEO, Google Search Console & Analytics",
			"Strong English writing for landing pages and blog strategy",
			"Experience targeting India, US, UK, Canada, or UAE markets is a bonus"
		],
		active: true,
		postedAt: "2026-12-12"
	},
	{
		id: "job-sales",
		title: "Business Development Executive (IT Solutions)",
		department: "Sales & Growth",
		location: "India / UK / UAE",
		workMode: "Hybrid",
		employmentType: "Full-Time",
		experience: "1–5 Years",
		summary: "Connect with growing businesses needing websites, HRM/payroll suites, ERP software, and remote IT support retainers.",
		requirements: [
			"Confident consultative communication with business owners",
			"Experience managing leads via CRM and video call demos",
			"Goal-oriented approach with strong follow-up discipline"
		],
		active: true,
		postedAt: "2026-12-10"
	}
];
