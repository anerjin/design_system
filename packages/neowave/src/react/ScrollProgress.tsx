import React, { forwardRef, useEffect, useRef, type RefObject } from 'react';
import { useReducedMotion } from './motion';
import { useComposedRef } from './motion/shared';
import { cx } from './utils';

export type ScrollProgressPosition = 'fixed' | 'inline';
/** bar: 가는 막대 · ring: 둥근 고리(가운데에 children — 맨 위로 버튼 · 퍼센트) */
export type ScrollProgressVariant = 'bar' | 'ring';
/** 막대 두께(2 · 3 · 5px) · 고리 지름(32 · 44 · 56px) */
export type ScrollProgressSize = 'xs' | 'sm' | 'md';

export interface ScrollProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * `fixed`는 화면에 붙는다(막대는 맨 위, 고리는 오른쪽 아래). `inline`은 놓인 자리에 그린다(스크롤 상자 안 sticky 헤더 등)
   * @default 'fixed'
   */
  position?: ScrollProgressPosition;
  /** 이 요소의 스크롤을 따른다. 없으면 문서(페이지) 스크롤 */
  container?: RefObject<HTMLElement | null>;
  /**
   * 모양
   * @default 'bar'
   */
  variant?: ScrollProgressVariant;
  /**
   * 막대 두께 · 고리 지름
   * @default 'sm'
   */
  size?: ScrollProgressSize;
  /** ring 가운데에 둘 것(맨 위로 버튼 · 퍼센트). 있으면 고리 그림만 숨기고 이것은 읽힌다 */
  children?: React.ReactNode;
}

const POSITION: Record<ScrollProgressPosition, string> = {
  fixed: 'nw-scroll-progress--fixed',
  inline: 'nw-scroll-progress--inline',
};

const VARIANT: Record<ScrollProgressVariant, string | undefined> = {
  bar: undefined,
  ring: 'nw-scroll-progress--ring',
};

const SIZE: Record<ScrollProgressSize, string | undefined> = {
  xs: 'nw-scroll-progress--xs',
  sm: undefined,
  md: 'nw-scroll-progress--md',
};

/** 브라우저가 CSS scroll-driven animation을 아는가 */
function supportsScrollTimeline(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline: scroll()');
}

/**
 * NEOWAVE ScrollProgress — `nw-scroll-progress`
 *
 * 스크롤한 만큼 채워지는 가는 막대(또는 `variant="ring"`이면 둥근 고리). 페이지 스크롤은 순수 CSS(`animation-timeline: scroll()`)로 그리고,
 * 지원하지 않는 브라우저·reduced motion·`container` 지정 시에는 scroll 이벤트 + rAF로 `--_progress`를 쓴다.
 * 장식이라 기본으로 `aria-hidden`이다(진행률을 알려야 하면 직접 `role="progressbar"`를 쓴다).
 * ring에 children(맨 위로 버튼 등)을 주면 고리 그림만 숨기고 children은 읽힌다.
 *
 * @example
 * ```tsx
 * <ScrollProgress />                                  // 페이지 맨 위
 * <ScrollProgress position="inline" container={ref} /> // 스크롤 상자
 * <ScrollProgress variant="ring"><Button shape="circle" aria-label="맨 위로">…</Button></ScrollProgress>
 * ```
 */
export const ScrollProgress = forwardRef<HTMLDivElement, ScrollProgressProps>(({
  position = 'fixed',
  container,
  variant = 'bar',
  size = 'sm',
  className,
  children,
  ...props
}, ref) => {
  const inner = useRef<HTMLDivElement | null>(null);
  const setRef = useComposedRef(inner, ref);
  const reduced = useReducedMotion();
  const source = container ? 'container' : 'root';

  useEffect(() => {
    const bar = inner.current;
    if (!bar) return;
    const target = container?.current ?? null;
    if (container && !target) return;

    // 페이지 스크롤 + 지원 + 모션 허용이면 CSS가 그린다(@supports·no-preference 안)
    if (!target && supportsScrollTimeline() && !reduced) {
      bar.style.removeProperty('--_progress');
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const scroller = target ?? document.scrollingElement ?? document.documentElement;
      const max = scroller.scrollHeight - scroller.clientHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / max)) : 0;
      bar.style.setProperty('--_progress', progress.toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const scrollTarget: HTMLElement | Window = target ?? window;
    scrollTarget.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const resize = typeof ResizeObserver !== 'undefined' && target ? new ResizeObserver(schedule) : null;
    resize?.observe(target as HTMLElement);
    update();

    return () => {
      cancelAnimationFrame(frame);
      scrollTarget.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      resize?.disconnect();
    };
  }, [container, reduced]);

  const ring = variant === 'ring';
  const hasChildren = ring && children != null && children !== false;

  return (
    <div
      ref={setRef}
      className={cx('nw-scroll-progress', POSITION[position], VARIANT[variant], SIZE[size], className)}
      data-source={source}
      aria-hidden={hasChildren ? undefined : 'true'}
      {...props}
    >
      {ring ? (
        <>
          <svg className="nw-scroll-progress__ring" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
            <circle className="nw-scroll-progress__track" cx="18" cy="18" r="16" pathLength={1} />
            <circle className="nw-scroll-progress__value" cx="18" cy="18" r="16" pathLength={1} />
          </svg>
          {hasChildren && <div className="nw-scroll-progress__center">{children}</div>}
        </>
      ) : (
        <div className="nw-scroll-progress__bar" />
      )}
    </div>
  );
});

ScrollProgress.displayName = 'ScrollProgress';

export default ScrollProgress;
