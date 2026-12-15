import React, { forwardRef, useRef, useSyncExternalStore } from 'react';
import { useActiveIndicator } from './motion';
import { cx, type Size } from './utils';

export type MenuDirection = 'vertical' | 'horizontal';

const DIRECTION: Record<MenuDirection, string> = {
  vertical: 'nw-menu--vertical',
  horizontal: 'nw-menu--horizontal',
};

// Sliding highlight targets (menu.css "Sliding highlight").
// Resting place: the current item, unless it sits in a closed group (not laid out). A horizontal
// menu's floating panel paints over the list, so its items keep their own fills instead.
const INDICATOR_ACTIVE: Record<MenuDirection, string> = {
  vertical:
    ".nw-menu__item:is(.is-active, [aria-current='page']):not(.nw-menu__group:not([open]) > .nw-menu__submenu *)",
  horizontal: ".nw-menu__item:is(.is-active, [aria-current='page']):not(.nw-menu__submenu *)",
};
// Followed on hover / focus. Disabled items are never targets.
const INDICATOR_HOVER: Record<MenuDirection, string> = {
  vertical: ".nw-menu__item:not(:disabled, [aria-disabled='true'])",
  horizontal: ".nw-menu__item:not(:disabled, [aria-disabled='true'], .nw-menu__submenu *)",
};

// Hover-follow only with a real hover pointer: on touch a tap would slide the highlight over
// and straight back. There the highlight stays on the current item.
const HOVER_QUERY = '(hover: hover) and (pointer: fine)';
function subscribeHover(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(HOVER_QUERY);
  query.addEventListener?.('change', onChange);
  return () => query.removeEventListener?.('change', onChange);
}
const canHover = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(HOVER_QUERY).matches;
const canHoverOnServer = () => false;

/** card: 카드 바탕과 안쪽 여백 · plain: 바탕·여백 없음(이미 바탕이 있는 사이드바·패널) */
export type MenuVariant = 'card' | 'plain';

const VARIANT: Record<MenuVariant, string> = {
  card: '',
  plain: 'nw-menu--plain',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-menu--xs',
  sm: 'nw-menu--sm',
  md: 'nw-menu--md',
  lg: 'nw-menu--lg',
  xl: 'nw-menu--xl',
};

export interface MenuItem {
  /** 고유 식별자 */
  id: string;

  /**
   * 항목 종류. `title`은 구획 제목이다.
   * @default 'item'
   */
  type?: 'item' | 'title';

  /** 표시할 내용 */
  label: React.ReactNode;

  /** 라벨 왼쪽 아이콘 */
  icon?: React.ReactNode;

  /**
   * 라벨 오른쪽에 붙일 내용 (뱃지 등).
   * 숫자 뱃지는 `<Badge count={12} size="sm" />`(또는 `<span className="nw-menu__count">12</span>`)로 쓰면
   * 활성 상태 색을 따라간다.
   */
  trailing?: React.ReactNode;

  /** 링크 주소 */
  href?: string;

  /** 하위 항목. 주면 접을 수 있는 묶음이 된다 */
  children?: MenuItem[];

  /** 하위 항목을 처음부터 펼쳐 둔다 */
  defaultOpen?: boolean;

  /** 현재 위치로 강조 */
  active?: boolean;

  /**
   * `active`일 때 알리는 `aria-current` 값. 다른 페이지로 가는 항목은 'page',
   * 같은 페이지 안의 구획으로 옮기는 항목은 'true'(또는 'location')
   * @default 'page'
   */
  current?: 'page' | 'location' | 'step' | 'true';

  /** 비활성 여부 */
  disabled?: boolean;

  /** 클릭 핸들러 */
  onClick?: () => void;
}

// `title`은 HTML의 툴팁 속성과 이름이 겹치므로 걷어내고 새로 정의한다
export interface MenuProps extends Omit<React.HTMLAttributes<HTMLUListElement>, 'title'> {
  /** 항목 목록. 주지 않으면 `children`을 그대로 렌더한다 */
  items?: MenuItem[];

  /**
   * 배치 방향
   * @default 'vertical'
   */
  direction?: MenuDirection;

  /**
   * 바탕. `plain`은 카드 바탕·안쪽 여백이 없고 hover 바탕이 비치는 잉크색이다 —
   * 이미 바탕이 있는 사이드바·패널에 놓을 때. 미끄러지는 강조와 현재 항목 색은 같다.
   * @default 'card'
   */
  variant?: MenuVariant;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /** 목록 맨 위 제목 */
  title?: React.ReactNode;

  /**
   * 항목 이름을 한 줄로 두고 넘치면 …로 줄인다(문서 · 채널처럼 이름이 긴 사이드바)
   * @default false
   */
  truncate?: boolean;

  /**
   * 메뉴 폭이 5rem 이하로 좁아지면 아이콘만 남는다 — 이름은 화면 낭독기용으로 남고 꼬리 · 제목은 숨는다.
   * 접히는 레일 사이드바용(세로 메뉴). 폭을 부모에게서 받는 자리에 둔다(메뉴가 크기 컨테이너가 된다)
   * @default false
   */
  rail?: boolean;

  children?: React.ReactNode;
}

function renderItem(item: MenuItem, rail = false): React.ReactNode {
  // 아이콘만 남는 레일에서는 이름이 툴팁으로
  const title = rail && typeof item.label === 'string' ? item.label : undefined;
  if (item.type === 'title') {
    return (
      <li key={item.id} className="nw-menu__title">
        {item.label}
      </li>
    );
  }

  const body = (
    <>
      {item.icon && (
        <span className="nw-menu__icon" aria-hidden="true">
          {item.icon}
        </span>
      )}
      <span className="nw-menu__label">{item.label}</span>
      {item.trailing && <span className="nw-menu__trailing">{item.trailing}</span>}
    </>
  );

  if (item.children?.length) {
    return (
      <li key={item.id}>
        <details className="nw-menu__group" open={item.defaultOpen}>
          <summary
            className={cx('nw-menu__item', item.active && 'is-active')}
            aria-disabled={item.disabled || undefined}
            tabIndex={item.disabled ? -1 : undefined}
            onClick={(event) => {
              if (item.disabled) event.preventDefault();
            }}
          >
            {body}
          </summary>
          <ul className="nw-menu__submenu">{item.children.map((child) => renderItem(child, rail))}</ul>
        </details>
      </li>
    );
  }

  return (
    <li key={item.id}>
      {item.href ? (
        <a
          href={item.href}
          title={title}
          className={cx('nw-menu__item', item.active && 'is-active')}
          aria-current={item.active ? (item.current ?? 'page') : undefined}
          aria-disabled={item.disabled || undefined}
          tabIndex={item.disabled ? -1 : undefined}
          onClick={(event) => {
            if (item.disabled) {
              event.preventDefault();
              return;
            }
            item.onClick?.();
          }}
        >
          {body}
        </a>
      ) : (
        <button
          type="button"
          title={title}
          className={cx('nw-menu__item', item.active && 'is-active')}
          aria-current={item.active ? (item.current ?? 'page') : undefined}
          disabled={item.disabled}
          onClick={item.onClick}
        >
          {body}
        </button>
      )}
    </li>
  );
}

/**
 * NEOWAVE Menu — `nw-menu`
 *
 * 사이드바 · 드롭다운 · 가로 네비게이션에 두루 쓴다.
 * 하위 항목은 `<details>`로 접히므로 JS 없이 동작한다.
 * 강조 배경 하나가 현재 항목과 마우스·포커스가 간 항목 사이를 미끄러진다(터치 기기에서는 현재 항목에만).
 * `items` 대신 `children`으로 직접 그릴 때는 `<li><a className="nw-menu__item">…</a></li>`처럼
 * 같은 클래스를 붙인다.
 *
 * @example
 * ```tsx
 * <Menu
 *   style={{ width: '20rem' }}
 *   items={[
 *     { id: 'home', label: '홈', href: '#', active: true },
 *     { id: 'docs', label: '문서', defaultOpen: true, children: [
 *       { id: 'start', label: '시작하기', href: '#' },
 *     ] },
 *   ]}
 * />
 * ```
 */
export const Menu = forwardRef<HTMLUListElement, MenuProps>(
  (
    { items, direction = 'vertical', variant = 'card', size = 'md', title, truncate = false, rail = false, className, children, ...props },
    ref,
  ) => {
    // One highlight on the list slides between items (its ::before). Each item's own
    // hover / active fill stays as the fallback until the hook marks the list.
    const listRef = useRef<HTMLUListElement | null>(null);
    const hoverable = useSyncExternalStore(subscribeHover, canHover, canHoverOnServer);
    useActiveIndicator(listRef, {
      active: INDICATOR_ACTIVE[direction],
      hover: hoverable ? INDICATOR_HOVER[direction] : undefined,
      deps: [items, children, size],
    });

    return (
      <ul
        ref={(node) => {
          listRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        className={cx(
          'nw-menu',
          DIRECTION[direction],
          VARIANT[variant],
          SIZE[size],
          truncate && 'nw-menu--truncate',
          rail && 'nw-menu--rail',
          className,
        )}
        {...props}
      >
        {title && <li className="nw-menu__title">{title}</li>}
        {items ? items.map((item) => renderItem(item, rail)) : children}
      </ul>
    );
  },
);

Menu.displayName = 'Menu';

export default Menu;
