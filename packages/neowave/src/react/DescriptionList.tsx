import React, { forwardRef } from 'react';
import { cx } from './utils';

export type DescriptionListLayout = 'side' | 'row' | 'stack';
export type DescriptionListSize = 'sm' | 'md';

const LAYOUT: Record<DescriptionListLayout, string> = {
  side: 'nw-description-list--side',
  row: 'nw-description-list--row',
  stack: 'nw-description-list--stack',
};

export interface DescriptionListItem {
  /** 고유 키. 생략하면 순서를 쓴다 */
  key?: string;
  /** 이름 (`<dt>`) */
  label: React.ReactNode;
  /** 값 (`<dd>`) — 글자, 배지, 작은 버튼이나 선택 상자도 된다 */
  value: React.ReactNode;
  /** 강조 줄 — 합계처럼 이름·값을 굵고 크게. 구분선 없는 목록에서는 위에 선이 생긴다 */
  emphasis?: boolean;
}

export interface DescriptionListProps extends React.HTMLAttributes<HTMLDListElement> {
  items: DescriptionListItem[];

  /**
   * 배치. `side` = 이름 열(가장 긴 이름 폭) + 값 열 — 상세 정보,
   * `row` = 이름은 왼쪽, 값은 오른쪽 끝(숫자 정렬) — 요약·합계,
   * `stack` = 이름 위, 값 아래 — 좁은 칸이나 긴 값
   * @default 'side'
   */
  layout?: DescriptionListLayout;

  /**
   * 줄 사이 구분선
   * @default false
   */
  divided?: boolean;

  /**
   * 글자 크기. `md` = 본문(14px), `sm` = 캡션(12px) — 사이드바·인스펙터처럼 좁은 곳
   * @default 'md'
   */
  size?: DescriptionListSize;
}

/**
 * NEOWAVE DescriptionList — `nw-description-list`
 *
 * 이름–값 목록(`<dl>`). 상세 시트의 계정 정보, 주문 요약·합계, 내보내기 진행 정보처럼 이름 하나에 값 하나인 줄을 맞춰 놓는다.
 * 줄은 위에서부터 차례로 떠오른다.
 *
 * @example
 * ```tsx
 * <DescriptionList
 *   items={[
 *     { label: '팀', value: '플랫폼' },
 *     { label: '가입일', value: '2024년 3월 2일' },
 *   ]}
 * />
 * <DescriptionList layout="row" divided items={[{ label: '상품 금액', value: '₩59,000' }, { label: '합계', value: '₩59,000', emphasis: true }]} />
 * <DescriptionList size="sm" layout="row" items={[{ label: '만든 날', value: '3월 2일' }]} />
 * ```
 */
export const DescriptionList = forwardRef<HTMLDListElement, DescriptionListProps>(({
  items,
  layout = 'side',
  divided = false,
  size = 'md',
  className,
  ...props
}, ref) => (
  <dl
    ref={ref}
    className={cx(
      'nw-description-list',
      LAYOUT[layout],
      divided && 'nw-description-list--divided',
      size === 'sm' && 'nw-description-list--sm',
      className,
    )}
    {...props}
  >
    {items.map((item, index) => (
      <div
        key={item.key ?? index}
        className={cx('nw-description-list__item', item.emphasis && 'nw-description-list__item--emphasis')}
        style={{ '--_i': index } as React.CSSProperties}
      >
        <dt className="nw-description-list__label">{item.label}</dt>
        <dd className="nw-description-list__value">{item.value}</dd>
      </div>
    ))}
  </dl>
));

DescriptionList.displayName = 'DescriptionList';

export default DescriptionList;
