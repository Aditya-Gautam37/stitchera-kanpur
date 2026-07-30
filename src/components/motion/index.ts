// Barrel export for the motion system — every reusable animation
// component in one place. See MOTION.md for the full category
// reference (tokens, variants, usage per component).

export { default as Reveal, type EntranceVariantName } from '../Reveal';
export { default as MaskReveal } from './MaskReveal';
export { default as TextReveal, type TextRevealProps } from './TextReveal';
export { default as ImageReveal, type ImageRevealProps } from './ImageReveal';
export { default as Modal, type ModalProps } from './Modal';
export { default as Drawer, type DrawerProps } from './Drawer';
export { default as Toast, type ToastData, type ToastVariant } from './Toast';
export { ToastProvider } from './ToastProvider';
export { useToast, type ToastOptions } from './useToast';
export { default as PageTransition } from './PageTransition';
