import React, { forwardRef, useId, useState } from 'react';
import { Icon } from './Icon';
import { cx } from './utils';

export type NumberInputSize = 'sm' | 'md' | 'lg';

// 클래스는 리터럴 룩업 맵으로. `nw-number-input--${size}`처럼 조립하지 않는다.
const SIZE: Record<NumberInputSize, string> = {
  sm: 'nw-number-input--sm',
  md: 'nw-number-input--md',
  lg: 'nw-number-input--lg',
};

const ICON_SIZE: Record<NumberInputSize, number> = { sm: 14, md: 16, lg: 18 };

export type NumberInputControls = 'sides' | 'end' | 'none';

const CONTROLS: Record<NumberInputControls, string> = {
  sides: '',
  end: 'nw-number-input--controls-end',
  none: 'nw-number-input--controls-none',
};

export interface NumberInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size' | 'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'prefix'
> {
  /** 값 (제어). 없으면 defaultValue로 비제어 */
  value?: number;
  /**
   * 처음 값 (비제어)
   * @default min이 있으면 min, 없으면 0
   */
  defaultValue?: number;
  /** 값이 바뀔 때. 범위 안으로 맞춘 값이 온다 */
  onChange?: (value: number) => void;
  /**
   * 가장 작은 값
   * @default -Infinity
   */
  min?: number;
  /**
   * 가장 큰 값
   * @default Infinity
   */
  max?: number;
  /**
   * − / +·↑↓ 한 번에 바뀌는 양. PageUp·PageDown은 10배
   * @default 1
   */
  step?: number;
  /**
   * 크기
   * @default 'md'
   */
  size?: NumberInputSize;
  /** 루트(테두리 껍데기)에 붙는 클래스. `style`도 루트에, 나머지 속성(`id`·`name`·`aria-*`)과 ref는 안쪽 `<input>`에 붙는다 */
  className?: string;
  /** − 버튼 이름 @default '값 줄이기' */
  decrementLabel?: string;
  /** + 버튼 이름 @default '값 늘리기' */
  incrementLabel?: string;
  /**
   * 천 단위 쉼표(1,800,000) — 금액처럼 큰 수. 입력할 때 쉼표를 쳐도 되고 빼도 된다
   * @default false
   */
  grouping?: boolean;

  /**
   * 버튼 자리 — sides는 양옆 − / +(수량), end는 오른쪽 끝에 위 · 아래 화살표 두 칸(설정 · 폼),
   * none은 버튼 없이 숫자만(금액 — ↑↓ 키는 그대로). end · none은 숫자를 오른쪽에 붙인다
   * @default 'sides'
   */
  controls?: NumberInputControls;

  /** 숫자 앞 글자(₩, $) — 필드 안에 흐리게. 글자면 스크린리더 값에도 붙는다 */
  prefix?: React.ReactNode;

  /** 숫자 뒤 단위(원, %, kg, 명) — 필드 안에 흐리게. 글자면 스크린리더 값에도 붙는다 */
  suffix?: React.ReactNode;

  /**
   * 부모 폭을 다 채운다(폼 한 칸)
   * @default false
   */
  block?: boolean;
}

const decimals = (n: number) => (Number.isFinite(n) ? (String(n).split('.')[1] ?? '').length : 0);
const PARTIAL = /^-?\d*\.?\d*$/;

/**
 * NEOWAVE NumberInput — `nw-number-input`
 *
 * − / + 버튼이 붙은 숫자 필드(WAI-ARIA spinbutton). ↑↓는 step, PageUp·PageDown은 step×10,
 * Home·End는 min·max로 옮긴다. 범위 끝에서는 버튼이 비활성되고 키도 값을 넘기지 않는다.
 * 직접 입력한 값은 Enter나 포커스를 잃을 때 범위 안으로 맞춰 확정한다(숫자가 아니면 되돌린다).
 * 버튼은 Tab 순서에서 빠지고 눌러도 포커스를 필드에 남긴다(키보드는 필드의 화살표로 같은 일을 한다).
 * 버튼으로 바꾼 값은 숨은 live 영역이 읽어 준다.
 * 모션: 버튼 누름은 스프링 scale, 테두리·포커스·hover는 색 전환.
 * 버튼 자리는 `controls`(양옆 · 오른쪽 끝 · 없음), 단위는 `prefix` · `suffix`, 폭 채우기는 `block`.
 *
 * @example
 * ```tsx
 * <NumberInput aria-label="수량" min={1} max={9} defaultValue={1} />
 * <NumberInput aria-label="할인율" value={rate} onChange={setRate} min={0} max={1} step={0.05} />
 * <NumberInput aria-label="금액" grouping controls="none" suffix="원" block />
 * ```
 */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      min = -Infinity,
      max = Infinity,
      step = 1,
      size = 'md',
      disabled,
      readOnly,
      className,
      style,
      id,
      decrementLabel = '값 줄이기',
      incrementLabel = '값 늘리기',
      grouping = false,
      controls = 'sides',
      prefix,
      suffix,
      block = false,
      onKeyDown,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const precision = Math.max(decimals(step), decimals(min));
    const clamp = (n: number) => Math.min(max, Math.max(min, Number(n.toFixed(precision))));
    /** 보이는 글자 — grouping이면 쉼표를 넣는다 */
    const show = (n: number) => (grouping ? n.toLocaleString('en-US', { maximumFractionDigits: precision, useGrouping: true }) : String(n));
    const plain = (text: string) => (grouping ? text.replace(/,/g, '') : text);

    const [inner, setInner] = useState(() => clamp(defaultValue ?? (Number.isFinite(min) ? min : 0)));
    const current = value ?? inner; // 제어/비제어 둘 다
    const [draft, setDraft] = useState<string | null>(null); // 입력 중인 글자(확정 전)
    // 버튼으로 바꾼 값은 spinbutton이 스스로 읽히지 않는다 → 숨은 live 영역으로 알린다
    const [spoken, setSpoken] = useState('');
    const locked = Boolean(disabled || readOnly);

    const commit = (next: number) => {
      const clamped = clamp(next);
      setDraft(null);
      if (clamped === current) return clamped;
      if (value === undefined) setInner(clamped);
      onChange?.(clamped);
      return clamped;
    };

    /** 입력 중이면 그 글자를, 아니면 지금 값을 기준으로 */
    const base = () => {
      const typed = draft === null ? NaN : Number.parseFloat(plain(draft));
      return Number.isFinite(typed) ? clamp(typed) : current;
    };
    const nudge = (amount: number) => commit(base() + amount);
    /** 글자인 앞 · 뒤 글자만 읽을 값에 붙인다 */
    const affixed = (n: number) => `${typeof prefix === 'string' ? prefix : ''}${show(n)}${typeof suffix === 'string' ? suffix : ''}`;
    const press = (amount: number) => setSpoken(affixed(nudge(amount)));
    // 버튼을 눌러도 포커스는 필드에 남는다(↑↓가 이어지고, 끝에서 버튼이 꺼져도 포커스가 떨어지지 않는다)
    const keepFocus = (event: React.MouseEvent) => event.preventDefault();

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || locked) return;
      if (event.nativeEvent.isComposing || event.keyCode === 229) return; // 한글 조합 중
      if (event.key === 'Enter') {
        if (draft !== null) commit(base()); // 확정만 하고 Enter는 흘려보낸다(폼 제출)
        return;
      }
      const keys: Record<string, (() => void) | false> = {
        ArrowUp: () => nudge(step),
        ArrowDown: () => nudge(-step),
        PageUp: () => nudge(step * 10),
        PageDown: () => nudge(-step * 10),
        // 끝이 없으면 Home·End는 필드의 캐럿 이동으로 남긴다
        Home: Number.isFinite(min) && (() => commit(min)),
        End: Number.isFinite(max) && (() => commit(max)),
      };
      const run = keys[event.key];
      if (!run) return; // 처리하지 않은 키는 흘려보낸다
      event.preventDefault();
      run();
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
      onBlur?.(event);
      if (draft !== null) commit(base());
    };

    const valueText = affixed(current);
    const stepButton = (direction: 1 | -1, icon: 'minus' | 'plus' | 'chevron-up' | 'chevron-down') => (
      <button
        type="button"
        className="nw-number-input__step"
        tabIndex={-1}
        aria-label={direction > 0 ? incrementLabel : decrementLabel}
        aria-controls={inputId}
        disabled={locked || (direction > 0 ? current >= max : current <= min)}
        onMouseDown={keepFocus}
        onClick={() => press(direction * step)}
      >
        <Icon name={icon} size={controls === 'end' ? ICON_SIZE[size] - 2 : ICON_SIZE[size]} />
      </button>
    );

    return (
      <div className={cx('nw-number-input', SIZE[size], CONTROLS[controls], block && 'nw-number-input--block', className)} style={style}>
        {controls === 'sides' && stepButton(-1, 'minus')}
        {prefix != null && (
          <span className="nw-number-input__affix nw-number-input__affix--prefix" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          type="text"
          role="spinbutton"
          // iOS의 숫자 키패드에는 '-'가 없다 → 음수를 받으면 일반 키보드
          inputMode={min < 0 ? 'text' : precision > 0 ? 'decimal' : 'numeric'}
          autoComplete="off"
          className="nw-number-input__control"
          aria-valuenow={current}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          disabled={disabled}
          readOnly={readOnly}
          {...props}
          aria-valuetext={grouping || valueText !== String(current) ? valueText : undefined}
          value={draft ?? show(current)}
          onChange={(event) => {
            if (PARTIAL.test(plain(event.target.value))) setDraft(event.target.value);
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
        {suffix != null && (
          <span className="nw-number-input__affix nw-number-input__affix--suffix" aria-hidden="true">
            {suffix}
          </span>
        )}
        {controls === 'sides' && stepButton(1, 'plus')}
        {controls === 'end' && (
          <span className="nw-number-input__steps">
            {stepButton(1, 'chevron-up')}
            {stepButton(-1, 'chevron-down')}
          </span>
        )}
        <span className="nw-sr-only" aria-live="polite">
          {spoken}
        </span>
      </div>
    );
  },
);

NumberInput.displayName = 'NumberInput';

export default NumberInput;
