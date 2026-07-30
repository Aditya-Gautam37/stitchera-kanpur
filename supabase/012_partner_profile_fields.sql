-- ============================================================
-- Stitchera — partner registration fields required by the new
-- application form (tailor: service areas, experience, address, ID
-- status; pickup/delivery: address, ID status — vehicle, coverage
-- radius and role already exist).
-- Run this AFTER 011_approval_status_and_reasons.sql.
-- ============================================================

alter table tailors add column if not exists service_areas text[] not null default '{}';
alter table tailors add column if not exists experience_years int;
alter table tailors add column if not exists address text;
alter table tailors add column if not exists id_document_status text
  check (id_document_status in ('not_submitted', 'submitted', 'verified', 'rejected'))
  default 'not_submitted';

alter table delivery_partners add column if not exists address text;
alter table delivery_partners add column if not exists id_document_status text
  check (id_document_status in ('not_submitted', 'submitted', 'verified', 'rejected'))
  default 'not_submitted';

-- ============================================================
-- ROLLBACK
-- ============================================================
-- alter table tailors drop column if exists service_areas;
-- alter table tailors drop column if exists experience_years;
-- alter table tailors drop column if exists address;
-- alter table tailors drop column if exists id_document_status;
-- alter table delivery_partners drop column if exists address;
-- alter table delivery_partners drop column if exists id_document_status;
