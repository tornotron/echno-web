import { toast as sonnerToast } from 'sonner';

const toastStyles = {
  success: {
    background: 'var(--success-surface)',
    color: 'var(--success)',
    border: '1px solid color-mix(in oklab, var(--success) 35%, transparent)',
    boxShadow: 'var(--elevation-float)',
  },
  error: {
    background: 'var(--destructive-surface)',
    color: 'var(--destructive)',
    border:
      '1px solid color-mix(in oklab, var(--destructive) 35%, transparent)',
    boxShadow: 'var(--elevation-float)',
  },
  warning: {
    background: 'var(--warning-surface)',
    color: 'var(--warning)',
    border: '1px solid color-mix(in oklab, var(--warning) 35%, transparent)',
    boxShadow: 'var(--elevation-float)',
  },
  info: {
    background: 'var(--info-surface)',
    color: 'var(--info)',
    border: '1px solid color-mix(in oklab, var(--info) 35%, transparent)',
    boxShadow: 'var(--elevation-float)',
  },
} as const;

/**
 * Options forwarded to sonner.
 *
 * `id` and `duration` exist for toasts the app has to manage rather than fire
 * and forget: an idle warning has to stay up until it is acted on, and has to
 * be dismissable the moment the user proves they are still there.
 */
export interface ToastOptions {
  description?: string;
  action?: { label: string; onClick: () => void };
  duration?: number;
  id?: string | number;
}

// Custom toast wrapper functions
export const toast = {
  success: (message: string, options?: ToastOptions) => {
    return sonnerToast.success(message, {
      ...options,
      style: toastStyles.success,
    });
  },
  error: (message: string, options?: ToastOptions) => {
    return sonnerToast.error(message, {
      ...options,
      style: toastStyles.error,
    });
  },
  warning: (message: string, options?: ToastOptions) => {
    return sonnerToast.warning(message, {
      ...options,
      style: toastStyles.warning,
    });
  },
  info: (message: string, options?: ToastOptions) => {
    return sonnerToast.info(message, {
      ...options,
      style: toastStyles.info,
    });
  },
  dismiss: (id?: string | number) => sonnerToast.dismiss(id),
};
