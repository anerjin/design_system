import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { useActiveIndicator } from './motion';
import { useComposedRef } from './motion/shared';
import { cx } from './utils';

export type HighlightMode = 'hover' | 'active';
/** 미끄러지는 표시의 모양 */
export type HighlightVariant = 'fill' | 'raised' | 'outline' | 'underline' | 'rail';

export interface HighlightProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * `hover`: 포인터가 올라간(또는 포커스된) 항목을 따라가고, 떠나면 활성 항목으로 돌아간다(없으면 사라진다).
   * `active`: 활성 항목만 따라간다.
   * @default 'hover'
   */
  mode?: HighlightMode;
  /**
   * 항목 선택자 (hover 모드에서 따라갈 대상)
   * @default '[data-highlight-item]'
   */
  itemSelector?: string;
  /**
   * 활성 항목 선택자
   * @default '[aria-selected="true"], [aria-current]:not([aria-current="false"]), [data-active]'
   */
  activeSelector?: string;
  /**
   * 모양 — fill: 옅은 선택 바탕 · raised: 카드 바탕 + 그림자(세그먼트) · outline: 테두리만 · underline: 항목 아래 막대(탭) ·
   * rail: 세로 목차 — 왼쪽 2px 줄 위를 2px 표시가 미끄러진다
   * @default 'fill'
   */
  variant?: HighlightVariant;
  /**
   * 알약 모양 모서리(underline에는 쓰지 않는다)
   * @default false
   */
  pill?: boolean;
}

const DEFAULT_ITEM = '[data-highlight-item]';
const DEFAULT_ACTIVE = '[aria-selected="true"], [aria-current]:not([aria-current="false"]), [data-active]';

const MODE: Record<HighlightMode, string> = {
  hover: 'nw-highlight--hover',
  active: 'nw-highlight--active',
};
const VARIANT: Record<HighlightVariant, string | undefined> = {
  fill: undefined,
  raised: 'nw-highlight--raised',
  outline: 'nw-highlight--outline',
  underline: 'nw-highlight--underline',
  rail: 'nw-highlight--rail',
};

/** 활성 상태를 바꿀 때 흔히 건드리는 속성 — 바뀌면 다시 잰다 */
const WATCHED = ['class', 'aria-selected', 'aria-current', 'aria-checked', 'aria-pressed', 'data-active', 'data-state'];

/**
 * NEOWAVE Highlight — `nw-highlight`
 *
 * 직접 만든 목록·메뉴·세그먼트에 "하나의 배경이 항목 사이를 미끄러지는" 하이라이트를 붙인다.
 * 감싼 요소 안에서 `itemSelector`/`activeSelector`로 항목을 찾고, 그 뒤에 배경을 그린다(`.3s ease-out`).
 * 활성 표시가 속성(`aria-selected`, `aria-current`, `class` …)으로 바뀌거나 라디오가 체크되면 알아서 다시 잰다.
 * 배경은 장식이라 접근성 트리에 나타나지 않는다. reduced motion이면 미끄러지지 않고 제자리에 나타난다.
 *
 * @example
 * ```tsx
 * <Highlight>
 *   <a data-highlight-item href="#">개요</a>
 *   <a data-highlight-item href="#" aria-current="page">문서</a>
 * </Highlight>
 * ```
 */
export const Highlight = forwardRef<HTMLDivElement, HighlightProps>(({
  mode = 'hover',
  itemSelector = DEFAULT_ITEM,
  activeSelector = DEFAULT_ACTIVE,
  variant = 'fill',
  pill = false,
  className,
  children,
  ...props
}, ref) => {
  const inner = useRef<HTMLDivElement | null>(null);
  const setRef = useComposedRef(inner, ref);

  // 활성 항목은 소비자가 DOM 속성으로 바꾸므로, 바뀐 것을 보고 다시 잰다
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const container = inner.current;
    if (!container) return;
    const bump = () => setRevision((value) => value + 1);
    const observer =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(bump)
        : null;
    observer?.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: WATCHED });
    // :checked처럼 속성이 바뀌지 않는 상태
    container.addEventListener('change', bump);
    return () => {
      observer?.disconnect();
      container.removeEventListener('change', bump);
    };
  }, []);

  useActiveIndicator(inner, {
    active: activeSelector,
    hover: mode === 'hover' ? itemSelector : undefined,
    deps: [revision],
  });

  return (
    <div ref={setRef} className={cx('nw-highlight', MODE[mode], VARIANT[variant], pill && 'nw-highlight--pill', className)} {...props}>
      {children}
    </div>
  );
});

Highlight.displayName = 'Highlight';

export default Highlight;
