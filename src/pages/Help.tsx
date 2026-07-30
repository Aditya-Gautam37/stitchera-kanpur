import { useState } from 'react';

const FAQS = [
  { q: 'How does pickup work?', a: 'A Stitchera representative visits your home, collects the fabric or garment, and takes measurements on the spot.' },
  { q: 'What if I need to cancel?', a: 'You can cancel before the tailor starts work. Advance payments are refunded minus any handling charge already incurred.' },
  { q: 'How is the delivery charge calculated?', a: 'From ₹25/km, based on the distance between the tailor and your delivery address.' },
  { q: 'When do I need a subscription?', a: 'Your first 3 bookings are free. From the 4th booking onward, an active subscription plan is required at checkout.' },
  { q: 'How does COD reconciliation work?', a: 'The delivery partner collects cash or via the in-app scanner, deposits it to the company account, and payouts to the tailor and delivery partner happen in real time as each delivery is confirmed.' },
];

export default function Help() {
  const [open, setOpen] = useState<number | null>(0);
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  function resetLocalData() {
    localStorage.removeItem('stitchera_state_v1');
    sessionStorage.removeItem('stitchera_admin_session');
    window.location.href = '/';
  }

  return (
    <main className="page">
      <p className="eyebrow">Contact / Help · Live Chat · FAQs</p>
      <h1 className="page-title">Help &amp; support</h1>
      <p className="page-desc">Browse FAQs, or send a message — a support rep will follow up.</p>

      <h2 className="sub-title">FAQs</h2>
      <div className="stack-sm" style={{ marginBottom: 40 }}>
        {FAQS.map((f, i) => (
          <div key={i} className="card" style={{ padding: '14px 18px', cursor: 'pointer' }} onClick={() => setOpen(open === i ? null : i)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--indigo)', fontSize: 14 }}>
              {f.q}
              <span className="muted">{open === i ? '−' : '+'}</span>
            </div>
            {open === i && <p className="muted" style={{ fontSize: 13, marginTop: 10, lineHeight: 1.5 }}>{f.a}</p>}
          </div>
        ))}
      </div>

      <h2 className="sub-title">Live chat / message us</h2>
      {sent ? (
        <div className="note-box">Thanks — a support rep will reply shortly. (Live chat backend not wired up yet — this is a placeholder.)</div>
      ) : (
        <form
          className="card"
          style={{ padding: 20, maxWidth: 480 }}
          onSubmit={(e) => { e.preventDefault(); setSent(true); }}
        >
          <div className="field">
            <label>Message</label>
            <textarea className="textarea" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" required />
          </div>
          <button className="btn btn-primary btn-block" type="submit">Send</button>
        </form>
      )}

      <h2 className="sub-title">Testing this app</h2>
      <div className="card" style={{ padding: 20, maxWidth: 480 }}>
        <p className="muted" style={{ fontSize: 13, margin: '0 0 14px', lineHeight: 1.5 }}>
          This browser remembers your sign-in, orders, and reviews locally so the app works instantly.
          If you want to test the full flow from a completely clean slate — no account, no orders, no
          admin session — reset it here.
        </p>
        {confirmReset ? (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-thread btn-block" onClick={resetLocalData}>Yes, clear everything</button>
            <button className="btn btn-ghost btn-block" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        ) : (
          <button className="btn btn-ghost btn-block" onClick={() => setConfirmReset(true)}>
            Reset local demo data
          </button>
        )}
      </div>
    </main>
  );
}
