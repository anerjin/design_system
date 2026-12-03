import React, { forwardRef } from 'react';
import { cx } from './utils';

export type StackAlign = 'top' | 'bottom' | 'start' | 'end';

const ALIGN: Record<StackAlign, string> = {
  top: 'nw-stack--top',
  bottom: 'nw-stack--bottom',
  start: 'nw-stack--start',
  end: 'nw-stack--end',
};

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 쌓이는 방향
   * @default 'bottom'
   */
  align?: StackAlign;

  children: React.ReactNode;
}

/**
 * NEOWAVE Stack — `nw-stack`
 *
 * 자식들을 같은 자리에 겹쳐 쌓아 카드 더미처럼 보이게 한다.
 * 맨 앞 자식이 가장 위에 온다.
 *
 * @example
 * ```tsx
 * <Stack style={{ width: '16rem' }}>
 *   <Card variant="border"><Card.Body>맨 앞</Card.Body></Card>
 *   <Card variant="border"><Card.Body>가운데</Card.Body></Card>
 *   <Card variant="border"><Card.Body>맨 뒤</Card.Body></Card>
 * </Stack>
 * ```
 */
export const Stack = forwardRef<HTMLDivElement, StackProps>(({
  align = 'bottom',
  className,
  children,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-stack', ALIGN[align], className)} {...props}>
    {children}
  </div>
));

Stack.displayName = 'Stack';

export default Stack;
