-- ============================================================
-- Stitchera — order issue tracking + cancelled status
-- Run this AFTER 007_booking_flow_fields.sql.
--
-- Defines transitions for failure scenarios (pickup executive declines,
-- tailor declines, customer unavailable at pickup, reschedule requested,
-- tailor misses the deadline) as a structured `issue` on the order, plus
-- a distinct 'cancelled' status so "My Orders" can filter it separately
-- from 'disputed' (an active problem still being worked) or 'completed'.
-- ============================================================

alter table orders add column if not exists issue jsonb;

alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check
  check (status in ('pending', 'in_progress', 'completed', 'disputed', 'cancelled'));

-- platform_stats() return shape changed (added orders_cancelled), so it must
-- be dropped and recreated rather than just replaced.
drop function if exists public.platform_stats();

create function public.platform_stats()
returns table (
  customers_count bigint,
  tailors_active bigint,
  pickup_active bigint,
  delivery_active bigint,
  orders_pending bigint,
  orders_in_progress bigint,
  orders_completed bigint,
  orders_disputed bigint,
  orders_cancelled bigint,
  gmv_total numeric,
  cod_collected numeric,
  online_collected numeric,
  company_upi numeric,
  tailor_payouts numeric,
  delivery_payouts numeric,
  platform_commission numeric,
  city_office_share numeric,
  subs_karigar bigint,
  subs_ustad bigint,
  subs_meher bigint,
  subs_shahi bigint
)
language sql
security definer
set search_path = public
as $$
  select
    (select count(*) from profiles where role = 'customer'),
    (select count(*) from tailors where status = 'active'),
    (select count(*) from delivery_partners where status = 'active' and role = 'pickup'),
    (select count(*) from delivery_partners where status = 'active' and role = 'delivery'),
    (select count(*) from orders where status = 'pending'),
    (select count(*) from orders where status = 'in_progress'),
    (select count(*) from orders where status = 'completed'),
    (select count(*) from orders where status = 'disputed'),
    (select count(*) from orders where status = 'cancelled'),
    (select coalesce(sum(total), 0) from orders),
    (select coalesce(sum(total), 0) from orders where payment_method = 'cod'),
    (select coalesce(sum(total), 0) from orders where payment_method = 'online'),
    (select coalesce(sum(handling_charge + surge_charge), 0) from orders),
    (select coalesce(round(sum(service_charge) * 0.70), 0) from orders),
    (select coalesce(sum(delivery_charge), 0) from orders),
    (select coalesce(round(sum(service_charge) * 0.25), 0) from orders),
    (select coalesce(round(sum(service_charge) * 0.05), 0) from orders),
    (select count(*) from profiles where subscription_plan = 'Karigar'),
    (select count(*) from profiles where subscription_plan = 'Ustad'),
    (select count(*) from profiles where subscription_plan = 'Meher'),
    (select count(*) from profiles where subscription_plan = 'Shahi')
$$;

grant execute on function public.platform_stats() to anon, authenticated;
