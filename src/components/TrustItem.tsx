import type { LucideIcon } from 'lucide-react';

export interface TrustItemProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** A single trust indicator — icon, title, one-line description. Used both
 *  as a compact strip under the Services page hero and as a larger grid
 *  in the dedicated trust section. */
export default function TrustItem({ icon: Icon, title, description }: TrustItemProps) {
  return (
    <div className="trust-item">
      <span className="icon-badge trust-item-icon"><Icon size={16} /></span>
      <div>
        <div className="trust-item-title">{title}</div>
        <div className="trust-item-desc">{description}</div>
      </div>
    </div>
  );
}
