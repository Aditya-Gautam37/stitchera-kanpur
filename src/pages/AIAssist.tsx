import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../state/useApp';
import ProgressBar from '../components/ProgressBar';

const PRICE = { bodyType: 10, matching: 19 };

/** Fills a progress value in fixed steps and calls back once it reaches
 *  100 — used so the two AI actions below read as genuinely working rather
 *  than an instant, unconvincing flash of a result. */
function simulateProgress(setProgress: (n: number | null) => void, onDone: () => void) {
  setProgress(0);
  let pct = 0;
  const timer = setInterval(() => {
    pct += 20;
    if (pct >= 100) {
      clearInterval(timer);
      setProgress(100);
      setTimeout(() => {
        setProgress(null);
        onDone();
      }, 150);
    } else {
      setProgress(pct);
    }
  }, 140);
}

export default function AIAssist() {
  const { isSignedIn, aiCredits, buyAiCredits, consumeAiCredit } = useApp();
  const [bodyResult, setBodyResult] = useState<string | null>(null);
  const [matchResult, setMatchResult] = useState<string[] | null>(null);
  const [bodyProgress, setBodyProgress] = useState<number | null>(null);
  const [matchProgress, setMatchProgress] = useState<number | null>(null);
  const [height, setHeight] = useState('');
  const [garment, setGarment] = useState('kurta');
  const [brand, setBrand] = useState('');

  if (!isSignedIn) return <Navigate to="/signin" replace />;

  function runBodyType(e: React.FormEvent) {
    e.preventDefault();
    if (!consumeAiCredit('bodyType')) return;
    setBodyResult(null);
    simulateProgress(setBodyProgress, () => {
      setBodyResult(`Preview generated: ${garment} fit estimated for a ${height || '170'}cm frame. (Mock 2D preview — see blueprint §9 for scope.)`);
    });
  }

  function runMatching(e: React.FormEvent) {
    e.preventDefault();
    if (!consumeAiCredit('matching')) return;
    setMatchResult(null);
    simulateProgress(setMatchProgress, () => {
      setMatchResult([
        `${brand || 'Similar'} cotton ${garment} — ₹1,299 · 3-day delivery`,
        `${brand || 'Similar'} linen blend ${garment} — ₹1,599 · 5-day delivery`,
        `Budget match ${garment} — ₹799 · 2-day delivery`,
      ]);
    });
  }

  return (
    <main className="page">
      <p className="eyebrow">AI Assistance</p>
      <h1 className="page-title">AI tools</h1>
      <p className="page-desc">Two paid AI unlocks — 3 uses per purchase at a flat price, repurchase once exhausted.</p>

      <div className="grid grid-2">
        {/* Know Your Body Type */}
        <div className="card" style={{ padding: 22 }}>
          <span className="pill pill-indigo" style={{ marginBottom: 10 }}>₹{PRICE.bodyType} · 3 uses</span>
          <h3 style={{ fontFamily: 'var(--disp)', color: 'var(--indigo)', margin: '0 0 8px' }}>Know Your Body Type</h3>
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>
            Enter measurements for an AI preview of how a garment sits on your body model.
          </p>
          {aiCredits.bodyType <= 0 ? (
            <button className="btn btn-primary btn-block" onClick={() => buyAiCredits('bodyType')}>
              Unlock — ₹{PRICE.bodyType} (mock payment)
            </button>
          ) : (
            <form onSubmit={runBodyType}>
              <div className="field">
                <label>Height (cm)</label>
                <input className="input" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="170" />
              </div>
              <div className="field">
                <label>Garment</label>
                <select className="select" value={garment} onChange={(e) => setGarment(e.target.value)}>
                  <option value="kurta">Kurta</option>
                  <option value="blouse">Blouse</option>
                  <option value="sherwani">Sherwani</option>
                </select>
              </div>
              <button className="btn btn-indigo btn-block" type="submit" disabled={bodyProgress !== null}>
                {bodyProgress !== null ? 'Generating…' : `Generate preview (${aiCredits.bodyType} uses left)`}
              </button>
            </form>
          )}
          {bodyProgress !== null && <ProgressBar value={bodyProgress} label="Generating your body-type preview…" />}
          {bodyResult && <div className="note-box" style={{ marginTop: 14 }}>{bodyResult}</div>}
        </div>

        {/* AI Matching */}
        <div className="card" style={{ padding: 22 }}>
          <span className="pill" style={{ marginBottom: 10, background: 'var(--marigold-dim)', color: '#8A5A12' }}>₹{PRICE.matching} · 3 uses</span>
          <h3 style={{ fontFamily: 'var(--disp)', color: 'var(--indigo)', margin: '0 0 8px' }}>AI Matching</h3>
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, margin: '0 0 14px' }}>
            Filter by brand, price &amp; delivery — AI surfaces matching options via official retailer APIs.
          </p>
          {aiCredits.matching <= 0 ? (
            <button className="btn btn-primary btn-block" onClick={() => buyAiCredits('matching')}>
              Unlock — ₹{PRICE.matching} (mock payment)
            </button>
          ) : (
            <form onSubmit={runMatching}>
              <div className="field">
                <label>Brand (optional)</label>
                <input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Fabindia" />
              </div>
              <div className="field">
                <label>Garment</label>
                <select className="select" value={garment} onChange={(e) => setGarment(e.target.value)}>
                  <option value="kurta">Kurta</option>
                  <option value="blouse">Blouse</option>
                  <option value="sherwani">Sherwani</option>
                </select>
              </div>
              <button className="btn btn-indigo btn-block" type="submit" disabled={matchProgress !== null}>
                {matchProgress !== null ? 'Searching…' : `Find matches (${aiCredits.matching} uses left)`}
              </button>
            </form>
          )}
          {matchProgress !== null && <ProgressBar value={matchProgress} label="Searching retailer catalogs…" />}
          {matchResult && (
            <div className="note-box" style={{ marginTop: 14 }}>
              {matchResult.map((m, i) => <div key={i}>{m}</div>)}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
