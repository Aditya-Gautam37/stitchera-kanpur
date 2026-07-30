import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { overlayBackdrop, modalPanel } from '../../lib/motion/variants';
import { useDialogA11y } from '../../lib/motion/useDialogA11y';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Modal — centered dialog with a fading backdrop and a settling panel.
 * Accessible by default: traps focus while open, restores it to the
 * trigger on close, closes on Escape or a backdrop click, and locks
 * background scroll. Mounted via portal so it always stacks above the
 * rest of the page regardless of where it's rendered from.
 */
export default function Modal({ open, onClose, title, children, className = '' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useDialogA11y(open, onClose, panelRef);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          variants={overlayBackdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            className={`modal-panel ${className}`}
            variants={modalPanel}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
          >
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog">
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
