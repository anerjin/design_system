import React, { forwardRef, useId, useImperativeHandle, useRef, useState } from 'react';
import { Icon } from './Icon';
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

  /**
   * 값이 있을 때 오른쪽에 지우기(✕) 버튼을 둔다. 누르면 값을 비우고(`onChange`가 빈 값으로 불린다)
   * `onClear`를 부른 뒤 필드로 포커스를 돌린다. `type="search"`의 브라우저 ✕는 숨긴다.
   * @default false
   */
  clearable?: boolean;

  /** 지우기 버튼을 누른 뒤 */
  onClear?: () => void;

  /**
   * 지우기 버튼 이름
   * @default '검색어 지우기'
   */
  clearLabel?: string;

  /**
   * `type="password"`에 보기 토글 버튼(`aria-pressed`)을 둔다. 켜면 글자가 보인다. 브라우저의 보기 버튼은 숨긴다.
   * @default false
   */
  revealable?: boolean;

  /**
   * 보기 토글 이름 (켜고 꺼도 그대로, 상태는 `aria-pressed`)
   * @default '비밀번호 표시'
   */
  revealLabel?: string;
  /**
   * `maxLength`와 함께 쓰면 필드 안 오른쪽에 "n / 최대" 글자 수를 보이고 `aria-describedby`로 잇는다(제목 칸).
   * 남은 글자가 `countWarnAt` 이하면 경고 톤. 껍데기(`<label>`)가 생기므로 `className`은 껍데기에 붙는다.
   * @default false
   */
  showCount?: boolean;
  /**
   * 남은 글자가 이 수 이하면 글자 수가 경고 톤이 된다
   * @default maxLength의 10%
   */
  countWarnAt?: number;

  /**
   * 부모 너비를 꽉 채운다(기본은 20rem까지) — 모바일 화면 · 좁은 칸의 검색 · 입력 칸
   * @default false
   */
  block?: boolean;
}

/**
 * NEOWAVE Input — `nw-input`
 *
 * 아이콘을 주거나 `clearable`·`revealable`이면 `<label class="nw-input">`이 테두리를 가진 껍데기가 되고
 * 안쪽 `<input>`(`nw-input__control`)은 남은 폭을 채운다. 이때 `className`은 껍데기에,
 * 나머지 속성과 `ref`는 안쪽 `<input>`에 붙는다.
 *
 * 지우기·보기 버튼은 눌러도 포커스가 필드에 남는다. 지우기 버튼은 값이 생길 때 `--nw-spring-pop`으로 나타나고
 * 비면 바로 사라진다(reduced에서 페이드만).
 *
 * 라벨을 붙이려면 `Fieldset`과 함께 쓰고, 버튼을 붙이려면 `Join`으로 감싼다.
 *
 * @example
 * ```tsx
 * <Input placeholder="이름" />
 * <Input color="error" defaultValue="잘못된 값" />
 * <Input leftIcon={<Icon name="search" size="1em"  />} placeholder="검색" />
 * <Input type="search" leftIcon={<Icon name="search" size="1em" />} clearable value={q} onChange={(e) => setQ(e.target.value)} />
 * <Input type="password" revealable autoComplete="current-password" />
 * <Input aria-label="제목" maxLength={100} showCount value={title} onChange={(e) => setTitle(e.target.value)} />
 * ```
 */
/** 글자 수 "1,234" */
const formatCount = (n: number) => n.toLocaleString('ko-KR');

/** 지우기·보기 버튼을 눌러도 포커스는 필드에 남는다 */
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  color,
  size = 'md',
  leftIcon,
  rightIcon,
  clearable = false,
  onClear,
  clearLabel = '검색어 지우기',
  revealable = false,
  revealLabel = '비밀번호 표시',
  showCount = false,
  countWarnAt,
  block = false,
  className,
  type,
  onChange,
  'aria-describedby': describedBy,
  ...props
}, ref) => {
  const countId = useId();
  const field = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => field.current as HTMLInputElement);
  // 지우기 버튼은 값이 있을 때만 보인다 — 비제어면 입력을 따라 값을 기억한다
  const [typed, setTyped] = useState(() => String(props.defaultValue ?? ''));
  const text = props.value != null ? String(props.value) : typed;
  const [revealed, setRevealed] = useState(false);
  const canReveal = revealable && type === 'password';
  const showClear = clearable && text !== '' && !props.disabled && !props.readOnly;
  const max = props.maxLength;
  const counting = showCount && max !== undefined && max > 0;
  const warn = counting && max - text.length <= (countWarnAt ?? Math.ceil(max * 0.1));

  const classes = cx(
    'nw-input',
    color && INPUT_COLOR[color],
    INPUT_SIZE[size],
    clearable && 'nw-input--clearable',
    canReveal && 'nw-input--revealable',
    block && 'nw-input--block',
    className,
  );

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if ((clearable || counting) && props.value === undefined) setTyped(event.target.value);
    onChange?.(event);
  };

  const clear = () => {
    const node = field.current;
    if (!node) return;
    // 값 setter로 비우고 input 이벤트를 보내야 React onChange가 빈 값으로 불린다(제어·비제어 모두)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(node, '');
    node.dispatchEvent(new Event('input', { bubbles: true }));
    onClear?.();
    node.focus();
  };

  const control = (shell: boolean) => (
    <input
      ref={field}
      className={shell ? 'nw-input__control' : classes}
      type={canReveal && revealed ? 'text' : type}
      aria-describedby={counting ? cx(describedBy, countId) : describedBy}
      onChange={handleChange}
      {...props}
    />
  );

  if (!(leftIcon || rightIcon || clearable || canReveal || counting)) return control(false);

  return (
    <label className={classes}>
      {leftIcon && <span className="nw-input__addon">{leftIcon}</span>}
      {control(true)}
      {showClear && (
        <button
          type="button"
          className="nw-input__action nw-input__clear"
          aria-label={clearLabel}
          title={clearLabel}
          onMouseDown={keepFocus}
          onClick={clear}
        >
          <Icon name="x" size="1em" />
        </button>
      )}
      {canReveal && (
        <button
          type="button"
          className="nw-input__action"
          aria-label={revealLabel}
          aria-pressed={revealed}
          aria-controls={props.id}
          title={revealLabel}
          disabled={props.disabled}
          onMouseDown={keepFocus}
          onClick={() => setRevealed((on) => !on)}
        >
          <Icon name={revealed ? 'eye-off' : 'eye'} size="1em" />
        </button>
      )}
      {counting && (
        <span id={countId} className="nw-input__count" data-warn={warn || undefined}>
          {formatCount(text.length)} / {formatCount(max)}
        </span>
      )}
      {rightIcon && <span className="nw-input__addon">{rightIcon}</span>}
    </label>
  );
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

  /**
   * `maxLength`와 함께 쓰면 아래 오른쪽에 "n / 최대" 글자 수를 보이고 `aria-describedby`로 필드에 잇는다.
   * 남은 글자가 `countWarnAt` 이하면 경고 톤. 이때 `className`·`style`은 바깥 껍데기(`nw-textarea-field`)에,
   * 나머지 속성과 `ref`는 `<textarea>`에 붙는다.
   * @default false
   */
  showCount?: boolean;

  /**
   * 남은 글자가 이 수 이하면 글자 수가 경고 톤이 된다
   * @default maxLength의 10%
   */
  countWarnAt?: number;

  /**
   * 부모 너비를 꽉 채운다(기본은 20rem까지)
   * @default false
   */
  block?: boolean;
}

/**
 * NEOWAVE Textarea — `nw-textarea`
 *
 * Motion: 글자 수가 경고 톤으로 바뀔 때 색만 --nw-transition-fast로 넘어간다.
 *
 * @example
 * ```tsx
 * <Textarea placeholder="메시지" rows={4} />
 * <Textarea maxLength={500} showCount value={text} onChange={(e) => setText(e.target.value)} />
 * ```
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  color,
  size = 'md',
  showCount = false,
  countWarnAt,
  block = false,
  className,
  style,
  onChange,
  'aria-describedby': describedBy,
  ...props
}, ref) => {
  const countId = useId();
  const [typed, setTyped] = useState(() => String(props.defaultValue ?? ''));
  const max = props.maxLength;
  const counting = showCount && max !== undefined && max > 0;
  const length = (props.value != null ? String(props.value) : typed).length;
  const warn = counting && max - length <= (countWarnAt ?? Math.ceil(max * 0.1));
  const fieldClasses = cx('nw-textarea', color && TEXTAREA_COLOR[color], TEXTAREA_SIZE[size], block && 'nw-textarea--block');

  if (!counting) {
    return (
      <textarea
        ref={ref}
        className={cx(fieldClasses, className)}
        style={style}
        aria-describedby={describedBy}
        onChange={onChange}
        {...props}
      />
    );
  }

  return (
    <div className={cx('nw-textarea-field', block && 'nw-textarea-field--block', className)} style={style}>
      <textarea
        ref={ref}
        className={fieldClasses}
        aria-describedby={cx(describedBy, countId)}
        onChange={(event) => {
          if (props.value === undefined) setTyped(event.target.value);
          onChange?.(event);
        }}
        {...props}
      />
      <span id={countId} className="nw-textarea-field__count" data-warn={warn || undefined}>
        {formatCount(length)} / {formatCount(max)}
      </span>
    </div>
  );
});

Textarea.displayName = 'Textarea';

export default Input;
