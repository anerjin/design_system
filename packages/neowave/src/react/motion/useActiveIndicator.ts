import { useRef, type DependencyList, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './shared';

/** 어느 축의 변수를 쓸지. `x`면 `--_ind-x/-w`만, `y`면 `--_ind-y/-h`만, 기본 `both`는 넷 다. */
export type IndicatorAxis = 'x' | 'y' | 'both';

/** 컨테이너의 `data-indicator` 값 */
export type IndicatorState = 'init' | 'ready' | 'hidden';

export interface ActiveIndicatorOptions {
  /** 활성 항목 선택자 (컨테이너 안에서 찾는다). 예: `'[aria-selected="true"]'` */
  active: string;
  /** 주면 hover 모드 — 포인터가 올라간(또는 포커스된) 항목을 따라가고, 컨테이너를 떠나면 활성 항목으로 돌아간다 */
  hover?: string;
  /** @default 'both' */
  axis?: IndicatorAxis;
  /** 바뀌면 다시 잰다 (예: `[activeKey]`). 길이는 렌더마다 같아야 한다 */
  deps?: DependencyList;
}

const px = (value: number) => `${Math.round(value * 100) / 100}px`;

/**
 * 활성(또는 hover) 항목의 위치·크기를 컨테이너에 CSS 변수로 쓴다.
 *
 * - `--_ind-x`, `--_ind-y`, `--_ind-w`, `--_ind-h` (px, 컨테이너 padding box 기준, 스크롤 포함 — 절대 배치한
 *   `::before`가 그대로 쓰면 된다)
 * - `data-indicator`: 첫 측정은 `init`(transition 없이 제자리) → 다음 프레임 `ready`. 대상이 없거나 상자가 없으면
 *   (`display:none` 조상, 0×0, 분리됨) `hidden` (변수는 마지막 값을 유지해 그 자리에서 사라진다).
 *   `hidden`에서 다시 나타날 때도 `init`을 거친다.
 * - 다시 재는 때: `deps` 변경, 컨테이너·항목 ResizeObserver, 웹폰트 로드(`document.fonts.ready`), hover 이동.
 * - 컨테이너나 조상에 scale이 걸려 있어도(팝오버 진입 등) 레이아웃 크기로 되돌려 잰다.
 */
export function useActiveIndicator(
  containerRef: RefObject<HTMLElement | null>,
  { active, hover, axis = 'both', deps = [] }: ActiveIndicatorOptions,
): void {
  // 효과가 다시 걸려도(deps 변경) 상태를 이어 가야 init을 다시 거치지 않고 미끄러진다
  const stateRef = useRef<IndicatorState | null>(null);
  const hoveredRef = useRef<Element | null>(null);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let frame = 0;
    let disposed = false;

    const setState = (state: IndicatorState) => {
      stateRef.current = state;
      container.setAttribute('data-indicator', state);
    };

    const findTarget = (): HTMLElement | null => {
      const hovered = hoveredRef.current;
      if (hover && hovered instanceof HTMLElement && hovered.isConnected && container.contains(hovered)) {
        return hovered;
      }
      return container.querySelector<HTMLElement>(active);
    };

    const measure = () => {
      if (disposed) return;
      const item = findTarget();
      // 상자가 없는 대상(display:none 조상, 0×0)은 "대상 없음" — 0에서 자라나지 않게 숨기고,
      // 크기가 생기면 ResizeObserver가 다시 재서 init부터 시작한다
      const rect = item?.isConnected ? item.getBoundingClientRect() : null;
      if (!item || !rect || (rect.width === 0 && rect.height === 0)) {
        if (stateRef.current !== 'hidden') setState('hidden');
        return;
      }

      const box = container.getBoundingClientRect();
      // 조상의 scale(팝오버 진입 등)을 되돌린다. 레이아웃 크기가 0이면(jsdom 등) 1로 본다.
      const scaleX = box.width && container.offsetWidth ? box.width / container.offsetWidth : 1;
      const scaleY = box.height && container.offsetHeight ? box.height / container.offsetHeight : 1;
      // 항목 자신의 scale(누름 0.97 등)은 레이아웃 크기로 되돌린다. 중심은 scale에도 그대로다.
      const rawW = rect.width / scaleX;
      const rawH = rect.height / scaleY;
      const w = item.offsetWidth && Math.abs(rawW - item.offsetWidth) >= 1 ? item.offsetWidth : rawW;
      const h = item.offsetHeight && Math.abs(rawH - item.offsetHeight) >= 1 ? item.offsetHeight : rawH;
      const centerX = (rect.left + rect.width / 2 - box.left) / scaleX;
      const centerY = (rect.top + rect.height / 2 - box.top) / scaleY;

      if (axis !== 'y') {
        container.style.setProperty('--_ind-x', px(centerX - w / 2 - container.clientLeft + container.scrollLeft));
        container.style.setProperty('--_ind-w', px(w));
      }
      if (axis !== 'x') {
        container.style.setProperty('--_ind-y', px(centerY - h / 2 - container.clientTop + container.scrollTop));
        container.style.setProperty('--_ind-h', px(h));
      }

      if (stateRef.current === null || stateRef.current === 'hidden') {
        setState('init');
        // init(transition 없음) 상태로 새 위치를 확정시킨다 — 다음 프레임의 ready에서 미끄러지지 않게
        void container.offsetWidth;
      }
      if (stateRef.current === 'init' && !frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (!disposed && stateRef.current === 'init') setState('ready');
        });
      }
    };

    // ---- hover 모드 ----
    const itemFrom = (target: EventTarget | null): Element | null => {
      if (!hover || !(target instanceof Element)) return null;
      const item = target.closest(hover);
      return item && item !== container && container.contains(item) ? item : null;
    };
    const onEnter = (event: Event) => {
      const item = itemFrom(event.target);
      if (!item || item === hoveredRef.current) return;
      hoveredRef.current = item;
      measure();
    };
    const onLeave = (event: Event) => {
      if (event.target !== container) return;
      hoveredRef.current = null;
      measure();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && container.contains(event.relatedTarget)) return;
      hoveredRef.current = null;
      measure();
    };
    if (hover) {
      // pointerenter는 버블링하지 않지만 캡처 단계는 조상을 지난다
      container.addEventListener('pointerenter', onEnter, true);
      container.addEventListener('pointerleave', onLeave);
      container.addEventListener('focusin', onEnter);
      container.addEventListener('focusout', onFocusOut);
    }

    // ---- 다시 재기 ----
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    if (resize) {
      resize.observe(container);
      container.querySelectorAll(hover ? `${hover}, ${active}` : active).forEach((item) => resize.observe(item));
    }
    const fonts = typeof document !== 'undefined' && 'fonts' in document ? document.fonts : undefined;
    fonts?.ready.then(measure, () => {});

    measure();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize?.disconnect();
      if (hover) {
        container.removeEventListener('pointerenter', onEnter, true);
        container.removeEventListener('pointerleave', onLeave);
        container.removeEventListener('focusin', onEnter);
        container.removeEventListener('focusout', onFocusOut);
      }
    };
    // deps는 호출자가 넘긴 목록을 그대로 펼친다
  }, [containerRef, active, hover, axis, ...deps]);
}
