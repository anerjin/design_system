import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { cx, type Color } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-swipe__action--neutral',
  primary: 'nw-swipe__action--primary',
  secondary: 'nw-swipe__action--secondary',
  accent: 'nw-swipe__action--accent',
  info: 'nw-swipe__action--info',
  success: 'nw-swipe__action--success',
  warning: 'nw-swipe__action--warning',
  error: 'nw-swipe__action--error',
};

export interface SwipeAction {
  /** 고유 식별자 */
  id: string;

  /** 버튼 글자(아이콘만 보여도 이름으로 읽힌다) */
  label: string;

  /** 글자 위 아이콘 */
  icon?: React.ReactNode;

  /**
   * 바탕색
   * @default 'neutral'
   */
  color?: Color;

  /** 누르거나(끝까지 밀어) 실행할 때 */
  onAction: () => void;
}

type Side = 'start' | 'end';

export type SwipeActionsVariant = 'fill' | 'rounded';

const VARIANT: Record<SwipeActionsVariant, string> = {
  fill: 'nw-swipe--fill',
  rounded: 'nw-swipe--rounded',
};

export interface SwipeActionsProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 왼쪽으로 밀면 오른쪽에서 나오는 동작(보통 삭제). 첫 항목이 가장 바깥 */
  actions?: SwipeAction[];

  /** 오른쪽으로 밀면 왼쪽에서 나오는 동작(읽음 · 고정 등) */
  startActions?: SwipeAction[];

  /**
   * 끝까지(폭의 60% 넘게) 밀면 그쪽 첫 동작을 바로 실행한다
   * @default true
   */
  fullSwipe?: boolean;

  /** 밀기를 끈다(동작 버튼도 숨긴다) */
  disabled?: boolean;

  /** 내용 칸 클래스(바탕은 `--nw-swipe-bg`, 기본 card) */
  contentClassName?: string;

  /**
   * 동작 버튼 모양 — fill은 행 높이를 꽉 채운 색 칸(메일 · 목록 행), rounded는 둘레에 틈을 둔 둥근 버튼(카드 행 · 모바일 앱)
   * @default 'fill'
   */
  variant?: SwipeActionsVariant;

  /**
   * 버튼 글자를 보인다. false면 아이콘만 보이고 글자는 스크린 리더 이름으로만 남는다
   * @default true
   */
  showLabels?: boolean;

  children: React.ReactNode;
}

const LOCK = 8;
const FULL = 0.6;

/**
 * NEOWAVE SwipeActions — `nw-swipe`
 *
 * 목록 행을 옆으로 밀어 뒤에 숨은 동작 버튼(삭제 · 읽음 …)을 꺼낸다. 세로 스크롤은 그대로(`touch-action: pan-y`),
 * 가로로 8px 넘게 움직여야 밀기가 시작된다. 절반 넘게 밀면 열린 채 멈추고, 끝까지 밀면 첫 동작을 실행한다.
 * 버튼보다 더 밀면 버튼이 함께 늘어나고, 놓으면 실행되는 지점을 넘으면 첫 동작(가장 바깥)이 그쪽을 다 차지한다(`data-armed`).
 * 키보드 · 스크린 리더: 동작 버튼은 늘 DOM에 있고, Tab으로 닿으면 그쪽이 열린다. Escape · 바깥 누르기로 닫힌다.
 * 밀어서만 할 수 있는 일을 만들지 않는다 — 같은 동작을 행의 다른 곳(더보기 메뉴 등)에도 둔다.
 *
 * @example
 * ```tsx
 * <SwipeActions actions={[{ id: 'delete', label: '삭제', icon: <Icon name="trash-2" size={18} />, color: 'error', onAction: remove }]}>
 *   <div className="row">…</div>
 * </SwipeActions>
 * ```
 */
export const SwipeActions = forwardRef<HTMLDivElement, SwipeActionsProps>(
  (
    {
      actions = [],
      startActions = [],
      fullSwipe = true,
      disabled = false,
      contentClassName,
      variant = 'fill',
      showLabels = true,
      className,
      children,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const root = useRef<HTMLDivElement | null>(null);
    const startBox = useRef<HTMLDivElement>(null);
    const endBox = useRef<HTMLDivElement>(null);
    const [offset, setOffset] = useState(0);
    const [dragging, setDragging] = useState(false);
    /** 놓으면 첫 동작이 실행되는 쪽(끝까지 민 상태) */
    const [armed, setArmed] = useState<Side | null>(null);
    /** 밀기 시작할 때 잰 버튼 묶음의 제 폭 — 더 밀면 묶음이 늘어나므로 그 뒤로는 이 값을 쓴다 */
    const natural = useRef({ start: 0, end: 0 });
    const drag = useRef<{ id: number; x: number; y: number; from: number; locked: boolean; moved: boolean } | null>(null);
    const offsetRef = useRef(0);
    offsetRef.current = offset;
    /** 방금 민 손가락이 놓일 때 생기는 클릭을 한 번 막는다 */
    const swallowClick = useRef(false);

    const setRefs = useCallback(
      (node: HTMLDivElement | null) => {
        root.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const width = (side: Side) => (side === 'start' ? startBox.current?.offsetWidth : endBox.current?.offsetWidth) ?? 0;
    const open = (side: Side | null, size = side ? width(side) : 0) => setOffset(side === 'start' ? size : side === 'end' ? -size : 0);
    const run = (action: SwipeAction) => {
      setOffset(0);
      action.onAction();
    };

    // 열려 있으면 바깥을 누를 때 닫는다
    useEffect(() => {
      if (!offset || dragging) return;
      const close = (event: PointerEvent) => {
        if (!root.current?.contains(event.target as Node)) setOffset(0);
      };
      document.addEventListener('pointerdown', close);
      return () => document.removeEventListener('pointerdown', close);
    }, [offset, dragging]);

    const renderAction = (action: SwipeAction) => (
      <button key={action.id} type="button" className={cx('nw-swipe__action', COLOR[action.color ?? 'neutral'])} onClick={() => run(action)}>
        {action.icon}
        <span className={showLabels ? undefined : 'nw-sr-only'}>{action.label}</span>
      </button>
    );

    const canStart = !disabled && startActions.length > 0;
    const canEnd = !disabled && actions.length > 0;

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      props.onPointerDown?.(event);
      if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
      if ((event.target as HTMLElement).closest('.nw-swipe__action')) return;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: offsetRef.current, locked: false, moved: false };
    };
    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      props.onPointerMove?.(event);
      const state = drag.current;
      if (!state || state.id !== event.pointerId) return;
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;
      if (!state.locked) {
        if (Math.abs(dy) > LOCK && Math.abs(dy) > Math.abs(dx)) {
          drag.current = null; // 세로 스크롤 — 놓아준다
          return;
        }
        if (Math.abs(dx) < LOCK) return;
        state.locked = true;
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId);
        } catch {
          // 이미 끝난 포인터(취소 · 합성 이벤트) — 잡지 않고 계속 민다
        }
        // 지금은 묶음이 늘어나 있지 않다(닫혔거나 제 폭으로 열림) — 제 폭을 잰다
        natural.current = { start: width('start'), end: width('end') };
        setDragging(true);
      }
      state.moved = true;
      const full = event.currentTarget.offsetWidth;
      const next = state.from + dx;
      const max = canStart ? (fullSwipe ? full : natural.current.start * 1.25) : 0;
      const min = canEnd ? -(fullSwipe ? full : natural.current.end * 1.25) : 0;
      const clamped = Math.min(max, Math.max(min, next));
      setOffset(clamped);
      const side: Side = clamped > 0 ? 'start' : 'end';
      const first = (side === 'start' ? startActions : actions)[0];
      setArmed(fullSwipe && first && Math.abs(clamped) > full * FULL ? side : null);
    };
    const finish = (event: React.PointerEvent<HTMLDivElement>) => {
      const state = drag.current;
      drag.current = null;
      if (!state?.locked) return;
      setDragging(false);
      setArmed(null);
      swallowClick.current = true;
      window.setTimeout(() => {
        swallowClick.current = false;
      }, 0);
      const current = offsetRef.current;
      const full = event.currentTarget.offsetWidth;
      const side: Side | null = current > 0 ? 'start' : current < 0 ? 'end' : null;
      if (!side) return;
      const list = side === 'start' ? startActions : actions;
      if (fullSwipe && Math.abs(current) > full * FULL && list[0]) {
        run(list[0]);
        return;
      }
      const size = natural.current[side];
      open(Math.abs(current) > size / 2 ? side : null, size);
    };

    return (
      <div
        ref={setRefs}
        className={cx('nw-swipe', VARIANT[variant], className)}
        data-dragging={dragging || undefined}
        data-armed={armed ?? undefined}
        data-open={offset > 0 ? 'start' : offset < 0 ? 'end' : undefined}
        {...props}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => {
          props.onPointerUp?.(event);
          finish(event);
        }}
        onPointerCancel={(event) => {
          props.onPointerCancel?.(event);
          finish(event);
        }}
        // 민 다음의 클릭은 행을 열지 않는다
        onClickCapture={(event) => {
          props.onClickCapture?.(event);
          const onAction = !!(event.target as HTMLElement).closest('.nw-swipe__action');
          if (swallowClick.current || (offsetRef.current && !onAction)) {
            event.preventDefault();
            event.stopPropagation();
            if (!swallowClick.current) setOffset(0);
          }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key === 'Escape' && offsetRef.current) {
            event.stopPropagation();
            setOffset(0);
          }
        }}
        onFocus={(event) => {
          props.onFocus?.(event);
          const side = (event.target as HTMLElement).closest<HTMLElement>('[data-side]')?.dataset.side as Side | undefined;
          if (side) open(side);
        }}
        onBlur={(event) => {
          props.onBlur?.(event);
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOffset(0);
        }}
      >
        <div
          className={cx('nw-swipe__content', contentClassName)}
          style={{ '--_x': `${offset}px` } as React.CSSProperties}
        >
          {children}
        </div>
        {canStart && (
          <div
            ref={startBox}
            className="nw-swipe__actions nw-swipe__actions--start"
            data-side="start"
            style={{ '--_reveal': `${Math.max(0, offset)}px` } as React.CSSProperties}
          >
            {startActions.map(renderAction)}
          </div>
        )}
        {canEnd && (
          <div
            ref={endBox}
            className="nw-swipe__actions nw-swipe__actions--end"
            data-side="end"
            style={{ '--_reveal': `${Math.max(0, -offset)}px` } as React.CSSProperties}
          >
            {actions.map(renderAction)}
          </div>
        )}
      </div>
    );
  },
);

SwipeActions.displayName = 'SwipeActions';
