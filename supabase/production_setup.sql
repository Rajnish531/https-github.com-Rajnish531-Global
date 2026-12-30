-- =============================================================================
-- Global Infosoft — Dedicated Production Database Setup (Supabase PostgreSQL)
-- Target Project: Global-Infosoft-Production (ref: xyzjncbzyzqcquhsmdni)
--   host     = aws-0-eu-west-1.pooler.supabase.com
--   port     = 5432
--   database = postgres
--   user     = postgres.xyzjncbzyzqcquhsmdni
--   api url  = https://xyzjncbzyzqcquhsmdni.supabase.co
-- =============================================================================
-- Safe, ordered, repeatable (idempotent) schema setup for a clean Supabase
-- PostgreSQL project.
--
-- SAFETY GUARANTEES:
--   - Does NOT contain DROP TABLE, TRUNCATE, DELETE, or destructive resets.
--   - Does NOT contain hardcoded credentials, admin passwords, or old project refs.
--   - Does NOT insert sample/fake customer enquiries, tickets, or payment rows.
--   - Safe to run multiple times in Supabase Dashboard -> SQL Editor -> Run.
--
-- AUTHENTICATION ARCHITECTURE:
--   - Uses the application's custom server-side Web Crypto PBKDF2-SHA256 auth
--     backed by public.admin_users and public.admin_sessions (NOT Supabase Auth).
--   - Cloudflare Worker accesses PostgreSQL exclusively server-side via
--     SUPABASE_URL + SUPABASE_SECRET_KEY (sb_secret_..., service_role privileges).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Helper function for automatic updated_at timestamps
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.gi_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Administrator Accounts, Roles & Custom Permissions (PBKDF2-SHA256)
-- -----------------------------------------------------------------------------
-- Roles and permissions are enforced via role + extra_permissions + denied_permissions
-- matching functions/_lib/auth.ts (no duplicate separate roles table required).
CREATE TABLE IF NOT EXISTS public.admin_users (
  id                    text PRIMARY KEY,
  name                  text NOT NULL,
  username              text,
  email                 text NOT NULL UNIQUE,
  role                  text NOT NULL CHECK (
                          role IN (
                            'super_admin',
                            'admin',
                            'manager',
                            'content_editor',
                            'support_agent',
                            'read_only'
                          )
                        ),
  extra_permissions     text[] NOT NULL DEFAULT '{}',
  denied_permissions    text[] NOT NULL DEFAULT '{}',
  status                text NOT NULL DEFAULT 'active' CHECK (
                          status IN ('active', 'invited', 'suspended', 'deactivated')
                        ),
  password_hash         text NOT NULL,
  password_salt         text NOT NULL,
  password_algo         text NOT NULL DEFAULT 'pbkdf2-sha256',
  password_changed_at   timestamptz NOT NULL DEFAULT now(),
  must_change_password  boolean NOT NULL DEFAULT false,
  email_verified_at     timestamptz,
  mfa_enabled           boolean NOT NULL DEFAULT false,
  mfa_enrolled_at       timestamptz,
  mfa_force_enrollment  boolean NOT NULL DEFAULT false,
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

-- Idempotent column upgrades if run against an earlier schema
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS username text;
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;
ALTER TABLE public.admin_users ALTER COLUMN password_algo SET DEFAULT 'pbkdf2-sha256';
ALTER TABLE public.admin_users ALTER COLUMN mfa_force_enrollment SET DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_username_lower
  ON public.admin_users (lower(username))
  WHERE username IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_admin_users_role_status
  ON public.admin_users (role, status);

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.gi_set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Administrator Invitations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_invitations (
  id                 text PRIMARY KEY,
  name               text NOT NULL,
  email              text NOT NULL,
  role               text NOT NULL CHECK (
                       role IN (
                         'super_admin',
                         'admin',
                         'manager',
                         'content_editor',
                         'support_agent',
                         'read_only'
                       )
                     ),
  extra_permissions  text[] NOT NULL DEFAULT '{}',
  denied_permissions text[] NOT NULL DEFAULT '{}',
  token_hash         text NOT NULL UNIQUE,
  expires_at         timestamptz NOT NULL,
  created_by         text REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at         timestamptz NOT NULL DEFAULT now(),
  used_at            timestamptz,
  revoked_at         timestamptz
);

CREATE INDEX IF NOT EXISTS idx_admin_invitations_email
  ON public.admin_invitations (lower(email));

-- -----------------------------------------------------------------------------
-- 3. Administrator Sessions (SHA-256 hashed opaque session tokens)
-- -----------------------------------------------------------------------------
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

CREATE INDEX IF NOT EXISTS idx_admin_sessions_user_id
  ON public.admin_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at
  ON public.admin_sessions (expires_at)
  WHERE revoked_at IS NULL;

-- -----------------------------------------------------------------------------
-- 4. One-Time Password Reset Tokens
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_password_resets (
  id         text PRIMARY KEY,
  user_id    text NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_user_id
  ON public.admin_password_resets (user_id);

-- -----------------------------------------------------------------------------
-- 5. Administrator Login Activity Log
-- -----------------------------------------------------------------------------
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
  status          text NOT NULL CHECK (status IN ('success', 'failed', 'warning', 'info')),
  mfa_status      text NOT NULL DEFAULT 'not_applicable',
  failure_reason  text
);

CREATE INDEX IF NOT EXISTS idx_login_activity_time
  ON public.admin_login_activity (timestamp_utc DESC);
CREATE INDEX IF NOT EXISTS idx_login_activity_user
  ON public.admin_login_activity (user_email);
CREATE INDEX IF NOT EXISTS idx_login_activity_user_id
  ON public.admin_login_activity (user_id);

-- -----------------------------------------------------------------------------
-- 6. Tamper-Evident Hash-Chained Audit Logs
-- -----------------------------------------------------------------------------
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
  outcome         text NOT NULL CHECK (outcome IN ('success', 'denied', 'failed')),
  prev_hash       text NOT NULL,
  entry_hash      text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_seq
  ON public.admin_audit_logs (sequence DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_module
  ON public.admin_audit_logs (module, action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id
  ON public.admin_audit_logs (actor_id);

-- -----------------------------------------------------------------------------
-- 7. Authoritative CMS Store (Singleton id = 1)
-- -----------------------------------------------------------------------------
-- Stores all 17 existing CMS collections with optimistic concurrency versions
-- and revision history:
--   1. settings          7. articles          13. tickets
--   2. seo               8. mediaLibrary      14. jobOpenings
--   3. pageOverrides     9. paymentGateway    15. jobApplications
--   4. homeSections     10. payments          16. testimonials
--   5. pages            11. subscribers       17. feedbackSettings
--   6. portfolio        12. enquiries
CREATE TABLE IF NOT EXISTS public.app_cms_state (
  id         integer PRIMARY KEY CHECK (id = 1),
  data       jsonb NOT NULL DEFAULT '{}'::jsonb,
  meta       jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_app_cms_state_updated_at ON public.app_cms_state;
CREATE TRIGGER trg_app_cms_state_updated_at
  BEFORE UPDATE ON public.app_cms_state
  FOR EACH ROW EXECUTE FUNCTION public.gi_set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Normalized Website & Operations Tables (Aligned with existing SQL schema)
-- -----------------------------------------------------------------------------
-- Note: Cloudflare Worker treats app_cms_state as authoritative and performs
-- best-effort relational sync for enquiries and support_tickets. Keeping these
-- normalized tables ensures compatibility with existing SQL reporting/views.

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

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.gi_set_updated_at();

CREATE TABLE IF NOT EXISTS public.seo_settings (
  id               integer PRIMARY KEY CHECK (id = 1),
  site_title       text NOT NULL,
  site_description text NOT NULL,
  keywords         text NOT NULL,
  target_countries text[] NOT NULL DEFAULT '{}',
  twitter_handle   text NOT NULL DEFAULT '@globalinfosoft',
  updated_at       timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_seo_settings_updated_at ON public.seo_settings;
CREATE TRIGGER trg_seo_settings_updated_at
  BEFORE UPDATE ON public.seo_settings
  FOR EACH ROW EXECUTE FUNCTION public.gi_set_updated_at();

CREATE TABLE IF NOT EXISTS public.page_visibility (
  id               text PRIMARY KEY,
  title            text NOT NULL,
  primary_function text NOT NULL,
  published        boolean NOT NULL DEFAULT true,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_page_visibility_updated_at ON public.page_visibility;
CREATE TRIGGER trg_page_visibility_updated_at
  BEFORE UPDATE ON public.page_visibility
  FOR EACH ROW EXECUTE FUNCTION public.gi_set_updated_at();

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

CREATE INDEX IF NOT EXISTS idx_portfolio_items_category
  ON public.portfolio_items (category);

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

CREATE INDEX IF NOT EXISTS idx_blog_articles_topic
  ON public.blog_articles (topic);
CREATE INDEX IF NOT EXISTS idx_blog_articles_featured
  ON public.blog_articles (featured)
  WHERE featured = true;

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

CREATE INDEX IF NOT EXISTS idx_enquiries_status
  ON public.enquiries (status);
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at
  ON public.enquiries (created_at DESC);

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

CREATE INDEX IF NOT EXISTS idx_support_tickets_status
  ON public.support_tickets (status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at
  ON public.support_tickets (created_at DESC);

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

CREATE INDEX IF NOT EXISTS idx_payment_records_purpose
  ON public.payment_records (purpose);
CREATE INDEX IF NOT EXISTS idx_payment_records_created_at
  ON public.payment_records (created_at DESC);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  email      text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 9. Row Level Security (RLS) & Strict Server-Side Access Lockdown
-- -----------------------------------------------------------------------------
-- All browser traffic goes through the Cloudflare Worker API (/api/*).
-- The Worker authenticates to Supabase using SUPABASE_SECRET_KEY (sb_secret_...)
-- or legacy SUPABASE_SERVICE_ROLE_KEY, which operates as the service_role DB role.
-- Direct anon/authenticated PostgREST access is locked down on all tables.

ALTER TABLE public.admin_users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_invitations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_password_resets  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_login_activity   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_cms_state          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_settings           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_visibility        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_articles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Revoke direct client-role access to all private, admin, and server-managed tables
REVOKE ALL ON TABLE public.admin_users            FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_invitations      FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_sessions         FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_password_resets  FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_login_activity   FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_audit_logs       FROM anon, authenticated;
REVOKE ALL ON TABLE public.app_cms_state          FROM anon, authenticated;
REVOKE ALL ON TABLE public.site_settings          FROM anon, authenticated;
REVOKE ALL ON TABLE public.seo_settings           FROM anon, authenticated;
REVOKE ALL ON TABLE public.page_visibility        FROM anon, authenticated;
REVOKE ALL ON TABLE public.portfolio_items        FROM anon, authenticated;
REVOKE ALL ON TABLE public.blog_articles          FROM anon, authenticated;
REVOKE ALL ON TABLE public.enquiries              FROM anon, authenticated;
REVOKE ALL ON TABLE public.support_tickets        FROM anon, authenticated;
REVOKE ALL ON TABLE public.payment_records        FROM anon, authenticated;
REVOKE ALL ON TABLE public.newsletter_subscribers FROM anon, authenticated;

-- Remove overly broad legacy authenticated policies if re-run on an older DB
DROP POLICY IF EXISTS "auth_manage_site_settings"   ON public.site_settings;
DROP POLICY IF EXISTS "auth_manage_seo_settings"    ON public.seo_settings;
DROP POLICY IF EXISTS "auth_manage_page_visibility" ON public.page_visibility;
DROP POLICY IF EXISTS "auth_manage_portfolio"       ON public.portfolio_items;
DROP POLICY IF EXISTS "auth_manage_blog"            ON public.blog_articles;
DROP POLICY IF EXISTS "auth_manage_enquiries"       ON public.enquiries;
DROP POLICY IF EXISTS "auth_manage_tickets"         ON public.support_tickets;
DROP POLICY IF EXISTS "auth_manage_payments"        ON public.payment_records;
DROP POLICY IF EXISTS "auth_manage_subscribers"     ON public.newsletter_subscribers;

-- Ensure service_role (used by SUPABASE_SECRET_KEY / sb_secret_... and legacy JWT)
-- has explicit schema, table, and sequence access.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT USAGE ON SCHEMA public TO service_role;
    GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
    GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO service_role;
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 10. Minimal Structural Route Seed (No sample leads, tickets, or admin users)
-- -----------------------------------------------------------------------------
INSERT INTO public.page_visibility (id, title, primary_function, published) VALUES
  ('home',       'Home',                     'Corporate landing, services, HRM suite & enquiry', true),
  ('about',      'About Us',                 'Who We Are, Mission, Vision & Approach',           true),
  ('services',   'Our Services',             '15 IT services & 3 engagement pricing tiers',      true),
  ('support',    'Online Technical Support', 'Support capabilities, pricing & ticket intake',    true),
  ('products',   'Our Software Products',    '7 business software products & license tiers',     true),
  ('industries', 'Industries We Serve',      '9 industry sectors with category filtering',       true),
  ('portfolio',  'Portfolio',                '6 category showcase slots & delivery steps',       true),
  ('blog',       'Blog & Insights',          'Featured guide, articles & newsletter',            true),
  ('contact',    'Contact Us',               'Enquiry form, WhatsApp, Video Call, Email & Map',  true)
ON CONFLICT (id) DO NOTHING;

-- Notify PostgREST to reload schema cache immediately
NOTIFY pgrst, 'reload schema';
