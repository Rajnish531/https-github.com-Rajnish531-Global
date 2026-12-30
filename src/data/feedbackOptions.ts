import type {
  CustomerType,
  DisplayNamePreference,
  FeedbackServiceCategory,
  TestimonialStatus,
  TestimonialVerificationStatus,
} from '../types.ts';

export interface DisplayPreferenceOption {
  value: DisplayNamePreference;
  label: string;
  description: string;
}

export interface FeedbackServiceCategoryOption {
  id: FeedbackServiceCategory;
  label: string;
  helperText: string;
  services: string[];
  contextLabel?: string;
  contextOptions?: string[];
  contextPlaceholder?: string;
  secondaryContextLabel?: string;
  secondaryContextPlaceholder?: string;
}

export const CUSTOMER_TYPES: CustomerType[] = [
	"Individual / Personal Customer",
	"Homemaker",
	"Student",
	"Freelancer",
	"Working Professional",
	"Business Owner",
	"Company Representative",
	"Startup Founder",
	"Other"
];
const PERSONAL_CUSTOMER_TYPES = new Set<CustomerType>([
	"Individual / Personal Customer",
	"Homemaker",
	"Student"
]);
const BUSINESS_CUSTOMER_TYPES = new Set<CustomerType>([
	"Business Owner",
	"Company Representative",
	"Startup Founder"
]);
export function isPersonalCustomerType(type: CustomerType): boolean {
	return PERSONAL_CUSTOMER_TYPES.has(type);
}
export function isBusinessCustomerType(type: CustomerType): boolean {
	return BUSINESS_CUSTOMER_TYPES.has(type);
}
export function normalizeCustomerTypeLabel(type: CustomerType): string {
	if (type === "Individual / Personal Customer") return "Individual Customer";
	return type || "Individual Customer";
}
export const DISPLAY_PREFERENCES: DisplayPreferenceOption[] = [
	{
		value: "full_name",
		label: "Full Name",
		description: "Display your full name (e.g., Ritika Sharma)."
	},
	{
		value: "first_name",
		label: "First Name Only",
		description: "Display only your first name (e.g., Ritika)."
	},
	{
		value: "first_name_initial",
		label: "First Name with Initial",
		description: "Display your first name and last initial (e.g., Ritika S.)."
	},
	{
		value: "anonymous",
		label: "Anonymous",
		description: "Hide your name, designation, and company publicly. Email stays private."
	}
];
export const FEEDBACK_SERVICE_CATEGORIES: FeedbackServiceCategoryOption[] = [
	{
		id: "Technical Support",
		label: "Technical Support",
		helperText: "Tell us briefly about your device or issue — no company details required.",
		services: [
			"Personal Laptop Support",
			"Windows Computer Support",
			"Software Troubleshooting",
			"Printer and Network Support",
			"Email / Microsoft 365 Support",
			"Wi-Fi & Connectivity Help"
		],
		contextLabel: "Device / Operating System",
		contextOptions: [
			"Windows 11 Laptop / PC",
			"Windows 10 Laptop / PC",
			"MacBook / macOS",
			"Printer / Scanner Setup",
			"Home Wi-Fi / Router",
			"Office Network / Multiple PCs",
			"Other Device"
		],
		secondaryContextLabel: "Issue Type (Optional)",
		secondaryContextPlaceholder: "e.g., Slow performance, driver error, printer offline"
	},
	{
		id: "Website Development",
		label: "Website Development",
		helperText: "Works for personal websites, portfolios, stores, and company sites alike.",
		services: [
			"Personal Website",
			"Portfolio Website",
			"Business Website",
			"E-commerce Website",
			"Website Redesign & Fixes"
		],
		contextLabel: "Website Purpose",
		contextOptions: [
			"Personal / Blog / Resume",
			"Creative / Freelance Portfolio",
			"Small Business Presence",
			"Online Store / E-commerce",
			"Corporate / Multi-page Portal"
		],
		secondaryContextLabel: "Website Topic or Section (Optional)",
		secondaryContextPlaceholder: "e.g., Booking page, online catalog, mobile redesign"
	},
	{
		id: "Business Software",
		label: "Business Software",
		helperText: "Share which software solution you or your team used.",
		services: [
			"CRM",
			"ERP",
			"School Management Software",
			"Custom Software",
			"HRM & Payroll Suite",
			"Hotel / Warehouse / Billing Software"
		],
		contextLabel: "Team / Usage Size (Optional)",
		contextOptions: [
			"Solo / Personal Use",
			"2–10 Users",
			"11–50 Users",
			"51–200 Users",
			"200+ Users"
		],
		secondaryContextLabel: "Key Module Used (Optional)",
		secondaryContextPlaceholder: "e.g., Attendance, Fee Billing, Inventory, Reporting"
	},
	{
		id: "Mobile Apps",
		label: "Mobile Apps",
		helperText: "Share your experience with our Android or iOS app work.",
		services: [
			"Android App Development",
			"iOS App Development",
			"Cross-Platform Mobile App",
			"App Maintenance & Support"
		],
		contextLabel: "Platform",
		contextOptions: [
			"Android",
			"iOS",
			"Android & iOS"
		],
		secondaryContextLabel: "App Category (Optional)",
		secondaryContextPlaceholder: "e.g., Booking, Delivery, Attendance, Utility"
	},
	{
		id: "Digital Marketing & SEO",
		label: "Digital Marketing & SEO",
		helperText: "Help others understand the visibility or growth support you received.",
		services: [
			"Technical & On-Page SEO",
			"Local SEO / Google Business",
			"Content & Keyword Strategy",
			"Digital Marketing Campaigns"
		],
		contextLabel: "Focus Area (Optional)",
		contextOptions: [
			"Personal Brand / Portfolio SEO",
			"Local Service Visibility",
			"E-commerce SEO",
			"International B2B Search"
		]
	},
	{
		id: "Other Service",
		label: "Other Service",
		helperText: "Received another service from Global Infosoft? Tell us about it below.",
		services: [
			"IT Consultation",
			"Hosting / Migration / SSL",
			"General Assistance"
		],
		contextLabel: "Project or Support Area (Optional)",
		contextPlaceholder: "Briefly describe the service received"
	}
];
export const FEEDBACK_COUNTRIES: string[] = [
	"India",
	"United States",
	"Canada",
	"United Kingdom",
	"Australia",
	"United Arab Emirates",
	"Singapore",
	"Germany",
	"Brazil",
	"New Zealand",
	"Ireland",
	"South Africa",
	"Other"
];
export const TESTIMONIAL_STATUSES: TestimonialStatus[] = [
	"Pending Review",
	"Approved",
	"Rejected",
	"Archived"
];
export const VERIFICATION_STATUSES: TestimonialVerificationStatus[] = [
	"Unverified",
	"Email Verified",
	"Invoice / Ticket Verified",
	"Admin Verified"
];
/**
* Formats how a customer's name appears publicly based on their explicit display preference.
* Never exposes private emails or full surnames when masked or anonymous.
*/
export function formatPublicDisplayName(customerName: string, displayPreference: DisplayNamePreference, publicDisplayName?: string): string {
	if (displayPreference === "anonymous") return "Anonymous";
	const source = (publicDisplayName || customerName || "").trim().replace(/\s+/g, " ");
	if (!source) return "Anonymous";
	const parts = source.split(" ").filter(Boolean);
	const first = parts[0];
	if (displayPreference === "first_name") return first;
	if (displayPreference === "first_name_initial") {
		if (parts.length < 2) return first;
		const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
		return lastInitial ? `${first} ${lastInitial}.` : first;
	}
	return source;
}
/**
* Returns the public verification badge label while enforcing the anonymous safeguard:
* never label an anonymous or unverified review as an identified verified customer.
*/
export function getPublicVerificationBadge(displayPreference: DisplayNamePreference, verificationStatus: TestimonialVerificationStatus): { show: boolean; label: string } {
	if (!(verificationStatus === "Invoice / Ticket Verified" || verificationStatus === "Admin Verified")) return {
		show: false,
		label: ""
	};
	if (displayPreference === "anonymous") return {
		show: true,
		label: "Verified Anonymous Submission"
	};
	return {
		show: true,
		label: verificationStatus === "Invoice / Ticket Verified" ? "Verified Customer" : "Verified Review"
	};
}
