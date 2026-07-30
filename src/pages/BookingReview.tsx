import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, CalendarClock, Shirt, Ruler } from 'lucide-react';
import { useApp } from '../state/useApp';
import { useBookingGuard } from '../state/useBookingGuard';
import { computeQuote, rupees, ASSUMED_PICKUP_DISTANCE_KM } from '../lib/pricing';
import { SLOT_LABEL, friendlyDate } from '../lib/dates';
import BookingProgress from '../components/BookingProgress';
import { stepLabel } from '../lib/bookingSteps';

function Row({ icon: Icon, label, value, editTo }: { icon: typeof MapPin; label: string; value: string; editTo?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px dashed var(--gray-300)' }}>
      <span className="icon-badge" style={{ background: 'var(--charcoal-dim)', color: 'var(--charcoal)', flexShrink: 0 }}><Icon size={15} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="muted" style={{ fontSize: 11 }}>{label}</div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--charcoal)', marginTop: 2 }}>{value}</div>
      </div>
      {editTo && (
        <Link to={editTo} className="tb-link" style={{ color: 'var(--gold)', flexShrink: 0, fontSize: 12.5 }}>
          Edit
        </Link>
      )}
    </div>
  );
}

export default function BookingReview() {
  const navigate = useNavigate();
  const ready = useBookingGuard('/booking/review');
  const { bookingDraft, addresses } = useApp();

  if (!ready) return null;

  const address = addresses.find((a) => a.id === bookingDraft.addressId);
  const quote = computeQuote({ serviceCharge: bookingDraft.serviceCharge, distanceKm: ASSUMED_PICKUP_DISTANCE_KM });

  return (
    <main className="page" style={{ maxWidth: 620 }}>
      <p className="eyebrow">{stepLabel('review')} · Review booking</p>
      <h1 className="page-title">Review before you confirm</h1>
      <p className="page-desc">Check everything below — you can go back to change anything before paying.</p>

      <BookingProgress current="review" />

      <div className="card" style={{ padding: '4px 18px', marginBottom: 20 }}>
        <Row
          icon={Shirt} label="Service" value={bookingDraft.serviceName ?? '—'}
          editTo={bookingDraft.categorySlug ? `/booking/service/${bookingDraft.categorySlug}` : undefined}
        />
        <Row
          icon={MapPin} label="Pickup address"
          value={address ? `${address.line1}, ${address.area}, ${address.city} — ${address.pincode}` : 'Not selected'}
          editTo="/booking/address"
        />
        <Row
          icon={CalendarClock} label="Pickup time"
          value={bookingDraft.pickupDate && bookingDraft.pickupSlot ? `${friendlyDate(bookingDraft.pickupDate)} · ${SLOT_LABEL[bookingDraft.pickupSlot]}` : 'Not selected'}
          editTo="/booking/schedule"
        />
        <Row
          icon={Ruler} label="Garment"
          value={`${bookingDraft.fabricType || 'Fabric TBD'} · Qty ${bookingDraft.quantity}${bookingDraft.hasReferenceImage ? ' · 📎 reference image attached' : ''}`}
          editTo="/booking/garment"
        />
      </div>

      {bookingDraft.notes && (
        <div className="note-box" style={{ marginBottom: 20 }}>
          <b>Notes:</b> {bookingDraft.notes}
        </div>
      )}

      <div className="card" style={{ padding: '14px 16px', marginBottom: 24 }}>
        <h4 style={{ margin: '0 0 10px', fontFamily: 'var(--disp)', fontSize: 14, color: 'var(--indigo)' }}>Estimated price</h4>
        {quote.lines.map((l) => (
          <div key={l.key} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0' }}>
            <span className="muted">{l.label}</span>
            <span className="mono">{rupees(l.amount)}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, padding: '10px 0 0', borderTop: '1px dashed var(--line)', marginTop: 4 }}>
          <span>Total (estimate)</span>
          <span className="mono">{rupees(quote.total)}</span>
        </div>
        <p className="muted" style={{ fontSize: 11, marginTop: 8 }}>Delivery charge is estimated and finalized once a pickup executive is assigned to your address.</p>
      </div>

      <button className="btn btn-primary btn-block" onClick={() => navigate('/booking/payment')}>
        Confirm Booking <ArrowRight size={16} />
      </button>
    </main>
  );
}
