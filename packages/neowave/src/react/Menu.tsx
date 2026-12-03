import React, { forwardRef } from 'react';
import { cx, type Size } from './utils';

export type MenuDirection = 'vertical' | 'horizontal';

const DIRECTION: Record<MenuDirection, string> = {
  vertical: 'nw-menu--vertical',
  horizontal: 'nw-menu--horizontal',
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
   * 숫자 뱃지는 `<span className="nw-menu__count">12</span>`로 쓰면 활성 상태 색을 따라간다.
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
   * 크기
   * @default 'md'
   */
  size?: Size;

  /** 목록 맨 위 제목 */
  title?: React.ReactNode;

  children?: React.ReactNode;
}

function renderItem(item: MenuItem): React.ReactNode {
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
          <ul className="nw-menu__submenu">{item.children.map(renderItem)}</ul>
        </details>
      </li>
    );
  }

  return (
    <li key={item.id}>
      {item.href ? (
        <a
          href={item.href}
          className={cx('nw-menu__item', item.active && 'is-active')}
          aria-current={item.active ? 'page' : undefined}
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
          className={cx('nw-menu__item', item.active && 'is-active')}
          aria-current={item.active ? 'page' : undefined}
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
  ({ items, direction = 'vertical', size = 'md', title, className, children, ...props }, ref) => (
    <ul ref={ref} className={cx('nw-menu', DIRECTION[direction], SIZE[size], className)} {...props}>
      {title && <li className="nw-menu__title">{title}</li>}
      {items ? items.map(renderItem) : children}
    </ul>
  ),
);

Menu.displayName = 'Menu';

export default Menu;
