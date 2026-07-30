import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export interface EmptyStateAction {
  label: string;
  to?: string;
  onClick?: () => void;
}

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: EmptyStateAction;
}

/** One consistent "nothing here yet" block — icon, title, optional detail
 *  line, optional single action — used for every empty list/table/search
 *  result in the app instead of a mix of bare <p className="muted"> lines
 *  and ad-hoc .empty-state divs. */
export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {Icon && (
        <span className="empty-state-icon" aria-hidden="true">
          <Icon size={20} />
        </span>
      )}
      <p className="empty-state-title">{title}</p>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && (
        action.to ? (
          <NavLink to={action.to} className="btn btn-primary" style={{ marginTop: 14 }}>{action.label}</NavLink>
        ) : (
          <button type="button" className="btn btn-primary" style={{ marginTop: 14 }} onClick={action.onClick}>{action.label}</button>
        )
      )}
    </div>
  );
}
