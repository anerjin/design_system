import React, { forwardRef } from 'react';
import { cx } from './utils';

export type StackAlign = 'top' | 'bottom' | 'start' | 'end';

const ALIGN: Record<StackAlign, string> = {
  top: 'nw-stack--top',
  bottom: 'nw-stack--bottom',
  start: 'nw-stack--start',
  end: 'nw-stack--end',
};

/** 더미 모양 — 가장자리로 비죽 나옴(카드 · 알림) · 비스듬히 흩어짐(사진 · 메모) */
export type StackVariant = 'pile' | 'scatter';

const VARIANT: Record<StackVariant, string> = {
  pile: 'nw-stack--pile',
  scatter: 'nw-stack--scatter',
};

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 쌓이는 방향(`variant="pile"`)
   * @default 'bottom'
   */
  align?: StackAlign;

  /**
   * 더미 모양. scatter는 뒤 장들이 좌우로 비스듬히 돌아 흩어진 사진 · 메모 더미가 된다(hover면 조금 더 벌어진다)
   * @default 'pile'
   */
  variant?: StackVariant;

  /**
   * 펼친다 — 겹친 장들이 세로 목록으로 풀리고 뒤 장부터 차례로 내려앉는다(알림 묶음 펼치기).
   * 펼치고 접는 버튼(`aria-expanded`)은 쓰는 쪽이 둔다
   * @default false
   */
  expanded?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE Stack — `nw-stack`
 *
 * 자식들을 같은 자리에 겹쳐 쌓아 카드 더미처럼 보이게 한다.
 * 맨 앞 자식이 가장 위에 온다. 흩어진 더미(`variant="scatter"`), 세로로 펼치기(`expanded`)를 고를 수 있다.
 *
 * @example
 * ```tsx
 * <Stack style={{ width: '16rem' }}>
 *   <Card variant="border"><Card.Body>맨 앞</Card.Body></Card>
 *   <Card variant="border"><Card.Body>가운데</Card.Body></Card>
 *   <Card variant="border"><Card.Body>맨 뒤</Card.Body></Card>
 * </Stack>
 *
 * // 알림 묶음 — 누르면 펼친다
 * <Stack expanded={open}>{notifications}</Stack>
 * ```
 */
export const Stack = forwardRef<HTMLDivElement, StackProps>(({
  align = 'bottom',
  variant = 'pile',
  expanded = false,
  className,
  children,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-stack', ALIGN[align], VARIANT[variant], expanded && 'nw-stack--expanded', className)} {...props}>
    {children}
  </div>
));

Stack.displayName = 'Stack';

export default Stack;
