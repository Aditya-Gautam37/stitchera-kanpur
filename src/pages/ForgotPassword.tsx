import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../state/useApp';

export default function ForgotPassword() {
  const { sendPasswordReset } = useApp();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    const result = await sendPasswordReset(email);
    setBusy(false);
    // Always show the same success message regardless of whether the email
    // exists — avoids confirming/denying which addresses have an account.
    if (!result.error) setSent(true);
    else setError(result.error);
  }

  return (
    <main className="page" style={{ maxWidth: 480 }}>
      <p className="eyebrow">Forgot Password</p>
      <h1 className="page-title">Reset your password</h1>
      <p className="page-desc">Enter your account email and we'll send you a reset link.</p>

      <div className="card" style={{ padding: 26, maxWidth: 420 }}>
        {sent ? (
          <>
            <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>
              If an account exists for <strong>{email}</strong>, a password reset link has been sent — check your inbox.
            </p>
            <Link to="/signin" className="btn btn-ghost btn-block" style={{ marginTop: 12 }}>Back to Sign In</Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: 12.5, marginTop: -8, marginBottom: 12 }}>{error}</p>}
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
            <Link to="/signin" className="tb-link" style={{ justifyContent: 'center', width: '100%', marginTop: 12, color: 'var(--gray-500)' }}>
              ← Back to Sign In
            </Link>
          </form>
        )}
      </div>
    </main>
  );
}
