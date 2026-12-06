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

  children: React.ReactNode;
}

const LOCK = 8;
const FULL = 0.6;

/**
 * NEOWAVE SwipeActions — `nw-swipe`
 *
 * 목록 행을 옆으로 밀어 뒤에 숨은 동작 버튼(삭제 · 읽음 …)을 꺼낸다. 세로 스크롤은 그대로(`touch-action: pan-y`),
 * 가로로 8px 넘게 움직여야 밀기가 시작된다. 절반 넘게 밀면 열린 채 멈추고, 끝까지 밀면 첫 동작을 실행한다.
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
    { actions = [], startActions = [], fullSwipe = true, disabled = false, contentClassName, className, children, onKeyDown, ...props },
    ref,
  ) => {
    const root = useRef<HTMLDivElement | null>(null);
    const startBox = useRef<HTMLDivElement>(null);
    const endBox = useRef<HTMLDivElement>(null);
    const [offset, setOffset] = useState(0);
    const [dragging, setDragging] = useState(false);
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
    const open = (side: Side | null) => setOffset(side === 'start' ? width('start') : side === 'end' ? -width('end') : 0);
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
        setDragging(true);
      }
      state.moved = true;
      const full = event.currentTarget.offsetWidth;
      const next = state.from + dx;
      const max = canStart ? (fullSwipe ? full : width('start') * 1.25) : 0;
      const min = canEnd ? -(fullSwipe ? full : width('end') * 1.25) : 0;
      setOffset(Math.min(max, Math.max(min, next)));
    };
    const finish = (event: React.PointerEvent<HTMLDivElement>) => {
      const state = drag.current;
      drag.current = null;
      if (!state?.locked) return;
      setDragging(false);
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
      open(Math.abs(current) > width(side) / 2 ? side : null);
    };

    return (
      <div
        ref={setRefs}
        className={cx('nw-swipe', className)}
        data-dragging={dragging || undefined}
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
          <div ref={startBox} className="nw-swipe__actions nw-swipe__actions--start" data-side="start">
            {startActions.map((action) => (
              <button
                key={action.id}
                type="button"
                className={cx('nw-swipe__action', COLOR[action.color ?? 'neutral'])}
                onClick={() => run(action)}
              >
                {action.icon}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        )}
        {canEnd && (
          <div ref={endBox} className="nw-swipe__actions nw-swipe__actions--end" data-side="end">
            {actions.map((action) => (
              <button
                key={action.id}
                type="button"
                className={cx('nw-swipe__action', COLOR[action.color ?? 'neutral'])}
                onClick={() => run(action)}
              >
                {action.icon}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  },
);

SwipeActions.displayName = 'SwipeActions';
