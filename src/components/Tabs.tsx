import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { DURATION, EASE } from '../lib/motion/tokens';

export interface TabItem<T extends string> {
  key: T;
  label: ReactNode;
}

export interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  label: string;
}

/** Generic tab strip — proper role=tablist/tab semantics, arrow-key/Home/End
 *  keyboard navigation, and a sliding indicator that measures the active
 *  tab's own rect (same technique as the top nav's underline). The consumer
 *  is expected to render its own `role="tabpanel" id={`tabpanel-${value}`}
 *  aria-labelledby={`tab-${value}`}` around whatever content it filters. */
export default function Tabs<T extends string>({ items, value, onChange, label }: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, opacity: 0 });

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(`[data-tab-key="${value}"]`);
    if (!activeEl) return;
    const containerRect = container.getBoundingClientRect();
    const rect = activeEl.getBoundingClientRect();
    setIndicator({ left: rect.left - containerRect.left, width: rect.width, opacity: 1 });
  }, [value, items]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const idx = items.findIndex((t) => t.key === value);
    if (idx === -1) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); onChange(items[(idx + 1) % items.length].key); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); onChange(items[(idx - 1 + items.length) % items.length].key); }
    else if (e.key === 'Home') { e.preventDefault(); onChange(items[0].key); }
    else if (e.key === 'End') { e.preventDefault(); onChange(items[items.length - 1].key); }
  }

  return (
    <div className="tabs-list" role="tablist" aria-label={label} ref={listRef} onKeyDown={handleKeyDown}>
      {items.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          data-tab-key={t.key}
          id={`tab-${t.key}`}
          aria-selected={value === t.key}
          aria-controls={`tabpanel-${t.key}`}
          tabIndex={value === t.key ? 0 : -1}
          className={'tabs-tab' + (value === t.key ? ' active' : '')}
          onClick={() => onChange(t.key)}
        >
          {t.label}
        </button>
      ))}
      <motion.span
        className="tabs-indicator"
        aria-hidden="true"
        animate={{ left: indicator.left, width: indicator.width, opacity: indicator.opacity }}
        transition={{ duration: DURATION.fast, ease: EASE.out }}
      />
    </div>
  );
}
