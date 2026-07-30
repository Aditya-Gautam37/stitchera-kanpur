import type { LucideIcon } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import { KPI_TONE, type KpiTone } from '../lib/kpiTone';

export interface KpiCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  sub?: string;
  tone: KpiTone;
  format?: (n: number) => string;
  delay?: number;
}

/** A restrained ivory card with a small colored icon badge and a count-up
 *  number — the "premium enterprise" alternative to a card flooded with
 *  solid accent color, used for every metric on Admin.tsx and
 *  AdminAnalytics.tsx. */
export default function KpiCard({ icon: Icon, label, value, sub, tone, format, delay = 0 }: KpiCardProps) {
  const t = KPI_TONE[tone];
  return (
    <div className="dash-kpi-card" style={{ animationDelay: `${delay}ms` }}>
      <span className="dash-kpi-icon" style={{ background: t.bg, color: t.fg }}><Icon size={17} /></span>
      <div className="dash-kpi-value"><AnimatedNumber value={value} format={format} /></div>
      <div className="dash-kpi-label">{label}</div>
      {sub && <div className="dash-kpi-sub">{sub}</div>}
    </div>
  );
}
