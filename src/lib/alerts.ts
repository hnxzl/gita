import Swal from 'sweetalert2';
import { useLanguage } from '@/lib/i18n';
import { useCallback } from 'react';

/**
 * SweetAlert2-based toast/notification utility
 * Provides consistent styling with the app's design system
 */

// Default SweetAlert2 configuration
const defaultConfig = {
  position: 'top-end' as const,
  toast: true,
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  background: '#FCFBF9',
  color: '#553936',
  customClass: {
    popup: 'rounded-xl border border-[#CCC6BE] shadow-[0_12px_32px_-8px_rgba(85,57,54,0.22)]',
  },
};

const iconColors = {
  success: '#059669', // emerald-600
  error: '#DC2626',   // red-600
  warning: '#D97706', // amber-600
  info: '#2563EB',    // blue-600
};

export interface ToastOptions {
  title: string;
  text?: string;
  icon?: 'success' | 'error' | 'warning' | 'info';
  timer?: number;
  position?: 'top-end' | 'top-start' | 'bottom-end' | 'bottom-start' | 'top' | 'bottom' | 'center';
}

export function showToast(options: ToastOptions) {
  return Swal.fire({
    ...defaultConfig,
    position: options.position || defaultConfig.position,
    icon: options.icon || 'info',
    title: options.title,
    text: options.text,
    timer: options.timer || defaultConfig.timer,
    iconColor: options.icon ? iconColors[options.icon] : iconColors.info,
  });
}

export const toast = {
  success: (title: string, text?: string, options?: Partial<ToastOptions>) =>
    showToast({ title, text, icon: 'success', ...options }),
  error: (title: string, text?: string, options?: Partial<ToastOptions>) =>
    showToast({ title, text, icon: 'error', ...options }),
  warning: (title: string, text?: string, options?: Partial<ToastOptions>) =>
    showToast({ title, text, icon: 'warning', ...options }),
  info: (title: string, text?: string, options?: Partial<ToastOptions>) =>
    showToast({ title, text, icon: 'info', ...options }),
};

/**
 * Confirm dialog using SweetAlert2
 */
export interface ConfirmOptions {
  title: string;
  text?: string;
  icon?: 'warning' | 'question' | 'info';
  confirmButtonText?: string;
  cancelButtonText?: string;
  confirmButtonColor?: string;
}

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return Swal.fire({
    title: options.title,
    text: options.text,
    icon: options.icon || 'warning',
    showCancelButton: true,
    confirmButtonText: options.confirmButtonText || 'Confirm',
    cancelButtonText: options.cancelButtonText || 'Cancel',
    confirmButtonColor: options.confirmButtonColor || '#553936',
    cancelButtonColor: '#6B7280',
    background: '#FCFBF9',
    color: '#553936',
    customClass: {
      popup: 'rounded-xl border border-[#CCC6BE] shadow-[0_12px_32px_-8px_rgba(85,57,54,0.22)]',
      confirmButton: 'rounded-lg px-4 py-2 font-medium transition-colors',
      cancelButton: 'rounded-lg px-4 py-2 font-medium transition-colors',
    },
  }).then((result) => result.isConfirmed);
}

/**
 * Hook for using SweetAlert2 with i18n support
 */
export function useSweetAlert() {
  const { t } = useLanguage();

  const showToast = useCallback((options: ToastOptions) => {
    return showToast(options);
  }, []);

  const confirm = useCallback(async (options: ConfirmOptions) => {
    return confirmDialog(options);
  }, []);

  const tSuccess = useCallback((en: string, id: string, text?: { en: string; id: string }) => {
    return showToast({
      title: t(en, id),
      text: text ? t(text.en, text.id) : undefined,
      icon: 'success',
    });
  }, [t]);

  const tError = useCallback((en: string, id: string, text?: { en: string; id: string }) => {
    return showToast({
      title: t(en, id),
      text: text ? t(text.en, text.id) : undefined,
      icon: 'error',
    });
  }, [t]);

  const tWarning = useCallback((en: string, id: string, text?: { en: string; id: string }) => {
    return showToast({
      title: t(en, id),
      text: text ? t(text.en, text.id) : undefined,
      icon: 'warning',
    });
  }, [t]);

  const tInfo = useCallback((en: string, id: string, text?: { en: string; id: string }) => {
    return showToast({
      title: t(en, id),
      text: text ? t(text.en, text.id) : undefined,
      icon: 'info',
    });
  }, [t]);

  const tConfirm = useCallback(async (options: {
    title: { en: string; id: string };
    text?: { en: string; id: string };
    icon?: 'warning' | 'question' | 'info';
    confirmButtonText?: { en: string; id: string };
    cancelButtonText?: { en: string; id: string };
  }) => {
    return confirmDialog({
      title: t(options.title.en, options.title.id),
      text: options.text ? t(options.text.en, options.text.id) : undefined,
      icon: options.icon,
      confirmButtonText: options.confirmButtonText ? t(options.confirmButtonText.en, options.confirmButtonText.id) : undefined,
      cancelButtonText: options.cancelButtonText ? t(options.cancelButtonText.en, options.cancelButtonText.id) : undefined,
    });
  }, [t]);

  return {
    toast: {
      success: tSuccess,
      error: tError,
      warning: tWarning,
      info: tInfo,
    },
    confirm: tConfirm,
    raw: { showToast, confirmDialog },
  };
}

// Export Swal for advanced usage
export { Swal };