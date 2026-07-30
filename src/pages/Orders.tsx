import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ChevronRight, PackageSearch } from 'lucide-react';
import { useApp } from '../state/useApp';
import { rupees } from '../lib/pricing';
import { stageLabel } from '../lib/types';
import Tabs from '../components/Tabs';
import EmptyState from '../components/EmptyState';
import type { Order } from '../lib/types';

type Tab = 'upcoming' | 'in_progress' | 'completed' | 'cancelled';

const TABS: { key: Tab; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

function bucketOf(o: Order): Tab {
  if (o.status === 'completed') return 'completed';
  if (o.status === 'cancelled') return 'cancelled';
  if (o.status === 'pending') return 'upcoming';
  return 'in_progress'; // in_progress or disputed — still active, needs a look
}

export default function Orders() {
  const { isSignedIn, orders, profile } = useApp();
  const [tab, setTab] = useState<Tab>('upcoming');

  const mine = useMemo(() => orders.filter((o) => o.customerId === profile?.id), [orders, profile]);
  const counts = useMemo(() => {
    const c: Record<Tab, number> = { upcoming: 0, in_progress: 0, completed: 0, cancelled: 0 };
    for (const o of mine) c[bucketOf(o)] += 1;
    return c;
  }, [mine]);
  const shown = mine.filter((o) => bucketOf(o) === tab);

  if (!isSignedIn) return <Navigate to="/signin" replace />;

  return (
    <main className="page">
      <p className="eyebrow">Role-aware · {profile?.role}</p>
      <h1 className="page-title">My Orders</h1>
      <p className="page-desc">Past, active and upcoming orders for your account.</p>

      <Tabs
        label="Order status filter"
        value={tab}
        onChange={setTab}
        items={TABS.map((t) => ({ key: t.key, label: `${t.label} (${counts[t.key]})` }))}
      />

      <div id={`tabpanel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {mine.length === 0 && (
          <EmptyState
            icon={PackageSearch}
            title="No orders yet"
            action={{ label: 'Book Your Stitch', to: '/services' }}
          />
        )}

        {mine.length > 0 && shown.length === 0 && (
          <EmptyState title={`Nothing in ${TABS.find((t) => t.key === tab)?.label.toLowerCase()}`} />
        )}

        <div className="stack-sm">
          {shown.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="card order-row">
              <div>
                <div style={{ fontFamily: 'var(--disp)', fontWeight: 700, color: 'var(--indigo)', fontSize: 14.5 }}>{o.serviceName}</div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>{o.tailorName} · #{o.id.slice(0, 8)} · {new Date(o.created_at).toLocaleDateString('en-IN')}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span className="mono" style={{ fontSize: 13 }}>{rupees(o.quote.total)}</span>
                <span className={'pill ' + (o.status === 'disputed' ? 'pill-suspended' : o.status === 'cancelled' ? 'pill-suspended' : 'pill-indigo')}>
                  {o.status === 'disputed' ? 'Needs attention' : o.status === 'cancelled' ? 'Cancelled' : stageLabel(o.stage)}
                </span>
                <ChevronRight size={16} style={{ color: 'var(--muted)' }} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
