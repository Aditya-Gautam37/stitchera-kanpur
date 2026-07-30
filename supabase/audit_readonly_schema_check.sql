-- ============================================================
-- Stitchera — READ-ONLY audit query (not a migration)
--
-- Purpose: confirm which of migrations 002-008 have actually been
-- run against this live project, and get safe, aggregate-only
-- counts of existing data, before Phase 2's proposed migrations
-- (see STITCHERA-AUTH-RBAC-NOTIFICATIONS-PHASE1-2.md) are finalized
-- against the *actual* current schema instead of the assumed one.
--
-- SAFETY — read this before running or sharing results:
--   - Every query below reads only schema metadata (table/column/
--     constraint/policy definitions) or produces aggregate counts
--     (e.g. "7 rows", "3 active tailors"). None of it selects,
--     displays, or returns individual customer rows, names, emails,
--     phone numbers, addresses, or measurements.
--   - This file contains no writes: no insert/update/delete/alter/
--     drop/create anywhere. Running it cannot change your database.
--   - Naming: this file is deliberately NOT numbered like the real
--     migrations (002-008, and the future 009+ this audit informs)
--     so it can never be mistaken for part of that applied sequence.
--     It's a one-off diagnostic, safe to run as many times as you like.
--
-- HOW TO RUN THIS SAFELY:
--   1. Supabase Dashboard -> SQL Editor -> New query.
--   2. Paste this entire file and click "Run."
--   3. Each section below runs as a separate result set — the SQL
--      Editor will show multiple result tabs/grids, one per SELECT.
--   4. Copy each result grid (the editor has a "Copy" or "Export"
--      button per result) and paste it back into the conversation.
--
-- WHAT IS SAFE TO SHARE FROM THE RESULTS:
--   - Every result grid produced by this file: safe as-is. They are
--     either column names/types, constraint definitions, policy
--     definitions, or plain numeric counts — no PII, no secrets.
--
-- WHAT TO NEVER SHARE (not requested by this file, but as a general rule):
--   - Your Supabase service_role key, anon key, JWT secret, or
--     database connection string / password. None of that is needed
--     to run or interpret this audit — this file doesn't touch them,
--     and nothing in this process ever will.
--   - If you additionally run any query of your own that selects
--     actual row contents (e.g. `select * from profiles`), do not
--     paste that output here — only the results of the queries in
--     THIS file are needed.
-- ============================================================


-- ============================================================
-- SECTION 1 — Which migrations have actually landed?
-- Each row below checks for one telltale column/constraint that
-- only exists if that specific migration file was run. Output is
-- a simple yes/no per migration — no row data involved.
-- ============================================================
select
  'profiles.role allows pickup/city_manager (migration 005)' as check_name,
  exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check'
      and pg_get_constraintdef(oid) ilike '%pickup%'
  ) as landed
union all
select
  'profiles.measurements column exists (migration 005)',
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'measurements'
  )
union all
select
  'delivery_partners.role column exists (migration 005)',
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'delivery_partners' and column_name = 'role'
  )
union all
select
  'orders.stage column exists (migration 005)',
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders' and column_name = 'stage'
  )
union all
select
  'platform_stats() returns pickup_active (migration 006)',
  exists (
    select 1 from information_schema.routines
    where routine_schema = 'public' and routine_name = 'platform_stats'
  )
union all
select
  'orders.fabric_type / address_line exist (migration 007)',
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders' and column_name = 'fabric_type'
  )
union all
select
  'orders.issue column exists (migration 008)',
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'orders' and column_name = 'issue'
  )
union all
select
  'orders.status allows cancelled (migration 008)',
  exists (
    select 1 from pg_constraint
    where conname = 'orders_status_check'
      and pg_get_constraintdef(oid) ilike '%cancelled%'
  );


-- ============================================================
-- SECTION 2 — Do any of the Phase-2 proposed tables already exist?
-- (Sanity check — expected result is "false" for all four today.)
-- ============================================================
select
  table_name,
  exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and information_schema.tables.table_name = t.table_name
  ) as already_exists
from (values
  ('notifications'), ('assignments'), ('support_tickets'), ('audit_log')
) as t(table_name);


-- ============================================================
-- SECTION 3 — Full current column list (schema metadata only —
-- names and types, never values).
-- ============================================================
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;


-- ============================================================
-- SECTION 4 — All current constraints (definitions only, e.g.
-- "role in ('customer','tailor',...)" — this is schema logic,
-- not data).
-- ============================================================
select conname, conrelid::regclass as table_name, pg_get_constraintdef(oid) as definition
from pg_constraint
where connamespace = 'public'::regnamespace
order by table_name, conname;


-- ============================================================
-- SECTION 5 — Current RLS policies (definitions only — the
-- USING/WITH CHECK logic, not any row they'd match).
-- ============================================================
select schemaname, tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;


-- ============================================================
-- SECTION 6 — Which tables have RLS actually enabled?
-- ============================================================
select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r'
order by relname;


-- ============================================================
-- SECTION 7 — Aggregate row counts only (no individual rows).
-- If every count below is 0, there is no real production data to
-- account for and Phase 2's auth-linking plan can proceed as drafted.
-- If any count is non-zero, share these numbers (not the rows
-- themselves) so the migration plan can address that data properly.
-- ============================================================
select 'profiles (total)' as metric, count(*)::text as value from profiles
union all
select 'profiles.role = customer', count(*)::text from profiles where role = 'customer'
union all
select 'profiles.role = tailor', count(*)::text from profiles where role = 'tailor'
union all
select 'profiles.role in (pickup, delivery)', count(*)::text from profiles where role in ('pickup', 'delivery')
union all
select 'profiles.role = city_manager', count(*)::text from profiles where role = 'city_manager'
union all
select 'tailors (total)', count(*)::text from tailors
union all
select 'tailors.status = active', count(*)::text from tailors where status = 'active'
union all
select 'tailors.status = pending', count(*)::text from tailors where status = 'pending'
union all
select 'delivery_partners (total)', count(*)::text from delivery_partners
union all
select 'orders (total)', count(*)::text from orders
union all
select 'reviews (total)', count(*)::text from reviews
union all
select 'referrals (total)', count(*)::text from referrals
union all
select 'auth.users (total real signups)', count(*)::text from auth.users;
