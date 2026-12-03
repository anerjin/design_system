import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Icon, Menu, SlidingNumber, type IconName } from '@neowave/core';

/** Shared by NW-L-DASHBOARD-01 (DashboardType01) and NW-L-DASHBOARD-02 (DashboardType02). */

/** Entrance order for a card: `animation-delay: calc(var(--i) * var(--nw-stagger))` in the layout CSS. */
export const stagger = (index: number) => ({ '--i': index }) as CSSProperties;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * In-page section navigation for a page that scrolls with the document.
 * `keys` is a module-level constant in DOM order. `refs[key]` goes on each section; its
 * `[data-section-heading]` (tabIndex -1) receives focus on `go(key)`.
 * The active key follows scrolling: the section whose top most recently passed 35% of the viewport.
 * Sections side by side (same top) keep the current one; sections beside the first section's column
 * (a widget rail) are menu-only. While a `go()` scroll runs (until scrollend), scrolling is ignored.
 */
export function useSectionNav<K extends string>(keys: readonly K[]) {
  const [active, setActive] = useState<K>(keys[0]);
  const activeRef = useRef(active);
  activeRef.current = active;
  const nodes = useRef(new Map<K, HTMLElement>());
  const lockUntil = useRef(0);
  const refs = useMemo(
    () =>
      Object.fromEntries(
        keys.map((key) => [
          key,
          (node: HTMLElement | null) => {
            if (node) nodes.current.set(key, node);
            else nodes.current.delete(key);
          },
        ]),
      ) as Record<K, (node: HTMLElement | null) => void>,
    [keys],
  );

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (lockUntil.current > performance.now()) return;
      lockUntil.current = 0;
      const viewport = window.innerHeight;
      const line = viewport * 0.35;
      const rects = new Map<K, DOMRect>();
      for (const key of keys) {
        const node = nodes.current.get(key);
        if (node) rects.set(key, node.getBoundingClientRect());
      }
      // A section beside the first one's column (a widget rail) is reached from the menu only.
      const anchor = rects.get(keys[0]);
      const beside = (rect: DOMRect) =>
        !!anchor && (rect.left >= anchor.right - 1 || rect.right <= anchor.left + 1);
      const current = activeRef.current;
      let next = keys[0];
      let best = -Infinity;
      for (const [key, rect] of rects) {
        if (beside(rect)) continue;
        const top = Math.round(rect.top);
        if (top > line) continue;
        if (top > best || (top === best && key === current)) {
          best = top;
          next = key;
        }
      }
      // Keep the current section while it is on screen if it is beside the column, or at the end of the
      // page (a short last section can't reach the line).
      const root = document.scrollingElement ?? document.documentElement;
      const atEnd = root.scrollTop + viewport >= root.scrollHeight - 2;
      const own = rects.get(current);
      if (own && own.bottom > 0 && own.top < viewport && (atEnd || beside(own))) next = current;
      setActive(next);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const release = () => {
      lockUntil.current = 0;
      schedule();
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('scrollend', release);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('scrollend', release);
      window.removeEventListener('resize', schedule);
    };
  }, [keys]);

  const go = useCallback((key: K) => {
    const node = nodes.current.get(key);
    if (!node) return;
    setActive(key);
    lockUntil.current = performance.now() + 1200;
    node.querySelector<HTMLElement>('[data-section-heading]')?.focus({ preventScroll: true });
    node.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' });
  }, []);

  return { active, refs, go };
}

export interface SectionNavItem<K extends string> {
  key: K;
  label: string;
  icon: IconName;
  count?: number;
}

/**
 * Sidebar navigation on the core Menu: one highlight slides between the current and hovered item.
 * The sections live on this page, so the current item is `aria-current="true"` (not "page").
 */
export function SectionMenu<K extends string>({
  label,
  items,
  active,
  onSelect,
}: {
  label: string;
  items: readonly SectionNavItem<K>[];
  active: K;
  onSelect: (key: K) => void;
}) {
  return (
    <nav aria-label={label}>
      <Menu size="sm">
        {items.map((item) => {
          const current = item.key === active;
          return (
            <li key={item.key}>
              <button
                type="button"
                className={current ? 'nw-menu__item is-active' : 'nw-menu__item'}
                aria-current={current ? 'true' : undefined}
                onClick={() => onSelect(item.key)}
              >
                <span className="nw-menu__icon" aria-hidden="true">
                  <Icon name={item.icon} size={16} />
                </span>
                <span className="nw-menu__label">{item.label}</span>
                {item.count !== undefined && (
                  <span className="nw-menu__trailing">
                    <span className="nw-menu__count">
                      <SlidingNumber value={item.count} />
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </Menu>
    </nav>
  );
}

/**
 * Resolved `--nw-*` values for canvas charts (a canvas can't read `var()`).
 * Re-read when the theme changes on the element or an ancestor, like core Chart does.
 */
export function useTokenColors(ref: RefObject<HTMLElement | null>, names: readonly string[]) {
  const [colors, setColors] = useState<string[]>([]);
  useEffect(() => {
    const read = () => {
      const node = ref.current;
      if (!node) return;
      const style = getComputedStyle(node);
      const next = names.map((name) => style.getPropertyValue(name).trim());
      setColors((current) => (current.join('|') === next.join('|') ? current : next));
    };
    read();
    const observer = new MutationObserver(read);
    for (let node = ref.current; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    }
    const media = matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', read);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', read);
    };
  }, [ref, names]);
  return colors;
}

/** Ids for objects created in the demo (crypto.randomUUID needs a secure context). */
export function useLocalIds(prefix: string) {
  const next = useRef(0);
  return useCallback(() => `${prefix}-${Date.now().toString(36)}-${(next.current += 1)}`, [prefix]);
}
