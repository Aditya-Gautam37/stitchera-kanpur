// ============================================================
// Stitchera — seed / fallback data
// Used directly when Supabase isn't configured, and also mirrors
// the rows in supabase/schema.sql so the app looks identical either way.
// Kanpur pilot — Phase 1.
// ============================================================

import type { ServiceCategory, Service, Tailor, Review, DeliveryPartner } from './types';

export const CATEGORIES: ServiceCategory[] = [
  {
    id: 'c1', slug: 'stitching', name: 'Stitching', blurb: 'Fresh tailoring from your fabric — blouses, kurtas, suits, more.',
    delivery_time: '3-5 days',
    faqs: [
      { q: 'Do I need to bring my own fabric?', a: 'Yes — the pickup executive collects your fabric along with your measurements at the scheduled slot.' },
      { q: 'Can I get an express turnaround?', a: 'Standard delivery is 3-5 days; a rush option may be offered by the assigned tailor at checkout.' },
    ],
  },
  {
    id: 'c2', slug: 'alteration', name: 'Alteration', blurb: 'Resize, refit and repair garments you already own.',
    delivery_time: '1-3 days',
    faqs: [
      { q: 'What garments can be altered?', a: 'Trousers, dresses, blouses, suits — most stitched garments can be resized or repaired.' },
      { q: 'Do you alter garments not bought from Stitchera?', a: 'Yes, any garment you own can be picked up for alteration.' },
    ],
  },
  {
    id: 'c3', slug: 'ethnic', name: 'Ethnic Wear', blurb: 'Lehengas, sherwanis, sarees and festive stitching.',
    delivery_time: '5-7 days',
    faqs: [
      { q: 'Can I share a design reference?', a: 'Yes — you can upload a reference image of the design you want during booking.' },
      { q: 'Do you handle bridal orders?', a: 'Yes, bridal and festive wear is a specialty — book extra lead time for heavy embroidery work.' },
    ],
  },
  {
    id: 'c4', slug: 'formal', name: 'Formal & Office', blurb: 'Shirts, trousers, blazers tailored to fit.',
    delivery_time: '3-5 days',
    faqs: [
      { q: 'Do you do bulk uniform orders?', a: 'Yes — mention the quantity in garment details and a tailor will confirm bulk pricing.' },
      { q: 'Can I reuse my saved measurements?', a: 'Yes, saved measurements from a previous order can be reused at checkout.' },
    ],
  },
];

export const SERVICES: Service[] = [
  { id: 's1', category_slug: 'stitching', name: 'Blouse stitching', blurb: 'Custom blouse from your fabric', base_price: 350 },
  { id: 's2', category_slug: 'stitching', name: 'Kurta stitching', blurb: 'Men’s / women’s kurta', base_price: 450 },
  { id: 's3', category_slug: 'stitching', name: 'Salwar suit', blurb: 'Full suit set', base_price: 650 },
  { id: 's4', category_slug: 'alteration', name: 'Trouser hemming', blurb: 'Length & waist adjust', base_price: 120 },
  { id: 's5', category_slug: 'alteration', name: 'Dress resize', blurb: 'Take in / let out', base_price: 220 },
  { id: 's6', category_slug: 'ethnic', name: 'Lehenga stitching', blurb: 'Festive lehenga', base_price: 1800 },
  { id: 's7', category_slug: 'ethnic', name: 'Sherwani stitching', blurb: 'Groom & festive', base_price: 2200 },
  { id: 's8', category_slug: 'formal', name: 'Shirt stitching', blurb: 'Office / formal shirt', base_price: 400 },
  { id: 's9', category_slug: 'formal', name: 'Blazer stitching', blurb: 'Single-breasted blazer', base_price: 1500 },
];

export const TAILORS: Tailor[] = [
  { id: 't1', name: 'Anita Verma', shop: 'Anita Boutique', area: 'Civil Lines', city: 'Kanpur', rating: 4.8, reviews_count: 214, price_from: 300, specialties: ['stitching', 'ethnic'], status: 'active', featured: true },
  { id: 't2', name: 'Rajesh Kumar', shop: 'Rajesh Textiles', area: 'Kidwai Nagar', city: 'Kanpur', rating: 4.5, reviews_count: 132, price_from: 250, specialties: ['formal', 'alteration'], status: 'active', featured: true },
  { id: 't3', name: 'Meher Khan', shop: 'Meher Boutique', area: 'Swaroop Nagar', city: 'Kanpur', rating: 4.9, reviews_count: 301, price_from: 400, specialties: ['ethnic', 'stitching'], status: 'active', featured: true },
  { id: 't4', name: 'Deepa Nigam', shop: 'Deepa Stitchworks', area: 'Kakadeo', city: 'Kanpur', rating: 4.3, reviews_count: 88, price_from: 200, specialties: ['alteration', 'formal'], status: 'active', featured: false },
  { id: 't5', name: 'Farhan Ali', shop: 'Ali Master Tailors', area: 'Govind Nagar', city: 'Kanpur', rating: 4.6, reviews_count: 176, price_from: 350, specialties: ['formal', 'ethnic'], status: 'active', featured: true },
  { id: 't6', name: 'Sunita Gupta', shop: 'Sunita Silai Kendra', area: 'Arya Nagar', city: 'Kanpur', rating: 4.2, reviews_count: 54, price_from: 180, specialties: ['stitching', 'alteration'], status: 'active', featured: false },
  { id: 't7', name: 'Imran Sheikh', shop: 'Royal Cut', area: 'Civil Lines', city: 'Kanpur', rating: 4.7, reviews_count: 143, price_from: 420, specialties: ['formal'], status: 'active', featured: true },
];

export const DELIVERY_PARTNERS: DeliveryPartner[] = [
  { id: 'd1', name: 'Manoj Kumar', city: 'Kanpur', coverage_radius_km: 5, vehicle: 'Bike', role: 'pickup', status: 'active' },
  { id: 'd2', name: 'Sunita Yadav', city: 'Kanpur', coverage_radius_km: 8, vehicle: 'Scooter', role: 'delivery', status: 'active' },
  { id: 'd3', name: 'Deepak Singh', city: 'Kanpur', coverage_radius_km: 6, vehicle: 'Bike', role: 'delivery', status: 'active' },
];

export const REVIEWS: Review[] = [
  { id: 'r1', author: 'Priya S.', role: 'customer', target: 'Meher Boutique', rating: 5, body: 'Lehenga fit was flawless and delivered a day early. Pickup boy was polite.', created_at: '2026-07-20' },
  { id: 'r2', author: 'Amit R.', role: 'customer', target: 'Rajesh Textiles', rating: 4, body: 'Good shirt stitching, minor delay on pickup but quality made up for it.', created_at: '2026-07-18' },
  { id: 'r3', author: 'Anita Verma', role: 'tailor', target: 'Stitchera platform', rating: 5, body: 'Steady flow of orders from Civil Lines. Payouts land on time.', created_at: '2026-07-15' },
  { id: 'r4', author: 'Manoj Kumar', role: 'delivery', target: 'Stitchera platform', rating: 4, body: 'Routes are well grouped, COD scanner is easy to use.', created_at: '2026-07-14' },
];
