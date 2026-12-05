import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * 요소의 지금 폭(px)을 잰다(ResizeObserver). 미리보기·카드는 창보다 좁으므로 창 폭이 아니라 요소 폭이 기준이다.
 *
 * 좁을 때 **다른 것을 그려야** 할 때만 쓴다 — 옆 패널을 Drawer로 바꾸기, 표 대신 목록, 버튼 묶음을 메뉴로.
 * 배치·크기만 바뀌면 CSS `@container`가 먼저다(JS가 필요 없고 첫 페인트부터 맞다).
 *
 * @param initial 재기 전 값 — 서버·첫 렌더에서 넓은 배치를 그리게 크게 둔다
 */
export function useElementWidth(ref: RefObject<HTMLElement | null>, initial = 1200): number {
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}
