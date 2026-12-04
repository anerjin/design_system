import { toast, type ToastOptions } from '@neowave/core';

/** Where gallery toasts appear. One place for every screen: bottom center clears both start and end Drawers. */
export const TOAST_PLACEMENT: NonNullable<ToastOptions['placement']> = 'bottom-center';

/** What to say when copying failed. */
export const COPY_FAIL_MESSAGE = '복사하지 못했어요. 직접 선택해 복사해 주세요.';

/**
 * Copies text to the clipboard and reports whether it really worked.
 * Uses the async Clipboard API, and falls back to a hidden textarea + `execCommand('copy')` where that
 * API is missing (an http LAN address is not a secure context). Never resolves `true` on failure.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    const active = document.activeElement as HTMLElement | null;
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    active?.focus?.({ preventScroll: true });
    return ok;
  } catch {
    return false;
  }
}

/**
 * Copies and shows the outcome as a toast: `ok` on success, `fail` on failure (never the success text
 * when copying failed). Returns the result for callers that also update inline state.
 */
export async function copyWithToast(
  text: string,
  messages: { ok: string; fail?: string } = { ok: '복사했어요.' },
): Promise<boolean> {
  const ok = await copyText(text);
  if (ok) toast.success(messages.ok, { placement: TOAST_PLACEMENT, autoClose: 2500 });
  else toast.error(messages.fail ?? COPY_FAIL_MESSAGE, { placement: TOAST_PLACEMENT, autoClose: 3500 });
  return ok;
}
