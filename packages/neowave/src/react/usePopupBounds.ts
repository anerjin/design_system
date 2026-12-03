import { useLayoutEffect, type RefObject } from 'react';

type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>;

/**
 * The popup's viewport box without its own `scale`. Popups open by growing from
 * --nw-scale-menu, so a measurement taken mid-animation would be too small and the
 * edge correction would fall short. The `scale` property scales around
 * transform-origin, so the unscaled left edge is `left - originX * (1 - scaleX)`.
 * `translate` (used for centering) is kept: it is part of where the popup sits.
 */
export function measureUnscaled(popup: HTMLElement): Box {
  const rect = popup.getBoundingClientRect();
  const width = popup.offsetWidth;
  const height = popup.offsetHeight;
  if (!width || !height || !rect.width || !rect.height) return rect;
  const scaleX = rect.width / width;
  const scaleY = rect.height / height;
  // offsetWidth is rounded to whole pixels — ignore that noise
  if (Math.abs(scaleX - 1) < 0.005 && Math.abs(scaleY - 1) < 0.005) return rect;

  // Computed transform-origin is "<x>px <y>px [<z>px]"; fall back to the default center
  const [originX, originY] = getComputedStyle(popup).transformOrigin.split(' ').map(parseFloat);
  const ox = Number.isFinite(originX) ? originX : width / 2;
  const oy = Number.isFinite(originY) ? originY : height / 2;
  const left = rect.left - ox * (1 - scaleX);
  const top = rect.top - oy * (1 - scaleY);
  return { left, top, right: left + width, bottom: top + height, width, height };
}

/** Keep an inline popup inside the viewport without moving its trigger. */
export function usePopupBounds(ref: RefObject<HTMLElement | null>, enabled = true, placement?: string) {
  useLayoutEffect(() => {
    const popup = ref.current;
    const root = popup?.parentElement;
    if (!popup || !root || !enabled) return;
    let frame = 0;
    const update = () => {
      popup.style.transform = '';
      popup.style.translate = '';
      popup.style.insetInlineStart = '';
      popup.style.insetInlineEnd = '';
      popup.style.top = '';
      popup.style.bottom = '';
      if (getComputedStyle(popup).visibility === 'hidden') return;
      let rect = measureUnscaled(popup);
      const edge = 12;
      const width = document.documentElement.clientWidth;
      if (!rect.width) return;
      if (
        (placement === 'left' || placement === 'right') &&
        (rect.left < edge || rect.right > width - edge)
      ) {
        popup.style.insetInlineStart = '0';
        popup.style.insetInlineEnd = 'auto';
        popup.style.top = '100%';
        popup.style.bottom = 'auto';
        popup.style.translate = '0';
        rect = measureUnscaled(popup);
      }
      const shift = Math.min(Math.max(0, edge - rect.left), width - edge - rect.right);
      popup.style.transform = `translate(${shift}px, ${Math.max(0, edge - rect.top)}px)`;
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(popup);
    const mutation = new MutationObserver(schedule);
    mutation.observe(root, { attributes: true, attributeFilter: ['class'] });
    const events = ['focusin', 'focusout', 'pointerenter', 'pointerleave'];
    events.forEach((event) => root.addEventListener(event, schedule));
    window.addEventListener('resize', schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
      events.forEach((event) => root.removeEventListener(event, schedule));
      window.removeEventListener('resize', schedule);
    };
  }, [ref, enabled, placement]);
}
