-- =============================================================================
-- Global Infosoft — Supabase (PostgreSQL) Schema, RLS Policies & Seed Data
-- =============================================================================
-- Target Connection Details (provide password via environment / Supabase SQL Editor):
--   host     = aws-1-eu-west-1.pooler.supabase.com
--   port     = 5432
--   database = postgres
--   user     = postgres.khmyqdtmepkrtojhouhg
--
-- How to run:
--   Option 1: Paste this entire file into Supabase Dashboard -> SQL Editor -> Run.
--   Option 2: Run with psql using your password from env:
--     PGPASSWORD="YOUR_SUPABASE_PASSWORD" psql \
--       -h aws-1-eu-west-1.pooler.supabase.com \
--       -p 5432 -U postgres.khmyqdtmepkrtojhouhg -d postgres \
--       -f supabase/global_infosoft_supabase.sql
-- =============================================================================

-- 1. Site Settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id              integer PRIMARY KEY CHECK (id = 1),
  email           text NOT NULL,
  support_email   text NOT NULL,
  phone           text NOT NULL,
  support_phone   text NOT NULL,
  whatsapp        text NOT NULL,
  video_call_link text NOT NULL,
  address         text NOT NULL,
  support_hours   text NOT NULL,
  founded         text NOT NULL,
  leadership      text NOT NULL,
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- 2. SEO Settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.seo_settings (
  id               integer PRIMARY KEY CHECK (id = 1),
  site_title       text NOT NULL,
  site_description text NOT NULL,
  keywords         text NOT NULL,
  target_countries text[] NOT NULL DEFAULT '{}',
  twitter_handle   text NOT NULL DEFAULT '@globalinfosoft',
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- 3. Website Page Visibility
CREATE TABLE IF NOT EXISTS public.page_visibility (
  id               text PRIMARY KEY,
  title            text NOT NULL,
  primary_function text NOT NULL,
  published        boolean NOT NULL DEFAULT true,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- 4. Enquiries & Instant Contact Leads
CREATE TABLE IF NOT EXISTS public.enquiries (
  id         text PRIMARY KEY,
  contact    text NOT NULL,
  company    text,
  email      text,
  phone      text,
  interest   text NOT NULL,
  channel    text NOT NULL CHECK (channel IN ('Email', 'WhatsApp', 'Video Call')),
  status     text NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Scheduled', 'Call Booked', 'Replied')),
  details    text,
  created_at date NOT NULL DEFAULT current_date
);

-- 5. Online Technical Support Tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id          text PRIMARY KEY,
  system      text NOT NULL,
  channel     text NOT NULL CHECK (channel IN ('Email', 'WhatsApp', 'Video Call')),
  status      text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Resolved')),
  requester   text,
  company     text,
  email       text,
  urgency     text,
  description text,
  created_at  date NOT NULL DEFAULT current_date
);

-- 6. Portfolio Projects
CREATE TABLE IF NOT EXISTS public.portfolio_items (
  id          text PRIMARY KEY,
  category    text NOT NULL CHECK (category IN ('web', 'custom', 'apps')),
  kicker      text NOT NULL,
  title       text NOT NULL,
  description text NOT NULL,
  tag         text NOT NULL,
  image       text NOT NULL,
  image_alt   text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- 7. Blog Articles
CREATE TABLE IF NOT EXISTS public.blog_articles (
  id             text PRIMARY KEY,
  topic          text NOT NULL CHECK (topic IN ('hrm', 'software', 'digital', 'support')),
  date_label     text NOT NULL,
  category_label text NOT NULL,
  title          text NOT NULL,
  excerpt        text NOT NULL,
  image          text NOT NULL,
  image_alt      text NOT NULL,
  cta_label      text NOT NULL,
  target_route   text NOT NULL,
  target_anchor  text,
  featured       boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- 8. Payment Records
CREATE TABLE IF NOT EXISTS public.payment_records (
  id            text PRIMARY KEY,
  purpose       text NOT NULL CHECK (purpose IN ('product', 'support', 'invoice')),
  item          text NOT NULL,
  tier          text NOT NULL,
  method        text NOT NULL CHECK (method IN ('card', 'upi', 'netbanking', 'transfer')),
  billing_name  text NOT NULL,
  billing_email text NOT NULL,
  amount        text NOT NULL,
  created_at    date NOT NULL DEFAULT current_date
);

-- 9. Newsletter Subscribers
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  email      text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
-- Public tables: readable by anyone, writable only by authenticated admins.
-- Private tables (enquiries, tickets, payments, subscribers): allow public
-- form inserts only where needed; reading/updating/deleting restricted to
-- authenticated users / service role.
-- =============================================================================
ALTER TABLE public.site_settings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_settings           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_visibility        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_articles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_site_settings"   ON public.site_settings;
DROP POLICY IF EXISTS "public_read_seo_settings"    ON public.seo_settings;
DROP POLICY IF EXISTS "public_read_page_visibility" ON public.page_visibility;
DROP POLICY IF EXISTS "public_read_portfolio"       ON public.portfolio_items;
DROP POLICY IF EXISTS "public_read_blog"            ON public.blog_articles;
DROP POLICY IF EXISTS "public_insert_enquiries"     ON public.enquiries;
DROP POLICY IF EXISTS "public_insert_tickets"       ON public.support_tickets;
DROP POLICY IF EXISTS "public_insert_subscribers"   ON public.newsletter_subscribers;

CREATE POLICY "public_read_site_settings"   ON public.site_settings   FOR SELECT USING (true);
CREATE POLICY "public_read_seo_settings"    ON public.seo_settings    FOR SELECT USING (true);
CREATE POLICY "public_read_page_visibility" ON public.page_visibility FOR SELECT USING (true);
CREATE POLICY "public_read_portfolio"       ON public.portfolio_items FOR SELECT USING (true);
CREATE POLICY "public_read_blog"            ON public.blog_articles   FOR SELECT USING (true);

CREATE POLICY "public_insert_enquiries"     ON public.enquiries              FOR INSERT WITH CHECK (true);
CREATE POLICY "public_insert_tickets"       ON public.support_tickets        FOR INSERT WITH CHECK (true);
CREATE POLICY "public_insert_subscribers"   ON public.newsletter_subscribers FOR INSERT WITH CHECK (true);

-- Admin policies (requires Supabase Auth sign-in; adjust role check if using custom claims)
DROP POLICY IF EXISTS "auth_manage_site_settings"   ON public.site_settings;
DROP POLICY IF EXISTS "auth_manage_seo_settings"    ON public.seo_settings;
DROP POLICY IF EXISTS "auth_manage_page_visibility" ON public.page_visibility;
DROP POLICY IF EXISTS "auth_manage_portfolio"       ON public.portfolio_items;
DROP POLICY IF EXISTS "auth_manage_blog"            ON public.blog_articles;
DROP POLICY IF EXISTS "auth_manage_enquiries"       ON public.enquiries;
DROP POLICY IF EXISTS "auth_manage_tickets"         ON public.support_tickets;
DROP POLICY IF EXISTS "auth_manage_payments"        ON public.payment_records;
DROP POLICY IF EXISTS "auth_manage_subscribers"     ON public.newsletter_subscribers;

CREATE POLICY "auth_manage_site_settings"   ON public.site_settings          FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_seo_settings"    ON public.seo_settings           FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_page_visibility" ON public.page_visibility        FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_portfolio"       ON public.portfolio_items        FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_blog"            ON public.blog_articles          FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_enquiries"       ON public.enquiries              FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_tickets"         ON public.support_tickets        FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_payments"        ON public.payment_records        FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_manage_subscribers"     ON public.newsletter_subscribers FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============================================================================
-- Seed Data: Global Infosoft Website Details
-- =============================================================================

INSERT INTO public.site_settings (
  id, email, support_email, phone, support_phone, whatsapp,
  video_call_link, address, support_hours, founded, leadership
) VALUES (
  1,
  '[contact@globalinfosoft.com]',
  '[support@globalinfosoft.com]',
  '[Phone Number Placeholder]',
  '[Support Phone Placeholder]',
  '[WhatsApp Number Placeholder]',
  '[Google Meet / Zoom Booking Link]',
  '[Office Address Placeholder]',
  '[Support Hours Placeholder]',
  '[Year Founded Placeholder]',
  '[Founder / Leadership Name Placeholder]'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.seo_settings (
  id, site_title, site_description, keywords, target_countries, twitter_handle
) VALUES (
  1,
  'Global Infosoft – Software, HRM & IT Solutions Worldwide',
  'Custom software, websites, HRM & payroll, ERP, CRM, SEO, and online IT support serving India, USA, Canada, UK, and UAE. Get instant contact today.',
  'Global Infosoft, custom software development, website development, ecommerce, HRM payroll, biometric attendance, ERP, CRM, mobile apps, digital marketing, SEO, online technical support, India, USA, Canada, UK, London, UAE, Dubai',
  ARRAY['India', 'United States', 'Canada', 'United Kingdom (London)', 'UAE (Dubai)'],
  '@globalinfosoft'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.page_visibility (id, title, primary_function, published) VALUES
  ('home',       'Home',                     'Corporate landing, services, HRM suite & enquiry',         true),
  ('about',      'About Us',                 'Who We Are, Mission, Vision & Approach',                   true),
  ('services',   'Our Services',             '15 IT services & 3 engagement pricing tiers',              true),
  ('support',    'Online Technical Support', 'Support capabilities, pricing & ticket intake',            true),
  ('products',   'Our Software Products',    '7 business software products & license tiers',             true),
  ('industries', 'Industries We Serve',      '9 industry sectors with category filtering',               true),
  ('portfolio',  'Portfolio',                '6 category showcase slots & delivery steps',               true),
  ('blog',       'Blog & Insights',          'Featured guide, 6 articles & newsletter',                  true),
  ('contact',    'Contact Us',               'Enquiry form, WhatsApp, Video Call, Email & Map',          true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.enquiries (id, contact, interest, channel, status, created_at) VALUES
  ('enq-1', '[Sample Lead Placeholder A]',    'HRM & Payroll Management Software', 'WhatsApp',   'New',       '2026-12-27'),
  ('enq-2', '[Sample Lead Placeholder B]',    'Custom Software & ERP Integration', 'Video Call', 'Scheduled', '2026-12-26'),
  ('enq-3', '[Sample Support Placeholder C]', 'Fingerprint Attendance Device Sync','Email',      'Replied',   '2026-12-25'),
  ('enq-4', '[Sample Lead Placeholder D]',    'Ecommerce & SEO',                   'Email',      'Replied',   '2026-12-24')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.support_tickets (id, system, channel, status, created_at) VALUES
  ('#SUP-101', 'Biometric Attendance Sync',   'WhatsApp',   'Open', '2026-12-27'),
  ('#SUP-102', 'School Portal Fee Report',    'Video Call', 'Open', '2026-12-26'),
  ('#SUP-103', 'Website SSL & Backup Check',  'Email',      'Open', '2026-12-25')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.portfolio_items (id, category, kicker, title, description, tag, image, image_alt) VALUES
  ('pf-web',    'web',    'Website Projects',    '[Website Project Title Placeholder]',      '[Replace with verified corporate website screenshot, client industry, responsive layout scope, and enquiry conversion summary.]',                 'Web / SEO',    '/assets/images/hero_workplace.jpg',       'Corporate website project showcase preview'),
  ('pf-ecom',   'web',    'Ecommerce Projects',  '[Ecommerce Store Title Placeholder]',      '[Replace with verified online store screenshot, product catalog structure, payment gateway, and order tracking integration notes.]',            'Ecommerce',    '/assets/images/about_collaboration.jpg',  'Ecommerce storefront project showcase preview'),
  ('pf-custom', 'custom', 'Custom Software',     '[Custom Application Title Placeholder]',   '[Replace with verified bespoke web or desktop application details, user permissions, and operational workflow goals.]',                          'Custom App',   '/assets/images/solution_custom_dev.jpg',  'Custom software engineering project preview'),
  ('pf-crm',    'custom', 'CRM & ERP Solutions', '[CRM / ERP Deployment Placeholder]',       '[Replace with verified CRM or ERP implementation overview, connected departments, and reporting dashboards.]',                                    'CRM / ERP',    '/assets/images/industry_corporate.jpg',   'CRM and ERP deployment preview'),
  ('pf-mobile', 'apps',   'Mobile Applications', '[Mobile App Project Placeholder]',         '[Replace with verified Android and iOS app screens, target users, field check-in features, and core functionality.]',                            'Android / iOS','/assets/images/about_office_team.jpg',    'Mobile application development preview'),
  ('pf-suite',  'apps',   'Business Software',   '[Business Software Rollout Placeholder]',  '[Replace with verified HRM & Payroll, School, Hotel, or Warehouse software deployment example and biometric hardware setup.]',                  'HRM / Suite',  '/assets/images/solution_attendance.jpg',  'HRM and biometric attendance software rollout')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.blog_articles (
  id, topic, date_label, category_label, title, excerpt,
  image, image_alt, cta_label, target_route, target_anchor, featured
) VALUES
  ('blog-featured', 'hrm',      '18 Dec 2026', 'HRM & Payroll',     'Connecting Biometric Attendance Directly to Monthly Payroll',
   'How integrating fingerprint, face recognition, and card-based terminals removes manual timesheet errors for HR teams, speeds up month-end salary processing, and gives managers clear daily in/out visibility.',
   '/assets/images/solution_attendance.jpg', 'Biometric attendance device synced with payroll', 'Explore HRM & Payroll →', 'products', 'hrm-payroll', true),
  ('blog-1',        'software', '11 Dec 2026', 'CRM & ERP',         'When to Choose Custom Software Over Off-the-Shelf Tools',
   'Practical signs your growing business needs tailored CRM, ERP, or industry-specific automation instead of disconnected spreadsheets.',
   '/assets/images/blog_technology.jpg', 'Evaluating custom software versus off-the-shelf tools', 'Read More →', 'services', 'custom-dev', false),
  ('blog-2',        'digital',  '04 Dec 2026', 'Digital & SEO',     'Building an Ecommerce & SEO Foundation That Converts',
   'Simple technical and content habits that help business websites and online stores attract steady organic enquiries.',
   '/assets/images/about_collaboration.jpg', 'Building an ecommerce and SEO foundation', 'Read More →', 'services', 'seo', false),
  ('blog-3',        'support',  '27 Nov 2026', 'IT Support',        'Why Routine Software Maintenance Prevents Costly Downtime',
   'Scheduled backups, attendance device health checks, and timely software updates keep daily operations running smoothly.',
   '/assets/images/online_tech_support.jpg', 'Proactive online technical support and system maintenance', 'Explore Support →', 'support', NULL, false),
  ('blog-4',        'software', '19 Nov 2026', 'Operations',        'Simplifying Stock Movement & Dispatch Logs in Warehouses',
   'How structured warehouse management software gives operations teams clear visibility into stock levels and daily dispatches.',
   '/assets/images/industry_warehouse.jpg', 'Warehouse inventory tracking software', 'Warehouse Software →', 'products', 'warehouse', false),
  ('blog-5',        'hrm',      '10 Nov 2026', 'HRM & Payroll',     'Managing Rotating Shifts Across Multiple Branches',
   'Configuring leave policies, late-arrival rules, and centralized attendance reports for multi-location teams.',
   '/assets/images/industry_manufacturing.jpg', 'Multi-shift attendance tracking for factories', 'View HRM Suite →', 'products', 'hrm-payroll', false),
  ('blog-6',        'digital',  '02 Nov 2026', 'Business Software', 'Moving School & Hospitality Records to One Central System',
   'Replacing paper registers with clean digital workflows for admissions, room bookings, billing, and daily reporting.',
   '/assets/images/industry_education.jpg', 'Digital portals for schools and institutions', 'View All Products →', 'products', NULL, false)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 10. ENTERPRISE ADMIN SECURITY, RBAC, MFA, SESSIONS & AUDIT LOGGING SCHEMA
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.admin_users (
  id                    text PRIMARY KEY,
  name                  text NOT NULL,
  email                 text NOT NULL UNIQUE,
  role                  text NOT NULL CHECK (role IN ('super_admin','admin','manager','content_editor','support_agent','read_only')),
  extra_permissions     text[] NOT NULL DEFAULT '{}',
  denied_permissions    text[] NOT NULL DEFAULT '{}',
  status                text NOT NULL DEFAULT 'active' CHECK (status IN ('active','invited','suspended','deactivated')),
  password_hash         text NOT NULL,
  password_salt         text NOT NULL,
  password_algo         text NOT NULL DEFAULT 'scrypt',
  password_changed_at   timestamptz NOT NULL DEFAULT now(),
  email_verified_at     timestamptz,
  mfa_enabled           boolean NOT NULL DEFAULT false,
  mfa_enrolled_at       timestamptz,
  mfa_force_enrollment  boolean NOT NULL DEFAULT true,
  mfa_secret_enc        text,
  mfa_last_step         bigint,
  failed_login_attempts integer NOT NULL DEFAULT 0,
  locked_until          timestamptz,
  last_login_at         timestamptz,
  last_login_ip         inet,
  created_by            text NOT NULL DEFAULT 'system',
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_invitations (
  id                 text PRIMARY KEY,
  name               text NOT NULL,
  email              text NOT NULL,
  role               text NOT NULL,
  extra_permissions  text[] NOT NULL DEFAULT '{}',
  denied_permissions text[] NOT NULL DEFAULT '{}',
  token_hash         text NOT NULL UNIQUE,
  expires_at         timestamptz NOT NULL,
  created_by         text REFERENCES public.admin_users(id),
  created_at         timestamptz NOT NULL DEFAULT now(),
  used_at            timestamptz,
  revoked_at         timestamptz
);

CREATE TABLE IF NOT EXISTS public.admin_sessions (
  session_ref        text PRIMARY KEY,
  token_hash         text NOT NULL UNIQUE,
  user_id            text NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  ip_address         inet NOT NULL,
  geo_label          text,
  geo_country        text,
  geo_region         text,
  geo_city           text,
  geo_isp            text,
  geo_provider       text,
  browser_name       text,
  browser_version    text,
  os                 text,
  device_type        text,
  user_agent         text,
  mfa_verified       boolean NOT NULL DEFAULT false,
  reauth_verified_at timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  last_seen_at       timestamptz NOT NULL DEFAULT now(),
  expires_at         timestamptz NOT NULL,
  revoked_at         timestamptz,
  revoke_reason      text
);

CREATE TABLE IF NOT EXISTS public.admin_login_activity (
  id              text PRIMARY KEY,
  timestamp_utc   timestamptz NOT NULL DEFAULT now(),
  event_type      text NOT NULL,
  user_id         text REFERENCES public.admin_users(id) ON DELETE SET NULL,
  user_name       text,
  user_email      text,
  user_role       text,
  ip_address      inet NOT NULL,
  geo_json        jsonb NOT NULL DEFAULT '{}'::jsonb,
  browser_name    text,
  browser_version text,
  os              text,
  device_type     text,
  user_agent      text,
  session_ref     text,
  status          text NOT NULL CHECK (status IN ('success','failed','warning','info')),
  mfa_status      text NOT NULL,
  failure_reason  text
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id              text PRIMARY KEY,
  sequence        bigint NOT NULL UNIQUE,
  timestamp_utc   timestamptz NOT NULL DEFAULT now(),
  actor_id        text REFERENCES public.admin_users(id) ON DELETE SET NULL,
  actor_name      text NOT NULL,
  actor_email     text NOT NULL,
  actor_role      text NOT NULL,
  action          text NOT NULL,
  module          text NOT NULL,
  target_type     text NOT NULL,
  target_id       text,
  summary         text NOT NULL,
  before_state    jsonb,
  after_state     jsonb,
  ip_address      inet NOT NULL,
  approx_location text,
  browser         text,
  os              text,
  device_type     text,
  session_ref     text,
  outcome         text NOT NULL CHECK (outcome IN ('success','denied','failed')),
  prev_hash       text NOT NULL,
  entry_hash      text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_login_activity_time ON public.admin_login_activity (timestamp_utc DESC);
CREATE INDEX IF NOT EXISTS idx_login_activity_user ON public.admin_login_activity (user_email);
CREATE INDEX IF NOT EXISTS idx_audit_logs_seq ON public.admin_audit_logs (sequence DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_module ON public.admin_audit_logs (module, action);

-- Lock down all admin security tables strictly to server-side service role (no anon access)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_login_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Cloudflare Pages Functions extensions (idempotent, preserves existing data)
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS username text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_username_lower
  ON public.admin_users (lower(username))
  WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.app_cms_state (
  id         integer PRIMARY KEY CHECK (id = 1),
  data       jsonb NOT NULL DEFAULT '{}'::jsonb,
  meta       jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_cms_state ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.admin_password_resets (
  id         text PRIMARY KEY,
  user_id    text NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;


