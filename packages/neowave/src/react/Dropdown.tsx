import { Icon } from './Icon';
import { Button } from './Button';
import React, { cloneElement, forwardRef, isValidElement, useId, useRef, useState } from 'react';
import { usePopupBounds } from './usePopupBounds';
import { cx, type Size } from './utils';

export type DropdownPlacement = 'top' | 'bottom' | 'left' | 'right';
export type DropdownAlign = 'start' | 'center' | 'end';

const PLACEMENT: Record<DropdownPlacement, string> = {
  top: 'nw-dropdown--top',
  bottom: 'nw-dropdown--bottom',
  left: 'nw-dropdown--left',
  right: 'nw-dropdown--right',
};

const ALIGN: Record<DropdownAlign, string> = {
  start: 'nw-dropdown--start',
  center: 'nw-dropdown--center',
  end: 'nw-dropdown--end',
};

/** 메뉴 항목 크기. 블록에 붙이면 안쪽 메뉴가 이어받는다 */
const MENU_SIZE: Record<Size, string> = {
  xs: 'nw-dropdown--xs',
  sm: 'nw-dropdown--sm',
  md: 'nw-dropdown--md',
  lg: 'nw-dropdown--lg',
  xl: 'nw-dropdown--xl',
};

export interface DropdownItem {
  /** 고유 식별자 */
  key: string;

  /**
   * 항목 종류. `title`은 구획 제목, `divider`는 구분선이다.
   * @default 'item'
   */
  type?: 'item' | 'title' | 'divider';

  /** 표시할 내용 */
  label?: React.ReactNode;

  /** 라벨 왼쪽 아이콘 */
  icon?: React.ReactNode;

  /** 링크 주소. 주면 `<a href>`로 렌더된다 */
  href?: string;

  /** 비활성 여부 */
  disabled?: boolean;

  /** 선택된 항목으로 강조 */
  active?: boolean;

  /** 클릭 핸들러 */
  onClick?: () => void;
}

export interface DropdownProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 트리거에 표시할 내용. `trigger`를 주면 무시된다 */
  label?: React.ReactNode;

  /** 트리거 전체를 직접 구성할 때 쓴다 */
  trigger?: React.ReactNode;

  /** 메뉴 항목 목록. 주지 않으면 `children`을 메뉴 내용으로 쓴다 */
  items?: DropdownItem[];

  /**
   * 메뉴가 열리는 방향
   * @default 'bottom'
   */
  placement?: DropdownPlacement;

  /** 트리거 기준 정렬 */
  align?: DropdownAlign;

  /**
   * 마우스를 올리면 열린다
   * @default false
   */
  hover?: boolean;

  /**
   * 항상 열어 둔다 (제어용)
   * @default false
   */
  open?: boolean;

  /**
   * 메뉴 크기
   * @default 'md'
   */
  size?: Size;

  /** 메뉴에 적용할 추가 클래스 (폭 조절 등) */
  menuClassName?: string;

  /**
   * 주면 메뉴가 이 수만큼 칸이 있는 격자가 된다 — 반응 · 이모지 · 색 고르기. 항목은 아이콘만 보이는 정사각형 칸이고
   * 이름(`label`)은 화면 읽기에만 남는다. ←→는 한 칸, ↑↓는 한 줄씩 움직인다
   */
  columns?: number;

  children?: React.ReactNode;
}

/** 메뉴 안에서 화살표로 옮겨 다닐 항목 */
const ITEM_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * NEOWAVE Dropdown — `nw-dropdown`
 *
 * `:focus-within`으로 열림을 판단하므로 바깥 클릭 감지가 CSS로 해결된다.
 * 트리거나 메뉴에서 포커스가 빠지면 닫힌다. `hover`는 `:hover`로, `open`은 `is-open`으로 연다.
 *
 * 항목을 고르거나 Esc를 누르면 메뉴가 닫히고 포커스는 트리거로 돌아간다(`is-dismissed`가 트리거에
 * 포커스가 있어도 닫아 둔다 — 트리거를 다시 누르거나 Enter·Space·↓로 연다). 트리거에는
 * `aria-haspopup` · `aria-expanded` · `aria-controls`가 붙는다(`trigger`로 직접 넣은 요소에도).
 * 메뉴 안에서는 ↑·↓로 항목 사이를 옮긴다.
 *
 * `children`으로 메뉴를 직접 채울 때는 `<li><a|button>…</a|button></li>`를 넣는다.
 * 같은 항목 모양이 입혀진다.
 *
 * 검색·다중 선택이 필요하면 이 컴포넌트가 아니라 `Select`를 쓴다.
 *
 * @example
 * ```tsx
 * <Dropdown
 *   label="메뉴"
 *   items={[
 *     { key: 'profile', label: '프로필', icon: <Icon name="user-round" size="1em"  /> },
 *     { key: 'd1', type: 'divider' },
 *     { key: 'logout', label: '로그아웃', onClick: signOut },
 *   ]}
 * />
 * ```
 */
export const Dropdown = forwardRef<HTMLDivElement, DropdownProps>(
  (
    {
      label,
      trigger,
      items,
      placement = 'bottom',
      align,
      hover = false,
      open = false,
      size = 'md',
      className,
      menuClassName,
      columns,
      children,
      ...props
    },
    ref,
  ) => {
    const grid = columns !== undefined && columns > 0;
    const menuRef = useRef<HTMLUListElement>(null);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const menuId = useId();
    usePopupBounds(menuRef, true, placement);

    // 열림은 CSS(:focus-within · :hover · is-open)가 그린다. 여기서는 aria-expanded와 "닫아 둠"만 따라간다.
    const [focusWithin, setFocusWithin] = useState(false);
    const [hovering, setHovering] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const expanded = open || (focusWithin && !dismissed) || (hover && hovering);

    const setRefs = (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
    };

    /** 트리거 요소 — 메뉴 앞에 놓인 첫 자식 */
    const triggerElement = () => {
      const first = rootRef.current?.firstElementChild;
      return first instanceof HTMLElement && first !== menuRef.current ? first : null;
    };

    /** 메뉴를 닫고 포커스를 트리거로 돌린다. 트리거가 포커스를 받지 못하면 예전처럼 포커스를 푼다. */
    const dismiss = () => {
      setDismissed(true);
      const triggerNode = triggerElement();
      triggerNode?.focus();
      if (!triggerNode || document.activeElement !== triggerNode) {
        const active = document.activeElement;
        if (active instanceof HTMLElement && rootRef.current?.contains(active)) active.blur();
      }
    };

    const menuItems = () =>
      Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []).filter(
        (item) => item !== menuRef.current,
      );

    const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      props.onKeyDown?.(event);
      if (event.defaultPrevented) return;
      const triggerNode = triggerElement();
      const onTrigger = !!triggerNode && (event.target === triggerNode || triggerNode.contains(event.target as Node));

      if (event.key === 'Escape' && expanded) {
        // 바깥(Drawer 등)의 Esc가 같이 닫지 않게 여기서 끝낸다
        event.preventDefault();
        event.stopPropagation();
        dismiss();
        return;
      }
      if (onTrigger && (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown')) {
        // 트리거가 <div role="button">이면 Space가 페이지를 스크롤하지 않게 막는다
        if (event.key !== 'Enter' || !(event.target instanceof HTMLButtonElement)) event.preventDefault();
        setDismissed(false);
        if (event.key === 'ArrowDown') requestAnimationFrame(() => menuItems()[0]?.focus());
        return;
      }
      if (!onTrigger && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        const items = menuItems();
        if (items.length === 0) return;
        event.preventDefault();
        const index = items.indexOf(document.activeElement as HTMLElement);
        // 격자면 한 줄(columns칸)씩
        const step = grid ? columns : 1;
        const next = event.key === 'ArrowDown' ? index + step : index - step;
        items[((next % items.length) + items.length) % items.length].focus();
        return;
      }
      if (!onTrigger && grid && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        const items = menuItems();
        if (items.length === 0) return;
        event.preventDefault();
        const index = items.indexOf(document.activeElement as HTMLElement);
        const rtl = !!menuRef.current && getComputedStyle(menuRef.current).direction === 'rtl';
        const forward = (event.key === 'ArrowRight') !== rtl;
        const next = forward ? index + 1 : index - 1;
        items[(next + items.length) % items.length].focus();
      }
    };

    const triggerAria = {
      'aria-haspopup': 'menu' as const,
      'aria-expanded': expanded,
      'aria-controls': menuId,
    };

    return (
      <div
        {...props}
        ref={setRefs}
        className={cx(
          'nw-dropdown',
          PLACEMENT[placement],
          align && ALIGN[align],
          MENU_SIZE[size],
          hover && 'nw-dropdown--hover',
          open && 'is-open',
          dismissed && 'is-dismissed',
          className,
        )}
        onFocus={(event) => {
          props.onFocus?.(event);
          setFocusWithin(true);
        }}
        onBlur={(event) => {
          props.onBlur?.(event);
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setFocusWithin(false);
            setDismissed(false);
          }
        }}
        onPointerEnter={(event) => {
          props.onPointerEnter?.(event);
          setHovering(true);
        }}
        onPointerLeave={(event) => {
          props.onPointerLeave?.(event);
          setHovering(false);
        }}
        onPointerDown={(event) => {
          props.onPointerDown?.(event);
          // 트리거를 다시 누르면 연다 (포커스가 이미 트리거에 있어도)
          const triggerNode = triggerElement();
          if (triggerNode && triggerNode.contains(event.target as Node)) setDismissed(false);
        }}
        onKeyDown={onKeyDown}
      >
        {trigger !== undefined && trigger !== null ? (
          isValidElement<Record<string, unknown>>(trigger) ? (
            cloneElement(trigger, {
              'aria-haspopup': trigger.props['aria-haspopup'] ?? triggerAria['aria-haspopup'],
              'aria-expanded': trigger.props['aria-expanded'] ?? triggerAria['aria-expanded'],
              'aria-controls': trigger.props['aria-controls'] ?? triggerAria['aria-controls'],
            })
          ) : (
            trigger
          )
        ) : (
          <Button
            as="div"
            tabIndex={0}
            role="button"
            className="nw-dropdown__trigger"
            rightIcon={<Icon name="chevron-down" size="1em" />}
            {...triggerAria}
          >
            {label}
          </Button>
        )}

        <ul
          ref={menuRef}
          id={menuId}
          tabIndex={0}
          className={cx('nw-dropdown__content', grid && 'nw-dropdown__content--grid', menuClassName)}
          style={grid ? ({ '--_columns': columns } as React.CSSProperties) : undefined}
        >
          {items
            ? items.map((item) => {
                if (item.type === 'divider') {
                  return <li key={item.key} className="nw-dropdown__divider" />;
                }
                if (item.type === 'title') {
                  return (
                    <li key={item.key} className="nw-dropdown__title">
                      {item.label}
                    </li>
                  );
                }

                // 격자 칸에는 아이콘만 — 이름은 화면 읽기용으로
                const content = (
                  <>
                    {item.icon}
                    {grid && item.icon ? <span className="nw-sr-only">{item.label}</span> : item.label}
                  </>
                );

                return (
                  <li key={item.key} className={cx(item.disabled && 'is-disabled')}>
                    {item.href ? (
                      // 링크에는 disabled 속성이 없다. 비활성이면 href를 빼서 Tab+Enter 이동을 막고,
                      // 탭 순서에서 빼고, 클릭(프로그램 클릭 포함)을 막는다.
                      <a
                        href={item.disabled ? undefined : item.href}
                        role={item.disabled ? 'link' : undefined}
                        aria-disabled={item.disabled || undefined}
                        tabIndex={item.disabled ? -1 : undefined}
                        className={cx('nw-dropdown__item', item.active && 'is-active')}
                        onClick={(event) => {
                          if (item.disabled) {
                            event.preventDefault();
                            return;
                          }
                          item.onClick?.();
                          dismiss();
                        }}
                      >
                        {content}
                      </a>
                    ) : (
                      <button
                        type="button"
                        className={cx('nw-dropdown__item', item.active && 'is-active')}
                        disabled={item.disabled}
                        onClick={() => {
                          item.onClick?.();
                          dismiss();
                        }}
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })
            : children}
        </ul>
      </div>
    );
  },
);

Dropdown.displayName = 'Dropdown';

export default Dropdown;
