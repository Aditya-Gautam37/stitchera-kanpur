import { Check } from 'lucide-react';
import { ORDER_STAGES } from '../lib/types';
import type { Order } from '../lib/types';

/** "Live Order Tracking" checklist — architecture v1 §9. Shared across Orders,
 *  OrderConfirmed and OrderDetail so all three stay in sync automatically. */
export default function TrackingChecklist({ order }: { order: Order }) {
  const currentIdx = ORDER_STAGES.findIndex((s) => s.key === order.stage);
  const stopped = order.status === 'disputed' || order.status === 'cancelled';
  return (
    <div className="tracking-checklist">
      {ORDER_STAGES.map((s, i) => {
        const done = !stopped && i <= currentIdx;
        return (
          <div key={s.key} className={'tracking-step' + (done ? ' done' : '')}>
            <span className="tracking-dot">{done && <Check size={11} strokeWidth={3} />}</span>
            {s.label}
          </div>
        );
      })}
    </div>
  );
}
