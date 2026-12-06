import { Icon } from './Icon';
import { Button } from './Button';
import React, { forwardRef, useCallback, useEffect, useRef } from 'react';
import { cx } from './utils';

export type CarouselDirection = 'horizontal' | 'vertical';
export type CarouselSnap = 'start' | 'center' | 'end';
export type CarouselEffect = 'none' | 'focus';

const DIRECTION: Record<CarouselDirection, string> = {
  horizontal: 'nw-carousel--horizontal',
  vertical: 'nw-carousel--vertical',
};

const SNAP: Record<CarouselSnap, string> = {
  start: 'nw-carousel--snap-start',
  center: 'nw-carousel--snap-center',
  end: 'nw-carousel--snap-end',
};

const EFFECT: Record<CarouselEffect, string | undefined> = {
  none: undefined,
  focus: 'nw-carousel--focus',
};

export interface CarouselItem {
  /** 슬라이드의 고유 식별자 */
  id: string;

  /** 슬라이드 내용 */
  content: React.ReactNode;
}

export interface CarouselProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 슬라이드 목록 */
  items: CarouselItem[];

  /**
   * 스크롤 방향
   * @default 'horizontal'
   */
  direction?: CarouselDirection;

  /**
   * 슬라이드가 멈추는 기준점
   * @default 'start'
   */
  snap?: CarouselSnap;

  /**
   * 앞뒤로 넘기는 화살표를 표시한다. 페이지 이동 없이 내부 슬라이드만 스크롤한다.
   * @default false
   */
  showControls?: boolean;

  /**
   * 스크롤 효과. `focus`는 가운데에서 멀어지는 슬라이드를 0.8배로 줄이고 흐리게 한다
   * (scroll-driven 애니메이션 — Chromium · Safari 26+, 동작 줄이기 설정이나 Firefox에서는 정적).
   * 슬라이드가 가운데에 멈추도록 `snap="center"`와 함께 쓴다.
   * @default 'none'
   */
  effect?: CarouselEffect;

  /** 각 슬라이드에 적용할 추가 클래스 (폭 지정 등) */
  itemClassName?: string;

  /**
   * 보여 줄 슬라이드 번호(0부터). 바뀌면 그 슬라이드로 스크롤한다 — "다음" 버튼, 점(CarouselDots) 누르기.
   * 손으로 넘긴 위치는 `onIndexChange`로 받아 다시 넘긴다.
   */
  index?: number;

  /** 멈춰 있는 슬라이드가 바뀔 때(넘기는 동안 기준점을 지나면) */
  onIndexChange?: (index: number) => void;
}

const ALIGNMENT: Record<CarouselSnap, number> = { start: 0, center: 0.5, end: 1 };

/** 스크롤 상자 안에서 그 슬라이드가 기준점(snap)에 오는 스크롤 위치 */
function offsetOf(container: HTMLElement, slide: HTMLElement, snap: CarouselSnap, vertical: boolean) {
  const frame = container.getBoundingClientRect();
  const box = slide.getBoundingClientRect();
  const alignment = ALIGNMENT[snap];
  return vertical
    ? container.scrollTop + box.top - frame.top - container.clientTop - (container.clientHeight - box.height) * alignment
    : container.scrollLeft + box.left - frame.left - container.clientLeft - (container.clientWidth - box.width) * alignment;
}

function scrollToSlide(container: HTMLElement, slide: HTMLElement, snap: CarouselSnap, vertical: boolean) {
  const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const offset = offsetOf(container, slide, snap, vertical);
  container.scrollTo({ ...(vertical ? { top: offset } : { left: offset }), behavior });
}

/** 지금 기준점에 가장 가까운 슬라이드 */
function nearestSlide(container: HTMLElement, snap: CarouselSnap, vertical: boolean) {
  let best = 0;
  let distance = Infinity;
  Array.from(container.children).forEach((child, index) => {
    if (!(child instanceof HTMLElement)) return;
    const gap = Math.abs(offsetOf(container, child, snap, vertical) - (vertical ? container.scrollTop : container.scrollLeft));
    if (gap < distance) {
      distance = gap;
      best = index;
    }
  });
  return best;
}

/**
 * NEOWAVE Carousel — `nw-carousel`
 *
 * CSS 스크롤 스냅으로 동작한다. 자동 재생은 없다.
 *
 * @example
 * ```tsx
 * <Carousel
 *   showControls
 *   itemClassName="slide" // 소비자 CSS: .slide { width: 100%; }
 *   items={slides.map((s) => ({ id: s.id, content: <img src={s.src} alt="" /> }))}
 * />
 * ```
 */
export const Carousel = forwardRef<HTMLDivElement, CarouselProps>(
  (
    {
      items,
      direction = 'horizontal',
      snap = 'start',
      showControls = false,
      effect = 'none',
      itemClassName,
      index,
      onIndexChange,
      className,
      onScroll,
      ...props
    },
    ref,
  ) => {
    const vertical = direction === 'vertical';
    const inner = useRef<HTMLDivElement | null>(null);
    const current = useRef(index ?? 0);
    const frame = useRef(0);
    const report = useRef(onIndexChange);
    report.current = onIndexChange;
    const setRefs = useCallback(
      (node: HTMLDivElement | null) => {
        inner.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    // index가 바뀌면 그 슬라이드로(손으로 넘겨서 이미 거기 있으면 그대로)
    useEffect(() => {
      const container = inner.current;
      if (index === undefined || !container || index === current.current) return;
      const slide = container.children[index];
      current.current = index;
      if (slide instanceof HTMLElement) scrollToSlide(container, slide, snap, vertical);
    }, [index, snap, vertical]);
    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    return (
    <div
      ref={setRefs}
      role="region"
      aria-roledescription="캐러셀"
      aria-label="슬라이드"
      className={cx('nw-carousel', DIRECTION[direction], SNAP[snap], EFFECT[effect], className)}
      onScroll={(event) => {
        onScroll?.(event);
        if (!report.current) return;
        const container = event.currentTarget;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
          const next = nearestSlide(container, snap, vertical);
          if (next === current.current) return;
          current.current = next;
          report.current?.(next);
        });
      }}
      {...props}
    >
      {items.map((item, index) => {
        const move = (event: React.MouseEvent<HTMLElement>, offset: number) => {
          const container = event.currentTarget.closest<HTMLElement>('.nw-carousel');
          const target = container?.children[(index + offset + items.length) % items.length];
          if (!container || !(target instanceof HTMLElement)) return;
          scrollToSlide(container, target, snap, vertical);
        };

        return (
          <div
            key={item.id}
            id={item.id}
            role="group"
            aria-roledescription="슬라이드"
            aria-label={`${index + 1} / ${items.length}`}
            className={cx('nw-carousel__item', itemClassName)}
          >
            {item.content}

            {showControls && items.length > 1 && (
              <div className="nw-carousel__controls">
                <Button
                  variant="surface"
                  size="sm"
                  shape="circle"
                  className="nw-carousel__control"
                  onClick={(event) => move(event, -1)}
                  aria-label="이전 슬라이드"
                >
                  <Icon name={direction === 'vertical' ? 'chevron-up' : 'chevron-left'} size={16} />
                </Button>
                <Button
                  variant="surface"
                  size="sm"
                  shape="circle"
                  className="nw-carousel__control"
                  onClick={(event) => move(event, 1)}
                  aria-label="다음 슬라이드"
                >
                  <Icon name={direction === 'vertical' ? 'chevron-down' : 'chevron-right'} size={16} />
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
    );
  },
);

Carousel.displayName = 'Carousel';

export interface CarouselDotsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** 슬라이드 수 */
  count: number;

  /** 지금 슬라이드(0부터) */
  index: number;

  /** 점을 누르면. 없으면 보기만 하는 점(스크린 리더에는 "n / 전체") */
  onSelect?: (index: number) => void;

  /**
   * 점 하나의 이름. 기본 "n번째 슬라이드"
   */
  itemLabel?: (index: number) => string;
}

/**
 * NEOWAVE CarouselDots — `nw-carousel-dots`
 *
 * 슬라이드 위치 점. Carousel의 `index` · `onIndexChange`와 같이 쓴다. 지금 점은 길게 늘어난다.
 *
 * @example
 * ```tsx
 * const [index, setIndex] = useState(0);
 * <Carousel items={slides} index={index} onIndexChange={setIndex} itemClassName="slide" />
 * <CarouselDots count={slides.length} index={index} onSelect={setIndex} />
 * ```
 */
export const CarouselDots = forwardRef<HTMLDivElement, CarouselDotsProps>(
  ({ count, index, onSelect, itemLabel = (i) => `${i + 1}번째 슬라이드`, className, ...props }, ref) =>
    onSelect ? (
      <div ref={ref} role="group" aria-label="슬라이드 위치" className={cx('nw-carousel-dots', className)} {...props}>
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            className="nw-carousel-dots__dot"
            aria-label={itemLabel(i)}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => onSelect(i)}
          />
        ))}
      </div>
    ) : (
      <div
        ref={ref}
        role="img"
        aria-label={`${index + 1} / ${count}`}
        className={cx('nw-carousel-dots', className)}
        {...props}
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="nw-carousel-dots__dot" aria-current={i === index ? 'true' : undefined} />
        ))}
      </div>
    ),
);

CarouselDots.displayName = 'CarouselDots';

export default Carousel;
