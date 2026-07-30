import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sun, Sunset, Moon } from 'lucide-react';
import { useApp } from '../state/useApp';
import { useBookingGuard } from '../state/useBookingGuard';
import { SLOT_WINDOW, SLOT_CAPACITY } from '../lib/dates';
import BookingProgress from '../components/BookingProgress';
import { stepLabel } from '../lib/bookingSteps';

const SLOTS = [
  { key: 'morning', label: 'Morning', detail: SLOT_WINDOW.morning, icon: Sun },
  { key: 'afternoon', label: 'Afternoon', detail: SLOT_WINDOW.afternoon, icon: Sunset },
  { key: 'evening', label: 'Evening', detail: SLOT_WINDOW.evening, icon: Moon },
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookingSchedule() {
  const navigate = useNavigate();
  const ready = useBookingGuard('/booking/schedule');
  const { bookingDraft, updateBookingDraft, orders } = useApp();

  const [date, setDate] = useState(bookingDraft.pickupDate ?? todayIso());
  const [slot, setSlot] = useState(bookingDraft.pickupSlot ?? '');

  // Remaining capacity per slot for the chosen date — an approximation of
  // "reserve the slot so two customers can't book the same capacity"
  // (architecture v1 journey §5), derived from this session's own orders
  // since there's no live pickup-partner roster yet (see SLOT_CAPACITY).
  const remaining = useMemo(() => {
    const counts: Record<string, number> = { morning: 0, afternoon: 0, evening: 0 };
    for (const o of orders) {
      if (o.pickupDate === date && o.pickupSlot && o.status !== 'cancelled') {
        counts[o.pickupSlot] = (counts[o.pickupSlot] ?? 0) + 1;
      }
    }
    return Object.fromEntries(SLOTS.map((s) => [s.key, Math.max(0, SLOT_CAPACITY - (counts[s.key] ?? 0))]));
  }, [orders, date]);

  // If the date changes and the currently-selected slot is now full for that
  // date, drop the selection rather than silently carrying forward a slot
  // the customer can no longer actually have.
  useEffect(() => {
    if (slot && remaining[slot] <= 0) setSlot('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  if (!ready) return null;

  function proceed() {
    if (!date || !slot || remaining[slot] <= 0) return;
    updateBookingDraft({ pickupDate: date, pickupSlot: slot });
    navigate('/booking/garment');
  }

  return (
    <main className="page" style={{ maxWidth: 560 }}>
      <p className="eyebrow">{stepLabel('schedule')} · Pickup schedule</p>
      <h1 className="page-title">When should we pick up?</h1>
      <p className="page-desc">Choose a date and a time window — the assigned pickup executive will arrive within that slot.</p>

      <BookingProgress current="schedule" />

      <div className="field">
        <label>Pickup date</label>
        <input className="input" type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className="field">
        <label>Time slot</label>
        <div className="grid grid-3" style={{ gap: 10 }}>
          {SLOTS.map((s) => {
            const left = remaining[s.key] ?? SLOT_CAPACITY;
            const full = left <= 0;
            const low = !full && left <= 1;
            return (
              <button
                key={s.key}
                type="button"
                className={'card card-hover' + (full ? ' booking-slot-full' : '')}
                style={{
                  padding: '16px 12px', textAlign: 'center', cursor: full ? 'not-allowed' : 'pointer',
                  border: slot === s.key ? '1.5px solid var(--marigold)' : '1px solid var(--line)',
                }}
                onClick={() => !full && setSlot(s.key)}
                disabled={full}
                aria-disabled={full}
              >
                <s.icon size={20} style={{ color: 'var(--indigo)', marginBottom: 6 }} />
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--indigo)' }}>{s.label}</div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{s.detail}</div>
                <div className={'booking-slot-capacity' + (low ? ' low' : '')}>
                  {full ? 'Fully booked' : `${left} spot${left === 1 ? '' : 's'} left`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <button className="btn btn-primary btn-block" style={{ marginTop: 8 }} onClick={proceed} disabled={!date || !slot || remaining[slot] <= 0}>
        Continue <ArrowRight size={16} />
      </button>
    </main>
  );
}
