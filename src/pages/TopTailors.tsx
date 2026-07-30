import { useEffect, useMemo, useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import {
  Users, ShieldCheck, Star, MapPin, Award, Scissors, Wrench, Sparkles, Briefcase,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Tailor } from '../lib/types';
import { rupees } from '../lib/pricing';
import { useApp } from '../state/useApp';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import TrustItem from '../components/TrustItem';
import CTASection from '../components/CTASection';
import Reveal from '../components/Reveal';
import ImageReveal from '../components/motion/ImageReveal';
import ImageWithShimmer from '../components/ImageWithShimmer';

const CATEGORY_ICON: Record<string, { icon: typeof Scissors; bg: string; fg: string }> = {
  stitching: { icon: Scissors, bg: 'var(--indigo-dim)', fg: 'var(--indigo)' },
  alteration: { icon: Wrench, bg: 'var(--marigold-dim)', fg: '#8A5A12' },
  ethnic: { icon: Sparkles, bg: 'var(--thread-dim)', fg: 'var(--thread)' },
  formal: { icon: Briefcase, bg: 'var(--indigo-dim)', fg: 'var(--indigo)' },
};
const SPECIALTY_LABEL: Record<string, string> = {
  stitching: 'Stitching', alteration: 'Alteration', ethnic: 'Ethnic Wear', formal: 'Formal & Office',
};

// Bespoke close-up photography for three of our top-rated shops; any other
// featured tailor that rises into the spotlight falls back to a generic
// craftsmanship shot rather than showing a mismatched or missing photo.
const SPOTLIGHT_PHOTO: Record<string, string> = {
  'Anita Boutique': '/images/top-rated/anita-boutique.png',
  'Meher Boutique': '/images/top-rated/meher-boutique.png',
  'Royal Cut': '/images/top-rated/royal-cut.png',
};
const FALLBACK_SPOTLIGHT_PHOTO = '/images/tailors/01-master-tailor-sewing.png';

const CRAFT_GALLERY = [
  { src: '/images/tailors/02-woman-tailor-cutting-pattern.png', alt: 'A tailor cutting a fabric pattern by hand', caption: 'Every pattern cut by hand, checked twice' },
  { src: '/images/tailors/08-doorstep-measurement.png', alt: "A tailor taking measurements at a customer's home", caption: 'Measurements taken right at your door' },
  { src: '/images/tailors/12-bridal-embroidery-artisans.png', alt: 'Two artisans hand-embroidering a bridal lehenga', caption: 'Bridal and festive work, hand-embroidered' },
  { src: '/images/tailors/13-formal-trouser-fitting.png', alt: 'A tailor fitting formal trousers on a customer', caption: 'Formal wear, fitted to the last inch' },
  { src: '/images/tailors/09-sikh-tailor-pressing-waistcoat.png', alt: 'A tailor pressing a finished waistcoat', caption: 'Pressed and finished before it ships' },
  { src: '/images/tailors/15-blouse-quality-check.png', alt: 'A tailor inspecting a finished blouse under a lamp', caption: 'Quality checked before it reaches you' },
];

function SpecialtyChips({ slugs, limit }: { slugs: string[]; limit?: number }) {
  const list = limit ? slugs.slice(0, limit) : slugs;
  return (
    <div className="tt-specialty-row">
      {list.map((slug) => {
        const conf = CATEGORY_ICON[slug];
        if (!conf) return null;
        const Icon = conf.icon;
        return (
          <span key={slug} className="tt-specialty-chip" style={{ background: conf.bg, color: conf.fg }}>
            <Icon size={11} /> {SPECIALTY_LABEL[slug] ?? slug}
          </span>
        );
      })}
    </div>
  );
}

function SpotlightCardSkeleton() {
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <Skeleton height={undefined} radius={0} style={{ aspectRatio: '4/3', width: '100%' }} />
      <div style={{ padding: 18 }}>
        <Skeleton width="60%" height={15} style={{ marginBottom: 8 }} />
        <Skeleton width="40%" height={12} style={{ marginBottom: 14 }} />
        <Skeleton width="100%" height={36} radius={10} />
      </div>
    </div>
  );
}

function TailorCardSkeleton() {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Skeleton width={34} height={18} radius={999} />
        <Skeleton width={40} height={13} />
      </div>
      <Skeleton width="70%" height={15} style={{ marginBottom: 8 }} />
      <Skeleton width="55%" height={12} style={{ marginBottom: 14 }} />
      <Skeleton width="100%" height={30} radius={10} />
    </div>
  );
}

function TailorAreaSkeleton() {
  return (
    <div style={{ marginBottom: 32 }}>
      <Skeleton width={120} height={19} style={{ marginBottom: 14 }} />
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
        {Array.from({ length: 3 }).map((_, i) => <TailorCardSkeleton key={i} />)}
      </div>
    </div>
  );
}

export default function TopTailors() {
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [loading, setLoading] = useState(true);
  const { registeredTailors } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    api.getTailors().then((t) => {
      setTailors(t);
      setLoading(false);
    });
  }, []);

  const active = useMemo(
    () => [...tailors, ...registeredTailors].filter((t) => t.status === 'active'),
    [tailors, registeredTailors],
  );

  // The three highest-rated *featured* tailors — a genuine, data-driven
  // spotlight rather than a fixed list, so it stays honest if the roster changes.
  const spotlight = useMemo(
    () => [...active].filter((t) => t.featured).sort((a, b) => b.rating - a.rating).slice(0, 3),
    [active],
  );

  const byArea = useMemo(() => {
    const map = new Map<string, Tailor[]>();
    for (const t of active) {
      const list = map.get(t.area) ?? [];
      list.push(t);
      map.set(t.area, list);
    }
    for (const [, list] of map) list.sort((a, b) => b.rating - a.rating);
    return map;
  }, [active]);

  const avgRating = active.length
    ? (active.reduce((s, t) => s + t.rating, 0) / active.length).toFixed(1)
    : '—';

  function bookTailor(t: Tailor) {
    navigate(`/booking/service/${t.specialties[0] ?? ''}`);
  }

  function scrollToLocalities() {
    document.getElementById('tt-localities')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <main className="page" style={{ maxWidth: 1180 }}>
      <p className="eyebrow">Top Tailors</p>

      {/* ================= Hero ================= */}
      <div className="svc-hero">
        <div>
          <h1 className="page-title" style={{ marginBottom: 14 }}>Kanpur&rsquo;s most trusted hands</h1>
          <p className="page-desc" style={{ marginBottom: 0, maxWidth: 520 }}>
            Every tailor here is verified and rated by real customers, then ranked by review score
            within their own locality — so you&rsquo;re never just picking a name off a list.
          </p>
          <div className="svc-hero-ctas">
            <button type="button" className="btn btn-primary" onClick={scrollToLocalities}>Browse by locality</button>
            <NavLink to="/services" className="btn btn-ghost">Book a service</NavLink>
          </div>
          <div className="svc-hero-trust">
            <TrustItem icon={ShieldCheck} title={`${active.length || '—'} verified tailors`} description="Background-checked, rated by real customers" />
            <TrustItem icon={Star} title={`★ ${avgRating} average`} description="Across every Kanpur locality" />
            <TrustItem icon={MapPin} title={`${byArea.size || '—'} localities`} description="Covered by the network" />
          </div>
        </div>
        <div className="svc-hero-photo">
          <ImageWithShimmer
            src="/images/tailors/05-sherwani-hand-stitching.png"
            alt="A master tailor hand-embroidering the collar of a cream sherwani"
            loading="eager"
          />
        </div>
      </div>

      {/* ================= Spotlight ================= */}
      <div className="section-head" style={{ marginTop: 56 }}>
        <span className="icon-badge"><Award size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Master tailors this month</h2>
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: -8, marginBottom: 20 }}>
        Hand-picked for consistency across hundreds of orders — not just a high rating, a proven one.
      </p>

      {loading && (
        <div className="grid grid-3" style={{ marginBottom: 8 }}>
          {Array.from({ length: 3 }).map((_, i) => <SpotlightCardSkeleton key={i} />)}
        </div>
      )}
      {!loading && spotlight.length > 0 && (
        <div className="grid grid-3" style={{ marginBottom: 8 }}>
          {spotlight.map((t, i) => (
            <Reveal key={t.id} delay={i * 90} className="card card-hover tt-spotlight-card">
              <div className="tt-spotlight-photo">
                <ImageWithShimmer
                  src={SPOTLIGHT_PHOTO[t.shop] ?? FALLBACK_SPOTLIGHT_PHOTO}
                  alt={`Close-up of tailoring craftsmanship at ${t.shop}`}
                />
              </div>
              <div className="tt-spotlight-body">
                <div className="tt-spotlight-top">
                  <span className="mono" style={{ fontSize: 13, color: 'var(--thread)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Star size={13} fill="var(--thread)" /> {t.rating.toFixed(1)}
                  </span>
                  <span className="muted" style={{ fontSize: 12 }}>{t.reviews_count} reviews</span>
                </div>
                <div className="tt-spotlight-name">{t.shop}</div>
                <div className="muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, margin: '4px 0 10px' }}>
                  <MapPin size={12} /> {t.area}, {t.city}
                </div>
                <SpecialtyChips slugs={t.specialties} />
                <div style={{ margin: '14px 0' }}>
                  <span className="mono" style={{ fontSize: 13 }}>from {rupees(t.price_from)}</span>
                </div>
                <button className="btn btn-primary btn-block" onClick={() => bookTailor(t)}>
                  Book {t.shop.split(' ')[0]}
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      {/* ================= All tailors, by locality ================= */}
      <div id="tt-localities" className="section-head" style={{ marginTop: 64, scrollMarginTop: 90 }}>
        <span className="icon-badge"><Users size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>All tailors, by locality</h2>
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: -8, marginBottom: 24 }}>
        Top 5 tailors per area, ranked by review score.
      </p>

      {loading && (
        <>
          <TailorAreaSkeleton />
          <TailorAreaSkeleton />
        </>
      )}
      {!loading && byArea.size === 0 && (
        <EmptyState icon={Users} title="No active tailors yet" description="Check back soon — new tailors join the Kanpur network regularly." />
      )}
      {[...byArea.entries()].map(([area, list], areaIdx) => (
        <div key={area} style={{ marginBottom: 32 }}>
          <h3 className="sub-title" style={{ margin: '0 0 14px', fontSize: 'clamp(15px,1.6vw,17px)' }}>{area}</h3>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
            {list.slice(0, 5).map((t, i) => (
              <Reveal key={t.id} delay={Math.min(areaIdx + i, 8) * 50} className="card card-hover tt-area-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="pill pill-indigo">#{i + 1}</span>
                  <span className="mono" style={{ fontSize: 12.5, color: 'var(--thread)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Star size={12} fill="var(--thread)" /> {t.rating.toFixed(1)}
                  </span>
                </div>
                <div className="tt-area-card-name">{t.shop}</div>
                <div className="muted" style={{ fontSize: 12, margin: '4px 0 10px' }}>{t.reviews_count} reviews · from {rupees(t.price_from)}</div>
                <div style={{ marginBottom: 12 }}>
                  <SpecialtyChips slugs={t.specialties} limit={2} />
                </div>
                <button className="btn btn-ghost btn-sm btn-block" onClick={() => bookTailor(t)}>Book</button>
              </Reveal>
            ))}
          </div>
        </div>
      ))}

      {/* ================= Craft gallery ================= */}
      <div className="section-head" style={{ marginTop: 64 }}>
        <span className="icon-badge"><Scissors size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Behind every stitch</h2>
      </div>
      <div className="grid grid-3" style={{ marginBottom: 48 }}>
        {CRAFT_GALLERY.map((g, i) => (
          <Reveal key={g.src} delay={i * 70}>
            <figure className="process-photo">
              <ImageReveal src={g.src} alt={g.alt} className="process-photo-frame" imgClassName="process-photo-img" />
              <figcaption className="process-photo-caption">{g.caption}</figcaption>
            </figure>
          </Reveal>
        ))}
      </div>

      {/* ================= Closing CTA ================= */}
      <CTASection
        icon={Sparkles}
        heading="Can't decide? Let us match you."
        body="Skip the browsing — tell us the garment and we'll auto-assign the best available tailor for it."
        primary={{ label: 'Book a Service', to: '/services' }}
        secondary={{ label: 'Talk to an Expert', to: '/help' }}
      />
    </main>
  );
}
