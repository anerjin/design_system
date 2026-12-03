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

export interface IndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 모서리에 띄울 내용 (보통 `Badge`) */
  item?: React.ReactNode;

  /**
   * 붙는 위치
   * @default 'top-end'
   */
  placement?: IndicatorPlacement;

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

export const Indicator = forwardRef<HTMLDivElement, IndicatorProps>(({
  item,
  placement = 'top-end',
  className,
  children,
  ...props
}, ref) => {
  // 첫 렌더(페이지 로드)에 이미 있던 항목은 튀지 않고, 그 뒤에 새로 나타난 항목만 튄다
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <div ref={ref} className={cx('nw-indicator', className)} {...props}>
      {item && (
        <IndicatorItem pop={mounted.current} className={cx('nw-indicator__item', PLACEMENT[placement])}>
          {item}
        </IndicatorItem>
      )}
      {children}
    </div>
  );
});

Indicator.displayName = 'Indicator';

export default Indicator;
