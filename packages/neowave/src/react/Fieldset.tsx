import React, { forwardRef, useId } from 'react';
import { Icon, type IconName } from './Icon';
import { cx } from './utils';

export interface FieldsetProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  /** 묶음 제목 */
  legend?: React.ReactNode;

  /** 아래쪽 보조 설명 */
  hint?: React.ReactNode;

  /**
   * 테두리와 배경을 준다
   * @default false
   */
  bordered?: boolean;

  /** 제목 아래 한두 줄 설명 — 묶음의 `aria-describedby`로 이어진다 */
  description?: React.ReactNode;

  /**
   * 필드를 몇 칸으로 나란히 놓을지(성 · 이름, 시 · 구). 필드마다 `.nw-fieldset__field`로 감싼다
   * @default 1
   */
  columns?: number;

  children: React.ReactNode;
}

export type LabelSize = 'sm' | 'md';

const LABEL_SIZE: Record<LabelSize, string> = {
  sm: 'nw-label--sm',
  md: '',
};

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  /**
   * 필수 표시(*)를 붙인다
   * @default false
   */
  required?: boolean;

  /** 고르지 않아도 되는 칸 — 이름 뒤 흐린 "(선택)". 글자를 주면 그 글자로 */
  optional?: boolean | React.ReactNode;

  /** 라벨 줄 끝 — "비밀번호를 잊으셨나요?" 링크, 글자 수, 지금 값 풀이. 주면 라벨과 함께 한 줄(`.nw-label-row`)로 감싼다 */
  extra?: React.ReactNode;

  /**
   * 글자 크기 — sm은 좁은 패널 · 계산기처럼 칸이 많은 폼
   * @default 'md'
   */
  size?: LabelSize;

  children: React.ReactNode;
}

export interface FloatingLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  /** 떠오르는 라벨 글자 */
  label: React.ReactNode;

  /** 감쌀 입력 요소 */
  children: React.ReactNode;
}

/**
 * NEOWAVE Fieldset — `nw-fieldset`
 *
 * 라벨 + 입력 + 설명을 한 묶음으로 감싼다. 폼 필드에 라벨을 붙이는 표준 방식이다.
 * 안쪽의 글자 입력·셀렉트는 줄 너비를 채운다. 여러 필드를 나눌 때는
 * `<div className="nw-fieldset__field">`로 라벨·입력·설명을 묶는다.
 * 제목 아래 설명은 `description`, 필드를 나란히 두려면 `columns`(필드마다 `nw-fieldset__field`).
 *
 * @example
 * ```tsx
 * <Fieldset legend="계정" bordered>
 *   <Label htmlFor="account-email" required>이메일</Label>
 *   <Input id="account-email" type="email" required aria-describedby="email-hint" />
 *   <Fieldset.Hint id="email-hint">로그인에 사용됩니다</Fieldset.Hint>
 * </Fieldset>
 * ```
 */
const Fieldset = forwardRef<HTMLFieldSetElement, FieldsetProps>(
  ({ legend, hint, bordered = false, description, columns, className, style, children, 'aria-describedby': describedBy, ...props }, ref) => {
    const descriptionId = useId();
    const grid = columns !== undefined && columns > 1;
    const describers = [description != null && descriptionId, describedBy].filter(Boolean).join(' ') || undefined;
    return (
      <fieldset
        ref={ref}
        className={cx('nw-fieldset', bordered && 'nw-fieldset--bordered', grid && 'nw-fieldset--columns', className)}
        style={grid ? ({ '--_cols': columns, ...style } as React.CSSProperties) : style}
        aria-describedby={describers}
        {...props}
      >
        {legend && <legend className="nw-fieldset__legend">{legend}</legend>}
        {description != null && (
          <p id={descriptionId} className="nw-fieldset__description">
            {description}
          </p>
        )}
        <div className="nw-fieldset__content">
          {children}
          {hint && <p className="nw-fieldset__hint">{hint}</p>}
        </div>
      </fieldset>
    );
  },
);

Fieldset.displayName = 'Fieldset';

/** 입력 아래 글자의 상태 색 — 오류·주의(Caps Lock 등)·확인·안내 */
export type FieldsetHintColor = 'info' | 'success' | 'warning' | 'error';

const HINT_COLOR: Record<FieldsetHintColor, string> = {
  info: 'nw-fieldset__hint--info',
  success: 'nw-fieldset__hint--success',
  warning: 'nw-fieldset__hint--warning',
  error: 'nw-fieldset__hint--error',
};

const HINT_ICON: Record<FieldsetHintColor, IconName> = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  error: 'circle-x',
};

export interface FieldsetHintProps extends React.HTMLAttributes<HTMLParagraphElement> {
  /**
   * 글자 색(역할색의 진한 글자, AA). 색이 있는 안내는 나타날 때 살짝 떠오른다 —
   * 글이 바뀔 때마다 다시 떠오르게 하려면 `key={message}`를 준다.
   */
  color?: FieldsetHintColor;

  /**
   * 앞에 붙일 아이콘. `true`면 색에 맞는 기본 아이콘(오류 circle-x, 주의 triangle-alert, 확인 circle-check, 안내 info)
   * @default false
   */
  icon?: boolean | React.ReactNode;
}

/**
 * Fieldset.Hint — 입력 아래 보조 설명. `color`로 오류·주의·확인 글자가 된다.
 *
 * 필드와는 `aria-describedby`로 잇는다(오류면 필드에 `aria-invalid`도). 바로 읽혀야 하면 `role="alert"`.
 *
 * @example
 * ```tsx
 * <Input id="email" aria-invalid aria-describedby="email-error" />
 * <FieldsetHint id="email-error" color="error" icon key={error}>{error}</FieldsetHint>
 * ```
 */
export const FieldsetHint = forwardRef<HTMLParagraphElement, FieldsetHintProps>(({ color, icon = false, className, children, ...props }, ref) => {
  const mark = icon === true ? color && <Icon name={HINT_ICON[color]} size="1.15em" /> : icon || null;
  return (
    <p ref={ref} className={cx('nw-fieldset__hint', color && HINT_COLOR[color], mark && 'nw-fieldset__hint--icon', className)} {...props}>
      {mark}
      {children}
    </p>
  );
});

FieldsetHint.displayName = 'FieldsetHint';

/**
 * NEOWAVE Label — `nw-label`
 *
 * 필수는 `required`(빨간 *), 선택 칸은 `optional`("(선택)"), 줄 끝 링크 · 값 풀이는 `extra`(라벨과 한 줄).
 *
 * @example
 * ```tsx
 * <Label htmlFor="email" required>이메일</Label>
 * <Label htmlFor="pw" extra={<Link href="/reset">비밀번호를 잊으셨나요?</Link>}>비밀번호</Label>
 * ```
 */
export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ required = false, optional = false, extra, size = 'md', className, children, ...props }, ref) => {
    const label = (
      <label ref={ref} className={cx('nw-label', LABEL_SIZE[size], className)} {...props}>
        {children}
        {required && (
          <span className="nw-label__required" aria-hidden="true">
            *
          </span>
        )}
        {optional !== false && optional != null && <span className="nw-label__optional">{optional === true ? '(선택)' : optional}</span>}
      </label>
    );
    if (extra == null) return label;
    return (
      <div className={cx('nw-label-row', size === 'sm' && 'nw-label-row--sm')}>
        {label}
        <span className="nw-label__extra">{extra}</span>
      </div>
    );
  },
);

Label.displayName = 'Label';

/**
 * NEOWAVE FloatingLabel — `nw-floating-label`
 *
 * 값이 입력되면 라벨이 입력칸 위로 떠오른다.
 * 안쪽 입력에는 `placeholder`가 있어야 동작한다.
 *
 * @example
 * ```tsx
 * <FloatingLabel label="이름">
 *   <Input placeholder="이름" />
 * </FloatingLabel>
 * ```
 */
export const FloatingLabel = forwardRef<HTMLLabelElement, FloatingLabelProps>(({ label, className, children, ...props }, ref) => (
  <label ref={ref} className={cx('nw-floating-label', className)} {...props}>
    <span className="nw-floating-label__text">{label}</span>
    {children}
  </label>
));

FloatingLabel.displayName = 'FloatingLabel';

export interface FieldsetComponent extends React.ForwardRefExoticComponent<FieldsetProps & React.RefAttributes<HTMLFieldSetElement>> {
  Hint: typeof FieldsetHint;
}

const FieldsetWithSubcomponents = Fieldset as FieldsetComponent;
FieldsetWithSubcomponents.Hint = FieldsetHint;

export { FieldsetWithSubcomponents as Fieldset };
export default FieldsetWithSubcomponents;
