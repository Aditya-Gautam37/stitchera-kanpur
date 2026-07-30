import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItemData {
  id: string;
  question: ReactNode;
  answer: ReactNode;
}

export interface AccordionProps {
  items: AccordionItemData[];
  defaultOpenId?: string;
}

/** A single item is open at a time. Height animates via a CSS grid-rows
 *  trick (0fr → 1fr) rather than JS-measured scrollHeight — cheap, no
 *  layout thrash, and trivially kept under 300ms. */
export default function Accordion({ items, defaultOpenId }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);

  return (
    <div className="accordion">
      {items.map((item) => (
        <AccordionRow
          key={item.id}
          item={item}
          open={openId === item.id}
          onToggle={() => setOpenId((current) => (current === item.id ? null : item.id))}
        />
      ))}
    </div>
  );
}

function AccordionRow({ item, open, onToggle }: { item: AccordionItemData; open: boolean; onToggle: () => void }) {
  const headingId = useId();
  const panelId = useId();

  return (
    <div className="accordion-item">
      <h3 className="accordion-heading">
        <button
          type="button"
          id={headingId}
          className="accordion-trigger"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span>{item.question}</span>
          <ChevronDown size={16} className="accordion-chevron" aria-hidden="true" />
        </button>
      </h3>
      <div id={panelId} role="region" aria-labelledby={headingId} className={'accordion-body' + (open ? ' open' : '')}>
        <div className="accordion-body-inner">{item.answer}</div>
      </div>
    </div>
  );
}
