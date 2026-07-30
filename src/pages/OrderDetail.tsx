import { useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Printer, LifeBuoy, Star, History, CalendarClock } from 'lucide-react';
import { useApp } from '../state/useApp';
import { rupees } from '../lib/pricing';
import { friendlyDate, SLOT_WINDOW } from '../lib/dates';
import TrackingChecklist from '../components/TrackingChecklist';
import { ORDER_ISSUE_LABEL, stageLabel } from '../lib/types';
import type { Measurements } from '../lib/types';

type Tab = 'track' | 'payment' | 'measurements' | 'invoice' | 'support';
const TABS: { key: Tab; label: string }[] = [
  { key: 'track', label: 'Track Order' },
  { key: 'payment', label: 'Payment' },
  { key: 'measurements', label: 'Measurements' },
  { key: 'invoice', label: 'Invoice' },
  { key: 'support', label: 'Support' },
];

const MEASUREMENT_LABEL: Record<keyof Measurements, string> = {
  chest: 'Chest', waist: 'Waist', shoulder: 'Shoulder', sleeve: 'Sleeve', height: 'Height', neck: 'Neck', hip: 'Hip',
};

const ISSUE_HELP: Record<string, string> = {
  pickup_declined: 'Your pickup executive was unable to take this job — a new one is being assigned.',
  tailor_declined: 'The assigned tailor was unable to take this order — we\'re re-matching it now.',
  customer_unavailable: 'We couldn\'t reach you at the scheduled pickup — reply to confirm a new time.',
  reschedule_requested: 'We\'ve received your reschedule request — our team will confirm a new pickup slot shortly.',
  deadline_missed: 'This order is running behind the estimated delivery — we\'re following up with the tailor.',
};

export default function OrderDetail() {
  const { orderId } = useParams();
  const { isSignedIn, orders, profile, supportTickets, createSupportTicket } = useApp();
  const [tab, setTab] = useState<Tab>('track');
  const [rescheduleNote, setRescheduleNote] = useState('');

  if (!isSignedIn) return <Navigate to="/signin" replace />;
  const order = orders.find((o) => o.id === orderId && o.customerId === profile?.id);
  if (!order) return <Navigate to="/orders" replace />;

  const balance = order.quote.total - order.quote.advanceDue;
  const myTickets = supportTickets.filter((t) => t.orderId === order.id);
  const openTicket = myTickets.find((t) => t.status !== 'resolved' && t.status !== 'closed');

  function requestReschedule() {
    createSupportTicket({ orderId: order!.id, issueType: 'reschedule_requested', notes: rescheduleNote.trim() });
    setRescheduleNote('');
  }

  return (
    <main className="page" style={{ maxWidth: 680 }}>
      <Link to="/orders" className="tb-link" style={{ display: 'inline-flex', color: 'var(--muted)', marginBottom: 14, fontSize: 12.5 }}>
        <ArrowLeft size={14} /> Back to My Orders
      </Link>
      <p className="eyebrow">Order #{order.id.slice(0, 8)}</p>
      <h1 className="page-title" style={{ fontSize: 24 }}>{order.serviceName}</h1>
      <p className="page-desc" style={{ marginBottom: 20 }}>{order.tailorName}</p>

      {order.issue && (
        <div className="note-box" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 20 }}>
          <AlertTriangle size={16} style={{ color: 'var(--thread)', flexShrink: 0, marginTop: 1 }} />
          <div>
            <b>{ORDER_ISSUE_LABEL[order.issue.type]}</b>
            <div style={{ marginTop: 2 }}>{ISSUE_HELP[order.issue.type]}</div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button key={t.key} className={'btn btn-sm ' + (tab === t.key ? 'btn-indigo' : 'btn-ghost')} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'track' && (
        <>
          <div className="card" style={{ padding: '20px 22px', marginBottom: 16 }}>
            <h4 style={{ margin: '0 0 4px', fontFamily: 'var(--disp)', fontSize: 14.5, color: 'var(--indigo)' }}>Current status</h4>
            <p className="muted" style={{ fontSize: 12, margin: '0 0 4px' }}>
              {order.status === 'cancelled' ? 'This order was cancelled.' : `Currently: ${stageLabel(order.stage)}`}
            </p>
            <TrackingChecklist order={order} />
          </div>

          <div className="card" style={{ padding: '20px 22px' }}>
            <h4 style={{ margin: '0 0 12px', fontFamily: 'var(--disp)', fontSize: 14.5, color: 'var(--indigo)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <History size={15} /> History
            </h4>
            <div className="stack-sm">
              {[...order.history].reverse().map((ev, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '7px 0', borderBottom: '1px dashed var(--line)' }}>
                  <span>{ev.label}</span>
                  <span className="muted mono" style={{ fontSize: 11 }}>
                    {new Date(ev.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === 'payment' && (
        <div className="card" style={{ padding: '20px 22px' }}>
          <h4 style={{ margin: '0 0 14px', fontFamily: 'var(--disp)', fontSize: 14.5, color: 'var(--indigo)' }}>Charge breakdown</h4>
          {order.quote.lines.map((l) => (
            <div key={l.key} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 0', borderBottom: '1px dashed var(--line)' }}>
              <span className="muted">{l.label}</span>
              <span className="mono">{rupees(l.amount)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5, fontWeight: 700, padding: '10px 0' }}>
            <span>Order total</span>
            <span className="mono">{rupees(order.quote.total)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0', color: 'var(--thread)' }}>
            <span>Paid ({order.paymentMethod === 'online' ? 'online' : 'via COD advance'})</span>
            <span className="mono">{rupees(order.quote.advanceDue)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0' }}>
            <span className="muted">Balance due on delivery</span>
            <span className="mono">{rupees(balance)}</span>
          </div>
        </div>
      )}

      {tab === 'measurements' && (
        <div className="card" style={{ padding: '20px 22px' }}>
          <h4 style={{ margin: '0 0 14px', fontFamily: 'var(--disp)', fontSize: 14.5, color: 'var(--indigo)' }}>Measurements used for this order</h4>
          {order.measurements && Object.keys(order.measurements).length > 0 ? (
            <div className="grid grid-4" style={{ gap: 10 }}>
              {(Object.keys(MEASUREMENT_LABEL) as (keyof Measurements)[])
                .filter((k) => order.measurements?.[k] != null)
                .map((k) => (
                  <div key={k} className="card" style={{ padding: '10px 12px', textAlign: 'center' }}>
                    <div className="muted" style={{ fontSize: 10.5 }}>{MEASUREMENT_LABEL[k]}</div>
                    <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--indigo)' }}>{order.measurements![k]}"</div>
                  </div>
                ))}
            </div>
          ) : order.measurementsAtPickup ? (
            <p className="muted" style={{ fontSize: 13 }}>Measurements will be taken in person by your pickup executive.</p>
          ) : (
            <p className="muted" style={{ fontSize: 13 }}>No measurements were recorded for this order.</p>
          )}
        </div>
      )}

      {tab === 'invoice' && (
        <div className="card" style={{ padding: '24px 26px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
            <div>
              <div style={{ fontFamily: 'var(--disp)', fontWeight: 800, fontSize: 17, color: 'var(--indigo)' }}>Stitchera</div>
              <div className="muted" style={{ fontSize: 11.5 }}>Kanpur pilot</div>
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => window.print()}><Printer size={13} /> Print</button>
          </div>
          <div className="mono" style={{ fontSize: 12, marginBottom: 16 }}>
            Invoice for Order #{order.id.slice(0, 8)} · {new Date(order.created_at).toLocaleDateString('en-IN')}
          </div>
          <MiniRow k="Service" v={order.serviceName} />
          {order.fabricType && <MiniRow k="Fabric" v={order.fabricType} />}
          {order.quantity && <MiniRow k="Quantity" v={String(order.quantity)} />}
          {order.addressLine && <MiniRow k="Pickup address" v={order.addressLine} />}
          {order.pickupDate && <MiniRow k="Pickup" v={`${friendlyDate(order.pickupDate)}${order.pickupSlot ? ` · ${SLOT_WINDOW[order.pickupSlot]}` : ''}`} />}
          <div style={{ height: 1, background: 'var(--line)', margin: '12px 0' }} />
          {order.quote.lines.map((l) => <MiniRow key={l.key} k={l.label} v={rupees(l.amount)} />)}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, padding: '10px 0 0' }}>
            <span>Total</span>
            <span className="mono">{rupees(order.quote.total)}</span>
          </div>
        </div>
      )}

      {tab === 'support' && (
        <div className="card" style={{ padding: '20px 22px' }}>
          <h4 style={{ margin: '0 0 10px', fontFamily: 'var(--disp)', fontSize: 14.5, color: 'var(--indigo)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <LifeBuoy size={16} /> Need help with this order?
          </h4>
          <p className="muted" style={{ fontSize: 13, margin: '0 0 16px' }}>
            Check the Help centre for common questions, or reach out and reference order #{order.id.slice(0, 8)}.
          </p>

          {myTickets.length > 0 && (
            <div className="stack-sm" style={{ marginBottom: 16 }}>
              {myTickets.map((t) => (
                <div key={t.id} className="note-box" style={{ margin: 0 }}>
                  <b>{ORDER_ISSUE_LABEL[t.issueType]}</b>
                  <span className="pill pill-indigo" style={{ marginLeft: 8, fontSize: 10 }}>{t.status.replace('_', ' ')}</span>
                  {t.resolution && <div style={{ marginTop: 4 }}>Resolution: {t.resolution}</div>}
                </div>
              ))}
            </div>
          )}

          <Link to="/help" className="btn btn-ghost btn-block" style={{ marginBottom: 10 }}>Go to Help centre</Link>

          {!openTicket && order.status !== 'cancelled' && order.status !== 'completed' && (
            <div className="field" style={{ marginTop: 4 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><CalendarClock size={13} /> Need a different pickup time?</label>
              <textarea className="textarea" style={{ minHeight: 50 }} placeholder="Optional note for our team…" value={rescheduleNote} onChange={(e) => setRescheduleNote(e.target.value)} />
              <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={requestReschedule}>Request a reschedule</button>
            </div>
          )}

          {!order.reviewed && order.status === 'completed' && (
            <Link to={`/orders/${order.id}/review`} className="btn btn-primary btn-block">
              <Star size={14} /> Leave a review
            </Link>
          )}
        </div>
      )}
    </main>
  );
}

function MiniRow({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '5px 0' }}>
      <span className="muted">{k}</span>
      <span style={{ fontWeight: 600, textAlign: 'right' }}>{v}</span>
    </div>
  );
}
