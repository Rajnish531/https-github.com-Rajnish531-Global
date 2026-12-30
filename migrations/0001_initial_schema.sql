-- =============================================================================
-- Global Infosoft — Cloudflare D1 (SQLite) Migration 0001: Initial Schema
-- Target Database: global-infosoft-db (17c66d66-22aa-43d6-9696-7f956b5da731)
-- =============================================================================
-- Idempotent, non-destructive SQLite schema ported from PostgreSQL.
-- Preserves all 16 application tables, foreign keys, unique indexes, and
-- PBKDF2-SHA256 authentication + 17-collection CMS state structure.
--
-- Note: Do NOT include BEGIN/COMMIT statements; Wrangler D1 manages
-- migration transactions automatically.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Administrator Accounts, Roles & Custom Permissions (PBKDF2-SHA256)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id                    TEXT PRIMARY KEY,
  name                  TEXT NOT NULL,
  username              TEXT,
  email                 TEXT NOT NULL UNIQUE,
  role                  TEXT NOT NULL CHECK (
                          role IN (
                            'super_admin',
                            'admin',
                            'manager',
                            'content_editor',
                            'support_agent',
                            'read_only'
                          )
                        ),
  extra_permissions     TEXT NOT NULL DEFAULT '[]',
  denied_permissions    TEXT NOT NULL DEFAULT '[]',
  status                TEXT NOT NULL DEFAULT 'active' CHECK (
                          status IN ('active', 'invited', 'suspended', 'deactivated')
                        ),
  password_hash         TEXT NOT NULL,
  password_salt         TEXT NOT NULL,
  password_algo         TEXT NOT NULL DEFAULT 'pbkdf2-sha256',
  password_changed_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  must_change_password  INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
  email_verified_at     TEXT,
  mfa_enabled           INTEGER NOT NULL DEFAULT 0 CHECK (mfa_enabled IN (0, 1)),
  mfa_enrolled_at       TEXT,
  mfa_force_enrollment  INTEGER NOT NULL DEFAULT 0 CHECK (mfa_force_enrollment IN (0, 1)),
  mfa_secret_enc        TEXT,
  mfa_last_step         INTEGER,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until          TEXT,
  last_login_at         TEXT,
  last_login_ip         TEXT,
  created_by            TEXT NOT NULL DEFAULT 'system',
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_username_lower
  ON admin_users (lower(username))
  WHERE username IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_admin_users_role_status
  ON admin_users (role, status);

-- -----------------------------------------------------------------------------
-- 2. Administrator Invitations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_invitations (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  email              TEXT NOT NULL,
  role               TEXT NOT NULL CHECK (
                       role IN (
                         'super_admin',
                         'admin',
                         'manager',
                         'content_editor',
                         'support_agent',
                         'read_only'
                       )
                     ),
  extra_permissions  TEXT NOT NULL DEFAULT '[]',
  denied_permissions TEXT NOT NULL DEFAULT '[]',
  token_hash         TEXT NOT NULL UNIQUE,
  expires_at         TEXT NOT NULL,
  created_by         TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  used_at            TEXT,
  revoked_at         TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_invitations_email
  ON admin_invitations (lower(email));

-- -----------------------------------------------------------------------------
-- 3. Administrator Sessions (SHA-256 hashed opaque session tokens)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_sessions (
  session_ref        TEXT PRIMARY KEY,
  token_hash         TEXT NOT NULL UNIQUE,
  user_id            TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  ip_address         TEXT NOT NULL,
  geo_label          TEXT,
  geo_country        TEXT,
  geo_region         TEXT,
  geo_city           TEXT,
  geo_isp            TEXT,
  geo_provider       TEXT,
  browser_name       TEXT,
  browser_version    TEXT,
  os                 TEXT,
  device_type        TEXT,
  user_agent         TEXT,
  mfa_verified       INTEGER NOT NULL DEFAULT 0 CHECK (mfa_verified IN (0, 1)),
  reauth_verified_at TEXT,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_seen_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at         TEXT NOT NULL,
  revoked_at         TEXT,
  revoke_reason      TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_user_id
  ON admin_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at
  ON admin_sessions (expires_at)
  WHERE revoked_at IS NULL;

-- -----------------------------------------------------------------------------
-- 4. One-Time Password Reset Tokens
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_password_resets (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at    TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_user_id
  ON admin_password_resets (user_id);

-- -----------------------------------------------------------------------------
-- 5. Administrator Login Activity Log
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_login_activity (
  id              TEXT PRIMARY KEY,
  timestamp_utc   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  event_type      TEXT NOT NULL,
  user_id         TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  user_name       TEXT,
  user_email      TEXT,
  user_role       TEXT,
  ip_address      TEXT NOT NULL,
  geo_json        TEXT NOT NULL DEFAULT '{}',
  browser_name    TEXT,
  browser_version TEXT,
  os              TEXT,
  device_type     TEXT,
  user_agent      TEXT,
  session_ref     TEXT,
  status          TEXT NOT NULL CHECK (status IN ('success', 'failed', 'warning', 'info')),
  mfa_status      TEXT NOT NULL DEFAULT 'not_applicable',
  failure_reason  TEXT
);

CREATE INDEX IF NOT EXISTS idx_login_activity_time
  ON admin_login_activity (timestamp_utc DESC);
CREATE INDEX IF NOT EXISTS idx_login_activity_user
  ON admin_login_activity (user_email);
CREATE INDEX IF NOT EXISTS idx_login_activity_user_id
  ON admin_login_activity (user_id);

-- -----------------------------------------------------------------------------
-- 6. Tamper-Evident Hash-Chained Audit Logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id              TEXT PRIMARY KEY,
  sequence        INTEGER NOT NULL UNIQUE,
  timestamp_utc   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  actor_id        TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  actor_name      TEXT NOT NULL,
  actor_email     TEXT NOT NULL,
  actor_role      TEXT NOT NULL,
  action          TEXT NOT NULL,
  module          TEXT NOT NULL,
  target_type     TEXT NOT NULL,
  target_id       TEXT,
  summary         TEXT NOT NULL,
  before_state    TEXT,
  after_state     TEXT,
  ip_address      TEXT NOT NULL,
  approx_location TEXT,
  browser         TEXT,
  os              TEXT,
  device_type     TEXT,
  session_ref     TEXT,
  outcome         TEXT NOT NULL CHECK (outcome IN ('success', 'denied', 'failed')),
  prev_hash       TEXT NOT NULL,
  entry_hash      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_seq
  ON admin_audit_logs (sequence DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_module
  ON admin_audit_logs (module, action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id
  ON admin_audit_logs (actor_id);

-- -----------------------------------------------------------------------------
-- 7. Authoritative CMS Store (Singleton id = 1 — all 17 CMS collections)
-- -----------------------------------------------------------------------------
-- Stores: settings, seo, pageOverrides, homeSections, pages, portfolio,
-- articles, mediaLibrary, paymentGateway, payments, subscribers, enquiries,
-- tickets, jobOpenings, jobApplications, testimonials, feedbackSettings.
CREATE TABLE IF NOT EXISTS app_cms_state (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  data       TEXT NOT NULL DEFAULT '{}',
  meta       TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- -----------------------------------------------------------------------------
-- 8. Normalized Website & Operations Tables
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS site_settings (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  email           TEXT NOT NULL,
  support_email   TEXT NOT NULL,
  phone           TEXT NOT NULL,
  support_phone   TEXT NOT NULL,
  whatsapp        TEXT NOT NULL,
  video_call_link TEXT NOT NULL,
  address         TEXT NOT NULL,
  support_hours   TEXT NOT NULL,
  founded         TEXT NOT NULL,
  leadership      TEXT NOT NULL,
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS seo_settings (
  id               INTEGER PRIMARY KEY CHECK (id = 1),
  site_title       TEXT NOT NULL,
  site_description TEXT NOT NULL,
  keywords         TEXT NOT NULL,
  target_countries TEXT NOT NULL DEFAULT '[]',
  twitter_handle   TEXT NOT NULL DEFAULT '@globalinfosoft',
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS page_visibility (
  id               TEXT PRIMARY KEY,
  title            TEXT NOT NULL,
  primary_function TEXT NOT NULL,
  published        INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1)),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS portfolio_items (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL CHECK (category IN ('web', 'custom', 'apps')),
  kicker      TEXT NOT NULL,
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  tag         TEXT NOT NULL,
  image       TEXT NOT NULL,
  image_alt   TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_portfolio_items_category
  ON portfolio_items (category);

CREATE TABLE IF NOT EXISTS blog_articles (
  id             TEXT PRIMARY KEY,
  topic          TEXT NOT NULL CHECK (topic IN ('hrm', 'software', 'digital', 'support')),
  date_label     TEXT NOT NULL,
  category_label TEXT NOT NULL,
  title          TEXT NOT NULL,
  excerpt        TEXT NOT NULL,
  image          TEXT NOT NULL,
  image_alt      TEXT NOT NULL,
  cta_label      TEXT NOT NULL,
  target_route   TEXT NOT NULL,
  target_anchor  TEXT,
  featured       INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_blog_articles_topic
  ON blog_articles (topic);
CREATE INDEX IF NOT EXISTS idx_blog_articles_featured
  ON blog_articles (featured)
  WHERE featured = 1;

CREATE TABLE IF NOT EXISTS enquiries (
  id         TEXT PRIMARY KEY,
  contact    TEXT NOT NULL,
  company    TEXT,
  email      TEXT,
  phone      TEXT,
  interest   TEXT NOT NULL,
  channel    TEXT NOT NULL CHECK (channel IN ('Email', 'WhatsApp', 'Video Call')),
  status     TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Scheduled', 'Call Booked', 'Replied')),
  details    TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status
  ON enquiries (status);
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at
  ON enquiries (created_at DESC);

CREATE TABLE IF NOT EXISTS support_tickets (
  id          TEXT PRIMARY KEY,
  system      TEXT NOT NULL,
  channel     TEXT NOT NULL CHECK (channel IN ('Email', 'WhatsApp', 'Video Call')),
  status      TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Resolved')),
  requester   TEXT,
  company     TEXT,
  email       TEXT,
  urgency     TEXT,
  description TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_status
  ON support_tickets (status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at
  ON support_tickets (created_at DESC);

CREATE TABLE IF NOT EXISTS payment_records (
  id            TEXT PRIMARY KEY,
  purpose       TEXT NOT NULL CHECK (purpose IN ('product', 'support', 'invoice')),
  item          TEXT NOT NULL,
  tier          TEXT NOT NULL,
  method        TEXT NOT NULL CHECK (method IN ('card', 'upi', 'netbanking', 'transfer')),
  billing_name  TEXT NOT NULL,
  billing_email TEXT NOT NULL,
  amount        TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_payment_records_purpose
  ON payment_records (purpose);
CREATE INDEX IF NOT EXISTS idx_payment_records_created_at
  ON payment_records (created_at DESC);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email      TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
