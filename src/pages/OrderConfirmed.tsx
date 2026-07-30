import { useEffect } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, CalendarClock, Truck, MapPin, Wallet } from 'lucide-react';
import { useApp } from '../state/useApp';
import { rupees } from '../lib/pricing';
import { SLOT_WINDOW, friendlyDate, estimatedDeliveryIso } from '../lib/dates';
import { DURATION, DELAY, EASE } from '../lib/motion/tokens';
import TrackingChecklist from '../components/TrackingChecklist';

// A small once-only celebratory burst around the success icon — on-brand
// gold/charcoal dots rather than generic rainbow confetti, and skipped
// entirely under prefers-reduced-motion.
const BURST_DOTS = [
  { x: -36, y: -26, size: 8, color: 'var(--gold-light)' },
  { x: 32, y: -30, size: 6, color: 'var(--charcoal-soft)' },
  { x: -42, y: 16, size: 7, color: 'var(--charcoal-soft)' },
  { x: 40, y: 18, size: 9, color: 'var(--gold-light)' },
  { x: 2, y: -46, size: 6, color: 'var(--gold)' },
  { x: -4, y: 42, size: 7, color: 'var(--gold)' },
];

function SuccessIcon() {
  const reduceMotion = useReducedMotion();
  return (
    <span className="confirm-icon-wrap">
      <motion.span
        className="icon-badge confirm-icon"
        initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: DURATION.slow, ease: EASE.out }}
      >
        <CheckCircle2 size={28} />
      </motion.span>
      {!reduceMotion && BURST_DOTS.map((d, i) => (
        <motion.span
          key={i}
          className="confirm-burst-dot"
          style={{ width: d.size, height: d.size, background: d.color, marginLeft: -d.size / 2, marginTop: -d.size / 2 }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: d.x, y: d.y, opacity: [0, 1, 0], scale: 1 }}
          transition={{ duration: DURATION.slower, delay: DELAY.textStagger * i + 0.15, ease: EASE.out }}
        />
      ))}
    </span>
  );
}

function Row({ icon: Icon, label, value, sub }: { icon: typeof MapPin; label: string; value: string; sub?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, fontSize: 13, padding: '10px 0', borderBottom: '1px dashed var(--line)' }}>
      <span className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}><Icon size={14} /> {label}</span>
      <span style={{ fontWeight: 600, textAlign: 'right' }}>
        {value}
        {sub && <div className="muted" style={{ fontWeight: 400, fontSize: 11.5, marginTop: 2 }}>{sub}</div>}
      </span>
    </div>
  );
}

export default function OrderConfirmed() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { orders, clearBookingDraft } = useApp();

  useEffect(() => {
    clearBookingDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const order = orders.find((o) => o.id === orderId);
  if (!order) return <Navigate to="/orders" replace />;

  const deliveryIso = estimatedDeliveryIso(order.pickupDate);

  return (
    <main className="page center" style={{ maxWidth: 560 }}>
      <div className="card" style={{ padding: '36px 28px', textAlign: 'center' }}>
        <SuccessIcon />
        <p className="eyebrow" style={{ textAlign: 'center' }}>Booking successful</p>
        <h1 className="page-title" style={{ fontSize: 26 }}>Order Confirmed!</h1>
        <p className="page-desc" style={{ margin: '0 auto 24px' }}>
          We've notified the city office — a pickup executive will be assigned shortly.
        </p>

        <div className="stack-sm" style={{ textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '10px 0', borderBottom: '1px dashed var(--line)' }}>
            <span className="muted">Order ID</span>
            <span className="mono" style={{ fontWeight: 700, color: 'var(--indigo)' }}>#{order.id.slice(0, 8)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '10px 0', borderBottom: '1px dashed var(--line)' }}>
            <span className="muted">Service</span>
            <span style={{ fontWeight: 600 }}>{order.serviceName}</span>
          </div>
          <Row
            icon={CalendarClock}
            label="Pickup"
            value={order.pickupDate ? friendlyDate(order.pickupDate) : '—'}
            sub={order.pickupSlot ? SLOT_WINDOW[order.pickupSlot] : undefined}
          />
          {order.addressLine && <Row icon={MapPin} label="Address" value={order.addressLine} />}
          <Row
            icon={Truck}
            label="Estimated delivery"
            value={deliveryIso ? friendlyDate(deliveryIso) : '—'}
            sub={order.pickupSlot ? SLOT_WINDOW[order.pickupSlot] : undefined}
          />
          <Row icon={Wallet} label="Total" value={rupees(order.quote.total)} sub={`${rupees(order.quote.advanceDue)} paid now · ${rupees(order.quote.total - order.quote.advanceDue)} on delivery`} />
        </div>

        <div className="stack-sm" style={{ marginTop: 24 }}>
          <button className="btn btn-primary btn-block booking-btn-lg" onClick={() => navigate('/orders')}>Track Order</button>
          <button className="btn btn-ghost btn-block booking-btn-lg" onClick={() => navigate('/')}>Go to Dashboard</button>
        </div>
      </div>

      <div className="card" style={{ padding: '22px 24px', marginTop: 20, textAlign: 'left' }}>
        <h4 style={{ margin: '0 0 4px', fontFamily: 'var(--disp)', fontSize: 14.5, color: 'var(--indigo)' }}>Order status</h4>
        <p className="muted" style={{ fontSize: 12, margin: '0 0 4px' }}>Updates automatically as your order moves through pickup, stitching and delivery.</p>
        <TrackingChecklist order={order} />
      </div>
    </main>
  );
}
