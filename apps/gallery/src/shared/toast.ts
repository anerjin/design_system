import type { ReactNode } from 'react';
import { toast, type ToastOptions } from '@neowave/core';

type Placement = NonNullable<ToastOptions['placement']>;

/** Toast options without a position: the gallery decides where every toast goes. */
export type NotifyOptions = Omit<ToastOptions, 'placement'>;

/**
 * Where gallery toasts appear.
 * Bottom center on wide screens: it clears Drawers on either side (a cart on the end side, a menu on
 * the start side). Top center on narrow screens, where the bottom edge belongs to full-width Drawers,
 * bottom tab bars and composers — a toast there would cover their buttons.
 */
export function toastPlacement(): Placement {
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 600px)').matches;
  return narrow ? 'top-center' : 'bottom-center';
}

const at = (options: NotifyOptions = {}): ToastOptions => ({ ...options, placement: toastPlacement() });

/**
 * The gallery's toast. Same API as core `toast` minus `placement`. Use this instead of `toast` so every
 * screen shows toasts in the same place.
 */
export const notify = {
  show: (options: NotifyOptions) => toast.show(at(options)),
  success: (message: ReactNode, options?: NotifyOptions) => toast.success(message, at(options)),
  info: (message: ReactNode, options?: NotifyOptions) => toast.info(message, at(options)),
  warning: (message: ReactNode, options?: NotifyOptions) => toast.warning(message, at(options)),
  error: (message: ReactNode, options?: NotifyOptions) => toast.error(message, at(options)),
  closeAll: () => toast.closeAll(),
};
