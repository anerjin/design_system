import { Icon } from './Icon';
import React, { forwardRef, useState } from 'react';
import { cx, type Color, type Size } from './utils';

export type BadgeVariant = 'solid' | 'outline' | 'dash' | 'soft' | 'ghost';

const COLOR: Record<Color, string> = {
  neutral: 'nw-badge--neutral',
  primary: 'nw-badge--primary',
  secondary: 'nw-badge--secondary',
  accent: 'nw-badge--accent',
  info: 'nw-badge--info',
  success: 'nw-badge--success',
  warning: 'nw-badge--warning',
  error: 'nw-badge--error',
};

const VARIANT: Record<BadgeVariant, string> = {
  solid: '',
  outline: 'nw-badge--outline',
  dash: 'nw-badge--dash',
  soft: 'nw-badge--soft',
  ghost: 'nw-badge--ghost',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-badge--xs',
  sm: 'nw-badge--sm',
  md: 'nw-badge--md',
  lg: 'nw-badge--lg',
  xl: 'nw-badge--xl',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** 시맨틱 색상. 생략하면 기본 뱃지 */
  color?: Color;

  /**
   * 뱃지 스타일. `color`와 조합해서 쓴다.
   * @default 'solid'
   */
  variant?: BadgeVariant;

  /**
   * 뱃지 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 내용 없는 점 형태로 렌더한다. `children`은 무시된다.
   * @default false
   */
  dot?: boolean;

  /**
   * 닫기 버튼 표시
   * @default false
   */
  closable?: boolean;

  /** 닫기 이벤트 */
  onClose?: (event: React.MouseEvent<HTMLButtonElement>) => void;

  /**
   * 닫기 버튼 이름. 여러 개가 나란히 있으면 무엇을 지우는지 넣는다 — `'디자인 필터 빼기'`
   * @default '제거'
   */
  closeLabel?: string;

  /**
   * 숫자 뱃지(안 읽은 수·개수). 주면 `children` 대신 이 수를 그린다 — 한 자리면 원, 넘으면 알약,
   * `max`를 넘으면 '99+'. 색을 주지 않으면 Menu의 개수(`nw-menu__count`)와 같은 조용한 회색이고,
   * Menu의 현재 항목 안에서는 선택 색을 따라간다.
   */
  count?: number;

  /**
   * `count`가 이 값을 넘으면 `${max}+`로 줄인다
   * @default 99
   */
  max?: number;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Badge — `nw-badge`
 *
 * @example
 * ```tsx
 * <Badge color="success">완료</Badge>
 * <Badge variant="outline" color="error" size="sm">실패</Badge>
 * <Badge dot color="warning" size="xs" />
 * <Badge count={unread} max={99} color="primary" size="sm" />
 * ```
 */
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      color,
      variant = 'solid',
      size = 'md',
      dot = false,
      closable = false,
      onClose,
      closeLabel = '제거',
      count,
      max = 99,
      className,
      children: content,
      ...props
    },
    ref,
  ) => {
    const isCount = count !== undefined;
    const children = isCount ? (count > max ? `${max}+` : String(count)) : content;
    // 글자·숫자 내용은 key로 다시 마운트해 바뀔 때마다 pop한다. 첫 렌더에서는 pop하지 않는다.
    const label =
      typeof children === 'number' || (typeof children === 'string' && children !== '') ? String(children) : null;
    const [prevLabel, setPrevLabel] = useState(label);
    const [changed, setChanged] = useState(false);
    if (label !== prevLabel) {
      setPrevLabel(label);
      setChanged(true);
    }

    const classes = cx(
      'nw-badge',
      color && COLOR[color],
      VARIANT[variant],
      SIZE[size],
      dot && 'nw-badge--dot',
      isCount && 'nw-badge--count',
      className,
    );

    if (dot) {
      return <span ref={ref} className={classes} {...props} />;
    }

    return (
      <span ref={ref} className={classes} {...props}>
        {label === null ? (
          children
        ) : (
          <span key={label} className={cx('nw-badge__label', changed && 'nw-badge__label--pop')}>
            {children}
          </span>
        )}
        {closable && (
          <button
            type="button"
            className="nw-badge__close"
            aria-label={closeLabel}
            onClick={onClose}
          >
            <Icon name="x" size="1em" />
          </button>
        )}
      </span>
    );
  },
);

Badge.displayName = 'Badge';

export default Badge;
