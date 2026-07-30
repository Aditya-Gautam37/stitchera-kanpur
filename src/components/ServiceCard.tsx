import type { CSSProperties } from 'react';
import { Clock, ArrowRight, type LucideIcon } from 'lucide-react';
import CategoryArt from './CategoryArt';

export interface ServiceCardProps {
  name: string;
  blurb: string;
  icon: LucideIcon;
  tone: string;
  bg: string;
  variant?: number;
  deliveryTime?: string;
  /** Compact omits the delivery-time meta row and the "Continue" line —
   *  used for the Home page's smaller category teasers. */
  compact?: boolean;
  /** "Starting from ₹…" price — shown on individual-service cards (the
   *  All Services grid). Omitted entirely for plain category cards. */
  price?: number;
  /** Small corner label, e.g. "Popular" / "Best Value". */
  badge?: string;
  onClick: () => void;
  /** When provided, renders a second "Book Now" action alongside the
   *  primary click target — skips straight into the booking flow rather
   *  than opening the service-details/FAQ screen first. */
  onQuickBook?: () => void;
  style?: CSSProperties;
}

/** A single service/category card — used on the "Choose a service" step,
 *  the Home page's category teasers, and the All Services discovery grid.
 *  Fully keyboard-operable (it's a native <button>): Tab to focus, Enter/Space
 *  to activate. */
export default function ServiceCard({
  name, blurb, icon: Icon, tone, bg, variant = 0, deliveryTime, compact = false,
  price, badge, onClick, onQuickBook, style,
}: ServiceCardProps) {
  return (
    <div className="svc-card-wrap" style={style}>
      <button type="button" className="svc-card" onClick={onClick}>
        {badge && <span className="svc-card-badge">{badge}</span>}
        <span className="svc-card-art">
          <CategoryArt tone={tone} variant={variant} />
          <span className="svc-card-icon" style={{ background: bg, color: tone }}>
            <Icon size={20} />
          </span>
        </span>
        <span className="svc-card-body">
          <span className="svc-card-title">{name}</span>
          <span className="svc-card-desc">{blurb}</span>
          <span className="svc-card-row">
            {price !== undefined && (
              <span className="svc-card-price mono">From ₹{price}</span>
            )}
            {!compact && deliveryTime && (
              <span className="svc-card-meta"><Clock size={11} /> {deliveryTime}</span>
            )}
          </span>
          {!compact && !onQuickBook && (
            <span className="svc-card-cta">Continue <ArrowRight size={13} /></span>
          )}
          {!compact && onQuickBook && (
            <span className="svc-card-cta">View Service <ArrowRight size={13} /></span>
          )}
        </span>
      </button>
      {onQuickBook && (
        <button
          type="button"
          className="btn btn-primary svc-card-book"
          onClick={(e) => { e.stopPropagation(); onQuickBook(); }}
        >
          Book Now
        </button>
      )}
    </div>
  );
}
