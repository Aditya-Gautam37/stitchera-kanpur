-- ============================================================
-- Stitchera — reset demo/pilot data
-- Run this in the Supabase SQL editor whenever you want the
-- Admin dashboard to show a true empty state instead of the
-- placeholder tailors/partners that were seeded during build/testing
-- (Anita Boutique, Rajesh Textiles, etc. — see schema.sql) plus
-- anything registered while testing the Join Tailor / Join Delivery
-- / Sign In flows.
--
-- This clears people & activity data only:
--   tailors, delivery_partners, profiles, orders, reviews, referrals
-- It does NOT touch the product catalog (service_categories, services)
-- — those are real config the site needs to keep working, not counts
-- that show up on the dashboard as "fake" numbers.
--
-- This is irreversible. Back up first if you want to keep any of
-- this data (Supabase dashboard -> Database -> Backups, or export
-- each table as CSV from the Table Editor).
-- ============================================================

truncate table
  reviews,
  referrals,
  orders,
  delivery_partners,
  tailors,
  profiles
cascade;
