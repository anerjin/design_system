import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

/** --nw-motion이 0이면(운영체제 reduced motion) 이동 애니메이션을 하지 않는다 */
export function motionReduced(element?: Element | null) {
  const source = element ?? document.documentElement;
  return getComputedStyle(source).getPropertyValue('--nw-motion').trim() === '0';
}

/**
 * FLIP — 상태를 바꾸기 전에 `capture()`로 `[data-flip-id]` 요소의 위치를 재 두면, 다음 커밋 직후
 * 새 자리에서 옛 자리만큼 되돌린 translate로 시작해 CSS의 `transition: translate var(--nw-spring-pop)`로
 * 제자리에 미끄러져 들어온다. 움직이던 중에 다시 옮겨도 지금 보이는 위치에서 이어 간다.
 * reduced motion이면 아무것도 하지 않는다(카드는 바로 새 자리에 놓인다).
 */
export function useFlip(rootRef: RefObject<HTMLElement>) {
  const pending = useRef<Map<string, DOMRect> | null>(null);

  const capture = useCallback(
    (options?: { skip?: string; from?: [string, DOMRect] }) => {
      const root = rootRef.current;
      if (!root || motionReduced(root)) return;
      const rects = new Map<string, DOMRect>();
      root.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((element) => {
        const rect = element.getBoundingClientRect();
        // 숨은 열(display:none)의 카드는 0×0 상자다 — 기록하면 열이 보일 때 화면 왼쪽 위에서 날아온다
        if (rect.width === 0 && rect.height === 0) return;
        rects.set(element.dataset.flipId!, rect);
      });
      if (options?.skip) rects.delete(options.skip);
      if (options?.from) rects.set(options.from[0], options.from[1]);
      pending.current = rects;
      // 상태가 그대로라 커밋이 없었다면 다음 프레임에 버린다(나중의 엉뚱한 렌더에서 재생되지 않게)
      requestAnimationFrame(() => {
        if (pending.current === rects) pending.current = null;
      });
    },
    [rootRef],
  );

  useLayoutEffect(() => {
    const before = pending.current;
    const root = rootRef.current;
    if (!before || !root) return;
    pending.current = null;
    const elements = Array.from(root.querySelectorAll<HTMLElement>('[data-flip-id]')).filter((element) =>
      before.has(element.dataset.flipId!),
    );
    // 1) 진행 중인 되돌림을 지우고 실제 자리를 잰다
    for (const element of elements) {
      element.style.transition = 'none';
      element.style.translate = 'none';
    }
    const moves = elements.map((element) => {
      const from = before.get(element.dataset.flipId!)!;
      const to = element.getBoundingClientRect();
      return { element, dx: from.left - to.left, dy: from.top - to.top };
    });
    // 2) 옛 자리로 되돌린 상태를 그린다
    for (const { element, dx, dy } of moves) {
      if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) element.style.translate = `${dx}px ${dy}px`;
    }
    void root.offsetWidth;
    // 3) CSS transition(스프링)으로 제자리에 돌아온다
    for (const { element } of moves) {
      element.style.transition = '';
      element.style.translate = '';
    }
  });

  return capture;
}
