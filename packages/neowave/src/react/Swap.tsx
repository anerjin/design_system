import React, { forwardRef } from 'react';
import { cx } from './utils';

export type SwapEffect = 'none' | 'rotate' | 'flip' | 'slide';

const EFFECT: Record<SwapEffect, string> = {
  none: '',
  rotate: 'nw-swap--rotate',
  flip: 'nw-swap--flip',
  slide: 'nw-swap--slide',
};

export interface SwapProps extends Omit<React.LabelHTMLAttributes<HTMLLabelElement>, 'onChange'> {
  /** 켜짐 상태에 보여줄 내용 */
  on: React.ReactNode;

  /** 꺼짐 상태에 보여줄 내용 */
  off: React.ReactNode;

  /**
   * 전환 효과. slide는 꺼짐이 위로 빠지고 켜짐이 아래에서 올라온다(글자 바꾸기 — '복사' → '복사됨')
   * @default 'none'
   */
  effect?: SwapEffect;
  /**
   * false면 누를 수 없는 그림만 — 체크박스 없이 `checked`가 어느 쪽을 보일지 정한다.
   * 이미 있는 버튼 안의 아이콘(메뉴 ↔ 닫기, 마이크 켬 ↔ 끔)에 쓴다. 이름 · 눌림 상태는 바깥 버튼 몫이고,
   * 숨은 쪽은 읽히지 않는다. 이때 ref는 비어 있다
   * @default true
   */
  interactive?: boolean;

  /** 켜짐 여부 (제어) */
  checked?: boolean;

  /** 처음 상태 (비제어) */
  defaultChecked?: boolean;

  /** 상태가 바뀔 때 호출된다 */
  onChange?: (checked: boolean) => void;

  /** 스크린리더용 설명 */
  label?: string;
}

/**
 * NEOWAVE Swap — `nw-swap`
 *
 * 두 내용을 자리 바꿔 보여준다. 숨은 체크박스로 동작한다.
 * 이미 있는 버튼 안에서 아이콘만 바꿀 때는 `interactive={false}` — 상태는 `checked`로 받는다.
 *
 * @example
 * ```tsx
 * <Swap
 *   effect="rotate"
 *   label="테마 전환"
 *   on={<Icon name="sun" size={24} />}
 *   off={<Icon name="moon" size={24} />}
 * />
 *
 * <Button aria-label="메뉴" aria-expanded={open} onClick={toggle}>
 *   <Swap interactive={false} effect="rotate" checked={open} on={<Icon name="x" />} off={<Icon name="menu" />} />
 * </Button>
 * ```
 */
export const Swap = forwardRef<HTMLInputElement, SwapProps>(({
  on,
  off,
  effect = 'none',
  checked,
  defaultChecked,
  onChange,
  label,
  interactive = true,
  className,
  ...props
}, ref) => {
  if (!interactive) {
    const shown = !!checked;
    return (
      <span
        className={cx('nw-swap', 'nw-swap--static', EFFECT[effect], className)}
        data-checked={shown || undefined}
        {...(props as React.HTMLAttributes<HTMLSpanElement>)}
      >
        <span className="nw-swap__on" aria-hidden={!shown || undefined}>
          {on}
        </span>
        <span className="nw-swap__off" aria-hidden={shown || undefined}>
          {off}
        </span>
      </span>
    );
  }
  return (
  <label className={cx('nw-swap', EFFECT[effect], className)} {...props}>
    <input
      ref={ref}
      type="checkbox"
      className="nw-swap__input"
      aria-label={label}
      checked={checked}
      defaultChecked={defaultChecked}
      onChange={(event) => onChange?.(event.target.checked)}
    />
    <div className="nw-swap__on">{on}</div>
    <div className="nw-swap__off">{off}</div>
  </label>
  );
});

Swap.displayName = 'Swap';

export default Swap;
