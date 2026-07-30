-- ============================================================
-- Stitchera — write policies for the mocked-auth phase
-- Run this AFTER schema.sql.
--
-- Why this exists: the app uses mocked OTP login (see blueprint
-- §12.5 / README) instead of real Supabase Auth, so requests never
-- carry a Supabase auth.uid() session. schema.sql's original
-- policies only grant SELECT, keyed to auth.uid() for owner-scoped
-- tables — which blocks all writes from the anon key.
--
-- This migration opens INSERT/UPDATE on the tables the app writes
-- to (profiles, orders, reviews, tailors, delivery_partners,
-- referrals) so registration, checkout, and reviews can persist.
--
-- TODO when real Supabase Auth (phone/OTP) is wired: replace these
-- permissive policies with owner-scoped ones keyed on auth.uid(),
-- and add a service-role-only path for admin approve/suspend.
-- ============================================================

-- ---------- profiles ----------
create policy "anyone can insert a profile (mocked auth)" on profiles
  for insert with check (true);
create policy "anyone can update a profile (mocked auth)" on profiles
  for update using (true) with check (true);

-- ---------- orders ----------
create policy "anyone can insert an order (mocked auth)" on orders
  for insert with check (true);
create policy "anyone can update an order (mocked auth)" on orders
  for update using (true) with check (true);

-- ---------- reviews ----------
create policy "anyone can insert a review (mocked auth)" on reviews
  for insert with check (true);

-- ---------- tailors ----------
create policy "anyone can register as a tailor (mocked auth)" on tailors
  for insert with check (true);
create policy "anyone can update tailor status (mocked admin)" on tailors
  for update using (true) with check (true);

-- ---------- delivery_partners (RLS was not enabled in schema.sql) ----------
alter table delivery_partners enable row level security;
create policy "public read delivery partners" on delivery_partners
  for select using (true);
create policy "anyone can register as a delivery partner (mocked auth)" on delivery_partners
  for insert with check (true);
create policy "anyone can update delivery partner status (mocked admin)" on delivery_partners
  for update using (true) with check (true);

-- ---------- referrals (RLS was not enabled in schema.sql) ----------
alter table referrals enable row level security;
create policy "public read referrals" on referrals
  for select using (true);
create policy "anyone can insert a referral (mocked auth)" on referrals
  for insert with check (true);
create policy "anyone can update a referral (mocked auth)" on referrals
  for update using (true) with check (true);
