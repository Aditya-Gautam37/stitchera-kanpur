-- ============================================================
-- Stitchera — pre-migration data cleanup (NOT a migration itself —
-- a data decision, run manually and separately, before 009_auth_identity_link.sql)
--
-- Per the live-schema audit: all 7 existing `profiles` rows are
-- orphaned demo/test data — 0 rows in auth.users, 0 orders, 0 reviews,
-- 0 referrals attached to any of them. 009_auth_identity_link.sql adds
-- a foreign key from profiles.id to auth.users.id, which will FAIL if
-- any profiles row without a matching auth.users entry still exists.
--
-- This file deletes those 7 rows. It does NOT touch tailors,
-- delivery_partners, orders, reviews, or referrals — those are either
-- real catalog seed data (tailors/delivery_partners match schema.sql's
-- seed inserts exactly) or already empty (orders/reviews/referrals
-- were all 0 per the audit).
-- ============================================================

-- Confirm before running: this should show 7 rows, all role='customer',
-- and the auth.users count should be 0.
-- select count(*) from profiles;
-- select count(*) from auth.users;

delete from profiles;

-- Confirm after running: should be 0.
-- select count(*) from profiles;
