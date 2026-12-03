import { useEffect, type RefObject } from 'react';

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * 포인터 위치를 요소의 `--_px`, `--_py`(0~1, 왼쪽 위가 0)로 쓴다.
 *
 * - 주 포인터가 `(pointer: fine)`일 때만 동작한다(터치 이벤트는 무시).
 * - pointermove는 rAF로 묶어 프레임당 한 번만 쓴다.
 * - 들어오면 `data-pointer="in"`, 나가면 속성을 지우고 두 변수를 0.5(가운데)로 되돌린다.
 * - CSS는 `var(--_px, 0.5)`처럼 기본값을 둔다. 이동 거리는 `--nw-motion`을 곱해 reduced에서 0이 되게 한다.
 *
 * @param enabled false면 아무것도 하지 않는다(쓴 값도 지운다)
 */
export function usePointerVars(ref: RefObject<HTMLElement | null>, enabled = true): void {
  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      !enabled ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      !window.matchMedia('(pointer: fine)').matches
    ) {
      return;
    }

    let frame = 0;
    let clientX = 0;
    let clientY = 0;

    const write = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      element.style.setProperty('--_px', clamp01((clientX - rect.left) / rect.width).toFixed(4));
      element.style.setProperty('--_py', clamp01((clientY - rect.top) / rect.height).toFixed(4));
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      clientX = event.clientX;
      clientY = event.clientY;
      if (!frame) frame = requestAnimationFrame(write);
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      element.setAttribute('data-pointer', 'in');
      onMove(event);
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      element.removeAttribute('data-pointer');
      element.style.setProperty('--_px', '0.5');
      element.style.setProperty('--_py', '0.5');
    };

    element.addEventListener('pointerenter', onEnter);
    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('pointerenter', onEnter);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerleave', onLeave);
      element.removeAttribute('data-pointer');
      element.style.removeProperty('--_px');
      element.style.removeProperty('--_py');
    };
  }, [ref, enabled]);
}
