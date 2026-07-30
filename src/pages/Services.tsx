import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Scissors, Wrench, Sparkles, Briefcase, Search, X,
  Truck, ShieldCheck, Tag, Clock3, Star, HeartHandshake, Sparkle,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ServiceCategory, Service, Tailor, Review } from '../lib/types';
import { useApp } from '../state/useApp';
import BookingProgress from '../components/BookingProgress';
import { stepLabel } from '../lib/bookingSteps';
import ServiceCard from '../components/ServiceCard';
import CategoryFilter from '../components/CategoryFilter';
import TrustItem from '../components/TrustItem';
import ProcessStep from '../components/ProcessStep';
import TestimonialCard from '../components/TestimonialCard';
import CTASection from '../components/CTASection';
import Reveal from '../components/Reveal';
import Skeleton from '../components/Skeleton';
import ImageWithShimmer from '../components/ImageWithShimmer';
import EmptyState from '../components/EmptyState';

const CATEGORY_ICON: Record<string, { icon: typeof Scissors; bg: string; fg: string }> = {
  stitching: { icon: Scissors, bg: 'var(--indigo-dim)', fg: 'var(--indigo)' },
  alteration: { icon: Wrench, bg: 'var(--marigold-dim)', fg: '#8A5A12' },
  ethnic: { icon: Sparkles, bg: 'var(--thread-dim)', fg: 'var(--thread)' },
  formal: { icon: Briefcase, bg: 'var(--indigo-dim)', fg: 'var(--indigo)' },
};

const AVATAR_BG = ['var(--indigo)', 'var(--thread)', 'var(--marigold)', 'var(--indigo-soft)'];

const HOW_IT_WORKS = [
  { label: 'Choose a service', detail: 'Search or filter, see price & delivery time' },
  { label: 'Schedule doorstep pickup', detail: 'Pick an address, date & time slot' },
  { label: 'Approve measurements & details', detail: 'Confirm at pickup, or reuse saved ones' },
  { label: 'Receive the finished garment', detail: 'Tracked delivery, right to your door' },
];

function ServiceCardSkeleton() {
  return (
    <div className="svc-card-wrap">
      <div className="svc-card" style={{ cursor: 'default' }}>
        <Skeleton height={undefined} radius={0} style={{ aspectRatio: '5/3', width: '100%' }} />
        <div className="svc-card-body">
          <Skeleton width="60%" height={15} />
          <Skeleton width="90%" height={12} style={{ marginTop: 8 }} />
          <Skeleton width="40%" height={12} style={{ marginTop: 4 }} />
        </div>
      </div>
    </div>
  );
}

export default function Services() {
  const navigate = useNavigate();
  const { isSignedIn, updateBookingDraft } = useApp();

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    Promise.all([api.getCategories(), api.getServices(), api.getTailors(), api.getReviews()]).then(
      ([cats, svcs, tls, revs]) => {
        setCategories(cats);
        setServices(svcs);
        setTailors(tls);
        setReviews(revs);
        setLoading(false);
      },
    );
  }, []);

  const categoryBySlug = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.slug, c])),
    [categories],
  );

  const filterOptions = useMemo(
    () => [{ value: 'all', label: 'All' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))],
    [categories],
  );

  // Cheapest service overall gets a defensible "Best Value" badge; the
  // category most tailors specialize in gets one "Popular" badge on its
  // first listed service — both derived from real data, not fabricated.
  const { bestValueId, popularId } = useMemo(() => {
    if (!services.length) return { bestValueId: null as string | null, popularId: null as string | null };
    const cheapest = services.reduce((min, s) => (s.base_price < min.base_price ? s : min), services[0]);
    const specialtyCount: Record<string, number> = {};
    tailors.forEach((t) => t.specialties.forEach((slug) => { specialtyCount[slug] = (specialtyCount[slug] ?? 0) + 1; }));
    const topSlug = Object.entries(specialtyCount).sort((a, b) => b[1] - a[1])[0]?.[0];
    const popular = topSlug ? services.find((s) => s.category_slug === topSlug) : undefined;
    return { bestValueId: cheapest.id, popularId: popular?.id ?? null };
  }, [services, tailors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      const cat = categoryBySlug[s.category_slug];
      if (activeCategory !== 'all' && s.category_slug !== activeCategory) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.blurb.toLowerCase().includes(q) || (cat?.name.toLowerCase().includes(q) ?? false);
    });
  }, [services, categoryBySlug, activeCategory, query]);

  const avgRating = tailors.length ? (tailors.reduce((s, t) => s + t.rating, 0) / tailors.length).toFixed(1) : '—';
  const testimonials = reviews.filter((r) => r.role === 'customer').slice(0, 2);
  const ethnicCategory = categoryBySlug.ethnic;

  function scrollToGrid() {
    document.getElementById('svc-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function scrollToHowItWorks() {
    document.getElementById('svc-how')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function viewService(service: Service) {
    navigate(`/booking/service/${service.category_slug}`, { state: { serviceId: service.id } });
  }

  function bookNow(service: Service) {
    updateBookingDraft({
      categorySlug: service.category_slug,
      serviceId: service.id,
      serviceName: service.name,
      serviceCharge: service.base_price,
    });
    navigate(isSignedIn ? '/booking/address' : '/signin', isSignedIn ? undefined : { state: { from: '/booking/address' } });
  }

  return (
    <main className="page" style={{ maxWidth: 1180 }}>
      <p className="eyebrow">{stepLabel('service')} · All Services</p>

      {/* ================= Hero ================= */}
      <div className="svc-hero">
        <div>
          <h1 className="page-title" style={{ marginBottom: 14 }}>Expert tailoring, delivered to your doorstep</h1>
          <p className="page-desc" style={{ marginBottom: 0, maxWidth: 520 }}>
            Book a pickup, get fitted and stitched by a verified local tailor, and have the
            finished garment brought right back to your door — no showroom visits, no guesswork.
          </p>
          <div className="svc-hero-ctas">
            <button type="button" className="btn btn-primary" onClick={scrollToGrid}>Explore Services</button>
            <button type="button" className="btn btn-ghost" onClick={scrollToHowItWorks}>How It Works</button>
          </div>
          <div className="svc-hero-trust">
            <TrustItem icon={Truck} title="Doorstep pickup" description="We collect fabric & measurements at home" />
            <TrustItem icon={ShieldCheck} title="Skilled tailors" description="Verified, rated by real customers" />
            <TrustItem icon={Tag} title="Transparent pricing" description="See the price before you book" />
            <TrustItem icon={Clock3} title="On-time delivery" description="Tracked, start to finish" />
          </div>
        </div>
        <div className="svc-hero-photo">
          <ImageWithShimmer src="/images/stitchera-hero-fabric-tools.png" alt="Tailoring shears, thread and measuring tape laid over folded wool fabric" loading="eager" />
        </div>
      </div>

      <BookingProgress current="service" />

      {/* ================= Service discovery ================= */}
      <div id="svc-grid" className="section-head" style={{ marginTop: 40 }}>
        <span className="icon-badge"><Search size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>What can we help you with?</h2>
      </div>

      <div className="svc-search">
        <Search size={16} />
        <input
          className="input"
          type="text"
          placeholder="Search stitching, alteration, repair…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search services"
        />
        {query && (
          <button type="button" className="svc-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
            <X size={14} />
          </button>
        )}
      </div>

      {!loading && (
        <CategoryFilter options={filterOptions} value={activeCategory} onChange={setActiveCategory} />
      )}

      {loading && (
        <div className="grid grid-4">
          {Array.from({ length: 8 }).map((_, i) => <ServiceCardSkeleton key={i} />)}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <EmptyState
          icon={Search}
          title={`No services match "${query}"`}
          description="Try a different search term or clear the category filter."
        />
      )}

      {!loading && filtered.length > 0 && (
        <div className="grid grid-4" style={{ marginBottom: 8 }}>
          {filtered.map((s, i) => {
            const cat = categoryBySlug[s.category_slug];
            const conf = CATEGORY_ICON[s.category_slug] ?? CATEGORY_ICON.stitching;
            const badge = s.id === bestValueId ? 'Best Value' : s.id === popularId ? 'Popular' : undefined;
            return (
              <Reveal key={s.id} delay={Math.min(i, 6) * 60} style={{ width: '100%', height: '100%' }}>
                <ServiceCard
                  name={s.name}
                  blurb={s.blurb}
                  icon={conf.icon}
                  tone={conf.fg}
                  bg={conf.bg}
                  variant={i}
                  price={s.base_price}
                  badge={badge}
                  deliveryTime={cat?.delivery_time}
                  onClick={() => viewService(s)}
                  onQuickBook={() => bookNow(s)}
                  style={{ width: '100%', height: '100%' }}
                />
              </Reveal>
            );
          })}
        </div>
      )}

      {/* ================= How it works ================= */}
      <section id="svc-how">
        <div className="section-head" style={{ marginTop: 64 }}>
          <span className="icon-badge"><Sparkle size={15} /></span>
          <h2 className="sub-title" style={{ margin: 0 }}>How it works</h2>
        </div>
        <Reveal className="flow-row">
          {HOW_IT_WORKS.map((step, i) => (
            <ProcessStep key={step.label} index={i + 1} label={step.label} detail={step.detail} last={i === HOW_IT_WORKS.length - 1} />
          ))}
        </Reveal>
      </section>

      {/* ================= Featured editorial ================= */}
      {ethnicCategory && (
        <section style={{ marginTop: 56 }}>
          <Reveal className="svc-featured">
            <div className="svc-featured-photo">
              <ImageWithShimmer src="/images/categories/ethnic-wear.png" alt="A tailor unfolding an embroidered maroon bridal lehenga" />
            </div>
            <div className="svc-featured-body">
              <span className="svc-featured-eyebrow">Festive & Bridal Season</span>
              <h3>Heavy embroidery, handled with the patience it deserves</h3>
              <p>
                Lehengas, sherwanis and bridal sets get extra lead time and a dedicated specialist —
                share a design reference at booking and we'll match you with a tailor who's done it before.
              </p>
              <button type="button" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: 8 }} onClick={() => setActiveCategory('ethnic')}>
                Explore Ethnic Wear
              </button>
            </div>
          </Reveal>
        </section>
      )}

      {/* ================= Trust ================= */}
      <section style={{ marginTop: 64 }}>
        <div className="section-head">
          <span className="icon-badge"><ShieldCheck size={15} /></span>
          <h2 className="sub-title" style={{ margin: 0 }}>Why customers trust Stitchera</h2>
        </div>
        <Reveal className="grid grid-4" style={{ marginBottom: 32 }}>
          <TrustItem icon={ShieldCheck} title="Verified tailors" description={`${tailors.length || '—'} tailors, background-checked & rated`} />
          <TrustItem icon={Tag} title="Transparent prices" description="No hidden charges — see the full quote upfront" />
          <TrustItem icon={Star} title="Secure payments" description="Pay online or cash, advance held safely in escrow" />
          <TrustItem icon={HeartHandshake} title="Fit-assurance support" description="Free minor alterations if the first fit isn't right" />
        </Reveal>
        {testimonials.length > 0 && (
          <div className="grid grid-2" style={{ marginBottom: 8 }}>
            {testimonials.map((r, i) => (
              <Reveal key={r.id} delay={i * 90} style={{ width: '100%' }}>
                <TestimonialCard body={r.body} author={r.author} rating={r.rating} avatarBg={AVATAR_BG[i % AVATAR_BG.length]} />
              </Reveal>
            ))}
          </div>
        )}
        <p className="muted mono" style={{ fontSize: 12.5, marginTop: 12 }}>★ {avgRating} average tailor rating</p>
      </section>

      {/* ================= Final CTA ================= */}
      <div style={{ marginTop: 8 }}>
        <CTASection
          icon={Sparkles}
          heading="Ready for the perfect fit?"
          body="Book a service now, or talk to us first if you're not sure what you need."
          primary={{ label: 'Book a Service', onClick: scrollToGrid }}
          secondary={{ label: 'Talk to an Expert', to: '/help' }}
        />
      </div>
    </main>
  );
}
