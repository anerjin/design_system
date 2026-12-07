import React, { forwardRef } from 'react';
import { cx, type Size } from './utils';

const SIZE: Record<Size, string> = {
  xs: 'nw-kbd--xs',
  sm: 'nw-kbd--sm',
  md: 'nw-kbd--md',
  lg: 'nw-kbd--lg',
  xl: 'nw-kbd--xl',
};

export type KbdVariant = 'raised' | 'outline' | 'soft';

const VARIANT: Record<KbdVariant, string> = {
  raised: '',
  outline: 'nw-kbd--outline',
  soft: 'nw-kbd--soft',
};

export interface KbdProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 모양 — raised는 아래 테두리가 두꺼운 실제 키, outline은 얇은 선 · 흐린 글자(문장 · 도움말 줄 안),
   * soft는 테두리 없이 옅은 바탕(메뉴 · 명령 목록의 줄 끝)
   * @default 'raised'
   */
  variant?: KbdVariant;

  /** 지금 눌린 키 — 키가 내려앉고 선택색이 된다(단축키 연습 · 키 입력 보기) */
  pressed?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE Kbd — `nw-kbd`
 *
 * 키보드 키 하나를 표현한다. 조합은 `KbdGroup`을 쓴다.
 * 문장 · 도움말 줄 안에서는 `variant="outline"`, 메뉴 줄 끝에서는 `variant="soft"`.
 * `pressed`면 키가 내려앉는다(빠른 전환, reduced motion에서는 색만).
 *
 * @example
 * ```tsx
 * <Kbd>⌘</Kbd>
 * <Kbd size="xs" variant="outline">?</Kbd>
 * ```
 */
export const Kbd = forwardRef<HTMLElement, KbdProps>(({
  size = 'md',
  variant = 'raised',
  pressed = false,
  className,
  children,
  ...props
}, ref) => (
  <kbd ref={ref} className={cx('nw-kbd', SIZE[size], VARIANT[variant], pressed && 'nw-kbd--pressed', className)} {...props}>
    {children}
  </kbd>
));

Kbd.displayName = 'Kbd';

export interface KbdGroupProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** 키 목록 */
  keys: React.ReactNode[];

  /**
   * 키 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 키 사이에 넣을 구분자
   * @default '+'
   */
  separator?: React.ReactNode;

  /**
   * 키 모양(Kbd의 variant)
   * @default 'raised'
   */
  variant?: KbdVariant;
}

/**
 * NEOWAVE KbdGroup — 단축키 조합 (`nw-kbd-group`)
 *
 * @example
 * ```tsx
 * <KbdGroup keys={['⌘', 'K']} />
 * <KbdGroup keys={['Ctrl', 'Shift', 'P']} size="sm" />
 * ```
 */
export const KbdGroup = forwardRef<HTMLSpanElement, KbdGroupProps>(({
  keys,
  size = 'md',
  separator = '+',
  variant = 'raised',
  className,
  ...props
}, ref) => (
  <span ref={ref} className={cx('nw-kbd-group', className)} {...props}>
    {keys.map((key, index) => (
      <React.Fragment key={index}>
        {index > 0 && <span className="nw-kbd-group__separator">{separator}</span>}
        <Kbd size={size} variant={variant}>{key}</Kbd>
      </React.Fragment>
    ))}
  </span>
));

KbdGroup.displayName = 'KbdGroup';

export default Kbd;
