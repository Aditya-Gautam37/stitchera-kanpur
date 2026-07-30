-- ============================================================
-- Stitchera — database-backed, Realtime-ready in-app notifications
-- Run this AFTER 013_assignments.sql.
--
-- After running this file, also enable Realtime replication on the
-- `notifications` table: Supabase Dashboard -> Database -> Replication
-- -> toggle on for `notifications`. That's a dashboard setting, not SQL.
-- ============================================================

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  related_order_id uuid references orders(id) on delete set null,
  related_entity_type text,
  related_entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_idx on notifications(recipient_user_id, read_at, created_at desc);

-- The one and only path that may ever insert a notification — never
-- granted to anon/authenticated directly, so a browser client cannot
-- forge one. Called only from the SECURITY DEFINER trigger functions
-- below.
create or replace function public.create_notification(
  p_recipient uuid, p_type text, p_title text, p_message text,
  p_order_id uuid default null, p_entity_type text default null, p_entity_id uuid default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into notifications (recipient_user_id, type, title, message, related_order_id, related_entity_type, related_entity_id)
  values (p_recipient, p_type, p_title, p_message, p_order_id, p_entity_type, p_entity_id);
end;
$$;

revoke execute on function public.create_notification from anon, authenticated;

-- ---------- new partner registration -> every admin ----------
create or replace function public.notify_new_tailor_registration()
returns trigger language plpgsql security definer set search_path = public as $$
declare admin_row record;
begin
  for admin_row in select id from profiles where role = 'admin' loop
    perform create_notification(
      admin_row.id, 'partner_registered', 'New tailor application',
      new.shop || ' has applied to join as a tailor.', null, 'tailor', new.id
    );
  end loop;
  return new;
end; $$;

drop trigger if exists on_tailor_registered on tailors;
create trigger on_tailor_registered after insert on tailors
  for each row execute function public.notify_new_tailor_registration();

create or replace function public.notify_new_delivery_registration()
returns trigger language plpgsql security definer set search_path = public as $$
declare admin_row record;
begin
  for admin_row in select id from profiles where role = 'admin' loop
    perform create_notification(
      admin_row.id, 'partner_registered',
      'New ' || new.role || ' partner application',
      new.name || ' has applied to join as a ' || new.role || ' partner.', null, 'delivery_partner', new.id
    );
  end loop;
  return new;
end; $$;

drop trigger if exists on_delivery_partner_registered on delivery_partners;
create trigger on_delivery_partner_registered after insert on delivery_partners
  for each row execute function public.notify_new_delivery_registration();

-- ---------- approved/rejected/suspended -> the applicant ----------
create or replace function public.notify_tailor_status_changed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.profile_id is not null then
    perform create_notification(
      new.profile_id, 'application_status_changed',
      case when new.status = 'active' then 'Application approved'
           when new.admin_approved then 'Account suspended'
           else 'Application rejected' end,
      coalesce(new.status_reason, case when new.status = 'active' then 'Your tailor application has been approved.' else 'See your dashboard for details.' end),
      null, 'tailor', new.id
    );
  end if;
  return new;
end; $$;

drop trigger if exists on_tailor_status_changed on tailors;
create trigger on_tailor_status_changed after update on tailors
  for each row execute function public.notify_tailor_status_changed();

create or replace function public.notify_delivery_partner_status_changed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.profile_id is not null then
    perform create_notification(
      new.profile_id, 'application_status_changed',
      case when new.status = 'active' then 'Application approved'
           when new.admin_approved then 'Account suspended'
           else 'Application rejected' end,
      coalesce(new.status_reason, case when new.status = 'active' then 'Your partner application has been approved.' else 'See your dashboard for details.' end),
      null, 'delivery_partner', new.id
    );
  end if;
  return new;
end; $$;

drop trigger if exists on_delivery_partner_status_changed on delivery_partners;
create trigger on_delivery_partner_status_changed after update on delivery_partners
  for each row execute function public.notify_delivery_partner_status_changed();

-- ---------- new booking -> customer + every admin ----------
create or replace function public.notify_new_booking()
returns trigger language plpgsql security definer set search_path = public as $$
declare admin_row record;
begin
  perform create_notification(
    new.customer_id, 'order_created', 'Booking confirmed',
    'Your order for ' || new.service_name || ' has been placed.', new.id, 'order', new.id
  );
  for admin_row in select id from profiles where role = 'admin' loop
    perform create_notification(
      admin_row.id, 'order_created', 'New booking',
      'A new order for ' || new.service_name || ' was just placed.', new.id, 'order', new.id
    );
  end loop;
  return new;
end; $$;

drop trigger if exists on_order_created_notify on orders;
create trigger on_order_created_notify after insert on orders
  for each row execute function public.notify_new_booking();

-- ---------- assignment proposed -> the assignee + the order's customer ----------
create or replace function public.notify_assignment_proposed()
returns trigger language plpgsql security definer set search_path = public as $$
declare cust_id uuid;
begin
  if new.status = 'proposed' then
    select customer_id into cust_id from orders where id = new.order_id;
    perform create_notification(
      new.assignee_profile_id, 'assignment_proposed',
      'New ' || new.assignee_type || ' assignment',
      'You have a new order to review.', new.order_id, 'assignment', new.id
    );
    perform create_notification(
      cust_id, 'assignment_proposed',
      initcap(new.assignee_type) || ' assigned',
      'A ' || new.assignee_type || ' has been matched to your order.', new.order_id, 'assignment', new.id
    );
  end if;
  return new;
end; $$;

drop trigger if exists on_assignment_proposed on assignments;
create trigger on_assignment_proposed after insert on assignments
  for each row execute function public.notify_assignment_proposed();

-- ---------- assignment accepted/declined -> every admin + the customer ----------
create or replace function public.notify_assignment_responded()
returns trigger language plpgsql security definer set search_path = public as $$
declare admin_row record; cust_id uuid;
begin
  if new.status in ('accepted', 'declined') and new.status is distinct from old.status then
    select customer_id into cust_id from orders where id = new.order_id;
    for admin_row in select id from profiles where role = 'admin' loop
      perform create_notification(
        admin_row.id, 'assignment_responded',
        initcap(new.assignee_type) || ' ' || new.status,
        'An assignment was ' || new.status || '.', new.order_id, 'assignment', new.id
      );
    end loop;
    if new.status = 'accepted' then
      perform create_notification(
        cust_id, 'assignment_responded', 'Order update',
        'Your ' || new.assignee_type || ' confirmed your order.', new.order_id, 'assignment', new.id
      );
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists on_assignment_responded on assignments;
create trigger on_assignment_responded after update on assignments
  for each row execute function public.notify_assignment_responded();

-- ---------- order-stage changed -> the customer ----------
create or replace function public.notify_order_stage_changed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stage is distinct from old.stage then
    perform create_notification(
      new.customer_id, 'order_stage_changed', 'Order update',
      'Your order is now: ' || new.stage, new.id, 'order', new.id
    );
  end if;
  return new;
end; $$;

drop trigger if exists on_order_stage_changed on orders;
create trigger on_order_stage_changed after update on orders
  for each row execute function public.notify_order_stage_changed();

-- ---------- ready for delivery -> propose a delivery-partner assignment, notify partner + customer ----------
create or replace function public.propose_delivery_assignment(p_order_id uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare best_partner record; new_id uuid;
begin
  select d.id, d.profile_id into best_partner
  from delivery_partners d
  left join assignments a on a.assignee_profile_id = d.profile_id and a.assignee_type = 'delivery' and a.status in ('proposed', 'accepted')
  where d.status = 'active' and d.role = 'delivery' and d.profile_id is not null
  group by d.id, d.profile_id
  order by count(a.id) asc
  limit 1;

  if best_partner.profile_id is null then
    return null;
  end if;

  insert into assignments (order_id, assignee_type, assignee_profile_id)
  values (p_order_id, 'delivery', best_partner.profile_id)
  returning id into new_id;

  return new_id;
end; $$;

create or replace function public.notify_ready_for_delivery()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stage = 'out_for_delivery' and old.stage is distinct from new.stage then
    perform public.propose_delivery_assignment(new.id);
  end if;
  if new.stage = 'delivered' and old.stage is distinct from new.stage then
    perform create_notification(
      new.customer_id, 'delivery_completed', 'Delivered',
      'Your order has been delivered.', new.id, 'order', new.id
    );
    perform create_notification(
      new.tailor_id, 'delivery_completed', 'Order delivered',
      'An order you stitched has been delivered.', new.id, 'order', new.id
    );
  end if;
  return new;
end; $$;

drop trigger if exists on_order_ready_for_delivery on orders;
create trigger on_order_ready_for_delivery after update on orders
  for each row execute function public.notify_ready_for_delivery();

revoke execute on function public.propose_delivery_assignment from anon, authenticated;

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop trigger if exists on_order_ready_for_delivery on orders;
-- drop trigger if exists on_order_stage_changed on orders;
-- drop trigger if exists on_assignment_responded on assignments;
-- drop trigger if exists on_assignment_proposed on assignments;
-- drop trigger if exists on_order_created_notify on orders;
-- drop trigger if exists on_delivery_partner_status_changed on delivery_partners;
-- drop trigger if exists on_tailor_status_changed on tailors;
-- drop trigger if exists on_delivery_partner_registered on delivery_partners;
-- drop trigger if exists on_tailor_registered on tailors;
-- drop function if exists public.notify_ready_for_delivery();
-- drop function if exists public.propose_delivery_assignment(uuid);
-- drop function if exists public.notify_order_stage_changed();
-- drop function if exists public.notify_assignment_responded();
-- drop function if exists public.notify_assignment_proposed();
-- drop function if exists public.notify_new_booking();
-- drop function if exists public.notify_delivery_partner_status_changed();
-- drop function if exists public.notify_tailor_status_changed();
-- drop function if exists public.notify_new_delivery_registration();
-- drop function if exists public.notify_new_tailor_registration();
-- drop function if exists public.create_notification;
-- drop table if exists notifications cascade;
