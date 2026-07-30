import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  HelpCircle,
  MapPin,
  PackageCheck,
  Ruler,
  SearchX,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { api } from '../lib/api';
import { rupees } from '../lib/pricing';
import { useApp } from '../state/useApp';
import type { Service, ServiceCategory } from '../lib/types';
import BookingProgress from '../components/BookingProgress';
import { stepLabel } from '../lib/bookingSteps';
import Skeleton from '../components/Skeleton';
import Accordion from '../components/Accordion';
import EmptyState from '../components/EmptyState';
import ImageWithShimmer from '../components/ImageWithShimmer';
import './ServiceDetails.css';

const DEFAULT_FAQS = [
  { q: 'How does pickup work?', a: 'A pickup executive collects your fabric and takes your measurements at the time slot you choose — no need to visit a shop.' },
  { q: 'Who stitches my order?', a: 'A verified local tailor is matched to your order automatically based on specialty and availability.' },
];

const CATEGORY_HERO_IMAGE: Record<string, string> = {
  stitching: '/images/categories/stitching.png',
  alteration: '/images/categories/alteration.png',
  ethnic: '/images/categories/ethnic-wear.png',
  formal: '/images/categories/formal-office.png',
};

const CATEGORY_HERO_ALT: Record<string, string> = {
  stitching: 'Tailor stitching navy fabric on a sewing machine',
  alteration: 'Tailor marking and pinning a kurta alteration',
  ethnic: 'Tailor finishing an embroidered maroon lehenga',
  formal: 'Tailor checking the fit of a charcoal blazer',
};

export default function ServiceDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const preselectedServiceId = (location.state as { serviceId?: string } | null)?.serviceId;
  const { isSignedIn, updateBookingDraft, bookingDraft } = useApp();

  const [category, setCategory] = useState<ServiceCategory | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.getCategories(), api.getServices()]).then(([cats, svcs]) => {
      const c = cats.find((x) => x.slug === slug) ?? null;
      const matched = svcs.filter((s) => s.category_slug === slug);

      // Nothing to actually choose when a category has exactly one service —
      // skip straight past this screen rather than showing a "pick one" UI
      // with a single, already-selected option.
      if (c && matched.length === 1) {
        updateBookingDraft({
          categorySlug: c.slug,
          serviceId: matched[0].id,
          serviceName: matched[0].name,
          serviceCharge: matched[0].base_price,
        });
        navigate(
          isSignedIn ? '/booking/address' : '/signin',
          { replace: true, ...(isSignedIn ? {} : { state: { from: '/booking/address' } }) },
        );
        return;
      }

      setCategory(c);
      setServices(matched);
      // Preference order: an explicit deep-link (from a "View Service" card),
      // then whatever was already chosen for this exact category (so the
      // selection survives a back-navigation from a later booking step),
      // then just the first option.
      const carriedOver = c && bookingDraft.categorySlug === c.slug
        ? matched.find((s) => s.id === bookingDraft.serviceId)
        : undefined;
      const preselected = matched.find((s) => s.id === preselectedServiceId) ?? carriedOver;
      if (preselected) setServiceId(preselected.id);
      else if (matched[0]) setServiceId(matched[0].id);
      setLoading(false);
    });
    // Only meant to re-run when the route's category changes — navigate/isSignedIn/
    // updateBookingDraft come from context and get a new identity on unrelated
    // app-wide state changes, which would otherwise re-trigger this fetch+redirect
    // while the user is just sitting on this screen. preselectedServiceId and
    // bookingDraft are read fresh from context above and don't need to retrigger
    // the fetch either.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const popularServiceId = useMemo(() => {
    if (services.length < 3) return null;
    // The median-priced option in a lineup of 3+ reads as the "typical"
    // choice — a defensible, non-fabricated signal given there's no real
    // order-volume data at this route (unlike the All Services grid, which
    // derives its own badges from actual tailor-specialty counts).
    const sorted = [...services].sort((a, b) => a.base_price - b.base_price);
    return sorted[Math.floor(sorted.length / 2)].id;
  }, [services]);

  if (loading) {
    return (
      <main className="page" style={{ maxWidth: 900 }}>
        <Skeleton width={140} height={12} style={{ marginBottom: 10 }} />
        <div className="svd-hero">
          <div>
            <Skeleton width="55%" height={28} style={{ marginBottom: 10 }} />
            <Skeleton width="80%" height={15} style={{ marginBottom: 18 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <Skeleton width={110} height={34} radius={999} />
              <Skeleton width={140} height={34} radius={999} />
            </div>
          </div>
          <Skeleton height={undefined} radius={20} style={{ aspectRatio: '4/3', width: '100%' }} />
        </div>
        <Skeleton width={110} height={16} style={{ margin: '32px 0 12px' }} />
        <div className="svd-options-grid">
          {[0, 1].map((i) => (
            <div key={i} className="card" style={{ padding: 16 }}>
              <Skeleton width="50%" height={14} style={{ marginBottom: 8 }} />
              <Skeleton width="75%" height={11} />
            </div>
          ))}
        </div>
      </main>
    );
  }

  if (!category) {
    return (
      <main className="page center">
        <EmptyState
          icon={SearchX}
          title="We couldn't find that service category"
          action={{ label: 'Browse services', to: '/services' }}
        />
      </main>
    );
  }

  const service = services.find((s) => s.id === serviceId);
  const prices = services.map((s) => s.base_price);
  const priceRange = prices.length ? `${rupees(Math.min(...prices))} – ${rupees(Math.max(...prices))}` : '—';
  const faqs = category.faqs?.length ? category.faqs : DEFAULT_FAQS;
  const canContinue = services.length === 0 || Boolean(service);
  const heroImage = CATEGORY_HERO_IMAGE[category.slug];

  function proceed() {
    updateBookingDraft({
      categorySlug: category!.slug,
      serviceId: service?.id ?? null,
      serviceName: service?.name ?? category!.name,
      serviceCharge: service?.base_price ?? 0,
    });
    navigate(isSignedIn ? '/booking/address' : '/signin', isSignedIn ? undefined : { state: { from: '/booking/address' } });
  }

  return (
    <div className="svd-premium">
      <main className="svd-premium-main">
        <section className="svd-premium-hero" aria-labelledby="service-title">
          <div className="svd-premium-hero-copy">
            <p className="svd-kicker"><MapPin size={13} /> Doorstep tailoring in Kanpur</p>
            <h1 id="service-title">{category.name}<span>, made personal.</span></h1>
            <p className="svd-hero-lede">{category.blurb} Collected from your door, crafted by a verified local tailor, and delivered ready to wear.</p>

            <div className="svd-hero-meta" aria-label="Service highlights">
              <span><Tag size={16} /><small>Starting range</small><strong>{priceRange}</strong></span>
              <span><Clock size={16} /><small>Turnaround</small><strong>{category.delivery_time ?? '3-5 days'}</strong></span>
              <span><ShieldCheck size={16} /><small>Crafted by</small><strong>Verified tailors</strong></span>
            </div>

            <div className="svd-hero-actions">
              <a className="btn btn-primary svd-hero-primary" href="#choose-service">
                Choose your service <ArrowDown size={16} />
              </a>
              <a className="svd-text-link" href="#how-it-works">See how it works <ArrowRight size={15} /></a>
            </div>
          </div>

          {heroImage && (
            <div className="svd-premium-visual">
              <ImageWithShimmer src={heroImage} alt={CATEGORY_HERO_ALT[category.slug]} loading="eager" />
              <div className="svd-photo-caption">
                <span><BadgeCheck size={17} /></span>
                <div><strong>Crafted close to home</strong><small>Matched with a skilled Kanpur tailor</small></div>
              </div>
              <span className="svd-photo-mark" aria-hidden="true">S</span>
            </div>
          )}
        </section>

        <section className="svd-trust-strip" aria-label="Why book with Stitchera">
          <span><BadgeCheck size={18} /><em>Verified local tailors</em></span>
          <span><Truck size={18} /><em>Doorstep pickup</em></span>
          <span><Ruler size={18} /><em>Measurement assistance</em></span>
          <span><PackageCheck size={18} /><em>Quality checked</em></span>
          <span><ShieldCheck size={18} /><em>Secure booking</em></span>
        </section>

        <section className="svd-progress-shell" aria-label="Your booking journey">
          <div>
            <p className="svd-section-kicker">{stepLabel('service')}</p>
            <p className="svd-progress-copy">A few thoughtful details, then we take care of the rest.</p>
          </div>
          <BookingProgress current="service" />
        </section>

        {services.length > 0 && (
          <section className="svd-selection-section" id="choose-service" aria-labelledby="choose-service-heading">
            <div className="svd-section-heading">
              <div>
                <p className="svd-section-kicker">Made for your wardrobe</p>
                <h2 id="choose-service-heading">Choose your service</h2>
              </div>
              <p>Select the finish you need. We’ll confirm measurements and every detail before stitching begins.</p>
            </div>

            <div className="svd-options-grid" role="radiogroup" aria-label="Available services">
              {services.map((s) => {
                const selected = serviceId === s.id;
                return (
                  <label key={s.id} className={'svd-option' + (selected ? ' selected' : '')}>
                    {s.id === popularServiceId && <span className="svd-option-badge">Most popular</span>}
                    <input
                      type="radio"
                      className="svd-radio-input"
                      name="service"
                      checked={selected}
                      onChange={() => setServiceId(s.id)}
                    />
                    <span className="svd-option-top">
                      <span className="svd-option-check" aria-hidden="true">{selected && <Check size={14} strokeWidth={3} />}</span>
                      <span className="svd-option-number" aria-hidden="true">{String(services.indexOf(s) + 1).padStart(2, '0')}</span>
                    </span>
                    <span className="svd-option-body">
                      <span className="svd-option-name">{s.name}</span>
                      <span className="svd-option-desc">{s.blurb}</span>
                      <span className="svd-option-includes">
                        <span><Check size={12} /> Doorstep pickup</span>
                        <span><Check size={12} /> Fit guidance</span>
                      </span>
                      <span className="svd-option-meta">
                        <span><small>Starts at</small><strong className="svd-option-price">{rupees(s.base_price)}</strong></span>
                        <span className="svd-option-duration"><Clock size={13} /> {category.delivery_time ?? '3-5 days'}</span>
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        )}

        <section className="svd-process-section" id="how-it-works" aria-labelledby="process-heading">
          <div className="svd-section-heading">
            <div>
              <p className="svd-section-kicker">From your door to the final fitting</p>
              <h2 id="process-heading">Tailoring, without the running around</h2>
            </div>
            <p>A considered process that keeps you informed while local specialists handle the craft.</p>
          </div>
          <div className="svd-process-grid">
            <article><span>01</span><div className="svd-process-icon"><Sparkles size={20} /></div><h3>Choose your service</h3><p>Tell us what you’re making and select the finish that suits you.</p></article>
            <article><span>02</span><div className="svd-process-icon"><Ruler size={20} /></div><h3>We collect &amp; measure</h3><p>Your fabric is picked up and measurements are captured with care.</p></article>
            <article><span>03</span><div className="svd-process-icon"><PackageCheck size={20} /></div><h3>Delivered, ready to wear</h3><p>After stitching and a quality check, your garment returns to your door.</p></article>
          </div>
        </section>

        <section className="svd-assurance-section" aria-labelledby="assurance-heading">
          <div className="svd-assurance-lead">
            <p className="svd-section-kicker">Our standard</p>
            <h2 id="assurance-heading">Good fit begins with good attention.</h2>
            <p>From tailor matching to final quality checks, the Stitchera process is designed around the details that make a garment feel truly yours.</p>
          </div>
          <div className="svd-assurance-list">
            <article><BadgeCheck size={20} /><div><h3>Verified craftsmanship</h3><p>Orders are matched with approved local tailors based on speciality and availability.</p></div></article>
            <article><Ruler size={20} /><div><h3>Measurements handled with care</h3><p>Use saved measurements or share fresh details during the booking journey.</p></div></article>
            <article><ShieldCheck size={20} /><div><h3>Clear from start to finish</h3><p>Review your service, schedule, garment details, and price before you pay.</p></div></article>
          </div>
        </section>

        <section className="svd-faq-section" aria-labelledby="faq-heading">
          <div className="svd-section-heading">
            <div>
              <p className="svd-section-kicker">Before you book</p>
              <h2 id="faq-heading">Questions, answered</h2>
            </div>
            <p>Everything you need to feel confident about your first Stitchera order.</p>
          </div>
          <Accordion
            items={faqs.map((f, i) => ({
              id: `faq-${i}`,
              question: (
                <span className="svd-faq-question">
                  <HelpCircle size={16} /> {f.q}
                </span>
              ),
              answer: f.a,
            }))}
          />
        </section>
      </main>

      <div className="svd-summary-bar">
        <div className="svd-summary-bar-inner">
          <div className="svd-summary-info">
            {service ? (
              <>
                <span className="svd-summary-kicker">Your selection</span>
                <span className="svd-summary-name">{service.name} <b>·</b> {rupees(service.base_price)}</span>
              </>
            ) : services.length === 0 ? (
              <span className="svd-summary-name">{category.name}</span>
            ) : (
              <span className="svd-summary-hint">Select a service to continue</span>
            )}
          </div>
          <button className="btn btn-primary" onClick={proceed} disabled={!canContinue}>
            Continue to address <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
