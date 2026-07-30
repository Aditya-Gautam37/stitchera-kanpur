export interface ProcessStepProps {
  index: number;
  label: string;
  detail: string;
  last?: boolean;
}

/** One node in a "how it works" flow row — reuses the same .flow-node /
 *  .stitch connector markup as Home.tsx's booking-steps strip, so this
 *  can render a shorter, page-specific sequence with matching visuals. */
export default function ProcessStep({ index, label, detail, last }: ProcessStepProps) {
  return (
    <>
      <div className="flow-node">
        <span className="num">{String(index).padStart(2, '0')}</span>
        <div className="label">{label}</div>
        <div className="detail">{detail}</div>
      </div>
      {!last && <div className="stitch" />}
    </>
  );
}
