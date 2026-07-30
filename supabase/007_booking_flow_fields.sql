-- ============================================================
-- Stitchera — booking journey fields
-- Run this AFTER 006_commission_stats.sql.
--
-- Supports the category-first booking journey (Choose a Service ->
-- Service Details -> Address -> Schedule -> Garment Details -> Review
-- -> Payment -> Order Confirmed): orders now carry the garment/pickup
-- details captured along the way, and categories carry the delivery
-- time + FAQ copy shown on the Service Details screen.
--
-- Addresses are intentionally NOT persisted here — the app keeps them
-- local to the browser (see src/state/AppContext.tsx) since there's no
-- real per-user auth session yet to scope a synced address book to.
-- ============================================================

alter table orders add column if not exists fabric_type text;
alter table orders add column if not exists quantity int;
alter table orders add column if not exists notes text;
alter table orders add column if not exists address_line text;
alter table orders add column if not exists pickup_date date;
alter table orders add column if not exists pickup_slot text;

alter table service_categories add column if not exists delivery_time text;
alter table service_categories add column if not exists faqs jsonb;

update service_categories set delivery_time = '3-5 days' where slug = 'stitching';
update service_categories set delivery_time = '1-3 days' where slug = 'alteration';
update service_categories set delivery_time = '5-7 days' where slug = 'ethnic';
update service_categories set delivery_time = '3-5 days' where slug = 'formal';

update service_categories set faqs = '[
  {"q": "Do I need to bring my own fabric?", "a": "Yes — the pickup executive collects your fabric along with your measurements at the scheduled slot."},
  {"q": "Can I get an express turnaround?", "a": "Standard delivery is 3-5 days; a rush option may be offered by the assigned tailor at checkout."}
]'::jsonb where slug = 'stitching';

update service_categories set faqs = '[
  {"q": "What garments can be altered?", "a": "Trousers, dresses, blouses, suits — most stitched garments can be resized or repaired."},
  {"q": "Do you alter garments not bought from Stitchera?", "a": "Yes, any garment you own can be picked up for alteration."}
]'::jsonb where slug = 'alteration';

update service_categories set faqs = '[
  {"q": "Can I share a design reference?", "a": "Yes — you can upload a reference image of the design you want during booking."},
  {"q": "Do you handle bridal orders?", "a": "Yes, bridal and festive wear is a specialty — book extra lead time for heavy embroidery work."}
]'::jsonb where slug = 'ethnic';

update service_categories set faqs = '[
  {"q": "Do you do bulk uniform orders?", "a": "Yes — mention the quantity in garment details and a tailor will confirm bulk pricing."},
  {"q": "Can I reuse my saved measurements?", "a": "Yes, saved measurements from a previous order can be reused at checkout."}
]'::jsonb where slug = 'formal';
