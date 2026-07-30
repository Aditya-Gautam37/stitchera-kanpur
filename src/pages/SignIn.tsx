import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useApp } from '../state/useApp';
import type { Role } from '../lib/types';
import { PUBLIC_ROLES } from '../lib/types';

type Mode = 'signin' | 'register';

const ROLE_LABEL: Record<Role, string> = {
  customer: 'Customer', tailor: 'Tailor', pickup: 'Pickup Executive', delivery: 'Delivery Executive',
  city_manager: 'City Manager', admin: 'Administrator',
};

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function passwordIssues(pw: string): string[] {
  const issues: string[] = [];
  if (pw.length < 8) issues.push('at least 8 characters');
  if (!/[A-Z]/.test(pw)) issues.push('one uppercase letter');
  if (!/[a-z]/.test(pw)) issues.push('one lowercase letter');
  if (!/\d/.test(pw)) issues.push('one number');
  return issues;
}

export default function SignIn() {
  const { register, registerEmail, signInEmail, devAuthMode, isSignedIn, profile } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/services';

  const [mode, setMode] = useState<Mode>('signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // sign-in fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // registration fields
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Kanpur');
  const [role, setRole] = useState<Role>('customer');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Once a session + profile are both available (post sign-in/registration),
  // redirect based on role — profile loads asynchronously right after auth
  // resolves, so this watches for it rather than assuming it's already there.
  const [pendingRedirect, setPendingRedirect] = useState(false);
  useEffect(() => {
    if (!pendingRedirect || !isSignedIn || !profile) return;
    if (profile.role === 'customer') {
      navigate(redirectTo, { replace: true });
    } else if (profile.role === 'tailor' || profile.role === 'pickup' || profile.role === 'delivery') {
      navigate('/pending-approval', { replace: true });
    } else {
      navigate('/admin', { replace: true });
    }
  }, [pendingRedirect, isSignedIn, profile, navigate, redirectTo]);

  function devLogin(asRole: Role) {
    register({ name: 'Demo User', phone: '9876543210', role: asRole, city: 'Kanpur' });
    navigate(asRole === 'customer' ? redirectTo : '/admin', { replace: true });
  }

  async function submitSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    const result = await signInEmail(email, password);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setPendingRedirect(true);
  }

  async function submitRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!name.trim()) { setError('Tell us your full name.'); return; }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) { setError('Enter a valid email address.'); return; }
    if (!phone.replace(/\D/g, '').match(/^\d{10}$/)) { setError('Enter a valid 10-digit phone number.'); return; }
    if (!city.trim()) { setError('Tell us your city.'); return; }
    const issues = passwordIssues(password);
    if (issues.length > 0) { setError(`Password needs ${issues.join(', ')}.`); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (!acceptedTerms) { setError('Please accept the Terms and Privacy Policy to continue.'); return; }

    setBusy(true);
    const result = await registerEmail({ name, email, password, phone: phone.trim(), city: city.trim(), role });
    setBusy(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.needsEmailConfirmation) {
      setInfo('Account created — check your email to confirm it, then sign in below.');
      setMode('signin');
      return;
    }
    setPendingRedirect(true);
  }

  return (
    <main className="page" style={{ maxWidth: 480 }}>
      <p className="eyebrow">{mode === 'signin' ? 'Sign In' : 'Create Account'}</p>
      <h1 className="page-title">Welcome to Stitchera</h1>
      <p className="page-desc">
        {mode === 'signin'
          ? 'Sign in with your email and password.'
          : 'A few details to set up your account.'}
      </p>

      <div className="card" style={{ padding: 26, maxWidth: 420 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <button
            type="button"
            className={'btn btn-sm ' + (mode === 'signin' ? 'btn-primary' : 'btn-ghost')}
            onClick={() => { setMode('signin'); setError(''); setInfo(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={'btn btn-sm ' + (mode === 'register' ? 'btn-primary' : 'btn-ghost')}
            onClick={() => { setMode('register'); setError(''); setInfo(''); }}
          >
            Create Account
          </button>
        </div>

        {info && <p style={{ color: 'var(--ok)', fontSize: 12.5, marginBottom: 14 }}>{info}</p>}

        {mode === 'signin' && (
          <form onSubmit={submitSignIn}>
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus disabled={busy} />
            </div>
            <div className="field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
                  value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy}
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div style={{ textAlign: 'right', marginBottom: 14 }}>
              <Link to="/forgot-password" className="tb-link" style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>Forgot password?</Link>
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: 12.5, marginTop: -8, marginBottom: 12 }}>{error}</p>}
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={submitRegister}>
            <div className="field"><label>Full name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus disabled={busy} /></div>
            <div className="field"><label>Email</label><input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} /></div>
            <div className="field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="input" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
                  value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy}
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-500)' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                {password.length === 0
                  ? 'At least 8 characters, with uppercase, lowercase, and a number.'
                  : PASSWORD_RULE.test(password)
                    ? '✓ Meets password requirements.'
                    : `Still needs: ${passwordIssues(password).join(', ')}.`}
              </p>
            </div>
            <div className="field">
              <label>Confirm password</label>
              <input className="input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={busy} />
            </div>
            <div className="field"><label>Phone number</label><input className="input" inputMode="numeric" placeholder="98XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={busy} /></div>
            <div className="field"><label>City</label><input className="input" value={city} onChange={(e) => setCity(e.target.value)} disabled={busy} /></div>
            <div className="field">
              <label>I am a</label>
              <select className="select" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={busy}>
                {PUBLIC_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
              {/* City Manager and Administrator accounts are never self-registered —
                  they're created only through a secure admin operation. */}
            </div>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--gray-500)', marginBottom: 16, cursor: 'pointer' }}>
              <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} style={{ marginTop: 2 }} disabled={busy} />
              I accept the <Link to="/help" className="tb-link" style={{ display: 'inline' }}>Terms of Service and Privacy Policy</Link>.
            </label>
            {error && <p style={{ color: 'var(--danger)', fontSize: 12.5, marginTop: -8, marginBottom: 12 }}>{error}</p>}
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        )}

        {devAuthMode && (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px dashed var(--gray-300)' }}>
            <p className="muted" style={{ fontSize: 11, marginBottom: 8 }}>
              Development-only demo login (VITE_AUTH_DEV_MODE) — never available in production.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => devLogin('customer')}>Demo: Customer</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => devLogin('tailor')}>Demo: Tailor</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => devLogin('admin')}>Demo: Admin</button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
