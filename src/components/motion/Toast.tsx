import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { toastVariants } from '../../lib/motion/variants';

export type ToastVariant = 'default' | 'success' | 'error';

export interface ToastData {
  id: string;
  message: string;
  variant: ToastVariant;
  duration: number;
}

const VARIANT_ICON: Record<ToastVariant, typeof Info> = {
  default: Info,
  success: CheckCircle2,
  error: AlertCircle,
};

export default function Toast({ toast, onDismiss }: { toast: ToastData; onDismiss: () => void }) {
  const reduceMotion = useReducedMotion();
  const Icon = VARIANT_ICON[toast.variant];

  useEffect(() => {
    const timer = setTimeout(onDismiss, toast.duration);
    return () => clearTimeout(timer);
  }, [toast.duration, onDismiss]);

  if (reduceMotion) {
    return (
      <div className={`toast toast-${toast.variant}`} role="status">
        <Icon size={18} className="toast-icon" />
        <p className="toast-message">{toast.message}</p>
        <button type="button" className="toast-close" onClick={onDismiss} aria-label="Dismiss notification">
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <motion.div
      layout
      className={`toast toast-${toast.variant}`}
      variants={toastVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      role="status"
    >
      <Icon size={18} className="toast-icon" />
      <p className="toast-message">{toast.message}</p>
      <button type="button" className="toast-close" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={14} />
      </button>
    </motion.div>
  );
}
