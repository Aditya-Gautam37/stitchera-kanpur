import { useEffect, useState } from 'react';
import { ShieldCheck, Clock, XCircle } from 'lucide-react';
import { useApp } from '../state/useApp';
import { api } from '../lib/api';
import Skeleton from '../components/Skeleton';

interface PartnerRow {
  status: 'active' | 'pending' | 'suspended';
  status_reason?: string | null;
  admin_approved?: boolean;
}

/** Shown to tailor/pickup/delivery accounts after sign-in — the
 *  "Application under review" page required until an administrator
 *  approves the account. Also surfaces a rejected/suspended state with
 *  the required explanation, per the approved rejected-vs-suspended
 *  design (pending->suspended + admin_approved distinguishes the two). */
export default function PendingApproval() {
  const { profile } = useApp();
  const [row, setRow] = useState<PartnerRow | null | undefined>(undefined);

  useEffect(() => {
    if (!profile) return;
    const fetcher = profile.role === 'tailor' ? api.getTailorByProfileId : api.getDeliveryPartnerByProfileId;
    fetcher(profile.id).then((r) => setRow(r as PartnerRow | null));
  }, [profile]);

  if (row === undefined) {
    return (
      <main className="page center" style={{ maxWidth: 480 }}>
        <Skeleton width="60%" height={20} style={{ marginBottom: 12 }} />
        <Skeleton width="100%" height={80} />
      </main>
    );
  }

  const isRejected = row?.status === 'suspended' && !row.admin_approved;
  const isSuspended = row?.status === 'suspended' && row.admin_approved;
  const isActive = row?.status === 'active';

  return (
    <main className="page center" style={{ maxWidth: 480, textAlign: 'center' }}>
      <div className="card" style={{ padding: 32 }}>
        {isActive && (
          <>
            <ShieldCheck size={28} style={{ color: 'var(--ok)', marginBottom: 10 }} />
            <h1 className="page-title" style={{ fontSize: 20 }}>You're approved!</h1>
            <p className="page-desc">Your account is active — refresh or head to your dashboard to get started.</p>
          </>
        )}
        {(!row || row.status === 'pending') && (
          <>
            <Clock size={28} style={{ color: 'var(--gold)', marginBottom: 10 }} />
            <h1 className="page-title" style={{ fontSize: 20 }}>Application under review</h1>
            <p className="page-desc">
              Thanks for applying — an administrator is reviewing your details. You'll be notified as soon
              as your account is approved. You can sign in any time to check back here.
            </p>
          </>
        )}
        {isRejected && (
          <>
            <XCircle size={28} style={{ color: 'var(--danger)', marginBottom: 10 }} />
            <h1 className="page-title" style={{ fontSize: 20 }}>Application not approved</h1>
            <p className="page-desc">{row.status_reason || 'Your application was not approved at this time.'}</p>
          </>
        )}
        {isSuspended && (
          <>
            <XCircle size={28} style={{ color: 'var(--danger)', marginBottom: 10 }} />
            <h1 className="page-title" style={{ fontSize: 20 }}>Account suspended</h1>
            <p className="page-desc">{row.status_reason || 'Your account has been suspended. Contact support for more information.'}</p>
          </>
        )}
      </div>
    </main>
  );
}
