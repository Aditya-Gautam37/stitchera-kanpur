-- ============================================================
-- Stitchera — pickup role, city manager role, measurements, order stage
-- Run this AFTER 002_write_policies.sql / 003_platform_stats.sql.
--
-- Brings the schema in line with architecture-v1 §3/§6/§8/§9:
--   - 'pickup' is a distinct role from 'delivery' (Pickup Executive
--     collects fabric/measurements; Delivery Executive drops off the
--     finished garment).
--   - 'city_manager' is appointed by Head Office (created from the
--     admin dashboard), never self-registered.
--   - Customers' body measurements are saved for reuse on future orders.
--   - Orders carry a granular pipeline `stage` in addition to the
--     existing coarse `status` bucket, driving the "Live Order
--     Tracking" checklist.
-- ============================================================

-- ---------- profiles: new roles + measurements ----------
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check
  check (role in ('customer', 'tailor', 'pickup', 'delivery', 'city_manager'));

alter table profiles add column if not exists measurements jsonb;

-- ---------- delivery_partners: pickup vs delivery ----------
alter table delivery_partners add column if not exists role text not null default 'delivery';
alter table delivery_partners drop constraint if exists delivery_partners_role_check;
alter table delivery_partners add constraint delivery_partners_role_check
  check (role in ('pickup', 'delivery'));

-- ---------- orders: granular stage + measurements snapshot ----------
alter table orders add column if not exists stage text not null default 'booked';
alter table orders add column if not exists measurements jsonb;
alter table orders drop constraint if exists orders_stage_check;
alter table orders add constraint orders_stage_check
  check (stage in (
    'booked', 'pickup_assigned', 'picked_up', 'tailor_assigned',
    'cutting', 'stitching', 'finishing', 'quality_check',
    'out_for_delivery', 'delivered'
  ));
