import { useMemo } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Clock, XCircle, Repeat, Award, Wallet, TrendingUp } from 'lucide-react';
import { useApp } from '../state/useApp';
import { rupees } from '../lib/pricing';
import EmptyState from '../components/EmptyState';
import KpiCard from '../components/KpiCard';

const SESSION_KEY = 'stitchera_admin_session';

function isToday(iso: string) {
  const d = new Date(iso);
  const t = new Date();
  return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate();
}

export default function AdminAnalytics() {
  const authed = sessionStorage.getItem(SESSION_KEY) === '1';
  const { orders } = useApp();

  const metrics = useMemo(() => {
    const todays = orders.filter((o) => isToday(o.created_at));
    const revenueToday = todays.reduce((s, o) => s + o.quote.total, 0);
    const revenueAll = orders.reduce((s, o) => s + o.quote.total, 0);
    const pendingPickups = orders.filter((o) => o.stage === 'booked' || o.stage === 'pickup_assigned').length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const delayed = orders.filter((o) => o.pickupDate && new Date(o.pickupDate) < today && o.stage !== 'delivered' && o.status !== 'cancelled').length;

    const cancelled = orders.filter((o) => o.status === 'cancelled').length;
    const cancellationRate = orders.length ? (cancelled / orders.length) * 100 : 0;

    const deliveryDurationsDays: number[] = [];
    for (const o of orders) {
      const delivered = o.history.find((h) => h.label === 'Delivered');
      if (delivered) deliveryDurationsDays.push((new Date(delivered.at).getTime() - new Date(o.created_at).getTime()) / 86400000);
    }
    const avgDeliveryDays = deliveryDurationsDays.length
      ? deliveryDurationsDays.reduce((a, b) => a + b, 0) / deliveryDurationsDays.length
      : null;

    const byCustomer = new Map<string, number>();
    for (const o of orders) byCustomer.set(o.customerId, (byCustomer.get(o.customerId) ?? 0) + 1);
    const uniqueCustomers = byCustomer.size;
    const repeatCustomers = [...byCustomer.values()].filter((c) => c >= 2).length;

    const byTailor = new Map<string, { name: string; count: number; revenue: number }>();
    for (const o of orders) {
      const cur = byTailor.get(o.tailorId) ?? { name: o.tailorName, count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += o.quote.total;
      byTailor.set(o.tailorId, cur);
    }
    const topTailors = [...byTailor.values()].sort((a, b) => b.count - a.count).slice(0, 5);

    return {
      todaysCount: todays.length, revenueToday, revenueAll, pendingPickups, delayed,
      cancelled, cancellationRate, avgDeliveryDays, uniqueCustomers, repeatCustomers, topTailors,
    };
  }, [orders]);

  if (!authed) return <Navigate to="/admin" replace />;

  return (
    <main className="page">
      <Link to="/admin" className="tb-link" style={{ display: 'inline-flex', color: 'var(--muted)', marginBottom: 14, fontSize: 12.5 }}>
        <ArrowLeft size={14} /> Back to Admin Dashboard
      </Link>
      <p className="eyebrow">Internal · not on the public site</p>
      <h1 className="page-title">Analytics</h1>
      <p className="page-desc">
        Derived from this browser session's orders — the same "this session" scope as the rest of the admin dashboard,
        since there's no cross-session order query yet. Run more of the booking flow to see these numbers move.
      </p>

      <div className="grid grid-4" style={{ marginBottom: 44 }}>
        <KpiCard icon={ClipboardList} label="Today's orders" value={metrics.todaysCount} tone="charcoal" delay={0} />
        <KpiCard
          icon={Wallet} label="Revenue today" value={metrics.revenueToday}
          format={(n) => rupees(Math.round(n))} sub={`${rupees(metrics.revenueAll)} all-time`} tone="gold" delay={60}
        />
        <KpiCard icon={ClipboardList} label="Pending pickups" value={metrics.pendingPickups} tone="charcoal" delay={120} />
        <KpiCard
          icon={Clock} label="Delayed orders" value={metrics.delayed}
          sub="past pickup date, not yet delivered" tone="danger" delay={180}
        />
        <KpiCard
          icon={TrendingUp} label="Avg. delivery time" value={metrics.avgDeliveryDays ?? 0}
          format={(n) => (metrics.avgDeliveryDays != null ? `${n.toFixed(1)}d` : '—')}
          sub={metrics.avgDeliveryDays == null ? 'no deliveries yet' : 'booking to delivered'}
          tone="charcoal" delay={240}
        />
        <KpiCard
          icon={XCircle} label="Cancellation rate" value={metrics.cancellationRate}
          format={(n) => `${n.toFixed(0)}%`} sub={`${metrics.cancelled} of ${orders.length} orders`} tone="danger" delay={300}
        />
        <KpiCard
          icon={Repeat} label="Repeat customers" value={metrics.repeatCustomers}
          sub={`of ${metrics.uniqueCustomers} customers`} tone="ok" delay={360}
        />
        <div className="dash-kpi-card" style={{ animationDelay: '420ms' }}>
          <span className="dash-kpi-icon" style={{ background: 'var(--gold-dim)', color: 'var(--gold)' }}><Award size={17} /></span>
          <div className="dash-kpi-value">Kanpur</div>
          <div className="dash-kpi-label">Top city</div>
          <div className="dash-kpi-sub">single-city pilot — no breakdown yet</div>
        </div>
      </div>

      <div className="section-head" style={{ marginTop: 8 }}>
        <span className="icon-badge"><Award size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Top tailors (this session)</h2>
      </div>
      {metrics.topTailors.length === 0 ? (
        <EmptyState icon={Award} title="No orders yet" />
      ) : (
        <div className="stack-sm">
          {metrics.topTailors.map((t, i) => (
            <div key={t.name + i} className="card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="pill pill-indigo">#{i + 1}</span>
                <span style={{ fontWeight: 700, color: 'var(--indigo)', fontSize: 13.5 }}>{t.name}</span>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 12.5 }}>
                <span className="muted">{t.count} order{t.count === 1 ? '' : 's'}</span>
                <span className="mono">{rupees(t.revenue)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
