-- ============================================================
-- Stitchera — consolidated rollback for migrations 009-017
-- Run in this exact order (reverse of application order) if any of
-- 009-017 need to be fully reverted. Each block is also included as
-- a comment at the bottom of its own source migration file.
--
-- Note: this does NOT restore the 7 deleted demo profile rows
-- (pre_migration_cleanup.sql is irreversible by design — they were
-- confirmed-orphaned demo data with no real auth/orders/reviews/
-- referrals attached).
-- ============================================================

-- ---------- 017_rls_lockdown.sql ----------
drop policy if exists "users read own profile" on profiles;
drop policy if exists "users update own profile, non-privileged fields only" on profiles;
drop policy if exists "admins read all profiles" on profiles;
drop policy if exists "city managers read same-city profiles" on profiles;
drop policy if exists "public read active tailor/partner profiles" on profiles;
drop policy if exists "public read tailors" on tailors;
drop policy if exists "authenticated users register as tailor" on tailors;
drop policy if exists "tailors update own non-status fields" on tailors;
drop policy if exists "public read delivery partners" on delivery_partners;
drop policy if exists "authenticated users register as delivery partner" on delivery_partners;
drop policy if exists "partners update own non-status fields" on delivery_partners;
drop policy if exists "customers read own orders" on orders;
drop policy if exists "assigned tailors read their orders" on orders;
drop policy if exists "assigned partners read their orders" on orders;
drop policy if exists "admins read all orders" on orders;
drop policy if exists "city managers read same-city orders" on orders;
drop policy if exists "customers create own orders" on orders;
drop policy if exists "assignees read own assignments" on assignments;
drop policy if exists "customers read assignments on their orders" on assignments;
drop policy if exists "admins read all assignments" on assignments;
drop policy if exists "users read own notifications" on notifications;
drop policy if exists "users mark own notifications read" on notifications;
drop policy if exists "customers read own tickets" on support_tickets;
drop policy if exists "customers create own tickets" on support_tickets;
drop policy if exists "admins read all tickets" on support_tickets;
drop policy if exists "assigned staff read their tickets" on support_tickets;
drop policy if exists "admins read audit log" on audit_log;
-- then manually re-run supabase/002_write_policies.sql to restore the old permissive policies.

-- ---------- 016_audit_log.sql ----------
drop function if exists public.admin_advance_order_stage(uuid);
drop function if exists public.admin_set_delivery_partner_status(uuid, text, text);
drop function if exists public.admin_set_tailor_status(uuid, text, text);
drop function if exists public.write_audit_log;
drop table if exists audit_log cascade;

-- ---------- 015_support_tickets.sql ----------
drop trigger if exists on_ticket_updated on support_tickets;
drop trigger if exists on_ticket_created on support_tickets;
drop function if exists public.notify_ticket_updated();
drop function if exists public.notify_ticket_created();
drop table if exists support_tickets cascade;

-- ---------- 014_notifications.sql ----------
drop trigger if exists on_order_ready_for_delivery on orders;
drop trigger if exists on_order_stage_changed on orders;
drop trigger if exists on_assignment_responded on assignments;
drop trigger if exists on_assignment_proposed on assignments;
drop trigger if exists on_order_created_notify on orders;
drop trigger if exists on_delivery_partner_status_changed on delivery_partners;
drop trigger if exists on_tailor_status_changed on tailors;
drop trigger if exists on_delivery_partner_registered on delivery_partners;
drop trigger if exists on_tailor_registered on tailors;
drop function if exists public.notify_ready_for_delivery();
drop function if exists public.propose_delivery_assignment(uuid);
drop function if exists public.notify_order_stage_changed();
drop function if exists public.notify_assignment_responded();
drop function if exists public.notify_assignment_proposed();
drop function if exists public.notify_new_booking();
drop function if exists public.notify_delivery_partner_status_changed();
drop function if exists public.notify_tailor_status_changed();
drop function if exists public.notify_new_delivery_registration();
drop function if exists public.notify_new_tailor_registration();
drop function if exists public.create_notification;
drop table if exists notifications cascade;

-- ---------- 013_assignments.sql ----------
drop trigger if exists on_order_created_assign on orders;
drop function if exists public.on_order_created_propose_assignments();
drop function if exists public.admin_override_assignment(uuid, text, uuid);
drop function if exists public.respond_to_assignment(uuid, boolean, text);
drop function if exists public.propose_pickup_assignment(uuid);
drop function if exists public.propose_tailor_assignment(uuid);
drop function if exists public.score_tailor_for_order(uuid, uuid);
drop table if exists assignments cascade;

-- ---------- 012_partner_profile_fields.sql ----------
alter table tailors drop column if exists service_areas;
alter table tailors drop column if exists experience_years;
alter table tailors drop column if exists address;
alter table tailors drop column if exists id_document_status;
alter table delivery_partners drop column if exists address;
alter table delivery_partners drop column if exists id_document_status;

-- ---------- 011_approval_status_and_reasons.sql ----------
alter table tailors drop constraint if exists tailors_status_reason_check;
alter table delivery_partners drop constraint if exists delivery_partners_status_reason_check;
alter table tailors drop column if exists status_reason;
alter table delivery_partners drop column if exists status_reason;

-- ---------- 010_member_ids.sql ----------
drop trigger if exists on_profile_assign_member_id on profiles;
drop function if exists public.assign_member_id();
alter table profiles drop column if exists member_id;
drop sequence if exists customer_id_seq, tailor_id_seq, pickup_id_seq, delivery_id_seq, city_manager_id_seq, admin_id_seq;
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check
  check (role in ('customer', 'tailor', 'pickup', 'delivery', 'city_manager'));

-- ---------- 009_auth_identity_link.sql ----------
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_auth_user();
alter table profiles drop constraint if exists profiles_id_fkey_auth_users;
alter table profiles alter column id set default gen_random_uuid();
alter table profiles drop column if exists auth_synced_at;
