import { useEffect, useState, type RefObject } from 'react';
import { observeTheme, resolveColors } from '@neowave/core';

/**
 * `--nw-*` colors resolved to `rgb()` for canvas charts (a canvas can't read `var()` or `light-dark()`).
 * Missing tokens come back as ''. Re-read when the theme changes on the element or an ancestor, like core Chart does.
 * `names` must be a stable array (a module-level constant).
 */
export function useTokenColors(ref: RefObject<HTMLElement | null>, names: readonly string[]) {
  const [colors, setColors] = useState<string[]>([]);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let key = '';
    const read = () => {
      // observeTheme also fires on unrelated style/class changes: resolve only when a token or the mode changed
      const style = getComputedStyle(node);
      const next = names.map((name) => style.getPropertyValue(name)).join('|') + style.colorScheme;
      if (next === key) return;
      key = next;
      const resolved = resolveColors(node, names).map((color) => color ?? '');
      setColors((current) => (current.join('|') === resolved.join('|') ? current : resolved));
    };
    read();
    return observeTheme(node, read);
  }, [ref, names]);
  return colors;
}
