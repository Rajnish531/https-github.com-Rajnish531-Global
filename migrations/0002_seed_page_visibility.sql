-- =============================================================================
-- Global Infosoft — Cloudflare D1 (SQLite) Migration 0002: Structural Page Seed
-- =============================================================================
-- Idempotent seed of the 9 core website routes ONLY.
-- Does NOT insert sample leads, tickets, payments, subscribers, or admin users.
-- =============================================================================

INSERT OR IGNORE INTO page_visibility (id, title, primary_function, published) VALUES
  ('home',       'Home',                     'Corporate landing, services, HRM suite & enquiry', 1),
  ('about',      'About Us',                 'Who We Are, Mission, Vision & Approach',           1),
  ('services',   'Our Services',             '15 IT services & 3 engagement pricing tiers',      1),
  ('support',    'Online Technical Support', 'Support capabilities, pricing & ticket intake',    1),
  ('products',   'Our Software Products',    '7 business software products & license tiers',     1),
  ('industries', 'Industries We Serve',      '9 industry sectors with category filtering',       1),
  ('portfolio',  'Portfolio',                '6 category showcase slots & delivery steps',       1),
  ('blog',       'Blog & Insights',          'Featured guide, articles & newsletter',            1),
  ('contact',    'Contact Us',               'Enquiry form, WhatsApp, Video Call, Email & Map',  1);
