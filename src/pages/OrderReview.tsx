import { useState } from 'react';
import { useNavigate, useParams, Navigate, Link } from 'react-router-dom';
import { useApp } from '../state/useApp';

export default function OrderReview() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { orders, leaveReview } = useApp();
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [referralCode, setReferralCode] = useState<string | null>(null);

  const order = orders.find((o) => o.id === orderId);
  if (!order) return <Navigate to="/orders" replace />;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const code = leaveReview(order!.id, rating, body.trim() || 'Great service, on time.');
    setReferralCode(code);
  }

  if (referralCode) {
    return (
      <main className="page" style={{ maxWidth: 520 }}>
        <p className="eyebrow">Order #{order.id.slice(0, 8)}</p>
        <h1 className="page-title">Thanks for the review!</h1>
        <div className="card" style={{ padding: 26, textAlign: 'center' }}>
          <p className="muted" style={{ fontSize: 13.5, marginBottom: 6 }}>Your referral code</p>
          <div className="mono" style={{ fontSize: 28, fontWeight: 700, color: 'var(--thread)', letterSpacing: 2 }}>{referralCode}</div>
          <p className="muted" style={{ fontSize: 12.5, marginTop: 10 }}>Share it — you both earn a flat ₹50 credit when a friend uses it.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => navigate('/orders')}>Go to My Orders</button>
            <Link to="/services" className="btn btn-ghost">Book again</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page" style={{ maxWidth: 520 }}>
      <p className="eyebrow">Order #{order.id.slice(0, 8)} · {order.tailorName}</p>
      <h1 className="page-title">Leave a review</h1>
      <p className="page-desc">Required post-checkout — completing it unlocks your referral code.</p>

      <form className="card" style={{ padding: 24 }} onSubmit={submit}>
        <div className="field">
          <label>Rating</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setRating(n)}
                style={{
                  fontSize: 22, background: 'none', border: 'none', cursor: 'pointer',
                  color: n <= rating ? 'var(--marigold)' : 'var(--line)',
                }}
                aria-label={`${n} stars`}
              >★</button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>Your review</label>
          <textarea className="textarea" value={body} onChange={(e) => setBody(e.target.value)} placeholder="How was the fit, timing, delivery?" />
        </div>
        <button className="btn btn-primary btn-block" type="submit">Submit review</button>
      </form>
    </main>
  );
}
