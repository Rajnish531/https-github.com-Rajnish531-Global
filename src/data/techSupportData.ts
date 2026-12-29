import { IMAGES } from './siteData';

export type TechSupportRegionRoute =
  | 'tech-support/usa'
  | 'tech-support/canada'
  | 'tech-support/australia'
  | 'tech-support/uk'
  | 'tech-support/uae';

export const TECH_SUPPORT_REGION_ROUTES: TechSupportRegionRoute[] = [
  'tech-support/usa',
  'tech-support/canada',
  'tech-support/australia',
  'tech-support/uk',
  'tech-support/uae',
];

export const INDEPENDENT_PROVIDER_NOTICE =
  'Global Infosoft Inc is an independent remote technical support and IT service provider based in Jamshedpur, India. We are not affiliated with, endorsed by, or an official support partner of Microsoft, Apple, Google, HP, Dell, Lenovo, or any hardware or software manufacturer. Product names are referenced solely to describe compatible systems we assist customers with.';

export interface SupportServiceBlock {
  id: string;
  eyebrow: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
  included: string[];
  howAssisted: string;
  beforeBooking: string;
  disclaimer?: string;
}

export const SUPPORT_SERVICE_BLOCKS: SupportServiceBlock[] = [
  {
    id: 'windows',
    eyebrow: '01 • Windows OS Support',
    title: 'Remote Windows Support (Windows 10 & 11)',
    summary:
      'Independent remote technical support for Windows PCs and laptops experiencing slow performance, failed updates, driver errors, startup issues, or unexpected system crashes.',
    image: IMAGES.onlineTechSupport,
    imageAlt: 'Technician delivering remote Windows 10 and 11 technical support session',
    included: [
      'Windows 11 & Windows 10 update troubleshooting and stuck patch recovery',
      'Slow computer diagnosis, startup program cleanup, and disk health checks',
      'Blue screen (BSOD) stop-code analysis and conflicting driver troubleshooting',
      'Windows startup repair guidance, system configuration, and OS setup checks',
    ],
    howAssisted:
      'A technician joins via a consent-based remote desktop session (or guides you step by step on a video call if the PC cannot boot into Windows).',
    beforeBooking:
      'Have a working internet connection (or phone camera for boot screens), administrator access, and any exact error code ready.',
  },
  {
    id: 'computer',
    eyebrow: '02 • PC & Laptop Care',
    title: 'Computer & Laptop Troubleshooting Services',
    summary:
      'Practical online computer support and remote laptop troubleshooting for home professionals, freelancers, and office workstations experiencing errors, freezes, or sluggish speed.',
    image: IMAGES.heroWorkplace,
    imageAlt: 'Desktop computer and laptop workstation receiving online troubleshooting and optimization',
    included: [
      'CPU, RAM, and background-process diagnostics for slow PCs and laptops',
      'New desktop or laptop setup, user profile configuration, and file organization',
      'Browser crashes, pop-up cleanup, and routine system maintenance checks',
      'Power settings, display scaling, audio, and webcam troubleshooting',
    ],
    howAssisted:
      'Live screen-share diagnostics with plain-English explanations of every change made before anything is adjusted.',
    beforeBooking:
      'Save open work, plug laptops into power, and note when the slowdown or error first started.',
  },
  {
    id: 'software',
    eyebrow: '03 • Applications & Setup',
    title: 'Software Installation & Configuration Assistance',
    summary:
      'Clean installation, updates, activation troubleshooting (using your own valid license keys), and configuration for business software, browsers, PDF tools, and custom web applications.',
    image: IMAGES.solutionCustomDev,
    imageAlt: 'Remote software installation and application troubleshooting on a business computer',
    included: [
      'Installing and updating licensed desktop and productivity applications',
      'Fixing missing DLL errors, compatibility conflicts, and broken shortcuts',
      'Configuring cloud storage sync tools, accounting helpers, and office utilities',
      'Biometric attendance client software sync & database backup verification',
    ],
    howAssisted:
      'Guided remote setup using only official vendor installers and software licenses supplied directly by you.',
    beforeBooking:
      'Keep your original vendor license key or purchase receipt handy. We never install cracked or pirated software.',
  },
  {
    id: 'm365',
    eyebrow: '04 • Productivity & Email',
    title: 'Microsoft 365 & Business Email Assistance',
    summary:
      'Independent setup and troubleshooting for Microsoft 365 apps, Outlook email profiles, Teams audio/video issues, OneDrive syncing, and domain-based business email (IMAP/SMTP/DNS).',
    image: IMAGES.serviceTechSupport,
    imageAlt: 'Independent technical support engineer assisting with Microsoft 365 and Outlook email setup',
    included: [
      'Outlook desktop profile setup, PST backup guidance, and send/receive errors',
      'Microsoft Teams login, microphone/camera, and notification troubleshooting',
      'OneDrive sync conflicts, Word/Excel crash fixes, and office add-in resets',
      'Business email configuration across desktops, webmail, and mobile phones',
    ],
    howAssisted:
      'You enter your own account passwords privately during the screen share — our technicians never ask for or store your email credentials.',
    beforeBooking:
      'Confirm you have access to your email provider dashboard or MFA phone if DNS or account verification is needed.',
    disclaimer:
      'Independent assistance only: Global Infosoft is not affiliated with Microsoft and does not sell unauthorized Microsoft support.',
  },
  {
    id: 'printer-wifi',
    eyebrow: '05 • Peripherals & Wireless',
    title: 'Printer & Wi-Fi Troubleshooting',
    summary:
      'Remote printer installation, offline printer queue resets, wireless scanner configuration, and home or office Wi-Fi drop troubleshooting for stable everyday connectivity.',
    image: IMAGES.blogTechnology,
    imageAlt: 'Wireless printer and Wi-Fi router troubleshooting support guide',
    included: [
      'USB and wireless printer driver installation and default printer setup',
      'Stuck print spooler cleanup and "Printer Offline" Windows error fixes',
      'Wi-Fi disconnection checks, adapter driver updates, and DNS flush fixes',
      'Router administration guidance for SSID, password, and band configuration',
    ],
    howAssisted:
      'Remote desktop session to fix Windows drivers and spoolers, paired with video-call guidance when physical router or printer buttons must be pressed.',
    beforeBooking:
      'Keep the printer powered on, note its exact brand and model number, and ensure paper/ink levels are confirmed.',
  },
  {
    id: 'network',
    eyebrow: '06 • Connectivity & VPN',
    title: 'Internet & Network Connectivity Support',
    summary:
      'Diagnose slow office Wi-Fi, intermittent internet drops, IP conflicts, shared folder access errors, and VPN client connectivity issues affecting remote staff.',
    image: IMAGES.industryCorporate,
    imageAlt: 'Business network and VPN remote connectivity support for office teams',
    included: [
      'Network adapter resets, DNS/DHCP conflict checks, and latency diagnostics',
      'Small-office file sharing permissions and mapped network drive fixes',
      'Business VPN client setup and connection drop troubleshooting',
      'ISP handoff diagnostics to confirm whether an issue is local or provider-side',
    ],
    howAssisted:
      'Step-by-step remote network diagnostics with documented test findings you can share with your ISP if a line outage is confirmed.',
    beforeBooking:
      'Know whether the issue affects one PC or all devices in your office, and have router access only if configuration edits are requested.',
  },
  {
    id: 'helpdesk',
    eyebrow: '07 • Business IT Support',
    title: 'Small Business IT Helpdesk & Website Maintenance',
    summary:
      'Reliable outsourced IT helpdesk support for startups, small offices, and distributed remote teams — covering employee workstations, business websites, SSL/backups, and ticketing.',
    image: IMAGES.aboutOfficeTeam,
    imageAlt: 'Remote small business IT helpdesk team coordinating technical support tickets',
    included: [
      'Ticket-based remote desktop support for small business employees',
      'New staff laptop onboarding, browser hygiene, and software checklists',
      'Website troubleshooting, SSL renewals, cPanel help, and backup reviews',
      'Scheduled support windows coordinated across India, USA, Canada, Australia, UK & UAE',
    ],
    howAssisted:
      'Submit requests via our online ticket desk or email for tracked resolution from initial assessment through verified closure.',
    beforeBooking:
      'Share your approximate device count, key software stack, and preferred time-zone overlap window for a clear monthly retainer quote.',
  },
];

export const SUPPORT_PROCESS_STEPS = [
  {
    step: 'Step 01',
    title: 'Raise a Ticket or Book',
    description:
      'Describe your computer, Windows, email, printer, Wi-Fi, or business IT issue using the form below and select your preferred contact channel.',
  },
  {
    step: 'Step 02',
    title: 'Scope & Quote Confirmation',
    description:
      'Our technician reviews your system details, confirms whether the issue is remotely fixable, and shares clear pricing before any work starts.',
  },
  {
    step: 'Step 03',
    title: 'Consent-Based Remote Session',
    description:
      'You grant one-time, visible screen-share approval and watch every step live. You stay in control and can disconnect at any moment.',
  },
  {
    step: 'Step 04',
    title: 'Verification & Close',
    description:
      'Once you confirm your computer, printer, email, or website works properly, we send a brief summary and close the ticket.',
  },
];

export const SUPPORT_PLANS = [
  {
    name: 'On-Demand Support',
    badge: 'Pay Per Incident',
    price: '₹1,500 – ₹4,500 / incident',
    usd: 'Approx. $20 – $55 USD',
    description:
      'One-time remote technical assistance for Windows errors, Outlook setup, printers, Wi-Fi, or website troubleshooting.',
    features: [
      'Single-issue diagnosis & guided remote resolution',
      'Consent-based screen-share or video walkthrough',
      'Brief email / WhatsApp resolution notes',
      'Excluded: hardware repairs, paid licenses & custom coding',
    ],
    dark: false,
  },
  {
    name: 'Monthly Care Plan',
    badge: 'Recommended for SMEs',
    price: '₹6,000 – ₹18,000 / month',
    usd: 'Approx. $75 – $220 USD',
    description:
      'Scheduled remote IT helpdesk, workstation checkups, website SSL/backup hygiene, and business-hours priority tickets.',
    features: [
      'Priority business-hours ticket & video call queue',
      'Routine Windows, software & browser maintenance guidance',
      'Website CMS, SSL & backup verification checks',
      'Excluded: physical hardware replacements & major redesigns',
    ],
    dark: true,
  },
  {
    name: 'Dedicated Team Retainer',
    badge: 'Multi-Branch SLA',
    price: '₹22,000+ / month',
    usd: 'From $275 USD / month',
    description:
      'Outsourced IT support tailored for offices, remote teams, custom ERPs, and biometric attendance environments.',
    features: [
      'Assigned technical account coordinator',
      'Multi-user onboarding & training walkthroughs',
      'Agreed minor enhancement & troubleshooting hours',
      'Quarterly IT hygiene & backup review checklist',
    ],
    dark: false,
  },
];

export const SUPPORT_FAQS: { question: string; answer: string }[] = [
  {
    question: 'How does remote technical support work?',
    answer:
      'You submit a ticket describing the issue, confirm scope and pricing, and approve a temporary, consent-based remote desktop session (or guided video call). Our technician diagnoses and fixes the issue while you watch on screen, and you can end the session at any time.',
  },
  {
    question: 'Can you troubleshoot Windows computer problems remotely?',
    answer:
      'Yes. We provide independent remote Windows 10 and Windows 11 assistance for failed updates, driver errors, slow startup, configuration conflicts, blue screen stop-code analysis, and software installation issues. If Windows cannot boot or internet access is completely down, we guide you via video call.',
  },
  {
    question: 'Can you help with slow computers?',
    answer:
      'Yes. We inspect startup programs, background tasks, storage capacity, pending updates, browser extensions, and Windows health indicators to pinpoint why a PC or laptop is slow and recommend practical optimization steps (or hardware upgrades if RAM/SSD limits are the cause).',
  },
  {
    question: 'Can you help with laptop software issues?',
    answer:
      'Yes. We help troubleshoot application crashes, missing libraries, update conflicts, broken PDF or office tools, audio/webcam driver issues, and clean software re-installations using your official vendor licenses.',
  },
  {
    question: 'Can you assist with Microsoft 365 configuration?',
    answer:
      'Yes, as an independent IT support provider (not affiliated with Microsoft), we help users configure Microsoft 365 desktop apps, troubleshoot Teams audio/video, resolve OneDrive sync stalls, and manage Word/Excel errors. You enter your own passwords privately.',
  },
  {
    question: 'Can you troubleshoot email and Outlook issues?',
    answer:
      'Yes. We assist with Outlook desktop profile setup, IMAP/SMTP configuration, send/receive errors, corrupted profile rebuilds, and syncing business email accounts across laptops and mobile devices.',
  },
  {
    question: 'Can you assist with printer installation?',
    answer:
      'Yes. We help install official manufacturer drivers for USB and wireless printers, reset stuck Windows print spoolers, resolve "Printer Offline" statuses, and test scanning over your local network.',
  },
  {
    question: 'Can you troubleshoot Wi-Fi and connectivity?',
    answer:
      'Yes. We diagnose Wi-Fi adapter drivers, IP/DNS conflicts, intermittent disconnections, VPN client errors, and shared folder issues. When a problem originates from a damaged router or ISP line outage, we document clear findings you can share with your provider.',
  },
  {
    question: 'Is remote computer assistance secure?',
    answer:
      'Yes, when performed transparently. Sessions start only with your explicit approval, remain visible on your screen, and terminate when complete. Global Infosoft operates under verified ISO 27001:2022 and ISO 20000-1:2018 certificates in India and never asks you to send passwords via email or chat.',
  },
  {
    question: 'How do I book an online technical support session?',
    answer:
      'Fill out the Support Ticket form on this page with your affected system, issue summary, and preferred channel (WhatsApp, Video Call, or Email). We confirm availability and estimated cost before scheduling your session.',
  },
  {
    question: 'Do you support small businesses?',
    answer:
      'Yes. We offer both pay-per-incident troubleshooting and monthly IT helpdesk retainers for startups, small offices, retail/hospitality teams, schools, and distributed remote teams needing dependable workstation and website upkeep.',
  },
  {
    question: 'What are your support charges?',
    answer:
      'Indicative on-demand troubleshooting starts at ₹1,500 – ₹4,500 per incident (approx. $20 – $55 USD). Monthly Care Plans range from ₹6,000 – ₹18,000/month ($75 – $220 USD), and dedicated team retainers start from ₹22,000/month ($275 USD), excluding applicable GST/taxes and third-party hardware or license fees.',
  },
  {
    question: 'Which countries do you serve?',
    answer:
      'We deliver English-language remote technical support from Jamshedpur, India to clients in India, the United States, Canada, Australia, the United Kingdom (including London), and the United Arab Emirates (including Dubai and Abu Dhabi). Portuguese-language support for Brazil is not currently published until dedicated local-language staffing is confirmed.',
  },
  {
    question: 'How can a customer contact a technician?',
    answer:
      'Raise a ticket directly on this page for a tracked reference ID, email info@globalinfosofts.com, or request a scheduled WhatsApp or video call during our agreed business-hours support window.',
  },
];

export interface TechSupportRegionConfig {
  route: TechSupportRegionRoute;
  countryLabel: string;
  hreflang: 'en-US' | 'en-CA' | 'en-AU' | 'en-GB' | 'en-AE';
  currencyGuide: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  timeZoneWindow: string;
  marketContext: string[];
  commonIssues: { title: string; detail: string }[];
  pricingNote: string;
  faqs: { question: string; answer: string }[];
  image: string;
  imageAlt: string;
}

export const TECH_SUPPORT_REGION_DATA: Record<
  TechSupportRegionRoute,
  TechSupportRegionConfig
> = {
  'tech-support/usa': {
    route: 'tech-support/usa',
    countryLabel: 'United States',
    hreflang: 'en-US',
    currencyGuide: 'USD ($)',
    metaTitle: 'Remote Technical Support USA | Windows & PC Help | Global Infosoft',
    metaDescription:
      'Independent remote technical support and online computer help for USA homes and small businesses. Windows 10/11, Outlook, Microsoft 365, printers, Wi-Fi & IT helpdesk.',
    eyebrow: 'United States • Independent Remote Support from India',
    h1: 'Remote Technical Support & Computer Help for the USA',
    intro:
      'Global Infosoft Inc delivers independent online computer support and remote IT helpdesk services for US households, freelancers, and small businesses — operated remotely from Jamshedpur, India with transparent USD billing.',
    timeZoneWindow:
      'Scheduled overlap during morning Eastern/Central Time (EST/CST) and early Pacific Time (PST) by appointment.',
    marketContext: [
      'US small businesses and remote workers frequently need reliable troubleshooting for Windows 11 updates, Outlook email sync issues, wireless printers, and sluggish laptops without paying high local walk-in shop minimums.',
      'We operate transparently as an independent India-based remote support team (with no US storefront or local US phone number). Every session uses consent-based screen sharing, clear written quotes in USD, and zero unauthorized manufacturer claims.',
    ],
    commonIssues: [
      { title: 'Windows 10/11 Support USA', detail: 'Slow PC optimization, failed Windows updates, driver conflicts, and startup diagnostics.' },
      { title: 'Microsoft 365 & Outlook Setup', detail: 'Independent configuration for Outlook profiles, Teams audio/video, and OneDrive syncing.' },
      { title: 'Printer & Wi-Fi Troubleshooting', detail: 'Wireless printer offline fixes, print spooler resets, router guidance, and VPN drops.' },
      { title: 'Small Business IT Helpdesk USA', detail: 'Ticket-tracked remote desktop support for startups, remote teams, and business websites.' },
    ],
    pricingNote:
      'Indicative on-demand troubleshooting: $20 – $55 USD per incident. Monthly Care Plans for US small businesses: $75 – $220 USD/month. Final scope and taxes are confirmed in writing before work starts.',
    faqs: [
      {
        question: 'Does Global Infosoft have a local US repair shop?',
        answer: 'No. We operate strictly from Jamshedpur, Jharkhand, India and provide remote online assistance only. Physical hardware replacements must be performed by a local repair technician.',
      },
      {
        question: 'Are you affiliated with Microsoft for Outlook or Windows support?',
        answer: 'No. We are an independent technical support provider. We never sell manufacturer-branded warranties or request passwords over email.',
      },
      {
        question: 'How do US clients pay for remote support?',
        answer: 'One-time incidents and monthly plans are quoted transparently in USD and can be settled through our supported international payment options after scope confirmation.',
      },
    ],
    image: IMAGES.onlineTechSupport,
    imageAlt: 'Technician providing independent remote computer support for USA clients',
  },

  'tech-support/canada': {
    route: 'tech-support/canada',
    countryLabel: 'Canada',
    hreflang: 'en-CA',
    currencyGuide: 'CAD / USD',
    metaTitle: 'Remote Technical Support Canada | Computer & IT Help | Global Infosoft',
    metaDescription:
      'Independent remote technical support and online PC troubleshooting for Canadian users and small businesses. Windows, Outlook, printers, Wi-Fi & IT support.',
    eyebrow: 'Canada • Independent Remote Support from India',
    h1: 'Remote Technical Support & PC Assistance for Canada',
    intro:
      'Get straightforward, independent remote computer support for Windows PCs, laptops, email setup, printers, Wi-Fi, and small business IT helpdesk needs across Canada — delivered remotely from Jamshedpur, India.',
    timeZoneWindow:
      'Planned support windows aligned with morning EST/CST and early PST Canadian business hours.',
    marketContext: [
      'Canadian small businesses, home offices, and distributed teams often need quick remote desktop assistance without committing to expensive local managed-service contracts.',
      'Global Infosoft Inc operates strictly from India with no Canadian branch office or local Canadian phone number. We provide English-language remote support with clear written quotes and consent-based sessions.',
    ],
    commonIssues: [
      { title: 'Windows Computer Support Canada', detail: 'System slowdowns, patch errors, driver troubleshooting, and clean software setup.' },
      { title: 'Outlook & Microsoft 365 Help', detail: 'Email profile setup, sync troubleshooting, Teams mic/camera fixes, and OneDrive support.' },
      { title: 'Printer & Wi-Fi Support', detail: 'Wireless printer driver installs, offline queue cleanup, and Wi-Fi drop diagnostics.' },
      { title: 'Small Business Computer Support Canada', detail: 'Ongoing ticketed IT helpdesk and website maintenance for offices and startups.' },
    ],
    pricingNote:
      'Indicative pay-per-incident rate: $20 – $55 USD (CAD equivalent guide provided on quote). Monthly business care starts around $75 USD/month.',
    faqs: [
      {
        question: 'Do you provide bilingual French technical support?',
        answer: 'Our remote technical support desk currently operates in English only. If your team is comfortable with English written and live support, we can assist across Canada.',
      },
      {
        question: 'Are you physically located in Canada?',
        answer: 'No. We operate from Jamshedpur, Jharkhand, India and connect remotely only with explicit session consent.',
      },
      {
        question: 'Can you help with both home laptops and office workstations?',
        answer: 'Yes. Individuals can book one-time on-demand sessions, while Canadian small businesses can select a monthly remote care plan.',
      },
    ],
    image: IMAGES.heroWorkplace,
    imageAlt: 'Online laptop and Windows computer support for Canadian customers',
  },

  'tech-support/australia': {
    route: 'tech-support/australia',
    countryLabel: 'Australia',
    hreflang: 'en-AU',
    currencyGuide: 'AUD / USD',
    metaTitle: 'Remote Technical Support Australia | Windows & IT Help | Global Infosoft',
    metaDescription:
      'Independent remote technical support and online PC troubleshooting for Australia. Windows 10/11, laptops, Outlook, printers, Wi-Fi & small business IT helpdesk.',
    eyebrow: 'Australia • Independent Remote Support from India',
    h1: 'Remote Technical Support & Computer Help for Australia',
    intro:
      'Global Infosoft Inc delivers dependable, independent online technical support for Australian home offices, sole traders, and growing businesses — with comfortable afternoon AEST/ACST/AWST overlap from Jamshedpur, India.',
    timeZoneWindow:
      'Natural workday overlap: India morning aligns closely with Australian afternoon (AEST/ACST/AWST).',
    marketContext: [
      'Because Australia is only 2.5 to 4.5 hours ahead of India, scheduling same-day remote desktop troubleshooting for Windows errors, Outlook configuration, or office Wi-Fi issues is straightforward.',
      'We are an India-based independent support provider with no Australian street address or local Australian phone number. All work is documented clearly in writing before any session begins.',
    ],
    commonIssues: [
      { title: 'Windows & Laptop Support Australia', detail: 'Performance optimisation, update repairs, startup fixes, and software installations.' },
      { title: 'Microsoft 365 & Outlook Support', detail: 'Independent configuration for business email, Outlook sync, Teams, and OneDrive.' },
      { title: 'Printer & Wi-Fi Troubleshooting Australia', detail: 'Network printer installs, spooler resets, and home/office connectivity checks.' },
      { title: 'Outsourced IT Helpdesk Australia', detail: 'Ticket-based remote IT maintenance and website upkeep for small organisations.' },
    ],
    pricingNote:
      'Indicative pay-per-incident rate: $20 – $55 USD (AUD guide equivalent quoted prior to session). Monthly SME care starts at $75 USD/month.',
    faqs: [
      {
        question: 'How does the Australia–India time difference affect booking?',
        answer: 'India is 2.5 to 4.5 hours behind Australia depending on the state and daylight saving. That gives us several hours of natural overlap for afternoon Australian support calls.',
      },
      {
        question: 'Can you replace a broken laptop screen or battery?',
        answer: 'No. We provide remote software, configuration, and troubleshooting support only. Physical hardware repairs require a local Australian technician.',
      },
      {
        question: 'Are you an official Microsoft or Apple partner in Australia?',
        answer: 'No. We are an independent remote technical support provider based in India.',
      },
    ],
    image: IMAGES.serviceTechSupport,
    imageAlt: 'Remote technical support engineer helping Australian small businesses and computers',
  },

  'tech-support/uk': {
    route: 'tech-support/uk',
    countryLabel: 'United Kingdom & London',
    hreflang: 'en-GB',
    currencyGuide: 'GBP (£) / USD',
    metaTitle: 'Remote Technical Support UK & London | IT Help | Global Infosoft',
    metaDescription:
      'Independent remote technical support and computer assistance for UK and London businesses and home users. Windows, Outlook, printers, Wi-Fi & IT helpdesk with GMT/BST overlap.',
    eyebrow: 'United Kingdom & London • Independent Remote Support',
    h1: 'Remote Technical Support & Computer Help for UK & London',
    intro:
      'Global Infosoft Inc provides independent remote IT support, Windows troubleshooting, Microsoft 365 setup, and small business helpdesk assistance for organisations across the UK and London — delivered remotely from Jamshedpur, India.',
    timeZoneWindow:
      'Strong daily GMT/BST overlap: UK morning hours align directly with our afternoon engineering team in India.',
    marketContext: [
      'Small offices, remote staff, and home users in London and across the UK need straightforward technical support without long call queues or excessive local call-out fees. Our GMT/BST morning overlap lets us resolve most software, email, and printer issues the same working day.',
      'We state clearly that Global Infosoft Inc operates solely from Jamshedpur, Jharkhand, India — we do not operate a London street office, UK telephone line, or local UK company registration.',
    ],
    commonIssues: [
      { title: 'Windows & Laptop Support UK', detail: 'Windows 11 update errors, slow PC optimisation, BSOD stop-code checks, and driver installs.' },
      { title: 'Outlook & Microsoft 365 Support UK', detail: 'Independent setup for Outlook profiles, business email, Teams calls, and OneDrive sync.' },
      { title: 'Printer & Wi-Fi Support UK', detail: 'Wireless printer troubleshooting, offline queue resets, and router/VPN configuration guidance.' },
      { title: 'Business IT Support London & UK', detail: 'Outsourced IT helpdesk tickets, onboarding checklists, and website SSL/backup maintenance.' },
    ],
    pricingNote:
      'Indicative pay-per-incident rate: $20 – $55 USD (GBP guide equivalent shared in your written quote). Monthly SME retainers start from $75 USD/month.',
    faqs: [
      {
        question: 'Do you have an office or engineer physically based in London?',
        answer: 'No. We operate remotely from Jamshedpur, India and provide online troubleshooting only — no on-site call-outs in London or the wider UK.',
      },
      {
        question: 'What hours can UK clients book remote computer assistance?',
        answer: 'We commonly schedule live sessions during UK morning and early afternoon hours (GMT/BST), which align comfortably with our India workday.',
      },
      {
        question: 'How do you handle privacy and passwords during support?',
        answer: 'We follow data-minimisation principles: sessions require explicit approval, stay visible on your screen, and you always enter your own email or Microsoft 365 passwords privately.',
      },
    ],
    image: IMAGES.industryCorporate,
    imageAlt: 'Remote computer and small business IT support for UK and London organisations',
  },

  'tech-support/uae': {
    route: 'tech-support/uae',
    countryLabel: 'UAE & Dubai',
    hreflang: 'en-AE',
    currencyGuide: 'AED / USD',
    metaTitle: 'Remote Technical Support UAE & Dubai | IT Help | Global Infosoft',
    metaDescription:
      'Independent remote technical support and IT helpdesk services for Dubai, Abu Dhabi & UAE. Windows, laptop, Outlook, Microsoft 365, printer & Wi-Fi troubleshooting.',
    eyebrow: 'UAE, Dubai & Abu Dhabi • 1.5-Hour Time Overlap',
    h1: 'Remote Technical Support & IT Helpdesk for UAE & Dubai',
    intro:
      'Global Infosoft Inc delivers responsive, independent remote computer support and corporate IT helpdesk assistance for businesses and professionals in Dubai, Abu Dhabi, Sharjah, and across the UAE — engineered remotely from Jamshedpur, India.',
    timeZoneWindow:
      'Only 1.5 hours separates GST (UAE) and IST (India), providing nearly full-day live collaboration.',
    marketContext: [
      'Trading firms, logistics offices, schools, hospitality groups, and independent professionals across Dubai and Abu Dhabi rely on smooth Windows workstations, reliable business email, working printers, and stable Wi-Fi every day.',
      'Global Infosoft Inc operates strictly from Jamshedpur, Jharkhand, India (no Dubai free-zone office or UAE phone number). Our minimal 1.5-hour time difference makes same-day English-language remote troubleshooting simple to arrange.',
    ],
    commonIssues: [
      { title: 'Windows & Laptop Support Dubai', detail: 'Remote PC speed optimization, Windows 11 update fixes, software installs, and error diagnostics.' },
      { title: 'Microsoft 365 & Outlook Support Dubai', detail: 'Independent business email configuration, Teams setup, and OneDrive sync troubleshooting.' },
      { title: 'Printer & Wi-Fi Troubleshooting UAE', detail: 'Wireless printer offline fixes, network share access, router guidance, and VPN checks.' },
      { title: 'Corporate IT Helpdesk Services UAE', detail: 'Ticket-tracked remote support for offices, remote staff, and business website maintenance.' },
    ],
    pricingNote:
      'Indicative on-demand rate: $20 – $55 USD per incident (AED indicative reference provided in written quotes). Monthly corporate plans start from $75 USD/month.',
    faqs: [
      {
        question: 'Do you offer on-site visits in Dubai or Abu Dhabi?',
        answer: 'No. We provide remote online technical support only from our office in Jamshedpur, India. Physical hardware swaps require a local UAE technician.',
      },
      {
        question: 'Do you support Arabic-language tickets?',
        answer: 'Our support desk currently communicates in English. Windows and Microsoft 365 systems with Arabic interface packs can still be troubleshot during English-guided sessions.',
      },
      {
        question: 'Are you authorized by Microsoft or printer manufacturers?',
        answer: 'No. We are an independent technical support provider and never represent ourselves as Microsoft, HP, Dell, or Apple.',
      },
    ],
    image: IMAGES.blogTechnology,
    imageAlt: 'Remote corporate IT support and troubleshooting for Dubai, Abu Dhabi and UAE',
  },
};
