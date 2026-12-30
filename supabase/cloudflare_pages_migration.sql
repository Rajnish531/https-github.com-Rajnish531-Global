-- =============================================================================
-- Global Infosoft — Incremental Cloudflare Pages + Supabase Migration
-- =============================================================================
-- Safe to run multiple times (idempotent). Does NOT drop, reset, or alter
-- existing records. Run once in Supabase Dashboard -> SQL Editor -> Run.
-- =============================================================================

-- 1. Add optional unique username (User ID) column to existing admin_users table
ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS username text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_username_lower
  ON public.admin_users (lower(username))
  WHERE username IS NOT NULL;

-- 2. Simplify default MFA requirement flag for new accounts
ALTER TABLE public.admin_users
  ALTER COLUMN mfa_force_enrollment SET DEFAULT false;

-- 3. Authoritative CMS JSONB state table (singleton id = 1)
-- Holds all 17 CMS collections, optimistic concurrency versions, and revision history.
-- Protected strictly by RLS (server-side service_role key only; zero anon access).
CREATE TABLE IF NOT EXISTS public.app_cms_state (
  id         integer PRIMARY KEY CHECK (id = 1),
  data       jsonb NOT NULL DEFAULT '{}'::jsonb,
  meta       jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_cms_state ENABLE ROW LEVEL SECURITY;

-- 4. One-time password reset tokens (server-side only; zero anon access)
CREATE TABLE IF NOT EXISTS public.admin_password_resets (
  id         text PRIMARY KEY,
  user_id    text NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;

-- 5. Confirm existing security tables remain locked down to service role only
ALTER TABLE public.admin_users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_invitations    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_login_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs     ENABLE ROW LEVEL SECURITY;
