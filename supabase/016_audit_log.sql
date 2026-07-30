-- ============================================================
-- Stitchera — activity/audit trail
-- Run this AFTER 015_support_tickets.sql.
-- ============================================================

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_entity_idx on audit_log(entity_type, entity_id);
create index if not exists audit_log_actor_idx on audit_log(actor_user_id, created_at desc);

-- Same pattern as create_notification: the only insert path, never
-- granted to anon/authenticated directly.
create or replace function public.write_audit_log(
  p_actor uuid, p_action text, p_entity_type text, p_entity_id uuid, p_detail jsonb default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor_user_id, action, entity_type, entity_id, detail)
  values (p_actor, p_action, p_entity_type, p_entity_id, p_detail);
end; $$;

revoke execute on function public.write_audit_log from anon, authenticated;

-- ---------- secure admin-only functions: approve/reject/suspend ----------
-- These are the "existing admin operations" that must ship together
-- with the RLS lockdown (017) — once 017's permissive policies are
-- dropped, Admin.tsx's current client-side approveTailor()/
-- suspendTailor() writes will fail, and these functions become the
-- only way those actions can happen.
create or replace function public.admin_set_tailor_status(p_tailor_id uuid, p_status text, p_reason text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Only an administrator may change a tailor''s status';
  end if;
  if p_status = 'suspended' and p_reason is null then
    raise exception 'A reason is required to reject or suspend a tailor';
  end if;

  update tailors set status = p_status, status_reason = p_reason,
    admin_approved = (p_status = 'active') or admin_approved
  where id = p_tailor_id;

  perform write_audit_log(auth.uid(), 'set_status', 'tailor', p_tailor_id, jsonb_build_object('status', p_status, 'reason', p_reason));
end; $$;

create or replace function public.admin_set_delivery_partner_status(p_partner_id uuid, p_status text, p_reason text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Only an administrator may change a partner''s status';
  end if;
  if p_status = 'suspended' and p_reason is null then
    raise exception 'A reason is required to reject or suspend a partner';
  end if;

  update delivery_partners set status = p_status, status_reason = p_reason,
    admin_approved = (p_status = 'active') or admin_approved
  where id = p_partner_id;

  perform write_audit_log(auth.uid(), 'set_status', 'delivery_partner', p_partner_id, jsonb_build_object('status', p_status, 'reason', p_reason));
end; $$;

-- ---------- secure order-stage advance (replaces client-trusted advanceOrderStage) ----------
create or replace function public.admin_advance_order_stage(p_order_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  current_stage text;
  next_stage text;
  stage_order text[] := array['booked','pickup_assigned','picked_up','tailor_assigned','cutting','stitching','finishing','quality_check','out_for_delivery','delivered'];
  idx int;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Only an administrator may advance an order stage';
  end if;

  select stage into current_stage from orders where id = p_order_id;
  idx := array_position(stage_order, current_stage);
  if idx is null or idx >= array_length(stage_order, 1) then
    return; -- already at the terminal stage, or unknown — no-op, matches existing client behavior
  end if;
  next_stage := stage_order[idx + 1];

  update orders set stage = next_stage,
    status = case when next_stage = 'delivered' then 'completed'
                  when next_stage in ('booked', 'pickup_assigned') then 'pending'
                  else 'in_progress' end
  where id = p_order_id;

  perform write_audit_log(auth.uid(), 'advance_stage', 'order', p_order_id, jsonb_build_object('from', current_stage, 'to', next_stage));
end; $$;

grant execute on function public.admin_set_tailor_status to authenticated;
grant execute on function public.admin_set_delivery_partner_status to authenticated;
grant execute on function public.admin_advance_order_stage to authenticated;

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop function if exists public.admin_advance_order_stage(uuid);
-- drop function if exists public.admin_set_delivery_partner_status(uuid, text, text);
-- drop function if exists public.admin_set_tailor_status(uuid, text, text);
-- drop function if exists public.write_audit_log;
-- drop table if exists audit_log cascade;
