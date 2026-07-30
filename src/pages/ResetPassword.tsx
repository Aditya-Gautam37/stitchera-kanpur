import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../state/useApp';

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function passwordIssues(pw: string): string[] {
  const issues: string[] = [];
  if (pw.length < 8) issues.push('at least 8 characters');
  if (!/[A-Z]/.test(pw)) issues.push('one uppercase letter');
  if (!/[a-z]/.test(pw)) issues.push('one lowercase letter');
  if (!/\d/.test(pw)) issues.push('one number');
  return issues;
}

/** Reached via the link in a Supabase password-reset email — Supabase's own
 *  redirect establishes a temporary recovery session before this page loads,
 *  so updatePassword() below can call supabase.auth.updateUser() directly. */
export default function ResetPassword() {
  const { updatePassword } = useApp();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const issues = passwordIssues(password);
    if (issues.length > 0) { setError(`Password needs ${issues.join(', ')}.`); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }

    setBusy(true);
    const result = await updatePassword(password);
    setBusy(false);
    if (result.error) { setError(result.error); return; }
    setDone(true);
    setTimeout(() => navigate('/signin', { replace: true }), 2000);
  }

  return (
    <main className="page" style={{ maxWidth: 480 }}>
      <p className="eyebrow">Reset Password</p>
      <h1 className="page-title">Choose a new password</h1>

      <div className="card" style={{ padding: 26, maxWidth: 420 }}>
        {done ? (
          <p style={{ fontSize: 13.5 }}>Password updated — redirecting you to sign in…</p>
        ) : (
          <form onSubmit={submit}>
            <div className="field">
              <label>New password</label>
              <input className="input" type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
              <p className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                {password.length === 0
                  ? 'At least 8 characters, with uppercase, lowercase, and a number.'
                  : PASSWORD_RULE.test(password) ? '✓ Meets password requirements.' : `Still needs: ${passwordIssues(password).join(', ')}.`}
              </p>
            </div>
            <div className="field">
              <label>Confirm new password</label>
              <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={busy} />
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: 12.5, marginTop: -8, marginBottom: 12 }}>{error}</p>}
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? 'Updating…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
