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
      className,
      children,
      ...props
    },
    ref,
  ) => {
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
            aria-label="제거"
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
