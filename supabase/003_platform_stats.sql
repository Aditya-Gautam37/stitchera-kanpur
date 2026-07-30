-- ============================================================
-- Stitchera — platform_stats() RPC
-- Run this AFTER schema.sql and 002_write_policies.sql.
--
-- Why this exists: the Admin dashboard previously showed a
-- hardcoded illustrative baseline (312 tailors, 6940 customers,
-- etc.) instead of real numbers. profiles/orders keep their
-- owner-scoped SELECT policy (auth.uid() = id) — intentionally
-- NOT opened up — so the anon key can't read those rows directly.
--
-- This function is SECURITY DEFINER: it runs with the privileges
-- of the function owner (bypassing RLS) but only ever returns
-- aggregate counts/sums, never individual rows — so it can't leak
-- any customer's personal data, while still giving the admin
-- dashboard real, live platform-wide numbers.
-- ============================================================

create or replace function public.platform_stats()
returns table (
  customers_count bigint,
  tailors_active bigint,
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
    (select count(*) from delivery_partners where status = 'active'),
    (select count(*) from orders where status = 'pending'),
    (select count(*) from orders where status = 'in_progress'),
    (select count(*) from orders where status = 'completed'),
    (select count(*) from orders where status = 'disputed'),
    (select coalesce(sum(total), 0) from orders),
    (select coalesce(sum(total), 0) from orders where payment_method = 'cod'),
    (select coalesce(sum(total), 0) from orders where payment_method = 'online'),
    (select coalesce(sum(handling_charge + surge_charge), 0) from orders),
    (select coalesce(sum(service_charge), 0) from orders),
    (select coalesce(sum(delivery_charge), 0) from orders),
    (select count(*) from profiles where subscription_plan = 'Karigar'),
    (select count(*) from profiles where subscription_plan = 'Ustad'),
    (select count(*) from profiles where subscription_plan = 'Meher'),
    (select count(*) from profiles where subscription_plan = 'Shahi')
$$;

grant execute on function public.platform_stats() to anon, authenticated;
