import React, { forwardRef, useRef, useState } from 'react';
import { cx } from './utils';

export type CodeInputSize = 'sm' | 'md' | 'lg';

const SIZE: Record<CodeInputSize, string> = {
  sm: 'nw-code-input--sm',
  md: 'nw-code-input--md',
  lg: 'nw-code-input--lg',
};

export type CodeInputVariant = 'boxes' | 'underline';

const VARIANT: Record<CodeInputVariant, string> = {
  boxes: '',
  underline: 'nw-code-input--underline',
};

export interface CodeInputProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'id'> {
  /**
   * 자리 수
   * @default 6
   */
  length?: number;
  /** 지금 값. 주면 제어 컴포넌트 */
  value?: string;
  /** 비제어 처음 값 */
  defaultValue?: string;
  /** 값이 바뀔 때(빈 자리는 빠진 문자열) */
  onChange?: (value: string) => void;
  /** 모든 자리가 찼을 때 — 바로 확인하는 화면에서 쓴다 */
  onComplete?: (value: string) => void;
  /**
   * 받는 글자. 'numeric'은 숫자 키패드를 띄운다
   * @default 'numeric'
   */
  type?: 'numeric' | 'alphanumeric';
  /** 틀린 코드 — 테두리가 빨개지고 줄이 한 번 흔들린다(다시 true가 되면 또 흔들린다) */
  invalid?: boolean;
  disabled?: boolean;
  /**
   * 칸 크기
   * @default 'md'
   */
  size?: CodeInputSize;
  /**
   * 칸마다의 이름
   * @default (index) => `${index + 1}번째 자리`
   */
  digitLabel?: (index: number) => string;
  /** 첫 칸의 id — `<Label htmlFor>`가 닿는다 */
  id?: string;
  /** 폼으로 보낼 때의 이름(숨은 input에 전체 값) */
  name?: string;
  /** 처음 그릴 때 첫 칸에 포커스 */
  autoFocus?: boolean;
  /** 친 글자를 ●로 가린다(송금 · 결제 비밀번호). 칸이 password 입력이 된다 */
  mask?: boolean;
  /** 몇 자리마다 끊어 보일지 — 3이면 123–456. 사이에 흐린 – 가 들어간다(읽지 않는다) */
  groupSize?: number;
  /**
   * 칸 모양 — boxes는 테두리 상자, underline은 밑줄만(넓은 화면 · 조용한 폼)
   * @default 'boxes'
   */
  variant?: CodeInputVariant;
}

const clean = (text: string, type: CodeInputProps['type']) =>
  type === 'alphanumeric' ? text.replace(/[^0-9a-z]/gi, '').toUpperCase() : text.replace(/\D/g, '');

/**
 * NEOWAVE CodeInput — `nw-code-input`
 *
 * 인증 코드(OTP) 입력. 한 칸에 한 글자, 입력하면 다음 칸으로, 붙여넣기·문자 자동 완성은 여러 칸을 한 번에 채운다.
 * Backspace는 빈 칸에서 앞 칸을 지우고, ←→·Home·End로 칸을 옮긴다. `ref`·`id`는 첫 칸에 간다.
 * 비밀번호는 `mask`, 123–456처럼 끊어 보이려면 `groupSize`, 밑줄 칸은 `variant="underline"`.
 *
 * @example
 * ```tsx
 * <Label htmlFor="otp">인증 코드</Label>
 * <CodeInput id="otp" value={code} onChange={setCode} onComplete={verify} invalid={!!error} aria-describedby="otp-error" />
 * ```
 */
export const CodeInput = forwardRef<HTMLInputElement, CodeInputProps>(
  (
    {
      length = 6,
      value: valueProp,
      defaultValue = '',
      onChange,
      onComplete,
      type = 'numeric',
      invalid = false,
      disabled = false,
      size = 'md',
      digitLabel = (index) => `${index + 1}번째 자리`,
      id,
      name,
      autoFocus,
      mask = false,
      groupSize,
      variant = 'boxes',
      className,
      style,
      ...props
    },
    ref,
  ) => {
    const [own, setOwn] = useState(() => clean(defaultValue, type).slice(0, length));
    const value = valueProp === undefined ? own : clean(valueProp, type).slice(0, length);
    const inputs = useRef<(HTMLInputElement | null)[]>([]);
    const chars = Array.from({ length }, (_, index) => value[index] ?? '');

    const focus = (index: number) => {
      const target = inputs.current[Math.max(0, Math.min(length - 1, index))];
      target?.focus();
      target?.select();
    };

    const commit = (next: string[]) => {
      // 빈 자리 뒤의 글자는 앞으로 당기지 않는다 — 자리는 자리대로 둔다
      const text = next.join('');
      if (valueProp === undefined) setOwn(text);
      onChange?.(text);
      if (next.every(Boolean)) onComplete?.(text);
    };

    /** index부터 글자들을 채우고, 다음 칸(다 차면 마지막 칸)으로 간다 */
    const fill = (index: number, text: string) => {
      const incoming = clean(text, type).split('');
      if (!incoming.length) return;
      const next = [...chars];
      incoming.slice(0, length - index).forEach((char, offset) => {
        next[index + offset] = char;
      });
      commit(next);
      focus(index + incoming.length);
    };

    const clear = (index: number) => commit(chars.map((char, i) => (i === index ? '' : char)));

    const onKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (event.key === 'Backspace' && !chars[index]) {
        event.preventDefault();
        if (index > 0) {
          clear(index - 1);
          focus(index - 1);
        }
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        focus(index - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        focus(index + 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        focus(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        focus(length - 1);
      }
    };

    return (
      <div
        role="group"
        className={cx('nw-code-input', SIZE[size], VARIANT[variant], groupSize && 'nw-code-input--grouped', invalid && 'nw-code-input--invalid', className)}
        style={{ '--_n': length, ...style } as React.CSSProperties}
        {...props}
      >
        {chars.map((char, index) => (
          <React.Fragment key={index}>
            {groupSize && index > 0 && index % groupSize === 0 && (
              <span className="nw-code-input__separator" aria-hidden="true">
                –
              </span>
            )}
            <input
              ref={(node) => {
                inputs.current[index] = node;
                if (index !== 0) return;
                if (typeof ref === 'function') ref(node);
                else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
              }}
              id={index === 0 ? id : undefined}
              className="nw-code-input__digit"
              data-filled={char ? '' : undefined}
              type={mask ? 'password' : 'text'}
              inputMode={type === 'numeric' ? 'numeric' : 'text'}
              autoComplete={mask ? 'off' : index === 0 ? 'one-time-code' : 'off'}
              autoCapitalize={type === 'alphanumeric' ? 'characters' : 'off'}
              autoCorrect="off"
              spellCheck={false}
              autoFocus={index === 0 ? autoFocus : undefined}
              pattern={type === 'numeric' ? '[0-9]*' : undefined}
              aria-label={digitLabel(index)}
              aria-invalid={invalid || undefined}
              disabled={disabled}
              value={char}
              onChange={(event) => {
                if ((event.nativeEvent as InputEvent).isComposing) return;
                const text = clean(event.target.value, type);
                if (!text) {
                  // 지웠으면 비우고, 받지 않는 글자(숫자 칸의 영문)면 그대로 둔다
                  if (char && !event.target.value) clear(index);
                  return;
                }
                // 한 글자를 바꿨으면 새 글자만, 붙여넣기·자동 완성처럼 여럿이면 이 칸부터 채운다
                const many = text.length > 2 || (text.length === 2 && !char);
                fill(index, many ? text : text.replace(char, '').slice(-1) || text.slice(-1));
              }}
              onKeyDown={(event) => onKeyDown(index, event)}
              onPaste={(event) => {
                event.preventDefault();
                fill(index, event.clipboardData.getData('text'));
              }}
              onFocus={(event) => event.target.select()}
            />
          </React.Fragment>
        ))}
        {name && <input type="hidden" name={name} value={value} />}
      </div>
    );
  },
);

CodeInput.displayName = 'CodeInput';

export default CodeInput;
