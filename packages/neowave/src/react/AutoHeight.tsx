import React, { forwardRef, useRef } from 'react';
import { longestMotion, useComposedRef, useIsomorphicLayoutEffect } from './motion/shared';
import { cx } from './utils';

export type AutoHeightProps = React.HTMLAttributes<HTMLDivElement>;

/**
 * NEOWAVE AutoHeight — `nw-auto-height`
 *
 * 내용이 바뀌면 높이가 부드럽게 따라간다(`--nw-transition-base`). 내용 상자를 ResizeObserver로 재서
 * 바깥 상자에 높이를 쓴다. 첫 측정은 transition 없이 맞추고, 높이가 바뀌는 동안에만 넘치는 부분을 잘라
 * 평소에는 포커스 링·팝오버가 잘리지 않는다. reduced motion이면 바로 바뀐다.
 *
 * @example
 * ```tsx
 * <AutoHeight>{expanded ? <LongText /> : <ShortText />}</AutoHeight>
 * ```
 */
export const AutoHeight = forwardRef<HTMLDivElement, AutoHeightProps>(({ className, children, ...props }, ref) => {
  const outer = useRef<HTMLDivElement | null>(null);
  const inner = useRef<HTMLDivElement | null>(null);
  const setRef = useComposedRef(outer, ref);

  useIsomorphicLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content || typeof ResizeObserver === 'undefined') return;

    let height: number | null = null;
    let frame = 0;
    let settle = 0;

    const settled = () => {
      clearTimeout(settle);
      box.removeAttribute('data-animating');
    };
    const onEnd = (event: TransitionEvent) => {
      if (event.target === box && event.propertyName === 'height') settled();
    };

    const apply = (contentHeight: number) => {
      // 바깥 상자에 padding·border를 줬어도 내용이 다 들어가게 (box-sizing: border-box)
      const style = getComputedStyle(box);
      const next =
        contentHeight +
        (parseFloat(style.paddingTop) || 0) +
        (parseFloat(style.paddingBottom) || 0) +
        (parseFloat(style.borderTopWidth) || 0) +
        (parseFloat(style.borderBottomWidth) || 0);
      if (next === height) return;
      const first = height === null;
      height = next;
      if (!first && box.hasAttribute('data-ready')) {
        // transition이 실제로 있을 때만(reduced·소비자 override면 없다) 움직이는 동안 자른다
        const duration = longestMotion(box);
        if (duration > 0) {
          box.setAttribute('data-animating', '');
          clearTimeout(settle);
          settle = window.setTimeout(settled, duration + 50);
        }
      }
      box.style.height = `${next}px`;
      if (first) {
        // 첫 높이는 transition 없이 — 다음 프레임부터 움직인다
        frame = requestAnimationFrame(() => box.setAttribute('data-ready', ''));
      }
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      const size = entry?.borderBoxSize?.[0]?.blockSize;
      apply(size ?? content.offsetHeight);
    });
    observer.observe(content);
    box.addEventListener('transitionend', onEnd);
    apply(content.offsetHeight);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      observer.disconnect();
      box.removeEventListener('transitionend', onEnd);
      box.removeAttribute('data-ready');
      box.removeAttribute('data-animating');
      box.style.height = '';
    };
  }, []);

  return (
    <div ref={setRef} className={cx('nw-auto-height', className)} {...props}>
      <div ref={inner} className="nw-auto-height__content">
        {children}
      </div>
    </div>
  );
});

AutoHeight.displayName = 'AutoHeight';

export default AutoHeight;
