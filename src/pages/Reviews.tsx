import { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { api } from '../lib/api';
import type { Review, Role } from '../lib/types';
import { useApp } from '../state/useApp';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';

function ReviewCardSkeleton() {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <Skeleton width={110} height={14} />
        <Skeleton width={70} height={13} />
      </div>
      <Skeleton width="95%" height={12} style={{ marginBottom: 6 }} />
      <Skeleton width="60%" height={12} style={{ marginBottom: 10 }} />
      <Skeleton width={140} height={11} />
    </div>
  );
}

const ROLE_LABEL: Record<Role, string> = {
  customer: 'Customer',
  tailor: 'Tailor',
  pickup: 'Pickup Executive',
  delivery: 'Delivery Executive',
  city_manager: 'City Manager',
  admin: 'Administrator',
};

// City Managers are internal staff — not a publicly reviewable role.
const REVIEWABLE_ROLES: Role[] = ['customer', 'tailor', 'pickup', 'delivery'];

export default function Reviews() {
  const { profile, userReviews } = useApp();
  const [seedReviews, setSeedReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Role>(profile?.role ?? 'customer');

  useEffect(() => {
    api.getReviews().then((r) => {
      setSeedReviews(r);
      setLoading(false);
    });
  }, []);

  const all = [...userReviews, ...seedReviews].filter((r) => r.role === filter);

  return (
    <main className="page">
      <p className="eyebrow">Role-aware reviews</p>
      <h1 className="page-title">Reviews</h1>
      <p className="page-desc">Shown per role — customer, tailor, or delivery-partner reviews.</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 22, flexWrap: 'wrap' }}>
        {REVIEWABLE_ROLES.map((r) => (
          <button key={r} className={'btn btn-sm ' + (filter === r ? 'btn-indigo' : 'btn-ghost')} onClick={() => setFilter(r)}>
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>

      {loading && (
        <div className="stack-sm">
          {Array.from({ length: 3 }).map((_, i) => <ReviewCardSkeleton key={i} />)}
        </div>
      )}

      <div className="stack-sm">
        {!loading && all.map((r) => (
          <div key={r.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--indigo)' }}>{r.author}</span>
              <span className="mono" style={{ fontSize: 12.5, color: 'var(--marigold)' }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
            </div>
            <p style={{ fontSize: 13, margin: '0 0 6px', lineHeight: 1.5 }}>{r.body}</p>
            <span className="muted" style={{ fontSize: 11.5 }}>on {r.target} · {new Date(r.created_at).toLocaleDateString('en-IN')}</span>
          </div>
        ))}
        {!loading && all.length === 0 && (
          <EmptyState icon={MessageSquare} title="No reviews yet for this role" description="Reviews will show up here once customers start leaving feedback." />
        )}
      </div>
    </main>
  );
}
