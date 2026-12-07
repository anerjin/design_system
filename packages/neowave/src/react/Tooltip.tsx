import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';
export type TooltipAlign = 'center' | 'start' | 'end';

const PLACEMENT: Record<TooltipPlacement, string> = {
  top: 'nw-tooltip--top',
  bottom: 'nw-tooltip--bottom',
  left: 'nw-tooltip--left',
  right: 'nw-tooltip--right',
};

const ALIGN: Record<TooltipAlign, string | undefined> = {
  center: undefined,
  start: 'nw-tooltip--align-start',
  end: 'nw-tooltip--align-end',
};

const COLOR: Record<Color, string> = {
  neutral: 'nw-tooltip--neutral',
  primary: 'nw-tooltip--primary',
  secondary: 'nw-tooltip--secondary',
  accent: 'nw-tooltip--accent',
  info: 'nw-tooltip--info',
  success: 'nw-tooltip--success',
  warning: 'nw-tooltip--warning',
  error: 'nw-tooltip--error',
};

// `content`는 HTML의 메타데이터 속성과 이름이 겹치므로 걷어내고 새로 정의한다
export interface TooltipProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'content'> {
  /**
   * 툴팁 내용.
   * 문자열이면 `data-tip`으로, 그 외 노드면 `nw-tooltip__content` 영역으로 렌더된다.
   */
  content?: React.ReactNode;

  /**
   * 표시 방향
   * @default 'top'
   */
  placement?: TooltipPlacement;

  /**
   * 말풍선을 트리거의 어느 끝에 맞출지. 위·아래 툴팁은 왼쪽(start)·오른쪽(end),
   * 왼쪽·오른쪽 툴팁은 위(start)·아래(end) 끝에 맞춘다. 화살표는 그대로 트리거 가운데를 가리킨다.
   * 줄 끝의 좁은 칸처럼 말풍선이 바깥 쪽으로 나가지 않아야 할 때 쓴다.
   * @default 'center'
   */
  align?: TooltipAlign;

  /** 툴팁 색상 */
  color?: Color;

  /**
   * 항상 열어 둔다
   * @default false
   */
  open?: boolean;

  /**
   * hover · 포커스로 열지 않고 `open`일 때만 연다 — 커서 · 키보드를 따라가는 막대 · 차트 안내처럼 쓰는 쪽이 고를 때.
   * 닫힌 말풍선은 상자를 만들지 않아(display: none) 수십 개를 깔아도 넘침이 생기지 않는다
   * @default false
   */
  manual?: boolean;

  /**
   * 툴팁을 끈다. 자식은 상자를 만들지 않는 래퍼(`display: contents`) 안에 그대로 렌더된다.
   * `content`가 비어 있을 때(`undefined`·`null`·`false`·`''`)도 같다.
   * @default false
   */
  disabled?: boolean;

  children: React.ReactNode;
}

/**
 * NEOWAVE Tooltip — `nw-tooltip`
 *
 * 순수 CSS 툴팁이다. 위치를 재는 JS 없이 `:hover`·키보드 포커스(`:focus-visible`)·
 * `open`(`is-open`)으로 열린다.
 * CSS 앵커 위치를 지원하는 브라우저에서는 말풍선이 트리거에 붙은 채 화면 기준으로 떠서
 * `overflow`가 있는 패널에 잘리거나 가로 스크롤을 만들지 않고, 화면 가장자리에서는 안으로 밀린다.
 *
 * 그 대신 CSS로 표현할 수 없는 `delay` / `interactive` / `onShow` / `onHide`는 없어졌다.
 * 마우스를 올려 안쪽을 클릭해야 하는 UI라면 `Dropdown`을 쓴다.
 *
 * @example
 * ```tsx
 * <Tooltip content="저장합니다">
 *   <Button>저장</Button>
 * </Tooltip>
 * ```
 */
export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(({
  content,
  placement = 'top',
  align = 'center',
  color,
  open = false,
  manual = false,
  disabled = false,
  className,
  children,
  ...props
}, ref) => {
  const active = !disabled && content !== undefined && content !== null && content !== false && content !== '';
  const isPlainText = typeof content === 'string' || typeof content === 'number';

  // 꺼져 있어도 같은 <div>를 그리고 자식도 같은 자리에 둔다. 요소 종류나 자식 위치가 바뀌면
  // React가 자식을 다시 마운트해 포커스와 비제어 입력값이 사라진다(예: content={error}).
  // 꺼진 래퍼는 클래스·data-tip·전달 속성 없이 display: contents라 상자를 만들지 않는다.
  return active ? (
    <div
      ref={ref}
      className={cx(
        'nw-tooltip',
        PLACEMENT[placement],
        ALIGN[align],
        color && COLOR[color],
        manual && 'nw-tooltip--manual',
        open && 'is-open',
        className,
      )}
      data-tip={isPlainText ? String(content) : undefined}
      {...props}
    >
      {!isPlainText && <div className="nw-tooltip__content">{content}</div>}
      {children}
    </div>
  ) : (
    <div ref={ref} style={INACTIVE_STYLE}>
      {null}
      {children}
    </div>
  );
});

const INACTIVE_STYLE: React.CSSProperties = { display: 'contents' };

Tooltip.displayName = 'Tooltip';

export interface TooltipShortcutProps {
  /** 설명 문구 */
  label: string;

  /** 단축키 조합 */
  keys: string[];
}

/**
 * 툴팁 안에 단축키를 보여줄 때 쓰는 보조 컴포넌트
 *
 * @example
 * ```tsx
 * <Tooltip content={<TooltipShortcut label="저장" keys={['⌘', 'S']} />}>
 *   <Button>저장</Button>
 * </Tooltip>
 * ```
 */
export const TooltipShortcut: React.FC<TooltipShortcutProps> = ({ label, keys }) => (
  <span className="nw-tooltip__shortcut">
    {label}
    {keys.map((key, index) => <kbd key={index} className="nw-tooltip__key">{key}</kbd>)}
  </span>
);

TooltipShortcut.displayName = 'TooltipShortcut';

export default Tooltip;
