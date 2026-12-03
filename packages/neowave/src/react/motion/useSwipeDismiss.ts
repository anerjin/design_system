import { useEffect, useRef, type RefObject } from 'react';

/** 끌어서 닫는 방향 (화면 기준) */
export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

type Directions = SwipeDirection | SwipeDirection[];

export interface SwipeDismissOptions {
  /**
   * 닫히는 방향. 함수면 끌기를 시작할 때마다 다시 묻는다(RTL처럼 그때 정해지는 경우).
   * 한 축(left/right 또는 up/down)만 쓴다 — 다른 축으로 먼저 움직이면 끌기를 포기하고 스크롤에 맡긴다.
   */
  direction: Directions | ((element: HTMLElement) => Directions);
  /** 임계값을 넘겨 놓았을 때. 요소에는 `data-swipe-out="<방향>"`이 붙어 있다 */
  onDismiss: (direction: SwipeDirection) => void;
  /** 닫히는 거리 — 그 축 크기의 비율 @default 0.35 */
  threshold?: number;
  /** 끌기를 시작해도 되는지 (예: 열려 있을 때만) */
  canStart?: (event: PointerEvent) => boolean;
  /** @default true */
  enabled?: boolean;
}

/** 이 거리(px)를 넘기 전에는 클릭·스크롤로 본다 */
const SLOP = 6;
/** 빠른 플릭 — 마지막 100ms 평균 속도(px/ms)와 최소 거리 */
const FLICK_VELOCITY = 0.5;
const FLICK_MIN = 16;
/** 닫히지 않는 쪽으로 끌 때 따라오는 비율 */
const RESIST = 0.15;

const AXIS: Record<SwipeDirection, 'x' | 'y'> = { left: 'x', right: 'x', up: 'y', down: 'y' };
const SIGN: Record<SwipeDirection, 1 | -1> = { left: -1, right: 1, up: -1, down: 1 };

/** 글자를 고르거나 입력하는 곳에서는 끌기를 시작하지 않는다 */
const isTextTarget = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');

/** 끌기 흔적(변수·속성)을 지운다. 요소를 다시 쓸 때(Drawer를 다시 열 때 등) 부른다. */
export function resetSwipe(element: HTMLElement) {
  element.removeAttribute('data-swiping');
  element.removeAttribute('data-swipe-out');
  element.style.removeProperty('--_swipe-x');
  element.style.removeProperty('--_swipe-y');
}

/**
 * 포인터(마우스·터치·펜)로 끌어서 닫는다. 요소를 따라오게 하고, 놓았을 때 임계값을 넘었으면 닫는다.
 *
 * 요소에 쓰는 것 — CSS가 이것으로 그린다:
 * - `--_swipe-x`, `--_swipe-y`: 지금 끈 거리(px). 닫히지 않는 쪽은 `RESIST`만큼만 따라온다.
 * - `data-swiping`: 끄는 동안(transition을 끄고 손가락을 바로 따라오게).
 * - `data-swipe-out="<방향>"`: 닫힌다고 정해진 뒤(그 방향으로 날아가는 퇴장). 못 넘으면 변수가 0으로 돌아가므로
 *   CSS의 transition(spring-pop)으로 제자리로 돌아온다.
 *
 * 끈 뒤에는 그 자리의 click을 막아(링크·버튼이 눌리지 않게) 끌기와 누르기가 섞이지 않는다.
 * 축을 잠그므로 다른 축의 스크롤은 그대로 된다 — 요소에 `touch-action: pan-y`(가로로 끌 때)를 주어야 터치에서도 끌린다.
 * 키보드 대안(닫기 버튼 등)은 쓰는 쪽이 둔다.
 */
export function useSwipeDismiss(ref: RefObject<HTMLElement | null>, options: SwipeDismissOptions): void {
  const latest = useRef(options);
  latest.current = options;
  const enabled = options.enabled ?? true;

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;

    type Gesture = {
      id: number;
      x: number;
      y: number;
      directions: SwipeDirection[];
      axis: 'x' | 'y' | null;
      samples: { t: number; d: number }[];
    };
    let gesture: Gesture | null = null;
    let suppressClick = false;

    const offsetOf = (g: Gesture, event: PointerEvent) =>
      g.axis === 'y' ? event.clientY - g.y : event.clientX - g.x;

    /** 이 거리를 이 방향들로 볼 때 실제로 움직일 거리 */
    const follow = (g: Gesture, d: number) => {
      const allowed = g.directions.some((dir) => AXIS[dir] === g.axis && Math.sign(d) === SIGN[dir]);
      return allowed ? d : d * RESIST;
    };

    const write = (g: Gesture | null, offset: number) => {
      element.style.setProperty('--_swipe-x', `${g?.axis === 'x' ? offset : 0}px`);
      element.style.setProperty('--_swipe-y', `${g?.axis === 'y' ? offset : 0}px`);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (gesture || (event.pointerType === 'mouse' && event.button !== 0)) return;
      if (element.hasAttribute('data-swipe-out') || isTextTarget(event.target)) return;
      if (latest.current.canStart && !latest.current.canStart(event)) return;
      const option = latest.current.direction;
      const resolved = typeof option === 'function' ? option(element) : option;
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        directions: Array.isArray(resolved) ? resolved : [resolved],
        axis: null,
        samples: [],
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      const g = gesture;
      if (!g || event.pointerId !== g.id) return;
      const dx = event.clientX - g.x;
      const dy = event.clientY - g.y;
      if (!g.axis) {
        if (Math.hypot(dx, dy) < SLOP) return;
        const axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
        // 닫는 축이 아니면 스크롤 등 브라우저에 맡긴다
        if (!g.directions.some((dir) => AXIS[dir] === axis)) {
          gesture = null;
          return;
        }
        g.axis = axis;
        element.setAttribute('data-swiping', '');
        try {
          element.setPointerCapture(event.pointerId);
        } catch {
          /* 이미 놓친 포인터 */
        }
      }
      const d = offsetOf(g, event);
      const now = event.timeStamp || performance.now();
      g.samples.push({ t: now, d });
      while (g.samples.length > 2 && now - g.samples[0].t > 100) g.samples.shift();
      write(g, follow(g, d));
    };

    const finish = (event: PointerEvent, cancelled: boolean) => {
      const g = gesture;
      if (!g || event.pointerId !== g.id) return;
      gesture = null;
      if (!g.axis) return; // 끌지 않았다 — 보통의 클릭
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
      element.removeAttribute('data-swiping');

      const d = offsetOf(g, event);
      const first = g.samples[0];
      const last = g.samples[g.samples.length - 1];
      const velocity = first && last && last.t > first.t ? (last.d - first.d) / (last.t - first.t) : 0;
      const size = g.axis === 'x' ? element.offsetWidth : element.offsetHeight;
      const direction = g.directions.find((dir) => AXIS[dir] === g.axis && Math.sign(d) === SIGN[dir]);
      const far = Math.abs(d) >= (latest.current.threshold ?? 0.35) * size;
      const flick = Math.abs(velocity) >= FLICK_VELOCITY && Math.abs(d) >= FLICK_MIN && Math.sign(velocity) === Math.sign(d);

      if (!cancelled && direction && (far || flick)) {
        element.setAttribute('data-swipe-out', direction);
        latest.current.onDismiss(direction);
      } else {
        write(g, 0); // transition으로 제자리로
      }
    };

    const onPointerUp = (event: PointerEvent) => finish(event, false);
    const onPointerCancel = (event: PointerEvent) => finish(event, true);
    // 끌고 난 자리의 click(링크 이동·버튼)을 막는다
    const onClick = (event: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    // 링크·이미지의 기본 드래그가 포인터를 빼앗지 않게
    const onDragStart = (event: DragEvent) => {
      if (gesture) event.preventDefault();
    };

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', onPointerUp);
    element.addEventListener('pointercancel', onPointerCancel);
    element.addEventListener('click', onClick, true);
    element.addEventListener('dragstart', onDragStart);
    return () => {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', onPointerUp);
      element.removeEventListener('pointercancel', onPointerCancel);
      element.removeEventListener('click', onClick, true);
      element.removeEventListener('dragstart', onDragStart);
    };
  }, [ref, enabled]);
}
