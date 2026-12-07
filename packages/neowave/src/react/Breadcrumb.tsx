import React, { forwardRef, useRef, useState } from 'react';
import { cx, type Size } from './utils';

/** 경로는 글자 크기로 스케일을 잡는다 */
const SIZE: Record<Size, string> = {
  xs: 'nw-breadcrumb--xs',
  sm: 'nw-breadcrumb--sm',
  md: 'nw-breadcrumb--md',
  lg: 'nw-breadcrumb--lg',
  xl: 'nw-breadcrumb--xl',
};

/** 구분자 모양 — 꺾쇠 · 빗금(파일 경로 · 저장소) · 가운데 점 */
export type BreadcrumbSeparator = 'chevron' | 'slash' | 'dot';

const SEPARATOR: Record<BreadcrumbSeparator, string> = {
  chevron: 'nw-breadcrumb--chevron',
  slash: 'nw-breadcrumb--slash',
  dot: 'nw-breadcrumb--dot',
};

/** 경로가 줄보다 길 때 — 가로 스크롤 · 줄바꿈 · 줄여 자르기 */
export type BreadcrumbOverflow = 'scroll' | 'wrap' | 'truncate';

const OVERFLOW: Record<BreadcrumbOverflow, string> = {
  scroll: 'nw-breadcrumb--scroll',
  wrap: 'nw-breadcrumb--wrap',
  truncate: 'nw-breadcrumb--truncate',
};

export interface BreadcrumbItem {
  /** 고유 식별자 */
  id: string;

  /** 표시할 텍스트 */
  label: React.ReactNode;

  /** 링크 주소. 없으면 텍스트로 렌더된다 */
  href?: string;

  /** 라벨 왼쪽 아이콘 */
  icon?: React.ReactNode;

  /** 클릭 핸들러 */
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

export interface BreadcrumbProps extends React.HTMLAttributes<HTMLElement> {
  /** 경로 아이템 목록. 마지막 항목이 현재 페이지로 표시된다 */
  items: BreadcrumbItem[];

  /**
   * 크기
   * @default 'sm'
   */
  size?: Size;

  /**
   * 구분자 모양
   * @default 'chevron'
   */
  separator?: BreadcrumbSeparator;

  /**
   * 이보다 항목이 많으면 가운데를 '…' 버튼 하나로 접는다(처음 `itemsBeforeCollapse`개와 끝의 나머지는 보인다).
   * 누르면 그 자리에서 펼치고 포커스는 펼친 첫 항목으로 간다
   */
  maxItems?: number;

  /**
   * 접을 때 앞에 남기는 항목 수
   * @default 1
   */
  itemsBeforeCollapse?: number;

  /**
   * '…' 버튼 이름 — 숨은 항목 수를 받는다
   * @default (count) => `경로 ${count}개 더 보기`
   */
  expandLabel?: (count: number) => string;

  /**
   * 경로가 줄보다 길 때. scroll은 가로로 스크롤, wrap은 다음 줄로 넘김,
   * truncate는 줄이며 자르기 — 위 항목부터 줄고, 현재 페이지는 끝에 …로(머리 줄 · 도구 막대 안)
   * @default 'scroll'
   */
  overflow?: BreadcrumbOverflow;
}

/**
 * NEOWAVE Breadcrumb — `nw-breadcrumb`
 *
 * 구분자는 CSS가 그린다 — 모양만 `separator`로 고른다(꺾쇠 · 빗금 · 점).
 * 경로가 길면 `maxItems`로 가운데를 '…' 버튼으로 접는다(누르면 그 자리에서 펼친다).
 * 항목이 넘치면 가로 스크롤되며(`overflow`로 줄바꿈 · 줄여 자르기), `max-width`를 주면(`style={{ maxWidth: '20rem' }}`) 폭을 제한할 수 있다.
 *
 * @example
 * ```tsx
 * <Breadcrumb
 *   items={[
 *     { id: 'home', label: '홈', href: '/' },
 *     { id: 'products', label: '상품', href: '/products' },
 *     { id: 'laptop', label: '노트북' },
 *   ]}
 * />
 * ```
 */
export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(({
  items,
  size = 'sm',
  separator = 'chevron',
  maxItems,
  itemsBeforeCollapse = 1,
  expandLabel = (count) => `경로 ${count}개 더 보기`,
  overflow = 'scroll',
  className,
  'aria-label': ariaLabel = '경로',
  ...props
}, ref) => {
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const before = Math.max(1, itemsBeforeCollapse);
  // 앞 before개 + '…' + 끝 after개 = maxItems
  const after = maxItems === undefined ? 0 : Math.max(1, maxItems - before - 1);
  const collapsed = !expanded && maxItems !== undefined && items.length > maxItems && items.length > before + after + 1;
  const hidden = collapsed ? items.length - before - after : 0;

  const expand = () => {
    setExpanded(true);
    // 펼친 첫 항목으로 — 링크면 링크, 아니면 항목 자체
    requestAnimationFrame(() => {
      const item = listRef.current?.children[before] as HTMLElement | undefined;
      const target = item?.querySelector<HTMLElement>('a') ?? item;
      if (target && !target.matches('a')) target.tabIndex = -1;
      target?.focus();
    });
  };

  const renderItem = (item: BreadcrumbItem, index: number) => {
    const isLast = index === items.length - 1;
    return (
      <li
        key={item.id}
        className="nw-breadcrumb__item"
        aria-current={isLast ? 'page' : undefined}
        data-revealed={expanded && maxItems !== undefined && index >= before && index < items.length - after ? '' : undefined}
      >
        {item.href && !isLast ? (
          <a href={item.href} className="nw-breadcrumb__link" onClick={item.onClick}>
            {item.icon}
            <span className="nw-breadcrumb__text">{item.label}</span>
          </a>
        ) : (
          <>
            {item.icon}
            <span className="nw-breadcrumb__text">{item.label}</span>
          </>
        )}
      </li>
    );
  };

  return (
    <nav
      ref={ref}
      aria-label={ariaLabel}
      className={cx('nw-breadcrumb', SIZE[size], SEPARATOR[separator], OVERFLOW[overflow], className)}
      {...props}
    >
      <ul ref={listRef} className="nw-breadcrumb__list">
        {collapsed ? (
          <>
            {items.slice(0, before).map((item, index) => renderItem(item, index))}
            <li className="nw-breadcrumb__item">
              <button type="button" className="nw-breadcrumb__more" aria-label={expandLabel(hidden)} onClick={expand}>
                …
              </button>
            </li>
            {items.slice(items.length - after).map((item, index) => renderItem(item, items.length - after + index))}
          </>
        ) : (
          items.map(renderItem)
        )}
      </ul>
    </nav>
  );
});

Breadcrumb.displayName = 'Breadcrumb';

export default Breadcrumb;
