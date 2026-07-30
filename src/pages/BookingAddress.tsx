import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Plus, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useApp } from '../state/useApp';
import { useBookingGuard } from '../state/useBookingGuard';
import BookingProgress from '../components/BookingProgress';
import { stepLabel } from '../lib/bookingSteps';
import { SERVICE_CITY, isInServiceArea } from '../lib/serviceArea';

export default function BookingAddress() {
  const navigate = useNavigate();
  const ready = useBookingGuard('/booking/address');
  const { addresses, addAddress, bookingDraft, updateBookingDraft } = useApp();

  const [selectedId, setSelectedId] = useState<string | null>(bookingDraft.addressId ?? addresses[0]?.id ?? null);
  const [adding, setAdding] = useState(addresses.length === 0);
  const [label, setLabel] = useState('Home');
  const [line1, setLine1] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Kanpur');
  const [pincode, setPincode] = useState('');
  const [addressError, setAddressError] = useState(false);
  const outOfArea = city.trim().length > 0 && !isInServiceArea(city);

  if (!ready) return null;

  function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!line1.trim() || !area.trim() || !pincode.trim()) {
      setAddressError(true);
      setTimeout(() => setAddressError(false), 1600);
      return;
    }
    if (!isInServiceArea(city)) return;
    const addr = addAddress({ label: label.trim() || 'Address', line1: line1.trim(), area: area.trim(), city: city.trim() || 'Kanpur', pincode: pincode.trim() });
    // Saving a new address is the only meaningful action on this screen once
    // the form is open — folding "continue" into it removes a redundant tap
    // rather than making the user confirm a selection that's already obvious.
    updateBookingDraft({ addressId: addr.id });
    navigate('/booking/schedule');
  }

  function proceed() {
    if (!selectedId) return;
    updateBookingDraft({ addressId: selectedId });
    navigate('/booking/schedule');
  }

  return (
    <main className="page" style={{ maxWidth: 620 }}>
      <p className="eyebrow">{stepLabel('address')} · Address</p>
      <h1 className="page-title">Where should we pick up from?</h1>
      <p className="page-desc">Pick a saved address or add a new one for this order.</p>
      <div className="svd-info-row" style={{ margin: '0 0 18px' }}>
        <span className="svd-info-badge"><ShieldCheck size={14} /> Currently serving {SERVICE_CITY} only</span>
      </div>

      <BookingProgress current="address" />

      {addresses.length > 0 && !adding && (
        <div className="stack-sm" style={{ marginBottom: 16 }}>
          {addresses.map((a) => (
            <label
              key={a.id}
              className="card booking-radio-row"
              style={{
                display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer',
                border: selectedId === a.id ? '1.5px solid var(--gold-light)' : '1px solid var(--gray-300)',
              }}
            >
              <input type="radio" className="radio-dot" name="address" checked={selectedId === a.id} onChange={() => setSelectedId(a.id)} />
              <span className="icon-badge" style={{ background: 'var(--charcoal-dim)', color: 'var(--charcoal)' }}><MapPin size={16} /></span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--charcoal)' }}>{a.label}</div>
                <div className="muted" style={{ fontSize: 12 }}>{a.line1}, {a.area}, {a.city} — {a.pincode}</div>
              </div>
            </label>
          ))}
        </div>
      )}

      {!adding ? (
        <button className="btn btn-ghost btn-block booking-btn-lg" style={{ marginBottom: 24 }} onClick={() => setAdding(true)}>
          <Plus size={15} /> Add a new address
        </button>
      ) : (
        <form className="card" style={{ padding: 20, marginBottom: 24 }} onSubmit={saveAddress}>
          <div className="field"><label>Label</label><input className="input booking-input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Home, Office…" /></div>
          <div className="field"><label>House / Street</label><input className="input booking-input" value={line1} onChange={(e) => setLine1(e.target.value)} required /></div>
          <div className="field"><label>Area / Locality</label><input className="input booking-input" value={area} onChange={(e) => setArea(e.target.value)} required /></div>
          <div className="grid grid-2">
            <div className="field"><label>City</label><input className="input booking-input" value={city} onChange={(e) => setCity(e.target.value)} required /></div>
            <div className="field"><label>Pincode</label><input className="input booking-input" value={pincode} onChange={(e) => setPincode(e.target.value)} required /></div>
          </div>
          {outOfArea && (
            <div className="booking-area-warning">
              <AlertTriangle size={16} />
              <span>We only operate in {SERVICE_CITY} right now — we can't schedule a pickup for {city.trim()} yet. We're expanding soon.</span>
            </div>
          )}
          <button
            className={'btn btn-primary btn-block booking-btn-lg' + (addressError ? ' btn-error' : '')}
            type="submit"
            disabled={outOfArea}
          >
            {addressError ? 'Fill in the required fields' : <>Save &amp; continue <ArrowRight size={16} /></>}
          </button>
          {addresses.length > 0 && (
            <button type="button" className="tb-link" style={{ justifyContent: 'center', width: '100%', marginTop: 12, color: 'var(--gray-500)' }} onClick={() => setAdding(false)}>
              Cancel
            </button>
          )}
        </form>
      )}

      {!adding && (
        <button className="btn btn-primary btn-block booking-btn-lg" onClick={proceed} disabled={!selectedId}>
          Continue <ArrowRight size={16} />
        </button>
      )}
    </main>
  );
}
