import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Wallet, Banknote } from 'lucide-react';
import { computeQuote, rupees, ASSUMED_PICKUP_DISTANCE_KM } from '../lib/pricing';
import type { PaymentMethod, Tailor } from '../lib/types';
import { api } from '../lib/api';
import { useApp } from '../state/useApp';
import { useBookingGuard } from '../state/useBookingGuard';
import { assignTailor } from '../lib/matching';
import BookingProgress from '../components/BookingProgress';
import { stepLabel } from '../lib/bookingSteps';
import Skeleton from '../components/Skeleton';

const PAYMENT_METHODS: { key: PaymentMethod; label: string; detail: string; icon: typeof Wallet }[] = [
  { key: 'online', label: 'Pay online now', detail: 'Card, UPI or wallet', icon: Wallet },
  { key: 'cod', label: 'Cash / scanner on delivery', detail: 'Pay the pickup executive', icon: Banknote },
];

const ROUTE_LABEL: Record<string, string> = {
  company: '→ Company account',
  tailor: '→ Tailor payout',
  delivery: '→ Delivery partner payout',
};

export default function Checkout() {
  const navigate = useNavigate();
  const ready = useBookingGuard('/booking/payment');
  const { needsSubscription, bookingsRemainingFree, placeOrder, bookingDraft, updateBookingDraft, addresses, registeredTailors, orders } = useApp();
  const [method, setMethod] = useState<PaymentMethod>(bookingDraft.paymentMethod);
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState(false);
  const [tailors, setTailors] = useState<Tailor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getTailors().then((t) => {
      setTailors(t);
      setLoading(false);
    });
  }, []);

  if (!ready) return null;
  if (loading) {
    return (
      <main className="page" style={{ maxWidth: 620 }}>
        <Skeleton width={90} height={12} style={{ marginBottom: 10 }} />
        <Skeleton width="50%" height={26} style={{ marginBottom: 24 }} />
        {[0, 1, 2].map((i) => (
          <div key={i} className="card" style={{ padding: 20, marginBottom: 16 }}>
            <Skeleton width="35%" height={14} style={{ marginBottom: 14 }} />
            <Skeleton width="100%" height={13} style={{ marginBottom: 10 }} />
            <Skeleton width="80%" height={13} />
          </div>
        ))}
      </main>
    );
  }

  const address = addresses.find((a) => a.id === bookingDraft.addressId);
  const quote = computeQuote({ serviceCharge: bookingDraft.serviceCharge, distanceKm: ASSUMED_PICKUP_DISTANCE_KM });
  const serviceAdvance = Math.round(quote.serviceCharge * quote.advancePct);
  const balanceOnDelivery = quote.total - quote.advanceDue;

  function selectMethod(m: PaymentMethod) {
    setMethod(m);
    updateBookingDraft({ paymentMethod: m });
  }

  function confirm() {
    if (needsSubscription || placing) return;
    setPlacing(true);
    setOrderError(false);
    // assignTailor/placeOrder are synchronous local-state writes — without
    // this brief delay the "Placing order…" state would resolve within the
    // same tick and the loading feedback would never actually be visible.
    setTimeout(() => {
      try {
        const tailor = assignTailor([...tailors, ...registeredTailors], {
          categorySlug: bookingDraft.categorySlug,
          customerArea: address?.area,
          customerCity: address?.city,
          orders,
        });
        const order = placeOrder({
          tailorId: tailor?.id ?? 'unassigned',
          tailorName: tailor?.shop ?? 'To be assigned',
          serviceName: bookingDraft.serviceName ?? 'Custom service',
          quote,
          paymentMethod: method,
          measurements: bookingDraft.measurementChoice === 'new' ? bookingDraft.measurements : bookingDraft.measurementChoice === 'pickup' ? null : undefined,
          measurementsAtPickup: bookingDraft.measurementChoice === 'pickup',
          fabricType: bookingDraft.fabricType,
          quantity: bookingDraft.quantity,
          notes: bookingDraft.notes,
          addressLine: address ? `${address.line1}, ${address.area}, ${address.city} — ${address.pincode}` : undefined,
          pickupDate: bookingDraft.pickupDate ?? undefined,
          pickupSlot: bookingDraft.pickupSlot ?? undefined,
        });
        // Cleared on the confirmation screen itself, not here — clearing it while this
        // (guarded) page is still mounted would trip its own useBookingGuard and redirect away.
        navigate(`/booking/confirmed/${order.id}`);
      } catch {
        // Real feedback rather than a silently-stuck "Placing order…" button —
        // briefly flashes an error state, then re-enables so the user can retry.
        setPlacing(false);
        setOrderError(true);
        setTimeout(() => setOrderError(false), 1600);
      }
    }, 500);
  }

  return (
    <main className="page" style={{ maxWidth: 720 }}>
      <p className="eyebrow">{stepLabel('payment')} · Payment</p>
      <h1 className="page-title">Confirm &amp; pay</h1>
      <p className="page-desc">{bookingDraft.serviceName}</p>

      <BookingProgress current="payment" />

      {needsSubscription && (
        <div className="note-box" style={{ marginBottom: 24 }}>
          <b>Subscription required:</b> you've used all 3 free bookings.
          Booking #4 onward needs an active plan before checkout can continue.{' '}
          <Link to="/subscriptions" style={{ textDecoration: 'underline' }}>View plans →</Link>
        </div>
      )}
      {!needsSubscription && (
        <p className="muted" style={{ fontSize: 12.5, marginTop: -20, marginBottom: 24 }}>
          {bookingsRemainingFree} of 3 free bookings remaining after this one.
        </p>
      )}

      <div className="card" style={{ padding: 22, marginBottom: 20 }}>
        <h4 style={{ fontFamily: 'var(--disp)', color: 'var(--indigo)', margin: '0 0 14px', fontSize: 15 }}>Charge breakdown</h4>
        {quote.lines.map((l) => (
          <div key={l.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, padding: '8px 0', borderBottom: '1px dashed var(--line)' }}>
            <div>
              <div>{l.label}</div>
              <div className="muted mono" style={{ fontSize: 10.5 }}>{ROUTE_LABEL[l.route]}{l.note ? ` · ${l.note}` : ''}</div>
            </div>
            <span className="mono">{rupees(l.amount)}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700, padding: '12px 0 0' }}>
          <span>Order total</span>
          <span className="mono">{rupees(quote.total)}</span>
        </div>
      </div>

      <div className="card" style={{ padding: 22, marginBottom: 20 }}>
        <h4 style={{ fontFamily: 'var(--disp)', color: 'var(--indigo)', margin: '0 0 6px', fontSize: 15 }}>
          Due now — service advance + platform fees
        </h4>
        <p className="muted" style={{ fontSize: 12.5, margin: '0 0 14px' }}>
          {quote.serviceCharge >= 500
            ? '30% of the service charge is mandatory upfront (₹500+ tier), plus the handling/surge fees, which are always collected at checkout regardless of payment method.'
            : quote.advancePct > 0
              ? '15% of the service charge is due upfront (₹150–₹500 tier), plus the handling/surge fees, always collected at checkout.'
              : 'Below ₹150 service charge, so no advance applies — just the handling/surge fees, always collected at checkout.'}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0', borderBottom: '1px dashed var(--line)' }}>
          <span className="muted">Service advance ({Math.round(quote.advancePct * 100)}%)</span>
          <span className="mono">{rupees(serviceAdvance)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0', borderBottom: '1px dashed var(--line)' }}>
          <span className="muted">Handling charge</span>
          <span className="mono">{rupees(quote.handling)}</span>
        </div>
        {quote.surge > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0', borderBottom: '1px dashed var(--line)' }}>
            <span className="muted">Surge charge</span>
            <span className="mono">{rupees(quote.surge)}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, padding: '10px 0 0' }}>
          <span>Due now</span>
          <span className="mono" style={{ color: 'var(--thread)' }}>{rupees(quote.advanceDue)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 8, color: 'var(--muted)' }}>
          <span>Balance due on delivery</span>
          <span className="mono">{rupees(balanceOnDelivery)}</span>
        </div>
      </div>

      <div className="card" style={{ padding: 22, marginBottom: 24 }}>
        <h4 style={{ fontFamily: 'var(--disp)', color: 'var(--charcoal)', margin: '0 0 14px', fontSize: 15 }}>Payment method</h4>
        <div className="grid grid-2" style={{ gap: 10 }}>
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m.key}
              type="button"
              className="card card-hover"
              style={{
                padding: '16px 14px', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12,
                border: method === m.key ? '1.5px solid var(--gold-light)' : '1px solid var(--gray-300)',
              }}
              onClick={() => selectMethod(m.key)}
            >
              <span className="icon-badge" style={{ background: 'var(--charcoal-dim)', color: 'var(--charcoal)', flexShrink: 0 }}>
                <m.icon size={17} />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--charcoal)' }}>{m.label}</div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{m.detail}</div>
              </div>
            </button>
          ))}
        </div>
        {method === 'cod' && (
          <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>
            Delivery partner collects via in-app scanner, or cash deposited to the company account.
            Tailor &amp; delivery shares are disbursed in real time once delivery is confirmed.
          </p>
        )}
      </div>

      {needsSubscription ? (
        <Link to="/subscriptions" className="btn btn-primary btn-block">
          Subscribe to continue booking
        </Link>
      ) : (
        <button
          className={'btn btn-primary btn-block' + (orderError ? ' btn-error' : '')}
          onClick={confirm}
          disabled={placing}
        >
          {placing && <span className="btn-spinner" aria-hidden="true" />}
          {orderError ? 'Something went wrong — try again' : placing ? 'Placing order…' : `Confirm order · pay ${rupees(quote.advanceDue)}`}
        </button>
      )}
    </main>
  );
}
