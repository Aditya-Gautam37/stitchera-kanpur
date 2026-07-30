-- ============================================================
-- Stitchera — required explanations for rejection/suspension
-- Run this AFTER 010_member_ids.sql.
--
-- The existing status check ('active','pending','suspended') on
-- tailors/delivery_partners already models the approval lifecycle —
-- this migration only adds the required reason text and enforces it's
-- present whenever status = 'suspended'.
--
-- "Rejected" vs "Suspended" in the UI is a frontend presentation
-- mapping over the existing `admin_approved` column, not a new status
-- value: admin_approved = false + status = 'suspended' => "Rejected"
-- (never approved); admin_approved = true + status = 'suspended' =>
-- "Suspended" (was active, then disabled).
-- ============================================================

alter table tailors add column if not exists status_reason text;
alter table delivery_partners add column if not exists status_reason text;

alter table tailors drop constraint if exists tailors_status_reason_check;
alter table tailors add constraint tailors_status_reason_check
  check (status <> 'suspended' or status_reason is not null);

alter table delivery_partners drop constraint if exists delivery_partners_status_reason_check;
alter table delivery_partners add constraint delivery_partners_status_reason_check
  check (status <> 'suspended' or status_reason is not null);

-- ============================================================
-- ROLLBACK
-- ============================================================
-- alter table tailors drop constraint if exists tailors_status_reason_check;
-- alter table delivery_partners drop constraint if exists delivery_partners_status_reason_check;
-- alter table tailors drop column if exists status_reason;
-- alter table delivery_partners drop column if exists status_reason;
