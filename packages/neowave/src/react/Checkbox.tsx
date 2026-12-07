import React, { forwardRef, useEffect, useRef } from 'react';
import { cx, type Color, type Size } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-checkbox--neutral',
  primary: 'nw-checkbox--primary',
  secondary: 'nw-checkbox--secondary',
  accent: 'nw-checkbox--accent',
  info: 'nw-checkbox--info',
  success: 'nw-checkbox--success',
  warning: 'nw-checkbox--warning',
  error: 'nw-checkbox--error',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-checkbox--xs',
  sm: 'nw-checkbox--sm',
  md: 'nw-checkbox--md',
  lg: 'nw-checkbox--lg',
  xl: 'nw-checkbox--xl',
};

export type ChoiceVariant = 'default' | 'chip';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** 색상 */
  color?: Color;

  /**
   * 크기. chip이면 기본 sm
   * @default 'md'
   */
  size?: Size;

  /** 라벨 텍스트. 주면 클릭 가능한 라벨로 감싼다 */
  label?: React.ReactNode;

  /** 라벨 아래 보조 설명(chip에서는 쓰지 않는다) */
  description?: React.ReactNode;

  /**
   * 모양. chip은 라벨 전체가 알약이 되어 고르면 선택 색으로 찬다(관심 주제·태그 필터처럼 여러 개를 고를 때).
   * CheckboxGroup 안에 두면 알약이 가로로 줄 바꿈하며 놓인다
   * @default 'default'
   */
  variant?: ChoiceVariant;

  /**
   * 부분 선택 상태
   * @default false
   */
  indeterminate?: boolean;

  /**
   * 할 일 목록 — 체크하면 이름이 흐려지고 줄이 그어진다(줄은 서서히 나타난다). `label`과 함께, chip에서는 쓰지 않는다
   * @default false
   */
  strike?: boolean;
}

/**
 * NEOWAVE Checkbox — `nw-checkbox`
 *
 * 네이티브 `<input type="checkbox">`에 클래스만 얹는다. 체크 표시는 CSS가 그린다.
 * `label`을 주면 `nw-checkbox-label`로 감싼다.
 *
 * @example
 * ```tsx
 * <Checkbox label="약관에 동의합니다" color="primary" />
 * <Checkbox indeterminate />
 * <Checkbox variant="chip" label="디자인 팁" checked={on} onChange={(e) => setOn(e.target.checked)} />
 * <Checkbox strike size="sm" label="시안 공유하기" checked={done} onChange={toggle} />
 * ```
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({
  color,
  size,
  label,
  description,
  variant = 'default',
  indeterminate = false,
  strike = false,
  className,
  ...props
}, ref) => {
  const innerRef = useRef<HTMLInputElement | null>(null);

  // indeterminate는 속성이 아니라 DOM 프로퍼티라 직접 지정해야 한다
  useEffect(() => {
    if (innerRef.current) {
      innerRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const setRefs = (node: HTMLInputElement | null) => {
    innerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
  };

  const input = (
    <input
      ref={setRefs}
      type="checkbox"
      className={cx('nw-checkbox', color && COLOR[color], SIZE[size ?? (variant === 'chip' ? 'sm' : 'md')], className)}
      {...props}
    />
  );

  if (!label) return input;

  if (variant === 'chip') {
    return (
      <label className="nw-chip">
        {input}
        <span className="nw-chip__label">{label}</span>
      </label>
    );
  }

  return (
    <label className={cx('nw-checkbox-label', strike && 'nw-checkbox-label--strike')}>
      {input}
      <span className="nw-checkbox-label__text">
        <span className="nw-checkbox-label__name">{label}</span>
        {description && <span className="nw-checkbox-label__description">{description}</span>}
      </span>
    </label>
  );
});

Checkbox.displayName = 'Checkbox';

export interface CheckboxGroupProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  /** 그룹 제목 */
  label?: React.ReactNode;

  /**
   * 가로 배치
   * @default false
   */
  inline?: boolean;

  /** 오류 메시지. 주면 오류 상태로 표시된다 */
  error?: React.ReactNode;

  /**
   * 필수 표시
   * @default false
   */
  required?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE CheckboxGroup — `nw-checkbox-group` (`<fieldset>` + `<legend>`)
 *
 * @example
 * ```tsx
 * <CheckboxGroup label="관심 분야" error="하나 이상 선택하세요">
 *   <Checkbox label="프론트엔드" value="fe" />
 *   <Checkbox label="백엔드" value="be" />
 * </CheckboxGroup>
 * ```
 */
export const CheckboxGroup = forwardRef<HTMLFieldSetElement, CheckboxGroupProps>(({
  label,
  inline = false,
  error,
  required = false,
  className,
  children,
  ...props
}, ref) => (
  <fieldset ref={ref} className={cx('nw-checkbox-group', className)} {...props}>
    {label && (
      <legend className="nw-checkbox-group__legend">
        {label}
        {required && <span className="nw-checkbox-group__required">*</span>}
      </legend>
    )}
    <div className={cx('nw-checkbox-group__items', inline && 'nw-checkbox-group__items--inline')}>
      {children}
    </div>
    {error && (
      <p className="nw-checkbox-group__error" role="alert">{error}</p>
    )}
  </fieldset>
));

CheckboxGroup.displayName = 'CheckboxGroup';

export default Checkbox;
