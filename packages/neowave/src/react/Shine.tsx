import React, { forwardRef, useEffect, useRef } from 'react';
import { usePointerVars, useReducedMotion } from './motion';
import { useComposedRef } from './motion/shared';
import { cx } from './utils';

export type ShineTrigger = 'hover' | 'loop';
/** sweep: 사선의 빛 띠가 쓸고 지나간다 · border: 테두리를 따라 빛줄기가 돈다 · spotlight: 포인터 아래가 은은하게 밝아진다 */
export type ShineVariant = 'sweep' | 'border' | 'spotlight';
export type ShineRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'pill';

export interface ShineProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * `hover`: 포인터를 올리거나 안쪽 요소에 키보드 포커스가 오면 한 번 지나간다.
   * `loop`: `interval`마다 한 번씩 지나간다.
   * @default 'hover'
   */
  trigger?: ShineTrigger;
  /**
   * `loop`에서 빛이 지나가는 간격(ms)
   * @default 5000
   */
  interval?: number;
  /**
   * 빛이 넘치지 않게 자를 모서리 — 감싼 요소의 라운드와 맞춘다 (`--nw-radius-*`)
   * @default 'lg'
   */
  radius?: ShineRadius;
  /**
   * 빛의 모양. spotlight는 정밀 포인터(마우스 · 펜)에서만 보이고 trigger를 쓰지 않는다
   * @default 'sweep'
   */
  variant?: ShineVariant;
}

const TRIGGER: Record<ShineTrigger, string> = {
  hover: 'nw-shine--hover',
  loop: 'nw-shine--loop',
};

const VARIANT: Record<ShineVariant, string | undefined> = {
  sweep: undefined,
  border: 'nw-shine--border',
  spotlight: 'nw-shine--spotlight',
};

const RADIUS: Record<ShineRadius, string> = {
  none: 'nw-shine--radius-none',
  sm: 'nw-shine--radius-sm',
  md: 'nw-shine--radius-md',
  lg: 'nw-shine--radius-lg',
  xl: 'nw-shine--radius-xl',
  pill: 'nw-shine--radius-pill',
};

/**
 * NEOWAVE Shine — `nw-shine`
 *
 * 감싼 요소 위로 사선의 빛이 한 번 쓸고 지나간다(`::after`, transform만). 버튼·카드·배지에 쓴다.
 * 빛은 `mix-blend-mode: screen`이라 어두운 면에서 밝게 보이고 밝은 면에서는 거의 티가 나지 않는다.
 * 장식이라 접근성 트리에 나타나지 않는다. reduced motion이면 꺼진다(루프도 멈춘다).
 *
 * @example
 * ```tsx
 * <Shine radius="pill"><Button color="primary">시작하기</Button></Shine>
 * ```
 */
export const Shine = forwardRef<HTMLDivElement, ShineProps>(({
  trigger = 'hover',
  interval = 5000,
  radius = 'lg',
  variant = 'sweep',
  className,
  children,
  ...props
}, ref) => {
  const inner = useRef<HTMLDivElement | null>(null);
  const setRef = useComposedRef(inner, ref);
  const reduced = useReducedMotion();
  usePointerVars(inner, variant === 'spotlight' && !reduced);

  // loop: 속성을 뗐다 붙여 transition을 다시 건다(떼면 transition 없이 출발점으로 돌아간다)
  useEffect(() => {
    const element = inner.current;
    if (!element || trigger !== 'loop' || variant !== 'sweep' || reduced) return;
    const sweep = () => {
      element.removeAttribute('data-shine');
      void element.offsetWidth;
      element.setAttribute('data-shine', '');
    };
    const first = setTimeout(sweep, Math.min(interval, 1200));
    const timer = setInterval(sweep, interval);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      element.removeAttribute('data-shine');
    };
  }, [trigger, interval, variant, reduced]);

  return (
    <div ref={setRef} className={cx('nw-shine', variant !== 'spotlight' && TRIGGER[trigger], VARIANT[variant], RADIUS[radius], className)} {...props}>
      {children}
    </div>
  );
});

Shine.displayName = 'Shine';

export default Shine;
