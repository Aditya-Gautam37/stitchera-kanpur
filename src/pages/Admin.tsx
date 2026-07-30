import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Scissors, PackageSearch, Truck, Users, ClipboardList, Wallet, Inbox, UserCog, AlertTriangle, BarChart3,
  CheckCircle2, Flag, UserPlus, History, Clock, RefreshCw, XCircle, type LucideIcon,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../state/useApp';
import { PLAN_PRICING } from '../lib/plans';
import { rupees, computeCommission } from '../lib/pricing';
import { ORDER_STAGES, ORDER_ISSUE_LABEL } from '../lib/types';
import type { Tailor, DeliveryPartner, PlatformStats, OrderStage, OrderIssueType, TicketPriority } from '../lib/types';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import KpiCard from '../components/KpiCard';
import { KPI_TONE } from '../lib/kpiTone';

const ADMIN_PASSCODE = 'stitchera-hq';
const SESSION_KEY = 'stitchera_admin_session';

// Admin-facing column names lean on the operational vocabulary Head Office
// actually uses; the underlying OrderStage keys (and the customer-facing
// checklist) keep their own wording — see lib/types.ts ORDER_STAGES.
const QUEUE_COLUMN_LABEL: Record<OrderStage, string> = {
  booked: 'Pending Pickup',
  pickup_assigned: 'Assigned Pickup',
  picked_up: 'In Transit',
  tailor_assigned: 'Awaiting Tailor',
  cutting: 'Cutting',
  stitching: 'In Stitching',
  finishing: 'Finishing',
  quality_check: 'Quality Check',
  out_for_delivery: 'Out For Delivery',
  delivered: 'Completed',
};

function StatusPill({ status }: { status: 'active' | 'pending' | 'suspended' }) {
  const cls = status === 'active' ? 'pill-active' : status === 'pending' ? 'pill-pending' : 'pill-suspended';
  const label = status === 'active' ? 'Active' : status === 'pending' ? 'Pending review' : 'Suspended';
  return <span className={`pill pill-dot ${cls}`}>{label}</span>;
}

/** Icon-badge tint pairs, reused across every KPI card — each is one of the
 *  already-AA-checked dim/accent pairs the rest of the app uses (see
 *  index.css's palette comments), never a raw color invented just for this
 *  page. "danger" is reserved for genuinely concerning metrics (delays,
 *  cancellations), not used decoratively. */
/** Local registrations take priority over the last Supabase fetch for the same id,
 *  so an admin action (approve/suspend) reflects instantly without a refetch —
 *  and no tailor/partner appears twice once it's synced to Supabase. */
function mergeById<T extends { id: string }>(fetched: T[], local: T[]): T[] {
  const localIds = new Set(local.map((x) => x.id));
  return [...fetched.filter((x) => !localIds.has(x.id)), ...local];
}

export default function Admin() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === '1');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  const {
    orders, registeredTailors, registeredDelivery, userReviews, profile, cityManagers, supportTickets,
    approveTailor, suspendTailor, approveDelivery, suspendDelivery, advanceOrderStage, addCityManager,
    resolveOrderIssue, createSupportTicket, updateSupportTicket,
  } = useApp();

  const [seedTailors, setSeedTailors] = useState<Tailor[]>([]);
  const [seedDelivery, setSeedDelivery] = useState<DeliveryPartner[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [registriesLoading, setRegistriesLoading] = useState(true);
  const [cmName, setCmName] = useState('');
  const [cmPhone, setCmPhone] = useState('');
  const [cmCity, setCmCity] = useState('Kanpur');

  useEffect(() => {
    if (!authed) return;
    setRegistriesLoading(true);
    Promise.all([api.getTailors(), api.getDeliveryPartners(), api.getPlatformStats()]).then(([t, d, s]) => {
      setSeedTailors(t);
      setSeedDelivery(d);
      setStats(s);
      setRegistriesLoading(false);
    });
  }, [authed]);

  const tailorRegistry = useMemo(() => mergeById(seedTailors, registeredTailors), [seedTailors, registeredTailors]);
  const deliveryRegistry = useMemo(() => mergeById(seedDelivery, registeredDelivery), [seedDelivery, registeredDelivery]);

  // Real numbers from Supabase (platform-wide) when available; otherwise fall back
  // to what's honestly derivable from this browser's local session only.
  const usingRealStats = stats !== null;

  const kpis = useMemo(() => {
    if (stats) {
      // Guard against an older platform_stats() RPC that predates the 006 migration
      // (pickup_active etc. would be undefined until that SQL is run in Supabase).
      return {
        tailors: stats.tailors_active ?? 0,
        pickup: stats.pickup_active ?? 0,
        delivery: stats.delivery_active ?? 0,
        customers: stats.customers_count ?? 0,
        activeOrders: (stats.orders_pending ?? 0) + (stats.orders_in_progress ?? 0),
        gmv: stats.gmv_total ?? 0,
      };
    }
    const activeOrders = orders.filter((o) => o.status !== 'completed').length;
    const gmv = orders.reduce((sum, o) => sum + o.quote.total, 0);
    return {
      tailors: tailorRegistry.filter((t) => t.status === 'active').length,
      pickup: deliveryRegistry.filter((d) => d.status === 'active' && d.role === 'pickup').length,
      delivery: deliveryRegistry.filter((d) => d.status === 'active' && d.role === 'delivery').length,
      customers: profile?.role === 'customer' ? 1 : 0,
      activeOrders,
      gmv,
    };
  }, [stats, orders, tailorRegistry, deliveryRegistry, profile]);

  const pipeline = useMemo(() => {
    if (stats) {
      return {
        pending: stats.orders_pending ?? 0, inProgress: stats.orders_in_progress ?? 0,
        completed: stats.orders_completed ?? 0, disputed: stats.orders_disputed ?? 0,
        cancelled: stats.orders_cancelled ?? 0,
      };
    }
    return {
      pending: orders.filter((o) => o.status === 'pending').length,
      inProgress: orders.filter((o) => o.status === 'in_progress').length,
      completed: orders.filter((o) => o.status === 'completed').length,
      disputed: orders.filter((o) => o.status === 'disputed').length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
    };
  }, [stats, orders]);

  const money = useMemo(() => {
    if (stats) {
      return {
        codCollected: stats.cod_collected ?? 0,
        onlineCollected: stats.online_collected ?? 0,
        companyUpi: stats.company_upi ?? 0,
        tailorPayouts: stats.tailor_payouts ?? 0,
        deliveryPayouts: stats.delivery_payouts ?? 0,
        platformCommission: stats.platform_commission ?? 0,
        cityOfficeShare: stats.city_office_share ?? 0,
      };
    }
    const cod = orders.filter((o) => o.paymentMethod === 'cod');
    const online = orders.filter((o) => o.paymentMethod === 'online');
    const commission = computeCommission(orders.reduce((s, o) => s + o.quote.serviceCharge, 0));
    return {
      codCollected: cod.reduce((s, o) => s + o.quote.total, 0),
      onlineCollected: online.reduce((s, o) => s + o.quote.total, 0),
      companyUpi: orders.reduce((s, o) => s + o.quote.handling + o.quote.surge, 0),
      tailorPayouts: commission.tailorEarning,
      deliveryPayouts: orders.reduce((s, o) => s + o.quote.delivery, 0),
      platformCommission: commission.platformCommission,
      cityOfficeShare: commission.cityOfficeShare,
    };
  }, [stats, orders]);

  const subscriberCounts = useMemo(() => {
    if (stats) {
      return { Karigar: stats.subs_karigar, Ustad: stats.subs_ustad, Meher: stats.subs_meher, Shahi: stats.subs_shahi };
    }
    const base: Record<string, number> = { Karigar: 0, Ustad: 0, Meher: 0, Shahi: 0 };
    if (profile?.subscription_plan) base[profile.subscription_plan] += 1;
    return base;
  }, [stats, profile]);

  // A single chronological feed across order-stage events, support tickets,
  // and new registrations — the "what's actually happening right now" view
  // that KPI counts alone can't give an operator scanning the dashboard.
  const activity = useMemo(() => {
    type Item = { id: string; at: string; icon: LucideIcon; tone: keyof typeof KPI_TONE; title: string; meta: string };
    const items: Item[] = [];

    for (const o of orders) {
      for (const h of o.history) {
        const isFlag = h.label.toLowerCase().startsWith('flagged');
        items.push({
          id: `${o.id}-${h.at}-${h.label}`,
          at: h.at,
          icon: isFlag ? Flag : h.label === 'Delivered' ? CheckCircle2 : ClipboardList,
          tone: h.label === 'Delivered' ? 'ok' : isFlag ? 'danger' : 'charcoal',
          title: h.label,
          meta: `${o.serviceName} · #${o.id.slice(0, 8)}`,
        });
      }
    }
    for (const t of supportTickets) {
      items.push({
        id: `${t.id}-open`, at: t.createdAt, icon: Flag, tone: 'danger',
        title: `Ticket opened — ${ORDER_ISSUE_LABEL[t.issueType]}`, meta: `Order #${t.orderId.slice(0, 8)}`,
      });
      if (t.closedAt) {
        items.push({
          id: `${t.id}-closed`, at: t.closedAt, icon: CheckCircle2, tone: 'ok',
          title: 'Ticket resolved', meta: `Order #${t.orderId.slice(0, 8)}`,
        });
      }
    }
    for (const tl of tailorRegistry) {
      if (tl.created_at) {
        items.push({ id: `${tl.id}-reg`, at: tl.created_at, icon: UserPlus, tone: 'gold', title: `${tl.shop} registered`, meta: 'Tailor registry' });
      }
    }
    for (const d of deliveryRegistry) {
      if (d.created_at) {
        items.push({
          id: `${d.id}-reg`, at: d.created_at, icon: UserPlus, tone: 'gold',
          title: `${d.name} registered`, meta: d.role === 'pickup' ? 'Pickup registry' : 'Delivery registry',
        });
      }
    }

    return items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 10);
  }, [orders, supportTickets, tailorRegistry, deliveryRegistry]);

  function submitCityManager(e: React.FormEvent) {
    e.preventDefault();
    if (!cmName.trim() || !cmPhone.trim()) return;
    addCityManager({ name: cmName.trim(), phone: cmPhone.trim(), city: cmCity.trim() || 'Kanpur' });
    setCmName('');
    setCmPhone('');
  }

  function login(e: React.FormEvent) {
    e.preventDefault();
    if (passcode.trim().toLowerCase() !== ADMIN_PASSCODE) {
      setError('Incorrect passcode.');
      return;
    }
    sessionStorage.setItem(SESSION_KEY, '1');
    setAuthed(true);
  }

  if (!authed) {
    return (
      <main className="page" style={{ maxWidth: 420 }}>
        <p className="eyebrow">Internal · not on the public site</p>
        <h1 className="page-title">Admin sign-in</h1>
        <p className="page-desc">Reached via More Options under an admin sign-in. Demo passcode: <span className="mono">{ADMIN_PASSCODE}</span></p>
        <form className="card" style={{ padding: 24 }} onSubmit={login}>
          <div className="field">
            <label>Admin passcode</label>
            <input className="input" type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} autoFocus />
          </div>
          {error && <p style={{ color: 'var(--thread)', fontSize: 12.5, marginTop: -8 }}>{error}</p>}
          <button className="btn btn-primary btn-block" type="submit">Enter dashboard</button>
        </form>
      </main>
    );
  }

  return (
    <main className="page">
      <p className="eyebrow">Internal · not on the public site</p>
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="page-desc">Where Head Office monitors every tailor, every delivery partner, and everything moving through checkout.</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <span className="pill pill-indigo">
          {usingRealStats ? 'Live counts from Supabase — real, platform-wide' : 'Supabase stats unavailable — showing this browser session only'}
        </span>
        <Link to="/admin/analytics" className="btn btn-sm btn-ghost"><BarChart3 size={13} /> View Analytics</Link>
      </div>

      <div className="section-head" style={{ marginTop: 8 }}>
        <span className="icon-badge"><BarChart3 size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Platform overview</h2>
      </div>
      <div className="grid grid-6" style={{ marginBottom: 44 }}>
        <KpiCard icon={Scissors} label="Active tailors" value={kpis.tailors} tone="gold" delay={0} />
        <KpiCard icon={PackageSearch} label="Pickup Executives" value={kpis.pickup} tone="charcoal" delay={60} />
        <KpiCard icon={Truck} label="Delivery Executives" value={kpis.delivery} tone="ok" delay={120} />
        <KpiCard icon={Users} label="Customers" value={kpis.customers} tone="gold" delay={180} />
        <KpiCard icon={ClipboardList} label="Active orders" value={kpis.activeOrders} tone="charcoal" delay={240} />
        <KpiCard
          icon={Wallet}
          label={usingRealStats ? 'Total GMV (all-time)' : 'GMV (this session)'}
          value={kpis.gmv}
          format={(n) => rupees(Math.round(n))}
          tone="ok"
          delay={300}
        />
      </div>

      <div className="section-head">
        <span className="icon-badge"><History size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Recent activity</h2>
      </div>
      {activity.length === 0 ? (
        <div style={{ marginBottom: 44 }}>
          <EmptyState icon={History} title="Nothing has happened yet" description="Order updates, registrations, and support activity will show up here." />
        </div>
      ) : (
        <div className="card" style={{ padding: 22, marginBottom: 44 }}>
          <div className="dash-timeline">
            {activity.map((item) => (
              <div className="dash-timeline-item" key={item.id}>
                <span className="dash-timeline-dot" style={{ background: KPI_TONE[item.tone].fg }} aria-hidden="true" />
                <div className="dash-timeline-body">
                  <div className="dash-timeline-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <item.icon size={13} style={{ color: KPI_TONE[item.tone].fg, flexShrink: 0 }} /> {item.title}
                  </div>
                  <div className="dash-timeline-meta">
                    {item.meta} · {new Date(item.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="section-head">
        <span className="icon-badge"><Scissors size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Tailor registry</h2>
      </div>
      <div style={{ marginBottom: 44 }}>
        <RegistryTable
          cols={['Name', 'Area', 'Registered', 'Status', '']}
          loading={registriesLoading}
          empty={<EmptyState icon={Inbox} title="No tailors yet" description="Approved tailors will appear in this registry." />}
          rows={tailorRegistry.map((t) => ({
            key: t.id,
            name: t.shop,
            sub: `${t.area}, ${t.city}`,
            registered: t.created_at ? new Date(t.created_at).toLocaleDateString('en-IN') : '—',
            status: t.status,
            actions: (
              <>
                {t.status !== 'active' && <button className="btn btn-sm btn-indigo" onClick={() => approveTailor(t.id)}>Approve</button>}
                {t.status !== 'suspended' && <button className="btn btn-sm btn-ghost" onClick={() => suspendTailor(t.id)}>Suspend</button>}
              </>
            ),
          }))}
        />
      </div>

      <div className="section-head">
        <span className="icon-badge"><Truck size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Pickup &amp; Delivery registry</h2>
      </div>
      <div style={{ marginBottom: 44 }}>
        <RegistryTable
          cols={['Name', 'Coverage', 'Registered', 'Status', '']}
          loading={registriesLoading}
          empty={<EmptyState icon={Inbox} title="No pickup or delivery partners yet" description="Approved partners will appear in this registry." />}
          rows={deliveryRegistry.map((d) => ({
            key: d.id,
            name: (
              <>
                {d.name}
                <span className={'pill pill-dot ' + (d.role === 'pickup' ? 'pill-pending' : 'pill-indigo')} style={{ fontSize: 9.5, padding: '2px 8px' }}>
                  {d.role === 'pickup' ? 'Pickup' : 'Delivery'}
                </span>
              </>
            ),
            sub: `${d.city} — ${d.coverage_radius_km}km radius`,
            registered: d.created_at ? new Date(d.created_at).toLocaleDateString('en-IN') : '—',
            status: d.status,
            actions: (
              <>
                {d.status !== 'active' && <button className="btn btn-sm btn-indigo" onClick={() => approveDelivery(d.id)}>Approve</button>}
                {d.status !== 'suspended' && <button className="btn btn-sm btn-ghost" onClick={() => suspendDelivery(d.id)}>Suspend</button>}
              </>
            ),
          }))}
        />
      </div>

      <div className="section-head">
        <span className="icon-badge"><UserCog size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>City Managers</h2>
      </div>
      <div className="grid grid-2" style={{ marginBottom: 44, alignItems: 'start' }}>
        <div className="card" style={{ padding: 20 }}>
          {cityManagers.length === 0 && (
            <EmptyState icon={UserCog} title="No city managers appointed yet" />
          )}
          {cityManagers.map((m) => (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px dashed var(--line)', fontSize: 13 }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--indigo)' }}>{m.name}</div>
                <div className="muted" style={{ fontSize: 11.5 }}>{m.city} · {m.phone}</div>
              </div>
              <span className="pill pill-dot pill-active">Appointed</span>
            </div>
          ))}
        </div>
        <form className="card" style={{ padding: 20 }} onSubmit={submitCityManager}>
          <div className="field"><label>Full name</label><input className="input" value={cmName} onChange={(e) => setCmName(e.target.value)} required /></div>
          <div className="field"><label>Phone</label><input className="input" value={cmPhone} onChange={(e) => setCmPhone(e.target.value)} required /></div>
          <div className="field"><label>City</label><input className="input" value={cmCity} onChange={(e) => setCmCity(e.target.value)} /></div>
          <button className="btn btn-primary btn-block" type="submit">Appoint City Manager</button>
        </form>
      </div>

      <div className="section-head">
        <span className="icon-badge"><Wallet size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Orders &amp; payments monitoring</h2>
      </div>
      <div className="grid grid-5" style={{ marginBottom: 44 }}>
        <KpiCard icon={Clock} label="Pending" value={pipeline.pending} tone="charcoal" />
        <KpiCard icon={RefreshCw} label="In progress" value={pipeline.inProgress} tone="gold" />
        <KpiCard icon={CheckCircle2} label="Completed" value={pipeline.completed} tone="ok" />
        <KpiCard icon={AlertTriangle} label="Disputed" value={pipeline.disputed} tone="danger" />
        <KpiCard icon={XCircle} label="Cancelled" value={pipeline.cancelled} tone="charcoal" />
      </div>

      <div className="section-head">
        <span className="icon-badge"><ClipboardList size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Operational queue (this session)</h2>
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: -10, marginBottom: 16 }}>
        Every active order grouped by where it sits in the pipeline — this is what a City Manager would use to spot a backlog before it becomes a complaint.
      </p>
      {orders.filter((o) => o.status !== 'disputed' && o.status !== 'cancelled').length === 0 ? (
        <p className="muted" style={{ fontSize: 13, marginBottom: 44 }}>No active orders in this browser session yet.</p>
      ) : (
        <div className="queue-board" style={{ marginBottom: 44 }}>
          {ORDER_STAGES.map((stage) => {
            const stageOrders = orders.filter((o) => o.stage === stage.key && o.status !== 'disputed' && o.status !== 'cancelled');
            return (
              <div className="queue-column" key={stage.key}>
                <div className="queue-column-head">
                  <span>{QUEUE_COLUMN_LABEL[stage.key]}</span>
                  <span className="queue-count">{stageOrders.length}</span>
                </div>
                <div className="queue-column-body">
                  {stageOrders.map((o) => (
                    <div className="queue-card" key={o.id}>
                      <div className="queue-card-title">{o.serviceName}</div>
                      <div className="queue-card-sub">{o.tailorName} · #{o.id.slice(0, 8)}</div>
                      <div className="queue-card-actions">
                        <button className="btn btn-sm btn-indigo" disabled={o.stage === 'delivered'} onClick={() => advanceOrderStage(o.id)}>
                          Advance →
                        </button>
                        <select
                          className="select"
                          style={{ fontSize: 11 }}
                          value=""
                          onChange={(e) => {
                            if (e.target.value) createSupportTicket({ orderId: o.id, issueType: e.target.value as OrderIssueType });
                          }}
                        >
                          <option value="">Flag issue…</option>
                          {(Object.entries(ORDER_ISSUE_LABEL) as [OrderIssueType, string][]).map(([type, label]) => (
                            <option key={type} value={type}>{label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="section-head">
        <span className="icon-badge"><AlertTriangle size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Needs attention</h2>
      </div>
      <div className="stack-sm" style={{ marginBottom: 44 }}>
        {orders.filter((o) => o.status === 'disputed').length === 0 && (
          <p className="muted" style={{ fontSize: 13 }}>Nothing flagged — all orders are moving normally.</p>
        )}
        {orders.filter((o) => o.status === 'disputed').map((o) => (
          <div key={o.id} className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderColor: 'var(--thread)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="icon-badge" style={{ background: 'var(--thread-dim)', color: 'var(--thread)' }}><AlertTriangle size={16} /></span>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--indigo)', fontSize: 13.5 }}>{o.serviceName} · {o.tailorName}</div>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  #{o.id.slice(0, 8)} · {o.issue ? ORDER_ISSUE_LABEL[o.issue.type] : 'Disputed'}
                </div>
              </div>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => resolveOrderIssue(o.id)}>Mark resolved</button>
          </div>
        ))}
      </div>

      <div className="section-head">
        <span className="icon-badge"><Flag size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Support tickets</h2>
      </div>
      <div className="stack-sm" style={{ marginBottom: 44 }}>
        {supportTickets.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No support tickets yet — flagging an order in the queue above creates one.</p>}
        {supportTickets.map((t) => {
          const order = orders.find((o) => o.id === t.orderId);
          const isClosed = t.status === 'resolved' || t.status === 'closed';
          return (
            <div key={t.id} className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--indigo)', fontSize: 13.5 }}>{ORDER_ISSUE_LABEL[t.issueType]}</div>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    {order ? `#${order.id.slice(0, 8)} · ${order.serviceName}` : `Order #${t.orderId.slice(0, 8)}`} · Opened {new Date(t.createdAt).toLocaleString('en-IN')}
                  </div>
                </div>
                <span className={'pill pill-dot ' + (t.status === 'open' ? 'pill-pending' : t.status === 'in_progress' ? 'pill-indigo' : t.status === 'resolved' ? 'pill-active' : 'pill-suspended')}>
                  {t.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-2" style={{ gap: 10, marginBottom: 10 }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Priority</label>
                  <select className="select" value={t.priority} disabled={isClosed} onChange={(e) => updateSupportTicket(t.id, { priority: e.target.value as TicketPriority })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Assigned to</label>
                  <select className="select" value={t.assignedTo ?? ''} disabled={isClosed} onChange={(e) => updateSupportTicket(t.id, { assignedTo: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {cityManagers.map((m) => <option key={m.id} value={m.name}>{m.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="field" style={{ marginBottom: 10 }}>
                <label>Notes</label>
                <textarea className="textarea" style={{ minHeight: 54 }} value={t.notes} disabled={isClosed} onChange={(e) => updateSupportTicket(t.id, { notes: e.target.value })} />
              </div>

              {!isClosed ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 200px' }}
                    placeholder="Resolution notes…"
                    value={t.resolution ?? ''}
                    onChange={(e) => updateSupportTicket(t.id, { resolution: e.target.value })}
                  />
                  <button className="btn btn-sm btn-indigo" onClick={() => updateSupportTicket(t.id, { status: 'resolved' })}>Resolve</button>
                </div>
              ) : (
                <div className="muted" style={{ fontSize: 12 }}>
                  Resolved: {t.resolution || '—'}{t.closedAt ? ` · ${new Date(t.closedAt).toLocaleString('en-IN')}` : ''}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="section-head">
        <span className="icon-badge"><Wallet size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Payments reconciliation</h2>
      </div>
      <div className="grid grid-2" style={{ marginBottom: 44 }}>
        <div className="card" style={{ padding: 20 }}>
          <h5 style={{ margin: '0 0 10px', fontFamily: 'var(--disp)', fontSize: 13.5, color: 'var(--indigo)' }}>COD reconciliation</h5>
          <MiniRow k="Collected via COD (scanner/cash)" v={rupees(money.codCollected)} />
          <MiniRow k="Collected online" v={rupees(money.onlineCollected)} />
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h5 style={{ margin: '0 0 10px', fontFamily: 'var(--disp)', fontSize: 13.5, color: 'var(--indigo)' }}>UPI payout status</h5>
          <MiniRow k="Tailor payouts (70% of service charge)" v={rupees(money.tailorPayouts)} />
          <MiniRow k="Delivery payouts" v={rupees(money.deliveryPayouts)} />
          <MiniRow k="Platform commission (25%)" v={rupees(money.platformCommission)} />
          <MiniRow k="City office share (5%)" v={rupees(money.cityOfficeShare)} />
          <MiniRow k="Company account (handling+surge)" v={rupees(money.companyUpi)} />
        </div>
      </div>

      <div className="section-head">
        <span className="icon-badge"><Users size={15} /></span>
        <h2 className="sub-title" style={{ margin: 0 }}>Subscriptions &amp; revenue</h2>
      </div>
      <div className="grid grid-2">
        <div className="card" style={{ padding: 20 }}>
          <h5 style={{ margin: '0 0 10px', fontFamily: 'var(--disp)', fontSize: 13.5, color: 'var(--indigo)' }}>
            Active subscribers by plan{usingRealStats ? '' : ' (this browser)'}
          </h5>
          {PLAN_PRICING.customer.map((p) => (
            <MiniRow key={p.name} k={p.name} v={String(subscriberCounts[p.name as keyof typeof subscriberCounts])} />
          ))}
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h5 style={{ margin: '0 0 10px', fontFamily: 'var(--disp)', fontSize: 13.5, color: 'var(--indigo)' }}>Recent reviews (this session)</h5>
          {[...userReviews].slice(0, 4).map((r) => (
            <div key={r.id} style={{ fontSize: 12, padding: '6px 0', borderBottom: '1px dashed var(--line)' }}>
              <b>{r.author}</b> on {r.target} — {'★'.repeat(r.rating)}
            </div>
          ))}
          {userReviews.length === 0 && <p className="muted" style={{ fontSize: 12 }}>No reviews submitted yet in this browser.</p>}
        </div>
      </div>
    </main>
  );
}

function RegistryTable({
  cols, rows, loading, empty,
}: {
  cols: string[];
  rows: { key: string; name: React.ReactNode; sub: string; registered: string; status: 'active' | 'pending' | 'suspended'; actions?: React.ReactNode }[];
  loading: boolean;
  empty: React.ReactNode;
}) {
  return (
    <div className="dash-table-wrap">
      <table className="dash-table">
        <thead>
          <tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
        </thead>
        <tbody>
          {loading && Array.from({ length: 3 }).map((_, i) => (
            <tr key={i}>
              <td><Skeleton width="70%" height={13} /></td>
              <td><Skeleton width="60%" height={12} /></td>
              <td><Skeleton width="50%" height={12} /></td>
              <td><Skeleton width={78} height={18} radius={999} /></td>
              <td><Skeleton width={64} height={24} radius={8} /></td>
            </tr>
          ))}
          {!loading && rows.map((r) => (
            <tr key={r.key}>
              <td className="dash-table-name">{r.name}</td>
              <td className="muted">{r.sub}</td>
              <td className="muted">{r.registered}</td>
              <td><StatusPill status={r.status} /></td>
              <td><div className="dash-table-actions">{r.actions}</div></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!loading && rows.length === 0 && empty}
    </div>
  );
}

function MiniRow({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0', borderBottom: '1px dashed var(--line)' }}>
      <span className="muted">{k}</span>
      <span className="mono" style={{ fontWeight: 600 }}>{v}</span>
    </div>
  );
}
