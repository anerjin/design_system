import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { cx } from './utils';

export type IndicatorPlacement =
  | 'top-start' | 'top-center' | 'top-end'
  | 'middle-start' | 'middle-center' | 'middle-end'
  | 'bottom-start' | 'bottom-center' | 'bottom-end';

const PLACEMENT: Record<IndicatorPlacement, string> = {
  'top-start': 'nw-indicator__item--top nw-indicator__item--start',
  'top-center': 'nw-indicator__item--top nw-indicator__item--center',
  'top-end': 'nw-indicator__item--top nw-indicator__item--end',
  'middle-start': 'nw-indicator__item--middle nw-indicator__item--start',
  'middle-center': 'nw-indicator__item--middle nw-indicator__item--center',
  'middle-end': 'nw-indicator__item--middle nw-indicator__item--end',
  'bottom-start': 'nw-indicator__item--bottom nw-indicator__item--start',
  'bottom-center': 'nw-indicator__item--bottom nw-indicator__item--center',
  'bottom-end': 'nw-indicator__item--bottom nw-indicator__item--end',
};

/**
 * 항목을 어디에 맞출지 — corner: 모서리 점에 가운데를 맞춘다(기본) · inset: 모서리 안쪽에 붙인다(아이콘 위 점) ·
 * circle: 둥근 대상(아바타)의 45° 테두리 점에 맞춘다
 */
export type IndicatorOffset = 'corner' | 'inset' | 'circle';

const OFFSET: Record<IndicatorOffset, string | undefined> = {
  corner: undefined,
  inset: 'nw-indicator--inset',
  circle: 'nw-indicator--circle',
};

/** 감싸는 요소. 버튼 · 링크 안(아이콘 위 개수)에서는 `span` */
export type IndicatorTag = 'div' | 'span';

export interface IndicatorProps extends React.HTMLAttributes<HTMLElement> {
  /** 모서리에 띄울 내용 (보통 `Badge`) */
  item?: React.ReactNode;

  /**
   * 감싸는 요소 — 버튼 · 링크 안에는 `div`를 둘 수 없으므로 `span`
   * @default 'div'
   */
  as?: IndicatorTag;

  /**
   * 붙는 위치
   * @default 'top-end'
   */
  placement?: IndicatorPlacement;
  /**
   * 항목을 맞출 자리 — 둥근 아바타는 circle, 아이콘 위 작은 점은 inset
   * @default 'corner'
   */
  offset?: IndicatorOffset;
  /**
   * 항목 둘레를 카드 바탕색 고리로 잘라 대상과 떼어 놓는다(--nw-ring-cutout)
   * @default false
   */
  cutout?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE Indicator — `nw-indicator`
 *
 * 자식 요소의 모서리에 뱃지나 점을 겹쳐 놓는다.
 *
 * @example
 * ```tsx
 * <Indicator item={<Badge color="primary" size="sm">99+</Badge>}>
 *   <Button variant="surface">받은편지함</Button>
 * </Indicator>
 * ```
 */
/** 모서리 항목. 마운트될 때 튈지(`data-pop`)를 한 번 정해 두어, 다시 그려져도 다시 튀지 않는다 */
function IndicatorItem({ pop, className, children }: { pop: boolean; className: string; children: React.ReactNode }) {
  const [popOnMount] = useState(pop);
  return (
    <span className={className} data-pop={popOnMount ? '' : undefined}>
      {children}
    </span>
  );
}

export const Indicator = forwardRef<HTMLElement, IndicatorProps>(({
  item,
  as = 'div',
  placement = 'top-end',
  offset = 'corner',
  cutout = false,
  className,
  children,
  ...props
}, ref) => {
  // 첫 렌더(페이지 로드)에 이미 있던 항목은 튀지 않고, 그 뒤에 새로 나타난 항목만 튄다
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  // 'div' | 'span' — 둘 다 같은 속성을 받는다
  const Tag = as as 'div';
  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} className={cx('nw-indicator', OFFSET[offset], cutout && 'nw-indicator--cutout', className)} {...props}>
      {item && (
        <IndicatorItem pop={mounted.current} className={cx('nw-indicator__item', PLACEMENT[placement])}>
          {item}
        </IndicatorItem>
      )}
      {children}
    </Tag>
  );
});

Indicator.displayName = 'Indicator';

export default Indicator;
