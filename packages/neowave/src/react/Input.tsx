import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

/** 폼 컨트롤은 시맨틱 색상에 더해 `ghost`(배경·테두리 없음)를 지원한다 */
export type FieldColor = Color | 'ghost';

const INPUT_COLOR: Record<FieldColor, string> = {
  neutral: 'nw-input--neutral',
  primary: 'nw-input--primary',
  secondary: 'nw-input--secondary',
  accent: 'nw-input--accent',
  info: 'nw-input--info',
  success: 'nw-input--success',
  warning: 'nw-input--warning',
  error: 'nw-input--error',
  ghost: 'nw-input--ghost',
};

const INPUT_SIZE: Record<Size, string> = {
  xs: 'nw-input--xs',
  sm: 'nw-input--sm',
  md: 'nw-input--md',
  lg: 'nw-input--lg',
  xl: 'nw-input--xl',
};

const TEXTAREA_COLOR: Record<FieldColor, string> = {
  neutral: 'nw-textarea--neutral',
  primary: 'nw-textarea--primary',
  secondary: 'nw-textarea--secondary',
  accent: 'nw-textarea--accent',
  info: 'nw-textarea--info',
  success: 'nw-textarea--success',
  warning: 'nw-textarea--warning',
  error: 'nw-textarea--error',
  ghost: 'nw-textarea--ghost',
};

const TEXTAREA_SIZE: Record<Size, string> = {
  xs: 'nw-textarea--xs',
  sm: 'nw-textarea--sm',
  md: 'nw-textarea--md',
  lg: 'nw-textarea--lg',
  xl: 'nw-textarea--xl',
};

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /**
   * 색상. 검증 결과 표시에도 쓴다 (`color="error"` = 오류 상태).
   */
  color?: FieldColor;

  /**
   * 입력 필드 크기
   * @default 'md'
   */
  size?: Size;

  /** 필드 안쪽 왼쪽에 놓을 아이콘 */
  leftIcon?: React.ReactNode;

  /** 필드 안쪽 오른쪽에 놓을 아이콘 또는 짧은 텍스트 */
  rightIcon?: React.ReactNode;
}

/**
 * NEOWAVE Input — `nw-input`
 *
 * 아이콘을 주면 `<label class="nw-input">`이 테두리를 가진 껍데기가 되고
 * 안쪽 `<input>`(`nw-input__control`)은 남은 폭을 채운다. 이때 `className`은 껍데기에,
 * 나머지 속성과 `ref`는 안쪽 `<input>`에 붙는다.
 *
 * 라벨을 붙이려면 `Fieldset`과 함께 쓰고, 버튼을 붙이려면 `Join`으로 감싼다.
 *
 * @example
 * ```tsx
 * <Input placeholder="이름" />
 * <Input color="error" defaultValue="잘못된 값" />
 * <Input leftIcon={<Icon name="search" size="1em"  />} placeholder="검색" />
 * ```
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(({
  color,
  size = 'md',
  leftIcon,
  rightIcon,
  className,
  ...props
}, ref) => {
  const classes = cx(
    'nw-input',
    color && INPUT_COLOR[color],
    INPUT_SIZE[size],
    className,
  );

  if (leftIcon || rightIcon) {
    return (
      <label className={classes}>
        {leftIcon && <span className="nw-input__addon">{leftIcon}</span>}
        <input ref={ref} className="nw-input__control" {...props} />
        {rightIcon && <span className="nw-input__addon">{rightIcon}</span>}
      </label>
    );
  }

  return <input ref={ref} className={classes} {...props} />;
});

Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** 색상. 검증 결과 표시에도 쓴다 */
  color?: FieldColor;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;
}

/**
 * NEOWAVE Textarea — `nw-textarea`
 *
 * @example
 * ```tsx
 * <Textarea placeholder="메시지" rows={4} />
 * ```
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  color,
  size = 'md',
  className,
  ...props
}, ref) => (
  <textarea
    ref={ref}
    className={cx(
      'nw-textarea',
      color && TEXTAREA_COLOR[color],
      TEXTAREA_SIZE[size],
      className,
    )}
    {...props}
  />
));

Textarea.displayName = 'Textarea';

export default Input;
