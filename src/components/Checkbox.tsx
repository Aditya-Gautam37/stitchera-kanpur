import type { ReactNode } from 'react';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  required?: boolean;
}

/** Custom checkbox — a visually-hidden native input (keeps it keyboard-
 *  operable and screen-reader-correct) paired with a styled box whose
 *  checkmark draws in via stroke-dashoffset when checked. */
export default function Checkbox({ checked, onChange, children, required }: CheckboxProps) {
  return (
    <label className="checkbox-row">
      <input
        type="checkbox"
        className="checkbox-input"
        checked={checked}
        required={required}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={'checkbox-box' + (checked ? ' checked' : '')} aria-hidden="true">
        <svg viewBox="0 0 16 16" className="checkbox-check">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
      <span className="checkbox-label">{children}</span>
    </label>
  );
}
