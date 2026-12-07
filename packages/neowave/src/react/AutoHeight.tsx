import React, { forwardRef, useRef } from 'react';
import { longestMotion, useComposedRef, useIsomorphicLayoutEffect } from './motion/shared';
import { cx } from './utils';

/** 따라갈 크기 — height: 높이(기본) · width: 폭(버튼 문구 · 칩처럼 글자 폭) · both: 둘 다 */
export type AutoHeightAxis = 'height' | 'width' | 'both';
/** contentKey가 바뀔 때 새 내용이 나타나는 모양 — fade: 서서히 · rise: 서서히 + 아래에서 살짝 올라온다 */
export type AutoHeightEnter = 'fade' | 'rise';

export interface AutoHeightProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 따라갈 크기. width · both면 상자가 내용 폭만큼(inline-block)이고 내용은 줄바꿈하지 않는다
   * @default 'height'
   */
  axis?: AutoHeightAxis;
  /**
   * 내용을 바꿔 끼울 때(단계 · 탭 · 결과) 이 값을 바꾸면 새 내용이 `enter` 모양으로 나타난다.
   * 없으면 내용은 그대로 두고 크기만 따라간다
   */
  contentKey?: React.Key;
  /**
   * contentKey가 바뀔 때 나타나는 모양
   * @default 'fade'
   */
  enter?: AutoHeightEnter;
}

const AXIS: Record<AutoHeightAxis, string | undefined> = {
  height: undefined,
  width: 'nw-auto-height--width',
  both: 'nw-auto-height--both',
};

const ENTER: Record<AutoHeightEnter, string | undefined> = {
  fade: undefined,
  rise: 'nw-auto-height--enter-rise',
};

/**
 * NEOWAVE AutoHeight — `nw-auto-height`
 *
 * 내용이 바뀌면 높이가 부드럽게 따라간다(`--nw-transition-base`). 내용 상자를 ResizeObserver로 재서
 * 바깥 상자에 높이를 쓴다. 첫 측정은 transition 없이 맞추고, 높이가 바뀌는 동안에만 넘치는 부분을 잘라
 * 평소에는 포커스 링·팝오버가 잘리지 않는다. reduced motion이면 바로 바뀐다.
 * `axis="width"`면 폭을 따라가고(버튼 문구가 "복사" → "복사했어요"), `contentKey`를 바꾸면 새 내용이 서서히 나타난다.
 *
 * @example
 * ```tsx
 * <AutoHeight>{expanded ? <LongText /> : <ShortText />}</AutoHeight>
 * <AutoHeight contentKey={step} enter="rise">{steps[step]}</AutoHeight>
 * ```
 */
export const AutoHeight = forwardRef<HTMLDivElement, AutoHeightProps>(({
  axis = 'height',
  contentKey,
  enter = 'fade',
  className,
  children,
  ...props
}, ref) => {
  const outer = useRef<HTMLDivElement | null>(null);
  const inner = useRef<HTMLDivElement | null>(null);
  const setRef = useComposedRef(outer, ref);

  useIsomorphicLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content || typeof ResizeObserver === 'undefined') return;

    const trackHeight = axis !== 'width';
    const trackWidth = axis !== 'height';
    let height: number | null = null;
    let width: number | null = null;
    let frame = 0;
    let settle = 0;

    const settled = () => {
      clearTimeout(settle);
      box.removeAttribute('data-animating');
    };
    const onEnd = (event: TransitionEvent) => {
      if (event.target === box && (event.propertyName === 'height' || event.propertyName === 'width')) settled();
    };

    const apply = (contentHeight: number, contentWidth: number) => {
      // 바깥 상자에 padding·border를 줬어도 내용이 다 들어가게 (box-sizing: border-box)
      const style = getComputedStyle(box);
      const nextHeight =
        contentHeight +
        (parseFloat(style.paddingTop) || 0) +
        (parseFloat(style.paddingBottom) || 0) +
        (parseFloat(style.borderTopWidth) || 0) +
        (parseFloat(style.borderBottomWidth) || 0);
      const nextWidth =
        contentWidth +
        (parseFloat(style.paddingLeft) || 0) +
        (parseFloat(style.paddingRight) || 0) +
        (parseFloat(style.borderLeftWidth) || 0) +
        (parseFloat(style.borderRightWidth) || 0);
      const heightChanged = trackHeight && nextHeight !== height;
      const widthChanged = trackWidth && nextWidth !== width;
      if (!heightChanged && !widthChanged) return;
      const first = height === null && width === null;
      if (!first && box.hasAttribute('data-ready')) {
        // transition이 실제로 있을 때만(reduced·소비자 override면 없다) 움직이는 동안 자른다
        const duration = longestMotion(box);
        if (duration > 0) {
          box.setAttribute('data-animating', '');
          clearTimeout(settle);
          settle = window.setTimeout(settled, duration + 50);
        }
      }
      if (trackHeight) {
        height = nextHeight;
        box.style.height = `${nextHeight}px`;
      }
      if (trackWidth) {
        width = nextWidth;
        box.style.width = `${nextWidth}px`;
      }
      if (first) {
        // 첫 크기는 transition 없이 — 다음 프레임부터 움직인다
        frame = requestAnimationFrame(() => box.setAttribute('data-ready', ''));
      }
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      const size = entry?.borderBoxSize?.[0];
      apply(size?.blockSize ?? content.offsetHeight, size?.inlineSize ?? content.offsetWidth);
    });
    observer.observe(content);
    box.addEventListener('transitionend', onEnd);
    apply(content.offsetHeight, content.offsetWidth);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      observer.disconnect();
      box.removeEventListener('transitionend', onEnd);
      box.removeAttribute('data-ready');
      box.removeAttribute('data-animating');
      box.style.height = '';
      box.style.width = '';
    };
  }, [axis]);

  return (
    <div ref={setRef} className={cx('nw-auto-height', AXIS[axis], contentKey !== undefined && ENTER[enter], className)} {...props}>
      <div ref={inner} className="nw-auto-height__content">
        {contentKey !== undefined ? (
          <div key={contentKey} className="nw-auto-height__swap">
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
});

AutoHeight.displayName = 'AutoHeight';

export default AutoHeight;
