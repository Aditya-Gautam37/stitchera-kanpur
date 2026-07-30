export interface ProgressBarProps {
  /** 0–100. */
  value: number;
  label?: string;
}

/** A determinate progress fill — used in place of a spinner wherever there's
 *  an actual known duration or step count to show, since a filling bar reads
 *  as "this much left" rather than just "something is happening." */
export default function ProgressBar({ value, label }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="progress-bar-wrap">
      {label && <div className="progress-bar-label">{label}</div>}
      <div className="progress-bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
