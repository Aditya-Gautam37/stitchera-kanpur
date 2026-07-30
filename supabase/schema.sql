-- ============================================================
-- Stitchera — Supabase schema (Phase 1 / Kanpur pilot)
-- Run this in the Supabase SQL editor for a new project.
-- Table/column names match src/lib/api.ts and src/lib/types.ts
-- so the app switches from seed data to live data automatically
-- once VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- profiles ----------
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  role text not null check (role in ('customer', 'tailor', 'delivery')),
  city text not null default 'Kanpur',
  free_bookings_used int not null default 0,
  subscription_plan text check (subscription_plan in ('Karigar', 'Ustad', 'Meher', 'Shahi')),
  referral_code text,
  created_at timestamptz not null default now()
);

-- ---------- service catalog ----------
create table if not exists service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  blurb text
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  category_slug text not null references service_categories(slug),
  name text not null,
  blurb text,
  base_price numeric not null
);

-- ---------- tailors & delivery partners ----------
create table if not exists tailors (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id),
  name text not null,
  shop text not null,
  area text not null,
  city text not null default 'Kanpur',
  rating numeric not null default 0,
  reviews_count int not null default 0,
  price_from numeric not null,
  specialties text[] not null default '{}',
  status text not null default 'pending' check (status in ('active', 'pending', 'suspended')),
  featured boolean not null default false,
  registration_fee_paid boolean not null default false,
  admin_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists delivery_partners (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id),
  name text not null,
  city text not null default 'Kanpur',
  coverage_radius_km numeric not null default 5,
  vehicle text,
  status text not null default 'pending' check (status in ('active', 'pending', 'suspended')),
  registration_fee_paid boolean not null default false,
  admin_approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- orders ----------
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references profiles(id),
  tailor_id uuid references tailors(id),
  service_name text not null,
  service_charge numeric not null,
  handling_charge numeric not null default 18,
  surge_charge numeric not null default 0,
  delivery_charge numeric not null default 0,
  distance_km numeric not null default 0,
  total numeric not null,
  advance_pct numeric not null default 0,
  advance_due numeric not null default 0,
  payment_method text not null check (payment_method in ('online', 'cod')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'disputed')),
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- reviews ----------
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id),
  author text not null,
  role text not null check (role in ('customer', 'tailor', 'delivery')),
  target text not null,
  rating int not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now()
);

-- ---------- referrals ----------
create table if not exists referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid references profiles(id),
  code text not null unique,
  used_by uuid references profiles(id),
  credit_amount numeric not null default 50,
  created_at timestamptz not null default now()
);

-- ---------- row level security ----------
-- Phase 1: catalog tables are public-read; user data is owner-scoped.
-- Tighten further (e.g. admin-only writes to tailors/service_categories)
-- once the admin dashboard ships with its own service-role access.

alter table service_categories enable row level security;
alter table services enable row level security;
alter table tailors enable row level security;
alter table reviews enable row level security;
alter table profiles enable row level security;
alter table orders enable row level security;

create policy "public read categories" on service_categories for select using (true);
create policy "public read services" on services for select using (true);
create policy "public read active tailors" on tailors for select using (true);
create policy "public read reviews" on reviews for select using (true);

create policy "user reads own profile" on profiles for select using (auth.uid() = id);
create policy "user reads own orders" on orders for select using (auth.uid() = customer_id);

-- ---------- seed data (mirrors src/lib/seed.ts) ----------
insert into service_categories (slug, name, blurb) values
  ('stitching', 'Stitching', 'Fresh tailoring from your fabric — blouses, kurtas, suits, more.'),
  ('alteration', 'Alteration', 'Resize, refit and repair garments you already own.'),
  ('ethnic', 'Ethnic Wear', 'Lehengas, sherwanis, sarees and festive stitching.'),
  ('formal', 'Formal & Office', 'Shirts, trousers, blazers tailored to fit.')
on conflict (slug) do nothing;

insert into services (category_slug, name, blurb, base_price) values
  ('stitching', 'Blouse stitching', 'Custom blouse from your fabric', 350),
  ('stitching', 'Kurta stitching', 'Men''s / women''s kurta', 450),
  ('stitching', 'Salwar suit', 'Full suit set', 650),
  ('alteration', 'Trouser hemming', 'Length & waist adjust', 120),
  ('alteration', 'Dress resize', 'Take in / let out', 220),
  ('ethnic', 'Lehenga stitching', 'Festive lehenga', 1800),
  ('ethnic', 'Sherwani stitching', 'Groom & festive', 2200),
  ('formal', 'Shirt stitching', 'Office / formal shirt', 400),
  ('formal', 'Blazer stitching', 'Single-breasted blazer', 1500)
on conflict do nothing;

insert into tailors (name, shop, area, city, rating, reviews_count, price_from, specialties, status, featured) values
  ('Anita Verma', 'Anita Boutique', 'Civil Lines', 'Kanpur', 4.8, 214, 300, array['stitching','ethnic'], 'active', true),
  ('Rajesh Kumar', 'Rajesh Textiles', 'Kidwai Nagar', 'Kanpur', 4.5, 132, 250, array['formal','alteration'], 'active', true),
  ('Meher Khan', 'Meher Boutique', 'Swaroop Nagar', 'Kanpur', 4.9, 301, 400, array['ethnic','stitching'], 'active', true),
  ('Deepa Nigam', 'Deepa Stitchworks', 'Kakadeo', 'Kanpur', 4.3, 88, 200, array['alteration','formal'], 'active', false),
  ('Farhan Ali', 'Ali Master Tailors', 'Govind Nagar', 'Kanpur', 4.6, 176, 350, array['formal','ethnic'], 'active', true),
  ('Sunita Gupta', 'Sunita Silai Kendra', 'Arya Nagar', 'Kanpur', 4.2, 54, 180, array['stitching','alteration'], 'active', false),
  ('Imran Sheikh', 'Royal Cut', 'Civil Lines', 'Kanpur', 4.7, 143, 420, array['formal'], 'active', true)
on conflict do nothing;
