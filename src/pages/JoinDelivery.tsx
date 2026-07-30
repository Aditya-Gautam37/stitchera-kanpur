import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../state/useApp';
import { REGISTRATION_FEE } from '../lib/plans';
import Checkbox from '../components/Checkbox';

const FEE = REGISTRATION_FEE.delivery;

export default function JoinDelivery() {
  const { register, registerDeliveryProfile } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState<'form' | 'paid'>('form');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Kanpur');
  const [radius, setRadius] = useState('5');
  const [vehicle, setVehicle] = useState('bike');
  const [role, setRole] = useState<'pickup' | 'delivery'>('delivery');
  const [agreed, setAgreed] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const profile = register({ name, phone, role, city });
    registerDeliveryProfile({
      name,
      city,
      coverageRadiusKm: Number(radius) || 5,
      vehicle,
      role,
      profileId: profile.id,
    });
    setStep('paid');
  }

  const roleLabel = role === 'pickup' ? 'Pickup Executive' : 'Delivery Executive';

  if (step === 'paid') {
    return (
      <main className="page" style={{ maxWidth: 480 }}>
        <p className="eyebrow">{roleLabel} registration</p>
        <h1 className="page-title">Fee paid — profile pending approval</h1>
        <div className="card" style={{ padding: 24 }}>
          <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>
            ₹{FEE} registration fee received (mock payment). Your {radius}km coverage in <b>{city}</b> is now{' '}
            <span className="pill pill-pending">Pending review</span> — you're available for {role === 'pickup' ? 'pickup' : 'delivery'} jobs once Head Office approves it.
          </p>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/')}>Back to home</button>
        </div>
      </main>
    );
  }

  return (
    <main className="page" style={{ maxWidth: 480 }}>
      <p className="eyebrow">Pickup / Delivery registration · ₹{FEE} fee</p>
      <h1 className="page-title">Join as a Pickup or Delivery Executive</h1>
      <p className="page-desc">
        Pickup Executives collect fabric &amp; measurements from customers; Delivery Executives drop off the finished garment.
        Coverage area and vehicle details. A one-time ₹{FEE} fee activates your profile, pending Head Office approval.
      </p>

      <form className="card" style={{ padding: 24 }} onSubmit={submit}>
        <div className="field">
          <label>I want to work as</label>
          <select className="select" value={role} onChange={(e) => setRole(e.target.value as 'pickup' | 'delivery')}>
            <option value="pickup">Pickup Executive</option>
            <option value="delivery">Delivery Executive</option>
          </select>
        </div>
        <div className="field"><label>Full name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
        <div className="field"><label>Phone</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
        <div className="field"><label>City</label><input className="input" value={city} onChange={(e) => setCity(e.target.value)} required /></div>
        <div className="field"><label>Coverage radius (km)</label><input className="input" type="number" value={radius} onChange={(e) => setRadius(e.target.value)} /></div>
        <div className="field">
          <label>Vehicle</label>
          <select className="select" value={vehicle} onChange={(e) => setVehicle(e.target.value)}>
            <option value="bike">Bike</option>
            <option value="scooter">Scooter</option>
            <option value="cycle">Cycle</option>
          </select>
        </div>
        <div className="field">
          <Checkbox checked={agreed} onChange={setAgreed} required>
            I agree to the terms &amp; registration policy
          </Checkbox>
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={!agreed}>Pay ₹{FEE} &amp; register</button>
      </form>
    </main>
  );
}
