import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../state/useApp';
import { REGISTRATION_FEE } from '../lib/plans';
import Checkbox from '../components/Checkbox';

const FEE = REGISTRATION_FEE.tailor;

export default function JoinTailor() {
  const { register, registerTailorProfile } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState<'form' | 'paid'>('form');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Kanpur');
  const [area, setArea] = useState('');
  const [skills, setSkills] = useState('');
  const [price, setPrice] = useState('');
  const [agreed, setAgreed] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const profile = register({ name, phone, role: 'tailor', city });
    registerTailorProfile({
      name,
      shop: `${name}'s Tailors`,
      area: area || city,
      city,
      priceFrom: Number(price) || 200,
      profileId: profile.id,
      specialties: skills
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    });
    setStep('paid');
  }

  if (step === 'paid') {
    return (
      <main className="page" style={{ maxWidth: 480 }}>
        <p className="eyebrow">Tailor registration</p>
        <h1 className="page-title">Fee paid — profile pending approval</h1>
        <div className="card" style={{ padding: 24 }}>
          <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>
            ₹{FEE} registration fee received (mock payment). Your profile in <b>{area || 'your area'}, {city}</b>{' '}
            is now <span className="pill pill-pending">Pending review</span> — it goes live once Head Office approves it in the admin dashboard.
          </p>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/')}>Back to home</button>
        </div>
      </main>
    );
  }

  return (
    <main className="page" style={{ maxWidth: 480 }}>
      <p className="eyebrow">Tailor registration · ₹{FEE} fee</p>
      <h1 className="page-title">Join as a Tailor</h1>
      <p className="page-desc">List your skills and service area. A one-time ₹{FEE} fee activates your profile, pending Head Office approval.</p>

      <form className="card" style={{ padding: 24 }} onSubmit={submit}>
        <div className="field"><label>Full name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
        <div className="field"><label>Phone</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
        <div className="field"><label>City</label><input className="input" value={city} onChange={(e) => setCity(e.target.value)} required /></div>
        <div className="field"><label>Service area / locality</label><input className="input" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Civil Lines" required /></div>
        <div className="field"><label>Skills</label><input className="input" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Stitching, alterations, ethnic wear..." /></div>
        <div className="field"><label>Starting price for a service</label><input className="input" type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="₹" /></div>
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
