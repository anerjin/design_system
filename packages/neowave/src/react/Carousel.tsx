import { Icon } from './Icon';
import { Button } from './Button';
import React, { forwardRef } from 'react';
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
      className,
      ...props
    },
    ref,
  ) => (
    <div
      ref={ref}
      role="region"
      aria-roledescription="캐러셀"
      aria-label="슬라이드"
      className={cx('nw-carousel', DIRECTION[direction], SNAP[snap], EFFECT[effect], className)}
      {...props}
    >
      {items.map((item, index) => {
        const move = (event: React.MouseEvent<HTMLElement>, offset: number) => {
          const container = event.currentTarget.closest<HTMLElement>('.nw-carousel');
          const target = container?.children[(index + offset + items.length) % items.length];
          if (!container || !(target instanceof HTMLElement)) return;
          const frame = container.getBoundingClientRect();
          const slide = target.getBoundingClientRect();
          const alignment = snap === 'center' ? 0.5 : snap === 'end' ? 1 : 0;
          const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
          container.scrollTo({
            ...(direction === 'vertical'
              ? {
                  top:
                    container.scrollTop +
                    slide.top -
                    frame.top -
                    container.clientTop -
                    (container.clientHeight - slide.height) * alignment,
                }
              : {
                  left:
                    container.scrollLeft +
                    slide.left -
                    frame.left -
                    container.clientLeft -
                    (container.clientWidth - slide.width) * alignment,
                }),
            behavior,
          });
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
  ),
);

Carousel.displayName = 'Carousel';

export default Carousel;
