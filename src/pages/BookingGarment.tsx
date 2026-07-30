import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Upload, X, ShieldCheck, Ruler } from 'lucide-react';
import { useApp } from '../state/useApp';
import { useBookingGuard } from '../state/useBookingGuard';
import type { Measurements } from '../lib/types';
import BookingProgress from '../components/BookingProgress';
import { stepLabel } from '../lib/bookingSteps';

const MEASUREMENT_FIELDS: { key: keyof Measurements; label: string }[] = [
  { key: 'chest', label: 'Chest (in)' },
  { key: 'waist', label: 'Waist (in)' },
  { key: 'shoulder', label: 'Shoulder (in)' },
  { key: 'sleeve', label: 'Sleeve (in)' },
  { key: 'height', label: 'Height (in)' },
  { key: 'neck', label: 'Neck (in)' },
  { key: 'hip', label: 'Hip (in)' },
];

export default function BookingGarment() {
  const navigate = useNavigate();
  const ready = useBookingGuard('/booking/garment');
  const { profile, bookingDraft, updateBookingDraft } = useApp();

  const hasSaved = Boolean(profile?.measurements && Object.keys(profile.measurements).length > 0);

  const [fabricType, setFabricType] = useState(bookingDraft.fabricType);
  const [quantity, setQuantity] = useState(bookingDraft.quantity || 1);
  const [showNotes, setShowNotes] = useState(bookingDraft.notes.length > 0);
  const [notes, setNotes] = useState(bookingDraft.notes);
  const [measurementChoice, setMeasurementChoice] = useState<'saved' | 'new' | 'pickup'>(
    hasSaved || bookingDraft.measurementChoice === 'pickup' ? bookingDraft.measurementChoice : 'new'
  );
  const [measurements, setMeasurements] = useState<Measurements>(bookingDraft.measurements);
  const [measurementsConsent, setMeasurementsConsent] = useState(bookingDraft.measurementsConsent);
  const [showPhoto, setShowPhoto] = useState(bookingDraft.hasReferenceImage);
  const [imageName, setImageName] = useState<string | null>(bookingDraft.hasReferenceImage ? 'reference-image' : null);
  const [savedVisible, setSavedVisible] = useState(false);
  const skipFirstSave = useRef(true);

  // Auto-save so in-progress edits on this field-heavy screen survive a
  // closed tab or an accidental back-navigation, not just a full "Continue".
  // Debounced rather than per-keystroke, and skips the very first render so
  // loading the page doesn't itself trigger a "Saved" flash.
  useEffect(() => {
    if (skipFirstSave.current) { skipFirstSave.current = false; return; }
    const timer = setTimeout(() => {
      updateBookingDraft({
        fabricType: fabricType.trim(),
        quantity,
        notes: notes.trim(),
        measurementChoice,
        measurements: measurementChoice === 'new' ? measurements : measurementChoice === 'saved' ? (profile?.measurements ?? {}) : {},
        measurementsConsent: measurementChoice === 'new' ? measurementsConsent : true,
        hasReferenceImage: Boolean(imageName),
      });
      setSavedVisible(true);
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fabricType, quantity, notes, measurementChoice, measurements, measurementsConsent, imageName]);

  useEffect(() => {
    if (!savedVisible) return;
    const timer = setTimeout(() => setSavedVisible(false), 2200);
    return () => clearTimeout(timer);
  }, [savedVisible]);

  if (!ready) return null;

  const canContinue = fabricType.trim().length > 0 && quantity >= 1 && (measurementChoice !== 'new' || measurementsConsent);

  function proceed() {
    if (!canContinue) return;
    updateBookingDraft({
      fabricType: fabricType.trim(),
      quantity,
      notes: notes.trim(),
      measurementChoice,
      measurements: measurementChoice === 'new' ? measurements : measurementChoice === 'saved' ? (profile?.measurements ?? {}) : {},
      measurementsConsent: measurementChoice === 'new' ? measurementsConsent : true,
      hasReferenceImage: Boolean(imageName),
    });
    navigate('/booking/review');
  }

  return (
    <main className="page" style={{ maxWidth: 620 }}>
      <p className="eyebrow">{stepLabel('garment')} · Garment details</p>
      <h1 className="page-title">Tell us about the garment</h1>
      <p className="page-desc">The pickup executive will confirm these details in person when they collect your fabric.</p>

      <BookingProgress current="garment" />

      <h2 className="sub-title" style={{ marginTop: 0 }}>What are we making</h2>
      <div className="field">
        <label>Fabric type</label>
        <input className="input booking-input" list="fabric-suggestions" value={fabricType} onChange={(e) => setFabricType(e.target.value)} placeholder="Cotton, Silk, Linen…" />
        <datalist id="fabric-suggestions">
          <option value="Cotton" /><option value="Silk" /><option value="Linen" /><option value="Wool" /><option value="Georgette" /><option value="Chiffon" />
        </datalist>
      </div>

      <div className="field">
        <label>Quantity</label>
        <input className="input booking-input" type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} />
      </div>

      {!showNotes ? (
        <button type="button" className="tb-link" style={{ color: 'var(--gray-500)', marginBottom: 24 }} onClick={() => setShowNotes(true)}>
          + Add a note for the tailor
        </button>
      ) : (
        <div className="field">
          <label>Notes for the tailor (optional)</label>
          <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Fit preference, style notes, anything else…" autoFocus />
        </div>
      )}

      <h2 className="sub-title">Measurements</h2>
      <div className="field">
        <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <button type="button" className={'btn booking-btn-lg ' + (measurementChoice === 'saved' ? 'btn-indigo' : 'btn-ghost')} disabled={!hasSaved} onClick={() => setMeasurementChoice('saved')}>
            Use saved measurements
          </button>
          <button type="button" className={'btn booking-btn-lg ' + (measurementChoice === 'new' ? 'btn-indigo' : 'btn-ghost')} onClick={() => setMeasurementChoice('new')}>
            Enter new measurements
          </button>
          <button type="button" className={'btn booking-btn-lg ' + (measurementChoice === 'pickup' ? 'btn-indigo' : 'btn-ghost')} onClick={() => setMeasurementChoice('pickup')}>
            Take at pickup
          </button>
        </div>

        {measurementChoice === 'saved' && hasSaved && (
          <div className="card" style={{ padding: 14, fontSize: 12.5 }}>
            {MEASUREMENT_FIELDS.filter((f) => profile!.measurements?.[f.key] != null).map((f) => (
              <span key={f.key} className="mono" style={{ marginRight: 14, color: 'var(--charcoal)' }}>{f.label}: {profile!.measurements![f.key]}</span>
            ))}
          </div>
        )}

        {measurementChoice === 'pickup' && (
          <div className="card" style={{ padding: 14, fontSize: 12.5, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Ruler size={15} style={{ flexShrink: 0, marginTop: 1, color: 'var(--indigo)' }} />
            <span className="muted">Your pickup executive will take your measurements in person when they collect your fabric — nothing to fill in now.</span>
          </div>
        )}

        {measurementChoice === 'new' && (
          <div className="grid grid-3" style={{ gap: 12 }}>
            {MEASUREMENT_FIELDS.map((f) => (
              <div className="field" key={f.key} style={{ marginBottom: 0 }}>
                <label style={{ fontSize: 11.5 }}>{f.label}</label>
                <input
                  className="input booking-input"
                  type="number"
                  min={0}
                  placeholder="—"
                  value={measurements[f.key] ?? ''}
                  onChange={(e) => {
                    const v = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0);
                    setMeasurements((m) => ({ ...m, [f.key]: v }));
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {measurementChoice === 'new' && (
          <label className="booking-consent">
            <input
              type="checkbox"
              checked={measurementsConsent}
              onChange={(e) => setMeasurementsConsent(e.target.checked)}
            />
            <span>
              <ShieldCheck size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
              I consent to Stitchera storing these measurements to fulfil this order and speed up future ones.
              <span className="muted-note">Measurements are sensitive personal data — only your tailor and Stitchera's operations team can access them, and you can ask us to delete them at any time.</span>
            </span>
          </label>
        )}
      </div>

      <h2 className="sub-title">Reference photo</h2>
      {!showPhoto ? (
        <button type="button" className="tb-link" style={{ color: 'var(--gray-500)', marginBottom: 24 }} onClick={() => setShowPhoto(true)}>
          + Add a reference photo
        </button>
      ) : (
        <div className="field">
          {!imageName ? (
            <label className="btn btn-ghost btn-block booking-btn-lg" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> Upload an image
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => setImageName(e.target.files?.[0]?.name ?? null)}
              />
            </label>
          ) : (
            <div className="card" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span>📎 {imageName}</span>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setImageName(null)}><X size={13} /></button>
            </div>
          )}
        </div>
      )}

      <div className={'booking-saved' + (savedVisible ? ' visible' : '')} aria-live="polite" style={{ marginBottom: 10, justifyContent: 'center' }}>
        <Check size={12} /> Saved
      </div>
      <button className="btn btn-primary btn-block booking-btn-lg" onClick={proceed} disabled={!canContinue}>
        Continue <ArrowRight size={16} />
      </button>
    </main>
  );
}
