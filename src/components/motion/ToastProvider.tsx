import { useCallback, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import Toast, { type ToastData } from './Toast';
import { ToastContext, type ToastOptions } from './useToast';

const DEFAULT_DURATION = 4000;

/**
 * Toast — fixed top-right notification stack. Mount once near the root
 * (see main.tsx). Each toast fades and slides in, auto-dismisses after
 * its duration, and can be dismissed early by the user.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const idCounter = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(({ message, variant = 'default', duration = DEFAULT_DURATION }: ToastOptions) => {
    const id = `toast-${++idCounter.current}`;
    setToasts((prev) => [...prev, { id, message, variant, duration }]);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {createPortal(
        <div className="toast-stack" role="region" aria-live="polite" aria-label="Notifications">
          <AnimatePresence>
            {toasts.map((toast) => (
              <Toast key={toast.id} toast={toast} onDismiss={() => dismiss(toast.id)} />
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}
