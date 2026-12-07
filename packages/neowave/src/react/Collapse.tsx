import React, { forwardRef, useState } from 'react';
import { cx } from './utils';

export type CollapseIcon = 'arrow' | 'plus' | 'none';
export type CollapseVariant = 'bordered' | 'ghost' | 'filled';
export type CollapseSize = 'sm' | 'md';
export type CollapseIconPosition = 'end' | 'start';

const ICON: Record<CollapseIcon, string> = {
  arrow: 'nw-collapse--arrow',
  plus: 'nw-collapse--plus',
  none: '',
};

const VARIANT: Record<CollapseVariant, string> = {
  bordered: 'nw-collapse--bordered',
  ghost: 'nw-collapse--ghost',
  filled: 'nw-collapse--filled',
};

const SIZE: Record<CollapseSize, string> = {
  sm: 'nw-collapse--sm',
  md: '',
};

const ICON_POSITION: Record<CollapseIconPosition, string> = {
  end: '',
  start: 'nw-collapse--icon-start',
};

// `title`은 HTML의 툴팁 속성과 이름이 겹치므로 걷어내고 새로 정의한다
export interface CollapseProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 제목 줄 */
  title: React.ReactNode;

  /**
   * 펼침 표시 아이콘
   * @default 'arrow'
   */
  icon?: CollapseIcon;

  /**
   * 외형
   * @default 'bordered'
   */
  variant?: CollapseVariant;

  /**
   * 크기 — sm은 좁은 패널 · 필터 사이드바용(낮은 줄, 작은 글자)
   * @default 'md'
   */
  size?: CollapseSize;

  /**
   * 펼침 아이콘 자리 — start는 제목 앞(▸ 고급 옵션처럼 글 속 접기)
   * @default 'end'
   */
  iconPosition?: CollapseIconPosition;

  /** 제목 아래 한 줄 설명(흐린 본문 글자) */
  description?: React.ReactNode;

  /** 제목 줄 끝, 아이콘 앞 — 개수 · 상태 Badge · 요약 글자. 버튼은 넣지 않는다(줄 전체가 버튼이다) */
  extra?: React.ReactNode;

  /** 열림 여부 (제어) */
  open?: boolean;

  /** 처음 열려 있을지 (비제어) */
  defaultOpen?: boolean;

  /** 열림 상태가 바뀔 때 호출된다 */
  onOpenChange?: (open: boolean) => void;

  children: React.ReactNode;
}

/**
 * NEOWAVE Collapse — `nw-collapse`
 *
 * 하나만 접었다 펴는 단순한 경우에 쓴다.
 * 여러 항목을 묶어 관리하려면 `Accordion`을 쓴다.
 * 설정 묶음처럼 설명 · 상태가 붙으면 `description` · `extra`, 좁은 패널은 `size="sm"`,
 * 글 속 "▸ 자세히"는 `iconPosition="start"` + `variant="ghost"`.
 *
 * @example
 * ```tsx
 * <Collapse title="자세히 보기">
 *   숨겨져 있던 내용입니다.
 * </Collapse>
 * ```
 */
export const Collapse = forwardRef<HTMLDivElement, CollapseProps>(({
  title,
  icon = 'arrow',
  variant = 'bordered',
  size = 'md',
  iconPosition = 'end',
  description,
  extra,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ...props
}, ref) => {
  const isControlled = open !== undefined;
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = isControlled ? open : innerOpen;

  const toggle = () => {
    if (!isControlled) setInnerOpen(!isOpen);
    onOpenChange?.(!isOpen);
  };

  return (
    <div
      ref={ref}
      className={cx(
        'nw-collapse',
        ICON[icon],
        VARIANT[variant],
        SIZE[size],
        ICON_POSITION[iconPosition],
        isOpen && 'is-open',
        className,
      )}
      {...props}
    >
      <div
        className="nw-collapse__trigger"
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggle();
          }
        }}
      >
        {description != null ? (
          <span className="nw-collapse__heading">
            <span className="nw-collapse__title">{title}</span>
            <span className="nw-collapse__description">{description}</span>
          </span>
        ) : (
          title
        )}
        {extra != null && <span className="nw-collapse__extra">{extra}</span>}
      </div>
      <div className="nw-collapse__panel">
        <div className="nw-collapse__content">{children}</div>
      </div>
    </div>
  );
});

Collapse.displayName = 'Collapse';

export default Collapse;
