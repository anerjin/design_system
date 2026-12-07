import React, { forwardRef } from 'react';
import { cx, type StatusColor } from './utils';

export type EmptyStateSize = 'sm' | 'md' | 'lg';
export type EmptyStateVariant = 'plain' | 'dashed' | 'soft' | 'card';
export type EmptyStateAlign = 'center' | 'start';
export type EmptyStateTitleTag = 'p' | 'h2' | 'h3' | 'h4';

const SIZE: Record<EmptyStateSize, string> = {
  sm: 'nw-empty-state--sm',
  md: 'nw-empty-state--md',
  lg: 'nw-empty-state--lg',
};

const VARIANT: Record<EmptyStateVariant, string> = {
  plain: 'nw-empty-state--plain',
  card: 'nw-empty-state--card',
  dashed: 'nw-empty-state--dashed',
  soft: 'nw-empty-state--soft',
};

const COLOR: Record<StatusColor, string> = {
  info: 'nw-empty-state--info',
  success: 'nw-empty-state--success',
  warning: 'nw-empty-state--warning',
  error: 'nw-empty-state--error',
};

const ALIGN: Record<EmptyStateAlign, string> = {
  center: 'nw-empty-state--center',
  start: 'nw-empty-state--start',
};

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 머리 아이콘. 둥근 타일 안에 그린다(장식이라 스크린리더에 읽히지 않는다) */
  icon?: React.ReactNode;
  /** 한 줄 제목 — "아직 노트가 없습니다" */
  title?: React.ReactNode;
  /**
   * 제목 요소. 화면의 제목 단계에 맞춘다
   * @default 'p'
   */
  titleAs?: EmptyStateTitleTag;
  /** 다음에 할 일 안내 — "검색어를 바꾸거나 기간을 늘려 보세요." */
  description?: React.ReactNode;
  /** 버튼 자리(필터 초기화, 새로 만들기 …) */
  actions?: React.ReactNode;
  /**
   * 테두리·배경. plain = 없음, dashed = 점선 상자, soft = 옅은 바탕,
   * card = 그림자 있는 카드(캔버스 · 지도 위에 떠 있는 안내)
   * @default 'plain'
   */
  variant?: EmptyStateVariant;
  /**
   * 부모 높이를 채우고 그 가운데에 놓는다 — 고른 것이 없는 편집 칸 · 대화 칸처럼 빈 칸 전체가 비었을 때
   * @default false
   */
  fill?: boolean;
  /**
   * 크기 — 아이콘·여백·글자. sm은 사이드바·패널, lg는 화면 한가운데
   * @default 'md'
   */
  size?: EmptyStateSize;
  /**
   * 정렬. start는 목록 안에 줄처럼 놓일 때
   * @default 'center'
   */
  align?: EmptyStateAlign;
  /**
   * 아이콘 타일 색. 결과 화면(가입 완료 → success, 실패 → error)에 쓴다. 없으면 회색
   */
  color?: StatusColor;
  /** 설명 아래에 붙는 내용(예시 질문 목록 같은 것) */
  children?: React.ReactNode;
}

/**
 * NEOWAVE EmptyState — `nw-empty-state`
 *
 * 목록·검색·패널이 비었을 때 보여 주는 안내. 아이콘 → 제목 → 설명 → 버튼 순서로 쌓인다.
 * 같은 모양의 결과 화면(보냈습니다·가입 완료·연결 실패)에도 쓴다 — `color`로 아이콘 타일을 칠한다.
 * 검색 결과처럼 바뀌는 빈 상태면 `role="status"`를 넘겨 알린다. 나타날 때 살짝 떠오르고 아이콘이 튄다
 * (reduced motion에서는 움직이지 않는다).
 *
 * @example
 * ```tsx
 * <EmptyState
 *   icon={<Icon name="search" />}
 *   title="조건에 맞는 기록이 없습니다"
 *   description="검색어를 바꾸거나 기간을 늘려 보세요."
 *   actions={<Button size="sm" variant="surface">필터 초기화</Button>}
 * />
 * ```
 */
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  (
    {
      icon,
      title,
      titleAs: Title = 'p',
      description,
      actions,
      variant = 'plain',
      size = 'md',
      align = 'center',
      fill = false,
      color,
      className,
      children,
      ...props
    },
    ref,
  ) => (
    <div ref={ref} className={cx(
        'nw-empty-state',
        SIZE[size],
        VARIANT[variant],
        ALIGN[align],
        color && COLOR[color],
        fill && 'nw-empty-state--fill',
        className,
      )} {...props}>
      {icon && (
        <span className="nw-empty-state__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {(title || description) && (
        <div className="nw-empty-state__text">
          {title && <Title className="nw-empty-state__title">{title}</Title>}
          {description && <p className="nw-empty-state__description">{description}</p>}
        </div>
      )}
      {actions && <div className="nw-empty-state__actions">{actions}</div>}
      {children}
    </div>
  ),
);

EmptyState.displayName = 'EmptyState';

export default EmptyState;
