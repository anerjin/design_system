import React, { forwardRef } from 'react';
import { cx } from './utils';

export type DescriptionListLayout = 'side' | 'row' | 'stack' | 'grid' | 'inline';
export type DescriptionListSize = 'sm' | 'md';
export type DescriptionListVariant = 'plain' | 'tiles';
export type DescriptionListTone = 'success' | 'warning' | 'error' | 'info';

const LAYOUT: Record<DescriptionListLayout, string> = {
  side: 'nw-description-list--side',
  row: 'nw-description-list--row',
  stack: 'nw-description-list--stack',
  grid: 'nw-description-list--grid',
  inline: 'nw-description-list--inline',
};

const VARIANT: Record<DescriptionListVariant, string> = {
  plain: '',
  tiles: 'nw-description-list--tiles',
};

const TONE: Record<DescriptionListTone, string> = {
  success: 'nw-description-list__item--success',
  warning: 'nw-description-list__item--warning',
  error: 'nw-description-list__item--error',
  info: 'nw-description-list__item--info',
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
  /** 값 글자 색 — 들어온 돈 · 성사(success), 나간 돈 · 실패(error)처럼 값에 뜻이 있을 때만 */
  tone?: DescriptionListTone;
}

export interface DescriptionListProps extends React.HTMLAttributes<HTMLDListElement> {
  items: DescriptionListItem[];

  /**
   * 배치. `side` = 이름 열(가장 긴 이름 폭) + 값 열 — 상세 정보,
   * `row` = 이름은 왼쪽, 값은 오른쪽 끝(숫자 정렬) — 요약·합계,
   * `stack` = 이름 위, 값 아래 — 좁은 칸이나 긴 값,
   * `grid` = 작은 이름 위 굵은 값을 옆으로 나란히 — 통계 · 이번 달 요약(`columns`로 칸 수 고정),
   * `inline` = 이름 · 값을 한 줄에 이어 — 머리 줄의 요약("진행 중 12건 · 성사 3건")
   * @default 'side'
   */
  layout?: DescriptionListLayout;

  /** `grid`의 칸 수. 없으면 글자 폭대로 흐르다 줄을 바꾼다 */
  columns?: number;

  /**
   * 모양 — tiles는 항목마다 옅은 바탕 칸(대화상자 · 카드 안의 숫자 묶음)
   * @default 'plain'
   */
  variant?: DescriptionListVariant;

  /**
   * 줄 사이 구분선(side · row · stack)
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
 * 통계처럼 작은 이름 위 굵은 값을 나란히 두려면 `layout="grid"`(+ `columns`, `variant="tiles"`),
 * 머리 줄 요약은 `layout="inline"`, 값에 뜻이 있으면 항목의 `tone`.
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
 * <DescriptionList layout="grid" columns={2} items={[{ label: '들어온 돈', value: '+320만 원', tone: 'success' }, { label: '나간 돈', value: '180만 원' }]} />
 * ```
 */
export const DescriptionList = forwardRef<HTMLDListElement, DescriptionListProps>(({
  items,
  layout = 'side',
  divided = false,
  size = 'md',
  columns,
  variant = 'plain',
  className,
  style,
  ...props
}, ref) => (
  <dl
    ref={ref}
    className={cx(
      'nw-description-list',
      LAYOUT[layout],
      divided && 'nw-description-list--divided',
      size === 'sm' && 'nw-description-list--sm',
      VARIANT[variant],
      columns && 'nw-description-list--columns',
      className,
    )}
    style={columns ? ({ '--_cols': columns, ...style } as React.CSSProperties) : style}
    {...props}
  >
    {items.map((item, index) => (
      <div
        key={item.key ?? index}
        className={cx('nw-description-list__item', item.emphasis && 'nw-description-list__item--emphasis', item.tone && TONE[item.tone])}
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
