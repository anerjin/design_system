// NEOWAVE 모션 훅 — 내부용. `src/react/index.ts`로 공개하지 않는다.
// 규칙과 쓰는 법은 `src/styles/README.md`의 "모션".
export { usePresence } from './usePresence';
export type { PresenceProps, PresenceResult } from './usePresence';

export { useActiveIndicator } from './useActiveIndicator';
export type { ActiveIndicatorOptions, IndicatorAxis, IndicatorState } from './useActiveIndicator';

export { withViewTransition } from './viewTransition';

export { useCountUp } from './useCountUp';
export type { CountUpOptions, CountUpStart } from './useCountUp';

export { usePointerVars } from './usePointerVars';

export { useReducedMotion, prefersReducedMotion } from './useReducedMotion';

export { useSwipeDismiss, resetSwipe } from './useSwipeDismiss';
export type { SwipeDirection, SwipeDismissOptions } from './useSwipeDismiss';
