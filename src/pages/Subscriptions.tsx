import { useState } from 'react';
import { PLAN_PRICING, FREE_BOOKINGS } from '../lib/plans';
import type { Role, PlanName } from '../lib/types';
import { useApp } from '../state/useApp';

const ROLE_LABEL: Record<Role, string> = {
  customer: 'Customer',
  tailor: 'Tailor',
  pickup: 'Pickup Executive',
  delivery: 'Delivery Executive',
  city_manager: 'City Manager',
  admin: 'Administrator',
};

// City Managers and Administrators are appointed staff with no subscription
// tiers — not a plan tab.
const PLAN_ROLES = (Object.keys(PLAN_PRICING) as Role[]).filter((r) => r !== 'city_manager' && r !== 'admin');

const CARD_BG = ['var(--indigo)', 'var(--indigo-soft)', 'var(--marigold)', 'var(--thread)'];

export default function Subscriptions() {
  const { profile, subscribe } = useApp();
  const [role, setRole] = useState<Role>(profile?.role ?? 'customer');
  const plans = PLAN_PRICING[role];

  return (
    <main className="page">
      <p className="eyebrow">AI Assistance tab · Subscription Plans</p>
      <h1 className="page-title">Subscription plans</h1>
      <p className="page-desc">Four tiers per role. Customers get {FREE_BOOKINGS} free bookings before a plan is required.</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {PLAN_ROLES.map((r) => (
          <button
            key={r}
            className={'btn btn-sm ' + (role === r ? 'btn-indigo' : 'btn-ghost')}
            onClick={() => setRole(r)}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>

      <div className="grid grid-4">
        {plans.map((p, i) => {
          const isMine = profile?.role === role && profile?.subscription_plan === p.name;
          return (
            <div
              key={p.name}
              className="card"
              style={{ padding: '20px 16px', textAlign: 'center', color: i === 2 ? 'var(--indigo)' : '#fff', background: CARD_BG[i], border: 'none' }}
            >
              <h4 style={{ fontFamily: 'var(--disp)', fontSize: 17, margin: '0 0 4px' }}>{p.name}</h4>
              <div className="mono" style={{ fontWeight: 600, fontSize: 18, margin: '6px 0 8px' }}>{p.price}</div>
              <div style={{ fontSize: 11.5, opacity: 0.9, lineHeight: 1.4, marginBottom: 14 }}>{p.detail}</div>
              <button
                className="btn btn-sm btn-block"
                style={{ background: 'rgba(255,255,255,0.2)', color: i === 2 ? 'var(--indigo)' : '#fff' }}
                disabled={!profile || profile.role !== role || isMine}
                onClick={() => subscribe(p.name as PlanName)}
              >
                {isMine ? 'Current plan' : profile && profile.role === role ? 'Subscribe' : `Sign in as ${ROLE_LABEL[role]}`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="note-box" style={{ marginTop: 24 }}>
        Each tier buys more volume or better economics — never just a badge. Pricing shown is provisional pending final sign-off.
      </div>
    </main>
  );
}
