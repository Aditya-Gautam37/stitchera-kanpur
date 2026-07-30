-- ============================================================
-- Stitchera — "take measurements at pickup" booking option
-- Run this AFTER 017_rls_lockdown.sql.
--
-- Adds a third choice alongside "use saved" / "enter new" measurements
-- on the Garment Details step: the customer can defer measurement
-- capture entirely to the pickup executive. `measurements` stays null
-- for these orders (never falls back to a stale saved value) and
-- `measurements_at_pickup` records why, so Order Detail / Admin can
-- show "measurements will be taken in person" instead of misreading
-- a null as missing data.
-- ============================================================

alter table orders add column if not exists measurements_at_pickup boolean not null default false;

-- Rollback:
-- alter table orders drop column if exists measurements_at_pickup;
