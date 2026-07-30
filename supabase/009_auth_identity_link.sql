-- ============================================================
-- Stitchera — link profiles to auth.users (real email/password auth)
-- Run this AFTER 008_order_issues_and_cancelled.sql, and only after
-- the pre-migration cleanup in this file's header has been performed.
--
-- PRE-MIGRATION CLEANUP (run manually first, reviewed and approved
-- separately — confirmed via the live-schema audit that all 7 existing
-- `profiles` rows are orphaned demo/test data: 0 auth.users, 0 orders,
-- 0 reviews, 0 referrals attached to any of them):
--
--   delete from profiles;
--
-- This is a data decision, not part of the schema migration itself,
-- which is why it isn't wrapped into the ALTER statements below —
-- run it once, by hand, before this file, and confirm the result is
-- 0 rows before proceeding.
--
-- What this migration does: adopts Supabase's standard pattern where
-- profiles.id *is* auth.users.id, populated automatically by a trigger
-- the instant someone signs up — the frontend never manually creates a
-- profile row after registration.
-- ============================================================

alter table profiles add column if not exists auth_synced_at timestamptz;
alter table profiles add column if not exists email text;

-- profiles.id must always be a real auth.users.id from this point on —
-- drop the old default so an accidental direct insert without an explicit
-- id fails loudly instead of silently creating an orphaned, unlinked row,
-- and add the FK so the relationship is enforced, not just coincidental.
alter table profiles alter column id drop default;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_id_fkey_auth_users'
  ) then
    alter table profiles
      add constraint profiles_id_fkey_auth_users
      foreign key (id) references auth.users(id) on delete cascade;
  end if;
end $$;

-- Only these four roles may ever be self-selected at public sign-up.
-- If a signup's metadata claims 'city_manager' or 'admin' (or anything
-- else invalid), it is silently downgraded to 'customer' rather than
-- honored — city-manager/admin accounts are created only through the
-- secure admin-only function in 016_audit_log.sql / a future admin
-- promotion function, never through this trigger.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data->>'role', 'customer');
  safe_role text;
begin
  safe_role := case
    when requested_role in ('customer', 'tailor', 'pickup', 'delivery') then requested_role
    else 'customer'
  end;

  insert into public.profiles (id, name, email, phone, role, city, auth_synced_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    new.email,
    coalesce(new.raw_user_meta_data->>'phone', ''),
    safe_role,
    coalesce(new.raw_user_meta_data->>'city', 'Kanpur'),
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop trigger if exists on_auth_user_created on auth.users;
-- drop function if exists public.handle_new_auth_user();
-- alter table profiles drop constraint if exists profiles_id_fkey_auth_users;
-- alter table profiles alter column id set default gen_random_uuid();
-- alter table profiles drop column if exists auth_synced_at;
-- alter table profiles drop column if exists email;
