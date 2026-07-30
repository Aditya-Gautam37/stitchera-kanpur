/** Icon-badge tint pairs shared by every KPI/metric card across the admin
 *  dashboard — each is one of the already-AA-checked dim/accent pairs used
 *  throughout the app (see index.css's palette comments), never a raw color
 *  invented just for a card. "danger" is reserved for genuinely concerning
 *  metrics (delays, cancellations, disputes), not used decoratively. */
export const KPI_TONE = {
  gold: { bg: 'var(--gold-dim)', fg: 'var(--gold)' },
  charcoal: { bg: 'var(--charcoal-dim)', fg: 'var(--charcoal)' },
  ok: { bg: 'var(--ok-dim)', fg: 'var(--ok)' },
  danger: { bg: 'var(--danger-dim)', fg: 'var(--danger)' },
} as const;

export type KpiTone = keyof typeof KPI_TONE;
