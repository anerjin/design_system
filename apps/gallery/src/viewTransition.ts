import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './shared/motion';

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/**
 * Runs a state change inside a View Transition (page change, theme wipe, nav pill morph).
 * Falls back to a plain update when the browser lacks View Transitions or the user prefers
 * reduced motion. `className` is set on <html> for the duration so CSS can pick the effect.
 */
let running = false;

export function withViewTransition(update: () => void, className?: string) {
  const doc = document as ViewTransitionDocument;
  const reduced = prefersReducedMotion();
  // A second transition would abort the one in flight (and its class would linger): update in place
  if (!doc.startViewTransition || reduced || running) {
    update();
    return;
  }
  const root = document.documentElement;
  if (className) root.classList.add(className);
  running = true;
  const transition = doc.startViewTransition(() => flushSync(update));
  transition.finished.finally(() => {
    running = false;
    if (className) root.classList.remove(className);
  });
}
