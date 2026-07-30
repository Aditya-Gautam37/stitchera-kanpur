-- ============================================================
-- Stitchera — platform_stats() v2: pickup/delivery split + commission engine
-- Run this AFTER 005_pickup_role_and_measurements.sql.
--
-- Two changes to the RPC from 003_platform_stats.sql:
--   1. delivery_active now counts delivery_partners.role = 'delivery'
--      only; a new pickup_active counts role = 'pickup' separately
--      (architecture v1 §3 treats them as distinct roles).
--   2. tailor_payouts / platform_commission / city_office_share replace
--      the old "100% of service_charge to the tailor" assumption with
--      the commission split from architecture v1 §11 — 70% tailor /
--      25% platform / 5% city office. Percentages must match
--      TAILOR_SHARE_PCT / CITY_OFFICE_SHARE_PCT in src/lib/pricing.ts.
--
-- The return shape changed, so the function must be dropped and
-- recreated rather than just replaced.
-- ============================================================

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
