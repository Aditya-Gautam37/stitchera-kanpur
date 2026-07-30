-- ============================================================
-- Stitchera — RLS lockdown, replacing 002_write_policies.sql's
-- permissive "mocked auth" policies with real owner-/role-scoped ones.
--
-- MUST BE RUN TOGETHER WITH 016_audit_log.sql already applied — that
-- file's admin_set_tailor_status()/admin_set_delivery_partner_status()/
-- admin_advance_order_stage() are what Admin.tsx must switch to calling
-- (via supabase.rpc(...)) BEFORE this file runs, or its current direct
-- table-update buttons will start failing the moment this lands.
--
-- Every DROP POLICY below dynamically discovers whatever policies
-- currently exist on each table (rather than guessing exact names from
-- 002_write_policies.sql, which may not match if anything's been
-- changed manually since) — this is what makes this file safe to run
-- regardless of the exact current policy state.
-- ============================================================

do $$
declare
  pol record;
  affected_tables text[] := array['profiles', 'orders', 'tailors', 'delivery_partners'];
  t text;
begin
  foreach t in array affected_tables loop
    for pol in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy if exists %I on %I', pol.policyname, t);
    end loop;
  end loop;
end $$;

-- ---------- profiles ----------
create policy "users read own profile" on profiles for select using (auth.uid() = id);

create policy "users update own profile, non-privileged fields only" on profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from profiles p where p.id = auth.uid())
    and member_id is not distinct from (select p.member_id from profiles p where p.id = auth.uid())
  );
-- No client-facing insert policy — profiles rows are created only by
-- the on_auth_user_created trigger (009_auth_identity_link.sql).

create policy "admins read all profiles" on profiles for select
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "city managers read same-city profiles" on profiles for select
  using (exists (
    select 1 from profiles p
    where p.id = auth.uid() and p.role = 'city_manager' and p.city = profiles.city
  ));

create policy "public read active tailor/partner profiles" on profiles for select using (false);
-- (intentionally false — public tailor/partner directory reads go
-- through the `tailors`/`delivery_partners` tables' own public-read
-- policies below, not through `profiles` directly, which may hold
-- contact info that shouldn't be broadly readable.)

-- ---------- tailors ----------
create policy "public read tailors" on tailors for select using (true);
-- Registration insert stays open (any authenticated user may apply to
-- become a tailor) but status/status_reason/admin_approved can no
-- longer be changed by a direct client update — only through
-- admin_set_tailor_status() (016_audit_log.sql).
create policy "authenticated users register as tailor" on tailors
  for insert with check (auth.uid() = profile_id);
create policy "tailors update own non-status fields" on tailors
  for update using (auth.uid() = profile_id)
  with check (
    auth.uid() = profile_id
    and status is not distinct from (select t.status from tailors t where t.id = tailors.id)
    and status_reason is not distinct from (select t.status_reason from tailors t where t.id = tailors.id)
    and admin_approved is not distinct from (select t.admin_approved from tailors t where t.id = tailors.id)
  );

-- ---------- delivery_partners ----------
create policy "public read delivery partners" on delivery_partners for select using (true);
create policy "authenticated users register as delivery partner" on delivery_partners
  for insert with check (auth.uid() = profile_id);
create policy "partners update own non-status fields" on delivery_partners
  for update using (auth.uid() = profile_id)
  with check (
    auth.uid() = profile_id
    and status is not distinct from (select d.status from delivery_partners d where d.id = delivery_partners.id)
    and status_reason is not distinct from (select d.status_reason from delivery_partners d where d.id = delivery_partners.id)
    and admin_approved is not distinct from (select d.admin_approved from delivery_partners d where d.id = delivery_partners.id)
  );

-- ---------- orders ----------
create policy "customers read own orders" on orders for select using (auth.uid() = customer_id);
create policy "assigned tailors read their orders" on orders for select
  using (exists (
    select 1 from assignments a join tailors t on t.id = orders.tailor_id
    where a.order_id = orders.id and t.profile_id = auth.uid() and a.status = 'accepted'
  ));
create policy "assigned partners read their orders" on orders for select
  using (exists (
    select 1 from assignments a
    where a.order_id = orders.id and a.assignee_profile_id = auth.uid() and a.status = 'accepted'
  ));
create policy "admins read all orders" on orders for select
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "city managers read same-city orders" on orders for select
  using (exists (
    select 1 from profiles cm, profiles cust
    where cm.id = auth.uid() and cm.role = 'city_manager'
      and cust.id = orders.customer_id and cust.city = cm.city
  ));
create policy "customers create own orders" on orders for insert
  with check (auth.uid() = customer_id);
-- Stage/status/tailor_id changes: admin_advance_order_stage() only
-- (016_audit_log.sql) — no client-facing update policy at all.

-- ---------- assignments ----------
alter table assignments enable row level security;
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'assignments' loop
    execute format('drop policy if exists %I on assignments', pol.policyname);
  end loop;
end $$;

create policy "assignees read own assignments" on assignments for select using (auth.uid() = assignee_profile_id);
create policy "customers read assignments on their orders" on assignments for select
  using (exists (select 1 from orders o where o.id = assignments.order_id and o.customer_id = auth.uid()));
create policy "admins read all assignments" on assignments for select
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
-- No client-facing insert/update policy — only propose_*_assignment(),
-- respond_to_assignment(), admin_override_assignment() (013_assignments.sql).

-- ---------- notifications ----------
alter table notifications enable row level security;
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'notifications' loop
    execute format('drop policy if exists %I on notifications', pol.policyname);
  end loop;
end $$;

create policy "users read own notifications" on notifications for select using (auth.uid() = recipient_user_id);
create policy "users mark own notifications read" on notifications for update
  using (auth.uid() = recipient_user_id)
  with check (auth.uid() = recipient_user_id);
-- No insert policy at all — only create_notification() (014_notifications.sql),
-- which is never granted to anon/authenticated directly.

-- ---------- support_tickets ----------
alter table support_tickets enable row level security;
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'support_tickets' loop
    execute format('drop policy if exists %I on support_tickets', pol.policyname);
  end loop;
end $$;

create policy "customers read own tickets" on support_tickets for select using (auth.uid() = customer_id);
create policy "customers create own tickets" on support_tickets for insert with check (auth.uid() = customer_id);
create policy "admins read all tickets" on support_tickets for select
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "assigned staff read their tickets" on support_tickets for select using (auth.uid() = assigned_to);
-- Status/resolution updates: an admin-only function following the same
-- pattern as 016_audit_log.sql's other admin_* functions — add
-- admin_update_support_ticket() in a follow-up migration when the
-- support-ticket admin UI is implemented; no client update policy here.

-- ---------- audit_log ----------
alter table audit_log enable row level security;
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'audit_log' loop
    execute format('drop policy if exists %I on audit_log', pol.policyname);
  end loop;
end $$;

create policy "admins read audit log" on audit_log for select
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
-- No insert/update policy — only write_audit_log() (016_audit_log.sql).

-- ============================================================
-- ROLLBACK — re-applies 002_write_policies.sql's original permissive
-- policies verbatim, and drops everything added above by name.
-- ============================================================
-- drop policy if exists "users read own profile" on profiles;
-- drop policy if exists "users update own profile, non-privileged fields only" on profiles;
-- drop policy if exists "admins read all profiles" on profiles;
-- drop policy if exists "city managers read same-city profiles" on profiles;
-- drop policy if exists "public read active tailor/partner profiles" on profiles;
-- drop policy if exists "public read tailors" on tailors;
-- drop policy if exists "authenticated users register as tailor" on tailors;
-- drop policy if exists "tailors update own non-status fields" on tailors;
-- drop policy if exists "public read delivery partners" on delivery_partners;
-- drop policy if exists "authenticated users register as delivery partner" on delivery_partners;
-- drop policy if exists "partners update own non-status fields" on delivery_partners;
-- drop policy if exists "customers read own orders" on orders;
-- drop policy if exists "assigned tailors read their orders" on orders;
-- drop policy if exists "assigned partners read their orders" on orders;
-- drop policy if exists "admins read all orders" on orders;
-- drop policy if exists "city managers read same-city orders" on orders;
-- drop policy if exists "customers create own orders" on orders;
-- drop policy if exists "assignees read own assignments" on assignments;
-- drop policy if exists "customers read assignments on their orders" on assignments;
-- drop policy if exists "admins read all assignments" on assignments;
-- drop policy if exists "users read own notifications" on notifications;
-- drop policy if exists "users mark own notifications read" on notifications;
-- drop policy if exists "customers read own tickets" on support_tickets;
-- drop policy if exists "customers create own tickets" on support_tickets;
-- drop policy if exists "admins read all tickets" on support_tickets;
-- drop policy if exists "assigned staff read their tickets" on support_tickets;
-- drop policy if exists "admins read audit log" on audit_log;
-- -- then re-run 002_write_policies.sql verbatim to restore the old permissive policies.
