import { Icon } from './Icon';
import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { cx } from './utils';
import { useActiveIndicator } from './motion';

export type NavbarVariant = 'default' | 'ghost' | 'neutral' | 'primary';
export type NavbarPosition = 'static' | 'sticky' | 'fixed-top' | 'fixed-bottom';
export type NavbarAlign = 'start' | 'center' | 'end';

const VARIANT: Record<NavbarVariant, string> = {
  default: 'nw-navbar--default',
  ghost: 'nw-navbar--ghost',
  neutral: 'nw-navbar--neutral',
  primary: 'nw-navbar--primary',
};

const POSITION: Record<NavbarPosition, string> = {
  static: '',
  sticky: 'nw-navbar--sticky',
  'fixed-top': 'nw-navbar--fixed-top',
  'fixed-bottom': 'nw-navbar--fixed-bottom',
};

const ALIGN: Record<NavbarAlign, string> = {
  start: 'nw-navbar--align-start',
  center: 'nw-navbar--align-center',
  end: 'nw-navbar--align-end',
};

export interface NavItem {
  /** 고유 식별자 */
  id: string;

  /** 표시할 라벨 */
  label: React.ReactNode;

  /** 링크 주소 */
  href?: string;

  /** 라벨 왼쪽 아이콘 */
  icon?: React.ReactNode;

  /** 하위 메뉴 */
  children?: NavItem[];

  /** 현재 위치로 강조 */
  active?: boolean;

  /** 비활성 여부 */
  disabled?: boolean;

  /** 클릭 핸들러 */
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

export interface NavbarProps extends React.HTMLAttributes<HTMLElement> {
  /** 네비게이션 항목 */
  items?: NavItem[];

  /** 로고 / 서비스명 */
  brand?: React.ReactNode;

  /** 브랜드 링크 주소 */
  brandHref?: string;

  /**
   * 배경 스타일
   * @default 'default'
   */
  variant?: NavbarVariant;

  /**
   * 화면에 붙는 방식
   * @default 'static'
   */
  position?: NavbarPosition;

  /**
   * 그림자
   * @default true
   */
  shadow?: boolean;

  /**
   * 메뉴가 놓일 구획
   * @default 'center'
   */
  align?: NavbarAlign;

  /**
   * 메뉴 대신 가운데에 놓을 내용 (검색·동그라미 줄 등). `items`가 있으면 쓰지 않는다.
   * 좁아서 한 줄에 안 들어가면 로고·오른쪽 영역 아래 줄로 내려간다.
   */
  center?: React.ReactNode;

  /** 오른쪽 영역 (버튼·아바타 등) */
  actions?: React.ReactNode;

  /**
   * Navbar의 실제 너비에 메뉴가 들어가지 않으면 햄버거 메뉴로 전환한다.
   * false이면 좁은 영역에서 메뉴를 다음 줄에 배치한다.
   * @default true
   */
  collapsible?: boolean;
}

/** Portals keep submenus outside sticky/scrolling navigation containers. */
function NavbarPopup({ children, nested = false }: { children: React.ReactNode; nested?: boolean }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="nw-navbar__positioner"
        side={nested ? 'right' : 'bottom'}
        align="start"
        sideOffset={nested ? 4 : 8}
        collisionPadding={8}
      >
        <MenuPrimitive.Popup className="nw-navbar__popup">{children}</MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

function PopupItem({ item, index }: { item: NavItem; index: number }) {
  // --i staggers the items' fade-in when the popup opens
  const style = { '--i': index } as React.CSSProperties;
  if (item.children?.length) {
    return (
      <MenuPrimitive.SubmenuRoot>
        <MenuPrimitive.SubmenuTrigger className="nw-navbar__popup-item" style={style} disabled={item.disabled}>
          {item.icon}
          <span className="nw-navbar__popup-label">{item.label}</span>
          <Icon name="chevron-right" size={14} className="nw-navbar__chevron" />
        </MenuPrimitive.SubmenuTrigger>
        <NavbarPopup nested>
          {item.children.map((child, i) => (
            <PopupItem key={child.id} item={child} index={i} />
          ))}
        </NavbarPopup>
      </MenuPrimitive.SubmenuRoot>
    );
  }
  return (
    <MenuPrimitive.Item
      className="nw-navbar__popup-item"
      style={style}
      disabled={item.disabled}
      render={
        <a
          href={item.disabled ? undefined : item.href}
          aria-current={item.active ? 'page' : undefined}
          onClick={item.onClick}
        />
      }
    >
      {item.icon}
      <span className="nw-navbar__popup-label">{item.label}</span>
    </MenuPrimitive.Item>
  );
}

function NavbarMenu({
  items,
  label,
  icon,
  disabled,
  active,
  compact,
  mobile = false,
}: {
  items: NavItem[];
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  active?: boolean;
  compact: boolean;
  mobile?: boolean;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [compact]);
  return (
    <MenuPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
      <MenuPrimitive.Trigger
        className={cx('nw-navbar__link', mobile && 'nw-navbar__toggle', active && 'is-active')}
        disabled={disabled}
        aria-label={mobile ? '메뉴 열기' : undefined}
      >
        {icon}
        {label}
        {!mobile && <Icon name="chevron-down" size={14} className="nw-navbar__caret" />}
      </MenuPrimitive.Trigger>
      <NavbarPopup>
        {items.map((item, i) => (
          <PopupItem key={item.id} item={item} index={i} />
        ))}
      </NavbarPopup>
    </MenuPrimitive.Root>
  );
}

/**
 * NEOWAVE Navbar — `nw-navbar`
 *
 * neowave.one 상단 바를 따른다: 반투명 밝은 바탕 + 블러, 알약 컨테이너 안의 링크,
 * 현재 메뉴는 짙은 회색 강조색. `brand` 안의 `<em>`은 글자색에서 옅어지는 그라디언트 글자가 된다.
 *
 * 실제 컨테이너와 메뉴의 너비를 비교해 반응형으로 전환한다.
 * Base UI 메뉴가 포커스·키보드·중첩 메뉴·화면 경계 처리를 담당한다.
 *
 * @example
 * ```tsx
 * <Navbar
 *   brand="NEOWAVE"
 *   items={[
 *     { id: 'home', label: '홈', href: '/', active: true },
 *     { id: 'docs', label: '문서', children: [
 *       { id: 'start', label: '시작하기', href: '/start' },
 *     ] },
 *   ]}
 *   actions={<Button color="primary" size="sm">로그인</Button>}
 * />
 * ```
 */
export const Navbar = forwardRef<HTMLElement, NavbarProps>(
  (
    {
      items = [],
      brand,
      brandHref = '#',
      variant = 'default',
      position = 'static',
      shadow = true,
      align = 'center',
      center,
      actions,
      collapsible = true,
      className,
      ...props
    },
    ref,
  ) => {
    const hasItems = items.length > 0;
    const hasCenter = !hasItems && Boolean(center);
    const rootRef = useRef<HTMLElement | null>(null);
    const brandRef = useRef<HTMLAnchorElement>(null);
    const actionsRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLUListElement>(null);
    const centerRef = useRef<HTMLDivElement>(null);
    const [compact, setCompact] = useState(false);
    useEffect(() => {
      const root = rootRef.current;
      if (!root || !(hasItems || hasCenter)) {
        setCompact(false);
        return;
      }
      const measure = () => {
        const style = getComputedStyle(root);
        const available = root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const brandWidth = brandRef.current?.scrollWidth ?? 0;
        const actionsWidth = actionsRef.current?.scrollWidth ?? 0;
        const menuWidth = (menuRef.current ?? centerRef.current)?.scrollWidth ?? 0;
        const rails = hasCenter || align === 'center' ? 2 * Math.max(brandWidth, actionsWidth) : brandWidth + actionsWidth;
        setCompact(available < rails + menuWidth + 48);
      };
      const observer = new ResizeObserver(measure);
      [root, brandRef.current, actionsRef.current, menuRef.current, centerRef.current].forEach(
        (el) => el && observer.observe(el),
      );
      measure();
      return () => observer.disconnect();
    }, [hasItems, hasCenter, align, brand, center, actions, items]);

    // 현재 메뉴의 알약은 항목 사이를 미끄러진다 — 위치·크기를 메뉴(ul)에 --_ind-*로 쓴다.
    // 항목별 배경은 JS가 붙기 전(SSR·첫 페인트)의 대체로 남는다.
    const activeId = items.find((item) => item.active)?.id;
    useActiveIndicator(menuRef, {
      active: ".nw-navbar__link:is([aria-current='page'], .is-active)",
      deps: [activeId, compact, items.length],
    });

    return (
      <nav
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        className={cx(
          'nw-navbar',
          VARIANT[variant],
          POSITION[position],
          ALIGN[align],
          shadow && 'nw-navbar--shadow',
          collapsible && 'nw-navbar--collapsible',
          compact && 'is-compact',
          className,
        )}
        {...props}
      >
        <div className="nw-navbar__inner">
          <div className="nw-navbar__start">
            {collapsible && hasItems && (
              <NavbarMenu mobile items={items} label={<Icon name="menu" size={20} />} compact={compact} />
            )}

            {brand && (
              <a ref={brandRef} href={brandHref} className="nw-navbar__brand">
                {brand}
              </a>
            )}
          </div>

          {hasItems && (
            <div className="nw-navbar__desktop">
              <ul ref={menuRef} className="nw-navbar__menu">
                {items.map((item) => (
                  <li key={item.id}>
                    {item.children?.length ? (
                      <NavbarMenu
                        items={item.children}
                        label={item.label}
                        icon={item.icon}
                        active={item.active}
                        disabled={item.disabled}
                        compact={compact}
                      />
                    ) : (
                      <a
                        href={item.disabled ? undefined : item.href}
                        className="nw-navbar__link"
                        aria-current={item.active ? 'page' : undefined}
                        aria-disabled={item.disabled || undefined}
                        role={!item.href ? 'button' : undefined}
                        tabIndex={item.disabled ? -1 : !item.href ? 0 : undefined}
                        onKeyDown={(event) => {
                          if (!item.href && !item.disabled && (event.key === 'Enter' || event.key === ' ')) {
                            event.preventDefault();
                            event.currentTarget.click();
                          }
                        }}
                        onClick={(event) => {
                          if (item.disabled) event.preventDefault();
                          else item.onClick?.(event);
                        }}
                      >
                        {item.icon}
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hasCenter && (
            <div ref={centerRef} className="nw-navbar__center">
              {center}
            </div>
          )}

          <div ref={actionsRef} className="nw-navbar__actions">
            {actions}
          </div>
        </div>
      </nav>
    );
  },
);

Navbar.displayName = 'Navbar';

export default Navbar;
