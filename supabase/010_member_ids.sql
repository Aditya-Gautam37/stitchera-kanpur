-- ============================================================
-- Stitchera — permanent, collision-safe Stitchera member IDs
-- Run this AFTER 009_auth_identity_link.sql.
--
-- One Postgres sequence per role, formatted via a trigger at insert
-- time. Sequences are atomic under concurrent access by design — two
-- simultaneous registrations can never receive the same member_id.
-- ============================================================

create sequence if not exists customer_id_seq;
create sequence if not exists tailor_id_seq;
create sequence if not exists pickup_id_seq;
create sequence if not exists delivery_id_seq;
create sequence if not exists city_manager_id_seq;
create sequence if not exists admin_id_seq;

alter table profiles add column if not exists member_id text unique;

-- Widen the role check to include 'admin' (city_manager already added by
-- migration 005) — this is the only role value missing from today's
-- constraint. Safe/additive: existing rows are unaffected.
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check
  check (role in ('customer', 'tailor', 'pickup', 'delivery', 'city_manager', 'admin'));

create or replace function public.assign_member_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  prefix text;
  seq_name text;
  next_val bigint;
begin
  if new.member_id is not null then
    return new;
  end if;

  case new.role
    when 'customer' then prefix := 'CUS'; seq_name := 'customer_id_seq';
    when 'tailor' then prefix := 'TLR'; seq_name := 'tailor_id_seq';
    when 'pickup' then prefix := 'PUP'; seq_name := 'pickup_id_seq';
    when 'delivery' then prefix := 'DLY'; seq_name := 'delivery_id_seq';
    when 'city_manager' then prefix := 'CTM'; seq_name := 'city_manager_id_seq';
    when 'admin' then prefix := 'ADM'; seq_name := 'admin_id_seq';
    else raise exception 'Unknown role % — cannot assign member_id', new.role;
  end case;

  execute format('select nextval(%L)', seq_name) into next_val;
  new.member_id := prefix || '-' || lpad(next_val::text, 6, '0');
  return new;
end;
$$;

drop trigger if exists on_profile_assign_member_id on profiles;
create trigger on_profile_assign_member_id
  before insert on profiles
  for each row execute function public.assign_member_id();

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop trigger if exists on_profile_assign_member_id on profiles;
-- drop function if exists public.assign_member_id();
-- alter table profiles drop column if exists member_id;
-- drop sequence if exists customer_id_seq, tailor_id_seq, pickup_id_seq, delivery_id_seq, city_manager_id_seq, admin_id_seq;
-- alter table profiles drop constraint if exists profiles_role_check;
-- alter table profiles add constraint profiles_role_check
--   check (role in ('customer', 'tailor', 'pickup', 'delivery', 'city_manager'));
