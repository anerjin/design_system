/**
 * The reduced-motion check for gallery script (CSS uses --nw-motion). One rule everywhere:
 * the user's `prefers-reduced-motion: reduce` setting.
 */

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/** `scrollTo`/`scrollIntoView` behavior: smooth, or an instant jump under reduced motion. */
export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}
