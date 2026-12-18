import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cx, type Size } from './utils';
import { useActiveIndicator } from './motion';

export type TabsVariant = 'plain' | 'box' | 'border' | 'lift';
export type TabsPlacement = 'top' | 'bottom';

const VARIANT: Record<TabsVariant, string> = {
  plain: 'nw-tabs--plain',
  box: 'nw-tabs--box',
  border: 'nw-tabs--border',
  lift: 'nw-tabs--lift',
};

export type TabsPanelSpacing = 'none' | 'sm' | 'md' | 'lg';

const PANEL_SPACING: Record<TabsPanelSpacing, string> = {
  none: 'nw-tabs--panel-none',
  sm: 'nw-tabs--panel-sm',
  md: 'nw-tabs--panel-md',
  lg: 'nw-tabs--panel-lg',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-tabs--xs',
  sm: 'nw-tabs--sm',
  md: 'nw-tabs--md',
  lg: 'nw-tabs--lg',
  xl: 'nw-tabs--xl',
};

const PLACEMENT: Record<TabsPlacement, string> = {
  top: 'nw-tabs--top',
  bottom: 'nw-tabs--bottom',
};

export interface TabItem {
  /** 탭 식별자 */
  key: string;

  /** 탭 라벨 */
  label: React.ReactNode;

  /** 탭 내용 */
  content?: React.ReactNode;

  /** 비활성 여부 */
  disabled?: boolean;

  /** 라벨 왼쪽 아이콘 */
  icon?: React.ReactNode;

  /** 라벨 오른쪽 뱃지(자유 내용). 개수만이면 `count` */
  badge?: React.ReactNode;

  /** 라벨 오른쪽 개수 알약(0이면 숨김). 화면 낭독기는 `countLabel`로 읽는다 */
  count?: number;

  /** 닫기(×) 표시. Tabs의 `onClose`와 함께 쓴다 — ×, 가운데 버튼 클릭, Delete 키로 닫는다 */
  closable?: boolean;

  /** 바뀐 내용이 있음(저장 안 됨 등): × 자리에 점을 보이고, 올리거나 포커스하면 ×로 바뀐다 */
  dirty?: boolean;

  /** 마우스를 올리면 뜨는 설명(전체 경로 등) */
  title?: string;

  /** 라벨 뒤의 옅은 보조 글(이름이 같은 탭의 폴더 등) */
  hint?: React.ReactNode;
}

export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** 탭 목록 */
  items: TabItem[];

  /**
   * 활성 탭 키 (제어). `items`에 없는 키면 값은 그대로 두고(`onChange`를 부르지 않는다)
   * 첫 활성 탭을 보여 준다. 그 키가 `items`에 생기면 그 탭이 선택된다.
   */
  activeKey?: string;

  /**
   * 처음 활성화될 탭 키 (비제어). `items`에 없으면 첫 활성 탭을 보여 주고,
   * `items`가 나중에 도착해 그 키가 생기면 그 탭이 선택된다.
   */
  defaultActiveKey?: string;

  /**
   * 탭 외형
   * @default 'border'
   */
  variant?: TabsVariant;

  /**
   * 탭 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 탭 줄의 위치
   * @default 'top'
   */
  placement?: TabsPlacement;

  /**
   * 탭을 가로로 균등 분할한다
   * @default false
   */
  justified?: boolean;

  /** 탭이 바뀔 때 호출된다 */
  onChange?: (activeKey: string) => void;

  /** 탭 줄에 적용할 추가 클래스 */
  navClassName?: string;

  /** 탭 줄(tablist)의 접근 이름 — 탭 줄이 무엇을 고르는지(예: '열린 편집기') */
  listLabel?: string;

  /** 내용 영역에 적용할 추가 클래스 */
  contentClassName?: string;

  /**
   * false면 탭 줄만 그린다. 내용이 하나뿐인 경우(편집기처럼 탭마다 같은 패널을 바꿔 쓰는 경우)
   * 패널은 바깥에 두고 `controls`로 잇는다. `id`를 주면 탭 id는 `${id}-tab-${key}`라
   * 바깥 패널의 `aria-labelledby`에 쓸 수 있다.
   * @default true
   */
  panels?: boolean;

  /** `panels={false}`일 때 활성 탭의 `aria-controls`가 가리킬 패널 id */
  controls?: string;

  /** 탭 닫기 — `closable` 탭의 ×, 가운데 버튼 클릭, Delete 키 */
  onClose?: (key: string) => void;

  /** 순서 바꾸기 — 끌어서 놓기, Alt+Shift+←/→. `toIndex`는 items 안의 새 위치다 */
  onReorder?: (key: string, toIndex: number) => void;

  /**
   * × 버튼 설명(title)
   * @default '닫기'
   */
  closeLabel?: string;

  /**
   * `dirty`를 화면 낭독기에 읽어 줄 말
   * @default '저장 안 됨'
   */
  dirtyLabel?: string;

  /**
   * 탭 줄과 내용 사이 여백(내용 아래는 0)
   * @default 'md'
   */
  panelSpacing?: TabsPanelSpacing;

  /**
   * 높이가 정해진 칸(옆 패널 · 아래 패널 · 화면 전체)을 채운다 — 탭 줄은 그대로, 내용 칸이 남은 높이를 갖고 넘치면 그 안에서 스크롤.
   * 보이는 패널은 내용 칸 높이를 다 쓴다(터미널 · 목록이 제 안에서 스크롤할 수 있게)
   * @default false
   */
  fill?: boolean;

  /**
   * `count`를 화면 낭독기에 읽어 줄 말
   * @default (count) => `${count}개`
   */
  countLabel?: (count: number) => string;

  /**
   * 아이콘만 보인다 — 라벨은 화면 낭독기와 툴팁(`title`이 없으면 라벨 글)으로 남는다.
   * 탭이 늘어날 수 있는 좁은 칸(옆 패널)에. `icon`이 없는 탭은 라벨을 그대로 보인다
   * @default false
   */
  iconOnly?: boolean;

  /**
   * 탭 줄 끝(오른쪽)에 놓는 버튼 — 접기 · 닫기 · 메뉴. 탭 목록(role=tablist) 밖이라 화살표 키 이동에 끼지 않고,
   * 탭이 많아 줄이 스크롤돼도 제자리에 있다
   */
  actions?: React.ReactNode;
}

/**
 * NEOWAVE Tabs — `nw-tabs`
 *
 * 활성 표시(밑줄·알약)는 탭 사이를 미끄러진다 — `useActiveIndicator`가 탭 줄에 위치를 쓰고
 * CSS `::before`가 그린다. JS 전(SSR·첫 페인트)에는 탭마다 그리는 기존 표시가 보인다.
 * 키보드는 WAI-ARIA Tabs 패턴: ←/→(RTL에서 반대)·Home·End로 이동하며 바로 선택한다.
 * 편집기 탭 줄: `closable`·`dirty` 탭과 `onClose`(×·가운데 클릭·Delete), `onReorder`(끌기·Alt+Shift+←/→),
 * `panels={false}` + `controls`로 바깥 패널 하나와 잇는다. 탭마다 `data-key`가 있어 오른쪽 클릭 메뉴는
 * Tabs를 ContextMenu로 감싸고 `event.target.closest('[data-key]')`로 어느 탭인지 안다.
 *
 * @example
 * ```tsx
 * <Tabs
 *   variant="box"
 *   items={[
 *     { key: 'a', label: '개요', content: <p>개요 내용</p> },
 *     { key: 'b', label: '설정', content: <p>설정 내용</p> },
 *   ]}
 * />
 * ```
 */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>(({
  items,
  activeKey,
  defaultActiveKey,
  variant = 'border',
  size = 'md',
  placement = 'top',
  justified = false,
  onChange,
  className,
  navClassName,
  listLabel,
  contentClassName,
  panels: showPanels = true,
  controls,
  onClose,
  onReorder,
  closeLabel = '닫기',
  dirtyLabel = '저장 안 됨',
  panelSpacing = 'md',
  fill = false,
  countLabel = (count: number) => `${count}개`,
  iconOnly = false,
  actions,
  id,
  ...props
}, ref) => {
  const isControlled = activeKey !== undefined;
  const [innerKey, setInnerKey] = useState(defaultActiveKey ?? items[0]?.key ?? '');
  const requestedKey = isControlled ? activeKey : innerKey;
  // items가 비동기로 오거나 바뀌어 요청한 키가 없으면 첫 활성 탭을 보여 준다.
  // 렌더 때 계산만 하므로 제어형의 값을 덮어쓰지 않고, 그 키가 다시 생기면 그 탭으로 돌아간다.
  const currentKey = items.some((item) => item.key === requestedKey)
    ? requestedKey
    : items.find((item) => !item.disabled)?.key;
  // 같은 키를 쓰는 Tabs가 한 페이지에 둘 있어도 id가 겹치지 않게 한다
  const autoId = useId();
  const tabId = (key: string) => (id ? `${id}-tab-${key}` : `${autoId}tab-${key}`);
  const panelId = (key: string) => (id ? `${id}-panel-${key}` : `${autoId}tabpanel-${key}`);
  const [dragKey, setDragKey] = useState<string | null>(null);
  // Delete로 닫으면 포커스한 탭이 사라진다 — 다음 렌더에서 새 활성 탭으로 포커스를 옮긴다
  const refocus = useRef(false);

  // 새 패널이 들어오는 방향. 고른 순간(같은 커밋)에 정해야 패널의 @starting-style이 이 값을 본다.
  // 첫 렌더에는 없으므로 처음 보이는 패널은 움직이지 않는다.
  const [direction, setDirection] = useState<'next' | 'prev' | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useActiveIndicator(listRef, {
    active: '[aria-selected="true"]',
    // plain은 쉬는 동안 표시가 없고, 포인터·포커스를 따라가는 옅은 바탕만 보인다
    hover: variant === 'plain' ? '.nw-tabs__tab:not(:disabled)' : undefined,
    deps: [currentKey, items.map((item) => item.key).join('\n'), variant, size, justified],
  });

  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    listRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
  });

  // 넘치는 탭 줄에서 바깥(예: 파일 트리)이 고른 탭이 보이게 가로로만 스크롤한다(페이지는 움직이지 않는다)
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
    const outer = list.getBoundingClientRect();
    const inner = tab.getBoundingClientRect();
    if (inner.left < outer.left) list.scrollLeft -= outer.left - inner.left;
    else if (inner.right > outer.right) list.scrollLeft += inner.right - outer.right;
  }, [currentKey, items.length]);

  const select = (key: string) => {
    // 요청 키와 비교한다 — 제어형 activeKey가 items에 없어 대신 보이는 탭을 누르면 onChange로 맞출 수 있게
    if (key === requestedKey) return;
    const from = items.findIndex((item) => item.key === currentKey);
    const to = items.findIndex((item) => item.key === key);
    if (from >= 0 && to >= 0) setDirection(to > from ? 'next' : 'prev');
    if (!isControlled) setInnerKey(key);
    onChange?.(key);
  };

  // WAI-ARIA Tabs: 선택된 탭만 Tab 순서에 있고(roving tabindex), 화살표로 옮기며 바로 선택한다
  const onListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) return;
    const index = enabled.findIndex((item) => item.key === currentKey);
    // 브라우저는 계산된 direction을 늘 준다. 비어 있으면(jsdom 등) 가장 가까운 dir 속성을 본다.
    const list = event.currentTarget;
    const rtl = (getComputedStyle(list).direction || list.closest('[dir]')?.getAttribute('dir')) === 'rtl';
    const step = rtl ? -1 : 1;
    const current = items.find((item) => item.key === currentKey);
    if (current && event.key === 'Delete' && current.closable && onClose) {
      event.preventDefault();
      refocus.current = true;
      onClose(current.key);
      return;
    }
    if (current && onReorder && event.altKey && event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      const from = items.indexOf(current);
      const to = Math.min(items.length - 1, Math.max(0, from + (event.key === 'ArrowRight' ? step : -step)));
      if (to !== from) onReorder(current.key, to);
      return;
    }
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = index + step;
        break;
      case 'ArrowLeft':
        next = index - step;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = enabled.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const target = enabled[(next + enabled.length) % enabled.length];
    select(target.key);
    // focus()가 스크롤되는 탭 줄에서 그 탭을 보이는 곳으로 가져온다
    Array.from(event.currentTarget.children)
      .find((element): element is HTMLElement => element.id === tabId(target.key))
      ?.focus();
  };

  const nav = (
    <div
      ref={listRef}
      role="tablist"
      aria-label={listLabel}
      className={cx('nw-tabs__list', navClassName)}
      onKeyDown={onListKeyDown}
    >
      {items.map((item, index) => {
        const active = currentKey === item.key;
        const closable = Boolean(item.closable && onClose);
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={tabId(item.key)}
            data-key={item.key}
            title={item.title ?? (iconOnly && item.icon && typeof item.label === 'string' ? item.label : undefined)}
            aria-selected={active}
            aria-controls={showPanels ? panelId(item.key) : active ? controls : undefined}
            aria-keyshortcuts={closable ? 'Delete' : undefined}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            className={cx(
              'nw-tabs__tab',
              active && 'is-active',
              closable && 'is-closable',
              item.dirty && 'is-dirty',
              dragKey === item.key && 'is-dragging',
            )}
            onClick={() => !item.disabled && select(item.key)}
            // 가운데 버튼: 누를 때 자동 스크롤을 막고, 떼면 닫는다
            onMouseDown={closable ? (event) => event.button === 1 && event.preventDefault() : undefined}
            onAuxClick={closable ? (event) => {
              if (event.button !== 1) return;
              event.preventDefault();
              onClose?.(item.key);
            } : undefined}
            draggable={onReorder && !item.disabled ? true : undefined}
            onDragStart={onReorder ? (event) => {
              setDragKey(item.key);
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', item.key);
            } : undefined}
            onDragOver={onReorder ? (event) => dragKey && event.preventDefault() : undefined}
            onDrop={onReorder ? (event) => {
              event.preventDefault();
              if (dragKey && dragKey !== item.key) onReorder(dragKey, index);
              setDragKey(null);
            } : undefined}
            onDragEnd={onReorder ? () => setDragKey(null) : undefined}
          >
            {item.icon && <span className="nw-tabs__icon">{item.icon}</span>}
            {iconOnly && item.icon ? <span className="nw-sr-only">{item.label}</span> : item.label}
            {item.hint && <span className="nw-tabs__hint">{item.hint}</span>}
            {item.badge && <span className="nw-tabs__badge">{item.badge}</span>}
            {item.count ? (
              <span className="nw-tabs__count">
                <span aria-hidden="true">{item.count}</span>
                <span className="nw-sr-only">, {countLabel(item.count)}</span>
              </span>
            ) : null}
            {item.dirty && <span className="nw-sr-only">, {dirtyLabel}</span>}
            {closable && (
              // 탭(button) 안에는 버튼을 둘 수 없다 — 마우스용 ×이고, 키보드는 Delete(aria-keyshortcuts)
              <span
                className="nw-tabs__close"
                aria-hidden="true"
                title={closeLabel}
                onClick={(event) => {
                  event.stopPropagation();
                  onClose?.(item.key);
                }}
              >
                <X />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const bar = actions != null && actions !== false ? <div className="nw-tabs__actions">{actions}</div> : null;

  const panels = showPanels && (
    <div className={cx('nw-tabs__panels', contentClassName)}>
      {items.map((item) => (
        <div
          key={item.key}
          className="nw-tabs__panel"
          id={panelId(item.key)}
          role="tabpanel"
          aria-labelledby={tabId(item.key)}
          hidden={currentKey !== item.key}
        >
          {item.content}
        </div>
      ))}
    </div>
  );

  return (
    <div
      ref={ref}
      className={cx(
        'nw-tabs',
        VARIANT[variant],
        SIZE[size],
        PLACEMENT[placement],
        PANEL_SPACING[panelSpacing],
        justified && 'nw-tabs--justified',
        fill && 'nw-tabs--fill',
        iconOnly && 'nw-tabs--icon-only',
        bar && 'nw-tabs--actions',
        className,
      )}
      id={id}
      data-direction={direction ?? undefined}
      {...props}
    >
      {placement === 'bottom' ? <>{panels}{nav}{bar}</> : <>{nav}{bar}{panels}</>}
    </div>
  );
});

Tabs.displayName = 'Tabs';

export default Tabs;
