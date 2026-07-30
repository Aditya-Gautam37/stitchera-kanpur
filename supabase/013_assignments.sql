-- ============================================================
-- Stitchera — order/partner assignment tracking + automatic
-- scoring-based matching with admin override (approved Option A).
-- Run this AFTER 012_partner_profile_fields.sql.
--
-- Today, tailor assignment happens client-side at checkout
-- (src/lib/matching.ts's weighted scoring: 40% availability, 25%
-- distance, 20% rating, 10% skill match, 5% workload) with no
-- accept/decline step, and there is no database column tracking
-- pickup/delivery partner assignment at all. This migration:
--   1. Adds the missing assignments table (order <-> tailor/pickup
--      partner, with a proposed/accepted/declined/superseded lifecycle).
--   2. Ports the same weighted-scoring logic server-side, so it's
--      authoritative rather than client-trusted.
--   3. Auto-proposes the best-scoring approved tailor + pickup partner
--      the moment an order is created (fast "matched" UX preserved).
--   4. Lets the assignee accept/decline (decline re-scores against the
--      remaining candidates); lets an admin override at any time.
-- ============================================================

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  assignee_type text not null check (assignee_type in ('tailor', 'pickup', 'delivery')),
  assignee_profile_id uuid not null references profiles(id),
  status text not null default 'proposed' check (status in ('proposed', 'accepted', 'declined', 'superseded')),
  proposed_at timestamptz not null default now(),
  responded_at timestamptz,
  decline_reason text,
  created_at timestamptz not null default now()
);

create index if not exists assignments_order_idx on assignments(order_id);
create index if not exists assignments_assignee_idx on assignments(assignee_profile_id, status);

-- Only one *active* (proposed/accepted) assignment per order+role at a
-- time — a declined/superseded row doesn't block a new proposal for
-- the same role.
create unique index if not exists assignments_one_active_per_role
  on assignments(order_id, assignee_type)
  where status in ('proposed', 'accepted');

-- ---------- scoring: best available approved tailor for an order ----------
-- distance is approximated by area/city match against the order's
-- address_line, same honest proxy the client-side version already
-- documents (no real geocoding backend exists yet); availability/
-- workload are derived from this tailor's currently-active assignments.
create or replace function public.score_tailor_for_order(p_tailor_id uuid, p_order_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  t record;
  o record;
  active_load int;
  availability numeric;
  workload numeric;
  distance numeric;
  rating numeric;
  skill_match numeric;
begin
  select * into t from tailors where id = p_tailor_id;
  select * into o from orders where id = p_order_id;

  select count(*) into active_load
  from assignments
  where assignee_profile_id = t.profile_id and assignee_type = 'tailor' and status in ('proposed', 'accepted');

  availability := case active_load when 0 then 100 when 1 then 75 when 2 then 50 else 25 end;
  workload := greatest(0, 100 - active_load * 15);
  distance := case
    when o.address_line is not null and o.address_line ilike '%' || t.area || '%' then 100
    when o.address_line is not null and o.address_line ilike '%' || t.city || '%' then 55
    else 30
  end;
  rating := greatest(0, least(100, (t.rating / 5) * 100));
  skill_match := case when o.service_name is not null and t.specialties is not null then 60 else 35 end;

  return availability * 0.40 + distance * 0.25 + rating * 0.20 + skill_match * 0.10 + workload * 0.05;
end;
$$;

create or replace function public.propose_tailor_assignment(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  best_tailor record;
begin
  select t.id, t.profile_id into best_tailor
  from tailors t
  where t.status = 'active' and t.profile_id is not null
    and not exists (
      select 1 from assignments a
      where a.order_id = p_order_id and a.assignee_type = 'tailor'
        and a.assignee_profile_id = t.profile_id and a.status = 'declined'
    )
  order by public.score_tailor_for_order(t.id, p_order_id) desc
  limit 1;

  if best_tailor.profile_id is null then
    return null; -- no approved candidate left; surfaces via the admin queue (no active row created)
  end if;

  insert into assignments (order_id, assignee_type, assignee_profile_id)
  values (p_order_id, 'tailor', best_tailor.profile_id)
  returning id into best_tailor;

  return best_tailor.id;
end;
$$;

create or replace function public.propose_pickup_assignment(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  best_partner record;
begin
  select d.id, d.profile_id, count(a.id) as active_load into best_partner
  from delivery_partners d
  left join assignments a
    on a.assignee_profile_id = d.profile_id and a.assignee_type = 'pickup' and a.status in ('proposed', 'accepted')
  where d.status = 'active' and d.role = 'pickup' and d.profile_id is not null
    and not exists (
      select 1 from assignments a2
      where a2.order_id = p_order_id and a2.assignee_type = 'pickup'
        and a2.assignee_profile_id = d.profile_id and a2.status = 'declined'
    )
  group by d.id, d.profile_id
  order by count(a.id) asc
  limit 1;

  if best_partner.profile_id is null then
    return null;
  end if;

  insert into assignments (order_id, assignee_type, assignee_profile_id)
  values (p_order_id, 'pickup', best_partner.profile_id)
  returning id into best_partner;

  return best_partner.id;
end;
$$;

-- Auto-propose both roles the moment an order is created.
create or replace function public.on_order_created_propose_assignments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.propose_tailor_assignment(new.id);
  perform public.propose_pickup_assignment(new.id);
  return new;
end;
$$;

drop trigger if exists on_order_created_assign on orders;
create trigger on_order_created_assign
  after insert on orders
  for each row execute function public.on_order_created_propose_assignments();

-- ---------- accept / decline (called by the assignee's own session) ----------
create or replace function public.respond_to_assignment(p_assignment_id uuid, p_accept boolean, p_decline_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  a record;
begin
  select * into a from assignments where id = p_assignment_id;

  if a.assignee_profile_id <> auth.uid() then
    raise exception 'Not authorized to respond to this assignment';
  end if;
  if a.status <> 'proposed' then
    raise exception 'This assignment is no longer pending a response';
  end if;

  if p_accept then
    update assignments set status = 'accepted', responded_at = now() where id = p_assignment_id;
  else
    update assignments set status = 'declined', responded_at = now(), decline_reason = p_decline_reason where id = p_assignment_id;
    if a.assignee_type = 'tailor' then
      perform public.propose_tailor_assignment(a.order_id);
    elsif a.assignee_type = 'pickup' then
      perform public.propose_pickup_assignment(a.order_id);
    end if;
  end if;
end;
$$;

-- ---------- admin override (checks role in the function body, never via RLS) ----------
create or replace function public.admin_override_assignment(p_order_id uuid, p_assignee_type text, p_new_profile_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Only an administrator may override an assignment';
  end if;

  update assignments
  set status = 'superseded', responded_at = now()
  where order_id = p_order_id and assignee_type = p_assignee_type and status in ('proposed', 'accepted');

  insert into assignments (order_id, assignee_type, assignee_profile_id)
  values (p_order_id, p_assignee_type, p_new_profile_id)
  returning id into new_id;

  return new_id;
end;
$$;

revoke execute on function public.score_tailor_for_order from anon, authenticated;
revoke execute on function public.propose_tailor_assignment from anon, authenticated;
revoke execute on function public.propose_pickup_assignment from anon, authenticated;
grant execute on function public.respond_to_assignment to authenticated;
grant execute on function public.admin_override_assignment to authenticated;

-- ============================================================
-- ROLLBACK
-- ============================================================
-- drop trigger if exists on_order_created_assign on orders;
-- drop function if exists public.on_order_created_propose_assignments();
-- drop function if exists public.admin_override_assignment(uuid, text, uuid);
-- drop function if exists public.respond_to_assignment(uuid, boolean, text);
-- drop function if exists public.propose_pickup_assignment(uuid);
-- drop function if exists public.propose_tailor_assignment(uuid);
-- drop function if exists public.score_tailor_for_order(uuid, uuid);
-- drop table if exists assignments cascade;
