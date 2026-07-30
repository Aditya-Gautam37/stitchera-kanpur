import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type RefObject } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, type Variants } from 'framer-motion';
import gsap from 'gsap';
import {
  Star, Scissors, Wrench, Sparkles, Briefcase,
  PackageCheck, ShieldCheck, ArrowRight, Quote, Camera,
} from 'lucide-react';
import ImageReveal from '../components/motion/ImageReveal';
import { api } from '../lib/api';
import { FREE_BOOKINGS } from '../lib/plans';
import { rupees } from '../lib/pricing';
import type { ServiceCategory, Tailor, Review } from '../lib/types';
import Reveal from '../components/Reveal';
import ServiceCard from '../components/ServiceCard';
import { DURATION, EASE, DELAY, SPRING } from '../lib/motion/tokens';
import { buttonHoverMotion } from '../lib/motion/variants';
import TextReveal from '../components/motion/TextReveal';
import ChapterReveal from '../components/ChapterReveal';
import Skeleton from '../components/Skeleton';

const CATEGORY_ICON: Record<string, { icon: typeof Scissors; bg: string; fg: string }> = {
  stitching: { icon: Scissors, bg: 'var(--indigo-dim)', fg: 'var(--indigo)' },
  alteration: { icon: Wrench, bg: 'var(--marigold-dim)', fg: '#8A5A12' },
  ethnic: { icon: Sparkles, bg: 'var(--thread-dim)', fg: 'var(--thread)' },
  formal: { icon: Briefcase, bg: 'var(--indigo-dim)', fg: 'var(--indigo)' },
};

const AVATAR_BG = ['var(--indigo)', 'var(--thread)', 'var(--marigold)', 'var(--indigo-soft)'];

const HERO_SLIDES = [
  { src: '/images/stitchera-hero-tailoring.png', alt: 'A tailor hand-pinning and measuring a bespoke blazer' },
  { src: '/images/stitchera-hero-doorstep-fitting.png', alt: 'A tailor fitting the sleeve of a grey blazer at a doorstep appointment' },
  { src: '/images/services/03-hand-stitching.png', alt: "Hand-stitching a blazer's lapel on a tailor's mannequin" },
  { src: '/images/services/04-machine-stitching.png', alt: 'A tailor machine-stitching a garment at his workbench' },
  { src: '/images/services/10-final-delivery.png', alt: 'The finished garment being handed over at the customer\'s door' },
];
// Auto-advances every 3s; any click pauses it, then it resumes 5s after
// the last interaction.
const HERO_SLIDE_INTERVAL = 3000;
const HERO_SLIDE_RESUME_DELAY = 5000;

const PROCESS_PHOTOS = [
  { src: '/images/how-it-works/01-tailor-arrival.png', alt: 'A pickup executive greeted at the customer\'s front door', caption: 'A pickup executive arrives at your door' },
  { src: '/images/how-it-works/02-measurement-session.png', alt: 'A tailor measuring a customer\'s shirt sleeve in their living room', caption: 'Measurements taken right where you are' },
  { src: '/images/how-it-works/03-blouse-measurement.png', alt: 'A tailor marking and pinning a blouse for alteration', caption: 'Every detail marked and fitted' },
  { src: '/images/how-it-works/04-sewing-workspace.png', alt: 'A tailor stitching a garment at a sewing workstation', caption: 'Crafted by hand in the workshop' },
];

function initials(name: string) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

const MotionNavLink = motion(NavLink);

// One coordinated entrance for the hero copy — eyebrow, subhead and CTAs rise
// in together, staggered, via Framer Motion's parent->child variant
// propagation (children declare only `variants`, no own initial/animate, and
// inherit the parent's active state). The headline itself is handled
// separately by TextReveal's own line-by-line GSAP reveal.
// Waits for TextReveal's own line-by-line mask reveal to mostly settle
// before the rest of the copy starts arriving — a one-off choreography
// value tied to that specific animation, not a generic token.
const HERO_TEXT_SETTLE_DELAY = 0.7;

const heroStagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: DELAY.heroStagger, delayChildren: HERO_TEXT_SETTLE_DELAY } },
};
const heroItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE.out } },
};

const MAGNETIC_STRENGTH = 14;

// Primary CTA drifts a few px toward the cursor within its own bounds and
// springs back on leave — a small, deliberately subtle "magnetic" pull.
// Inert (x/y never move off 0) whenever `enabled` is false, so it's safe to
// wire up unconditionally and just gate the effect.
function useMagnetic(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SPRING.hover);
  const springY = useSpring(y, SPRING.hover);

  function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
    if (!enabled) return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set(((e.clientX - rect.left - rect.width / 2) / rect.width) * MAGNETIC_STRENGTH);
    y.set(((e.clientY - rect.top - rect.height / 2) / rect.height) * MAGNETIC_STRENGTH);
  }
  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return { ref, style: { x: springX, y: springY }, handleMouseMove, handleMouseLeave };
}

// Soft glow that tracks the cursor within the hero — a quiet "spotlight"
// micro-interaction, not a decoration that competes with the copy. Only
// wired up on fine-pointer devices, outside prefers-reduced-motion.
function useCursorSpotlight(containerRef: RefObject<HTMLElement | null>, enabled: boolean) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  useEffect(() => {
    if (!enabled) return;
    const el = containerRef.current;
    if (!el) return;
    function handleMove(e: MouseEvent) {
      const rect = el!.getBoundingClientRect();
      x.set(e.clientX - rect.left);
      y.set(e.clientY - rect.top);
    }
    el.addEventListener('mousemove', handleMove);
    return () => el.removeEventListener('mousemove', handleMove);
  }, [enabled, containerRef, x, y]);

  return { x, y };
}

function CategoryTeaserSkeleton() {
  return (
    <div className="svc-card" style={{ cursor: 'default', width: '100%' }}>
      <Skeleton height={undefined} radius={0} style={{ aspectRatio: '5/3', width: '100%' }} />
      <div className="svc-card-body">
        <Skeleton width="55%" height={14} />
        <Skeleton width="85%" height={11} style={{ marginTop: 8 }} />
      </div>
    </div>
  );
}

function TopRatedCardSkeleton() {
  return (
    <div className="card" style={{ padding: 18 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
        <Skeleton width={44} height={44} radius={12} />
        <div style={{ flex: 1 }}>
          <Skeleton width="65%" height={14} style={{ marginBottom: 6 }} />
          <Skeleton width="45%" height={11} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <Skeleton width={70} height={12} />
        <Skeleton width={60} height={12} />
      </div>
      <Skeleton width="100%" height={36} radius={10} />
    </div>
  );
}

function TestimonialSkeleton() {
  return (
    <div className="card testimonial-card">
      <Skeleton width={22} height={22} radius={6} />
      <Skeleton width="100%" height={12} />
      <Skeleton width="70%" height={12} />
      <div className="testimonial-head" style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <div className="testimonial-head">
          <Skeleton width={32} height={32} radius={9} />
          <Skeleton width={80} height={12} />
        </div>
        <Skeleton width={50} height={12} />
      </div>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const glowRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideLoaded, setSlideLoaded] = useState(false);
  const [slidesPaused, setSlidesPaused] = useState(false);
  const [finePointer] = useState(() => window.matchMedia('(pointer: fine)').matches);
  const slideResumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const microInteractionsEnabled = !reduceMotion && finePointer;
  const magnetic = useMagnetic(microInteractionsEnabled);
  const spotlight = useCursorSpotlight(heroSectionRef, microInteractionsEnabled);

  useEffect(() => {
    Promise.all([api.getCategories(), api.getTailors(), api.getReviews()]).then(([cats, tls, revs]) => {
      setCategories(cats);
      setTailors(tls);
      setReviews(revs);
      setDataLoading(false);
    });
  }, []);

  // Layered parallax depth — the ambient glow drifts at a different rate than
  // the full-bleed background photo as the hero scrolls past, which is what
  // actually reads as "depth" rather than everything moving as one flat
  // plane. Foreground copy is left alone. Skipped under prefers-reduced-motion.
  useEffect(() => {
    if (reduceMotion) return;
    const ctx = gsap.context(() => {
      const scrollTrigger = { trigger: '.hero-full', start: 'top top', end: 'bottom top', scrub: 0.6 };
      gsap.to(glowRef.current, { y: 60, ease: 'none', scrollTrigger });
      gsap.to(heroBgRef.current, { y: 50, ease: 'none', scrollTrigger });
    });
    return () => ctx.revert();
  }, [reduceMotion]);

  // Hero photo carousel — auto-advances every 3s. Any click on it pauses
  // the auto-advance, then resumes 5s after that last click. Stopped
  // entirely under prefers-reduced-motion (manual dot clicks still work).
  useEffect(() => {
    if (reduceMotion || slidesPaused) return;
    const timer = setInterval(() => {
      setSlideIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, HERO_SLIDE_INTERVAL);
    return () => clearInterval(timer);
  }, [reduceMotion, slidesPaused]);

  useEffect(() => {
    return () => {
      if (slideResumeTimer.current) clearTimeout(slideResumeTimer.current);
    };
  }, []);

  // Each incoming slide starts soft-blurred again until its own onLoad fires
  // — cached slides sharpen almost instantly, but a slow first load never
  // shows a half-decoded image.
  useEffect(() => {
    setSlideLoaded(false);
  }, [slideIndex]);

  function pauseSlidesThenResume() {
    setSlidesPaused(true);
    if (slideResumeTimer.current) clearTimeout(slideResumeTimer.current);
    slideResumeTimer.current = setTimeout(() => setSlidesPaused(false), HERO_SLIDE_RESUME_DELAY);
  }

  const avgRating = tailors.length
    ? (tailors.reduce((s, t) => s + t.rating, 0) / tailors.length).toFixed(1)
    : '—';
  const featured = [...tailors].sort((a, b) => b.rating - a.rating).slice(0, 3);
  const testimonials = reviews.filter((r) => r.role === 'customer').slice(0, 3);

  function goToCategory(slug: string) {
    navigate(`/booking/service/${slug}`);
  }

  function scrollToNext(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <>
      {/* ================= Section 1 — Introduce Stitchera ================= */}
      <section className="hero-full" id="intro" ref={heroSectionRef}>
        {/* Full-bleed background photo carousel — the hero's entire stage,
            not a boxed-in card. Text sits on top of it via the scrim below. */}
        <div className="hero-bg-carousel" ref={heroBgRef} onClick={pauseSlidesThenResume}>
          {!slideLoaded && <span className="skeleton img-shimmer-placeholder" aria-hidden="true" />}
          <AnimatePresence initial={false} mode="popLayout">
            {/* The slide-transition animation lives on this motion.div;
                the actual <img> underneath is a plain DOM element so its
                onLoad reliably fires (Framer's motion.img did not
                forward load events consistently here — confirmed by
                comparing against the plain <img>-based ImageWithShimmer
                elsewhere on this same page, which load-detects fine). */}
            <motion.div
              key={slideIndex}
              className="hero-bg-slide"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: DURATION.slow, ease: EASE.out }}
            >
              <img
                src={HERO_SLIDES[slideIndex].src}
                alt={HERO_SLIDES[slideIndex].alt}
                className={'hero-bg-img blur-reveal' + (slideLoaded || reduceMotion ? ' loaded' : '')}
                loading="eager"
                decoding="async"
                onLoad={() => setSlideLoaded(true)}
              />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="hero-bg-scrim" aria-hidden="true" />

        <div className="hero-full-glow" ref={glowRef} />
        <motion.div className="hero-spotlight" style={{ x: spotlight.x, y: spotlight.y }} aria-hidden="true" />

        <div className="hero-full-inner">
          <div className="hero-full-content">
            <motion.div initial={reduceMotion ? 'visible' : 'hidden'} animate="visible" variants={heroStagger}>
              <motion.p className="eyebrow" variants={heroItem}>Stitchera · Kanpur</motion.p>
            </motion.div>

            <TextReveal
              as="h1"
              by="line"
              className="hero-full-title"
              text={['Tailoring, finally', 'at your doorstep.']}
            />

            <motion.div initial={reduceMotion ? 'visible' : 'hidden'} animate="visible" variants={heroStagger}>
              <motion.p className="hero-full-sub" variants={heroItem}>
                Every order is handled by a verified tailor, picked up at your door,
                tracked start to finish, and finished the way it should be — with care, not shortcuts.
              </motion.p>
              <motion.div className="hero-full-ctas" variants={heroItem}>
                <motion.div
                  ref={magnetic.ref}
                  className="hero-magnetic"
                  style={magnetic.style}
                  onMouseMove={magnetic.handleMouseMove}
                  onMouseLeave={magnetic.handleMouseLeave}
                >
                  <MotionNavLink to="/services" className="btn btn-primary" {...buttonHoverMotion}>
                    Book Your Stitch <ArrowRight size={16} />
                  </MotionNavLink>
                </motion.div>
                <button type="button" className="btn btn-ghost" onClick={() => scrollToNext('how-it-works')}>
                  See how it works
                </button>
              </motion.div>
            </motion.div>
          </div>
        </div>

        <div className="hero-carousel-dots" role="tablist" aria-label="Hero photo">
          {HERO_SLIDES.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              aria-selected={i === slideIndex}
              aria-label={`Show photo ${i + 1} of ${HERO_SLIDES.length}`}
              className={'hero-carousel-dot' + (i === slideIndex ? ' active' : '')}
              onClick={(e) => { e.stopPropagation(); setSlideIndex(i); pauseSlidesThenResume(); }}
            />
          ))}
        </div>
      </section>

      <main className="page">
        {/* ================= Section 2 — How booking works ================= */}
        <section id="how-it-works" style={{ paddingTop: 24 }}>
          <ChapterReveal>
            <p className="eyebrow">How It Works</p>
            <h2 className="chapter-heading">From your door to your closet, in five steps.</h2>
            <p className="chapter-body">
              No showroom visits, no guesswork. Book a service and we handle the pickup,
              the stitching and the delivery — you just wait for the knock at your door.
            </p>
          </ChapterReveal>

          <Reveal className="flow-row" style={{ marginTop: 36 }}>
            <div className="flow-node"><span className="num">01</span><div className="label">Choose a service</div><div className="detail">Pick a category, see price &amp; delivery time</div></div>
            <div className="stitch"></div>
            <div className="flow-node"><span className="num">02</span><div className="label">Schedule pickup</div><div className="detail">Address, date &amp; time, garment details</div></div>
            <div className="stitch"></div>
            <div className="flow-node"><span className="num">03</span><div className="label">Pay &amp; confirm</div><div className="detail">Advance now, balance on delivery</div></div>
            <div className="stitch"></div>
            <div className="flow-node"><span className="num">04</span><div className="label">We handle it</div><div className="detail">Pickup, tailor match &amp; stitching — behind the scenes</div></div>
            <div className="stitch"></div>
            <div className="flow-node"><span className="num">05</span><div className="label">Delivered</div><div className="detail">Leave a review, earn a referral code</div></div>
          </Reveal>

          <div className="section-head" style={{ marginTop: 56 }}>
            <span className="icon-badge"><Camera size={15} /></span>
            <h2 className="sub-title" style={{ margin: 0 }}>A peek behind the process</h2>
          </div>
          <div className="grid grid-4" style={{ marginBottom: 48 }}>
            {PROCESS_PHOTOS.map((p, i) => (
              <Reveal key={p.src} delay={i * 80}>
                <figure className="process-photo">
                  <ImageReveal src={p.src} alt={p.alt} className="process-photo-frame" imgClassName="process-photo-img" />
                  <figcaption className="process-photo-caption">{p.caption}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>

          <div className="section-head">
            <span className="icon-badge"><Scissors size={15} /></span>
            <h2 className="sub-title" style={{ margin: 0 }}>Or jump straight to a category</h2>
          </div>
          <div className="grid grid-4">
            {dataLoading && Array.from({ length: 4 }).map((_, i) => <CategoryTeaserSkeleton key={i} />)}
            {!dataLoading && categories.map((c, i) => {
              const conf = CATEGORY_ICON[c.slug] ?? CATEGORY_ICON.stitching;
              return (
                <Reveal key={c.id} delay={i * 80} style={{ width: '100%' }}>
                  <ServiceCard
                    name={c.name}
                    blurb={c.blurb}
                    icon={conf.icon}
                    tone={conf.fg}
                    bg={conf.bg}
                    variant={i}
                    compact
                    onClick={() => goToCategory(c.slug)}
                    style={{ width: '100%' }}
                  />
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ================= Section 3 — Build trust ================= */}
        <section className="craft" id="trust">
          <ChapterReveal>
            <p className="eyebrow center">Why Trust Stitchera</p>
            <h2 className="craft-heading">
              We treat every garment like it's the only one that matters.
            </h2>
            <p className="craft-body">
              No commodity tailoring, no rushed stitching. Verified tailors, careful hands,
              and a disciplined process from pickup to press — because a good fit deserves
              to be taken seriously.
            </p>
          </ChapterReveal>
          <Reveal delay={120} className="craft-stats">
            <div className="craft-stat">
              <div className="value">{tailors.length || '—'}</div>
              <div className="label">Verified tailors</div>
            </div>
            <div className="craft-stat">
              <div className="value">★ {avgRating}</div>
              <div className="label">Average rating</div>
            </div>
            <div className="craft-stat">
              <div className="value">{FREE_BOOKINGS}</div>
              <div className="label">Free first bookings</div>
            </div>
            <div className="craft-stat">
              <div className="value">100%</div>
              <div className="label">Doorstep, tracked</div>
            </div>
          </Reveal>
        </section>

        {/* ================= Section 4 — Show tailoring quality ================= */}
        <section id="quality">
          <ChapterReveal>
            <p className="eyebrow">Quality, Not Guesswork</p>
            <h2 className="chapter-heading">Every order passes a real quality check before it ships.</h2>
            <p className="chapter-body">
              Our city team inspects stitching, fit and finish before anything is packed for delivery —
              a real checkpoint in every order's journey, not just a rating average.
            </p>
          </ChapterReveal>

          <div className="section-head">
            <span className="icon-badge"><PackageCheck size={15} /></span>
            <h2 className="sub-title" style={{ margin: 0 }}>Top rated this week</h2>
          </div>
          {dataLoading && (
            <div className="grid grid-3">
              {Array.from({ length: 3 }).map((_, i) => <TopRatedCardSkeleton key={i} />)}
            </div>
          )}
          {!dataLoading && featured.length > 0 && (
            <div className="grid grid-3">
              {featured.map((t, i) => (
                <Reveal key={t.id} delay={i * 90} className="card card-hover" style={{ padding: 18 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                    <span className="avatar" style={{ background: AVATAR_BG[i % AVATAR_BG.length] }}>{initials(t.name)}</span>
                    <div>
                      <div style={{ fontFamily: 'var(--disp)', fontWeight: 700, color: 'var(--indigo)', fontSize: 14.5 }}>{t.shop}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{t.area}, {t.city}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span className="mono" style={{ fontSize: 13, color: 'var(--thread)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Star size={13} fill="var(--thread)" /> {t.rating.toFixed(1)} ({t.reviews_count})
                    </span>
                    <span className="mono" style={{ fontSize: 13 }}>from {rupees(t.price_from)}</span>
                  </div>
                  <button className="btn btn-primary btn-block" onClick={() => navigate(`/booking/service/${t.specialties[0] ?? ''}`)}>
                    View service
                  </button>
                </Reveal>
              ))}
            </div>
          )}
        </section>

        {/* ================= Section 5 — Customer testimonials ================= */}
        <section id="testimonials">
          <ChapterReveal>
            <p className="eyebrow">What Customers Say</p>
            <h2 className="chapter-heading" style={{ fontSize: 'clamp(22px,3vw,30px)' }}>Real fittings, real feedback.</h2>
          </ChapterReveal>
          {dataLoading && (
            <div className="grid grid-3" style={{ marginTop: 28 }}>
              {Array.from({ length: 3 }).map((_, i) => <TestimonialSkeleton key={i} />)}
            </div>
          )}
          {!dataLoading && testimonials.length > 0 && (
            <div className="grid grid-3" style={{ marginTop: 28 }}>
              {testimonials.map((r, i) => (
                <Reveal key={r.id} delay={i * 90} className="card testimonial-card">
                  <Quote size={22} style={{ color: 'var(--marigold)' }} fill="var(--marigold)" />
                  <p style={{ fontSize: 13.5, lineHeight: 1.55, margin: 0, color: 'var(--ink)' }}>{r.body}</p>
                  <div className="testimonial-head" style={{ justifyContent: 'space-between' }}>
                    <div className="testimonial-head">
                      <span className="avatar avatar-sm" style={{ background: AVATAR_BG[i % AVATAR_BG.length] }}>{initials(r.author)}</span>
                      <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--indigo)' }}>{r.author}</span>
                    </div>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--marigold)' }}>{'★'.repeat(r.rating)}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </section>

        {/* ================= Section 6 — CTA ================= */}
        <section id="cta">
          <Reveal className="cta-banner">
            <span className="cta-icon"><Sparkles size={24} /></span>
            <h2>Ready to book your first stitch?</h2>
            <p>Free for your first {FREE_BOOKINGS} bookings — no subscription required.</p>
            <MotionNavLink
              to="/services"
              className="btn btn-primary"
              {...(reduceMotion ? {} : buttonHoverMotion)}
            >
              Get started <ArrowRight size={16} />
            </MotionNavLink>
          </Reveal>

          <Reveal className="partner-strip" delay={80}>
            <span className="icon-badge"><ShieldCheck size={15} /></span>
            <p>Tailor by trade, or have a bike and some spare hours? Join the network.</p>
            <div className="partner-strip-links">
              <NavLink to="/join/tailor">Register as a Tailor — ₹199</NavLink>
              <NavLink to="/join/delivery">Register as a Delivery Partner — ₹79</NavLink>
            </div>
          </Reveal>
        </section>
      </main>
    </>
  );
}
