import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-toggle--neutral',
  primary: 'nw-toggle--primary',
  secondary: 'nw-toggle--secondary',
  accent: 'nw-toggle--accent',
  info: 'nw-toggle--info',
  success: 'nw-toggle--success',
  warning: 'nw-toggle--warning',
  error: 'nw-toggle--error',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-toggle--xs',
  sm: 'nw-toggle--sm',
  md: 'nw-toggle--md',
  lg: 'nw-toggle--lg',
  xl: 'nw-toggle--xl',
};

export interface ToggleProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** 색상 */
  color?: Color;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /** 라벨 텍스트. 주면 클릭 가능한 라벨로 감싼다 */
  label?: React.ReactNode;

  /** 켜짐 상태 아이콘. `offIcon`과 함께 스위치 안에 표시된다 */
  onIcon?: React.ReactNode;

  /** 꺼짐 상태 아이콘 */
  offIcon?: React.ReactNode;
}

/**
 * NEOWAVE Toggle — `nw-toggle`
 *
 * 네이티브 `<input type="checkbox">`로 만든 스위치다. 상태는 `e.target.checked`로 읽는다.
 * 아이콘을 주면 `<label class="nw-toggle">`이 트랙이 되고, 투명한 체크박스가 그 위를 덮으며
 * 아이콘은 손잡이 위에 얹힌다.
 *
 * @example
 * ```tsx
 * <Toggle label="알림 받기" color="success" defaultChecked />
 * <Toggle
 *   onIcon={<Icon name="sun" size="1em"  />}
 *   offIcon={<Icon name="moon" size="1em"  />}
 * />
 * ```
 */
export const Toggle = forwardRef<HTMLInputElement, ToggleProps>(({
  color,
  size = 'md',
  label,
  onIcon,
  offIcon,
  className,
  ...props
}, ref) => {
  const classes = cx('nw-toggle', color && COLOR[color], SIZE[size], className);

  // 아이콘을 쓰면 label.nw-toggle이 트랙이 되고 input은 그 위를 투명하게 덮는다
  if (onIcon || offIcon) {
    return (
      <label className={classes}>
        <input ref={ref} type="checkbox" className="nw-toggle__input" {...props} />
        {offIcon && <span className="nw-toggle__icon nw-toggle__icon--off">{offIcon}</span>}
        {onIcon && <span className="nw-toggle__icon nw-toggle__icon--on">{onIcon}</span>}
      </label>
    );
  }

  const input = <input ref={ref} type="checkbox" className={classes} {...props} />;

  if (!label) return input;

  return (
    <label className="nw-toggle-label">
      {input}
      <span className="nw-toggle-label__text">{label}</span>
    </label>
  );
});

Toggle.displayName = 'Toggle';

export default Toggle;
