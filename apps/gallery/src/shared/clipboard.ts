import { copyToClipboard } from '@neowave/core';
import { notify } from './toast';

/** What to say when copying failed. */
export const COPY_FAIL_MESSAGE = '복사하지 못했어요. 직접 선택해 복사해 주세요.';

/**
 * Copies text to the clipboard and reports whether it really worked — core `copyToClipboard`
 * (Clipboard API, then a hidden textarea + `execCommand` off secure contexts). Never `true` on failure.
 * For a copy button with its own "copied" state, use core `CopyButton` instead.
 */
export const copyText = copyToClipboard;

/**
 * Copies and shows the outcome as a toast: `ok` on success, `fail` on failure (never the success text
 * when copying failed). Returns the result for callers that also update inline state.
 */
export async function copyWithToast(
  text: string,
  messages: { ok: string; fail?: string } = { ok: '복사했어요.' },
): Promise<boolean> {
  const ok = await copyText(text);
  if (ok) notify.success(messages.ok, { autoClose: 2500 });
  else notify.error(messages.fail ?? COPY_FAIL_MESSAGE, { autoClose: 3500 });
  return ok;
}
