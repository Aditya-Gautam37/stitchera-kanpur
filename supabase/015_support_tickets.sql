-- ============================================================
-- Stitchera — real support tickets (were browser-session-local only;
-- never synced to Supabase before this).
-- Run this AFTER 014_notifications.sql.
-- ============================================================

create table if not exists support_tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  customer_id uuid not null references profiles(id),
  issue_type text not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  assigned_to uuid references profiles(id),
  notes text,
  resolution text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists support_tickets_customer_idx on support_tickets(customer_id);
create index if not exists support_tickets_order_idx on support_tickets(order_id);

-- ---------- ticket created -> every admin ----------
create or replace function public.notify_ticket_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare admin_row record;
begin
  for admin_row in select id from profiles where role = 'admin' loop
    perform create_notification(
      admin_row.id, 'ticket_created', 'New support ticket',
      'A ' || new.priority || '-priority ticket was opened: ' || new.issue_type,
      new.order_id, 'support_ticket', new.id
    );
  end loop;
  return new;
end; $$;

drop trigger if exists on_ticket_created on support_tickets;
create trigger on_ticket_created after insert on support_tickets
  for each row execute function public.notify_ticket_created();

-- ---------- ticket updated/resolved -> the customer ----------
create or replace function public.notify_ticket_updated()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    perform create_notification(
      new.customer_id, 'ticket_updated',
      case when new.status in ('resolved', 'closed') then 'Support ticket resolved' else 'Support ticket updated' end,
      coalesce(new.resolution, 'Your support ticket status changed to: ' || new.status),
      new.order_id, 'support_ticket', new.id
    );
  end if;
  return new;
end; $$;

drop trigger if exists on_ticket_updated on support_tickets;
create trigger on_ticket_updated after update on support_tickets
  for each row execute function public.notify_ticket_updated();

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop trigger if exists on_ticket_updated on support_tickets;
-- drop trigger if exists on_ticket_created on support_tickets;
-- drop function if exists public.notify_ticket_updated();
-- drop function if exists public.notify_ticket_created();
-- drop table if exists support_tickets cascade;
