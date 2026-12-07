import React, { forwardRef } from 'react';
import { cx, type Size } from './utils';
import type { FieldColor } from './Input';

const COLOR: Record<FieldColor, string> = {
  neutral: 'nw-select--neutral',
  primary: 'nw-select--primary',
  secondary: 'nw-select--secondary',
  accent: 'nw-select--accent',
  info: 'nw-select--info',
  success: 'nw-select--success',
  warning: 'nw-select--warning',
  error: 'nw-select--error',
  ghost: 'nw-select--ghost',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-select--xs',
  sm: 'nw-select--sm',
  md: 'nw-select--md',
  lg: 'nw-select--lg',
  xl: 'nw-select--xl',
};

export type SelectShape = 'default' | 'pill';

const SHAPE: Record<SelectShape, string> = {
  default: '',
  pill: 'nw-select--pill',
};

export interface SelectOption {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  /** 색상. 검증 결과 표시에도 쓴다 (`color="error"` = 오류 상태) */
  color?: FieldColor;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /** 옵션 목록. 주지 않으면 `children`을 그대로 렌더한다 */
  options?: SelectOption[];

  /** 선택 전 안내 문구. 비활성 옵션으로 맨 앞에 놓인다 */
  placeholder?: string;

  children?: React.ReactNode;

  /**
   * 부모 너비를 꽉 채운다(기본은 20rem까지)
   * @default false
   */
  block?: boolean;

  /**
   * 고른 글자 폭만큼만 — 도구 막대의 정렬 · 범위 고르기처럼 옆 글자와 한 줄에 둘 때
   * @default false
   */
  fit?: boolean;

  /**
   * 모양 — pill은 양끝이 둥근 알약(필터 칩 줄, 모바일 목록 위 정렬)
   * @default 'default'
   */
  shape?: SelectShape;
}

/**
 * NEOWAVE Select — `nw-select`
 *
 * 네이티브 `<select>`다. `appearance: base-select`를 지원하는 브라우저에서는
 * 펼친 목록도 NEOWAVE 패널 모양으로 그려진다.
 * 도구 막대에서는 `fit`(글자 폭만큼), 필터 칩 줄에서는 `shape="pill"`.
 *
 * @example
 * ```tsx
 * <Select
 *   placeholder="국가를 선택하세요"
 *   options={[
 *     { value: 'kr', label: '대한민국' },
 *     { value: 'us', label: '미국' },
 *   ]}
 * />
 * ```
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(({
  color,
  size = 'md',
  options,
  placeholder,
  children,
  block = false,
  fit = false,
  shape = 'default',
  className,
  defaultValue,
  value,
  ...props
}, ref) => (
  <select
    ref={ref}
    className={cx('nw-select', color && COLOR[color], SIZE[size], SHAPE[shape], block && 'nw-select--block', fit && 'nw-select--fit', className)}
    // placeholder를 쓰면서 값이 지정되지 않았다면 안내 문구가 선택된 상태로 시작한다
    defaultValue={defaultValue ?? (placeholder && value === undefined ? '' : undefined)}
    value={value}
    {...props}
  >
    {placeholder && <option value="" disabled>{placeholder}</option>}
    {options
      ? options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))
      : children}
  </select>
));

Select.displayName = 'Select';

/** Select 안에서 직접 옵션을 작성할 때 쓴다 */
export const Option: React.FC<React.OptionHTMLAttributes<HTMLOptionElement>> = ({
  children,
  ...props
}) => <option {...props}>{children}</option>;

Option.displayName = 'Option';

/** Select 안에서 옵션을 묶을 때 쓴다 */
export const OptGroup: React.FC<React.OptgroupHTMLAttributes<HTMLOptGroupElement>> = ({
  children,
  ...props
}) => <optgroup {...props}>{children}</optgroup>;

OptGroup.displayName = 'OptGroup';

export default Select;
