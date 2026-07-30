import { useId, useMemo, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { overlayBackdrop, drawerPanel } from '../../lib/motion/variants';
import { useDialogA11y } from '../../lib/motion/useDialogA11y';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  side?: 'left' | 'right' | 'bottom';
  children: ReactNode;
  className?: string;
}

/**
 * Drawer — panel that slides in from an edge of the viewport (default:
 * right). Shares Modal's accessibility baseline: focus trap, Escape to
 * close, backdrop click to close, scroll lock, focus restore on close.
 */
export default function Drawer({ open, onClose, title, side = 'right', children, className = '' }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const panelVariants = useMemo(() => drawerPanel(side), [side]);

  useDialogA11y(open, onClose, panelRef);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="drawer-backdrop"
          variants={overlayBackdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            className={`drawer-panel drawer-panel-${side} ${className}`}
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
          >
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close panel">
              <X size={18} />
            </button>
            {title && <h2 id={titleId} className="modal-title">{title}</h2>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
