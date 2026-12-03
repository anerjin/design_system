import React, { forwardRef, useId, useRef, useState } from 'react';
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
  content: React.ReactNode;

  /** 비활성 여부 */
  disabled?: boolean;

  /** 라벨 왼쪽 아이콘 */
  icon?: React.ReactNode;

  /** 라벨 오른쪽 뱃지 */
  badge?: React.ReactNode;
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

  /** 내용 영역에 적용할 추가 클래스 */
  contentClassName?: string;
}

/**
 * NEOWAVE Tabs — `nw-tabs`
 *
 * 활성 표시(밑줄·알약)는 탭 사이를 미끄러진다 — `useActiveIndicator`가 탭 줄에 위치를 쓰고
 * CSS `::before`가 그린다. JS 전(SSR·첫 페인트)에는 탭마다 그리는 기존 표시가 보인다.
 * 키보드는 WAI-ARIA Tabs 패턴: ←/→(RTL에서 반대)·Home·End로 이동하며 바로 선택한다.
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
  contentClassName,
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
  const baseId = useId();
  const tabId = (key: string) => `${baseId}tab-${key}`;
  const panelId = (key: string) => `${baseId}tabpanel-${key}`;

  // 새 패널이 들어오는 방향. 고른 순간(같은 커밋)에 정해야 패널의 @starting-style이 이 값을 본다.
  // 첫 렌더에는 없으므로 처음 보이는 패널은 움직이지 않는다.
  const [direction, setDirection] = useState<'next' | 'prev' | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useActiveIndicator(listRef, {
    active: '[aria-selected="true"]',
    // plain은 쉬는 동안 표시가 없고, 포인터·포커스를 따라가는 옅은 바탕만 보인다
    hover: variant === 'plain' ? '.nw-tabs__tab:not(:disabled)' : undefined,
    deps: [currentKey, items.length, variant, size, justified],
  });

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
      className={cx('nw-tabs__list', navClassName)}
      onKeyDown={onListKeyDown}
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          id={tabId(item.key)}
          aria-selected={currentKey === item.key}
          aria-controls={panelId(item.key)}
          tabIndex={currentKey === item.key ? 0 : -1}
          disabled={item.disabled}
          className={cx('nw-tabs__tab', currentKey === item.key && 'is-active')}
          onClick={() => !item.disabled && select(item.key)}
        >
          {item.icon && <span className="nw-tabs__icon">{item.icon}</span>}
          {item.label}
          {item.badge && <span className="nw-tabs__badge">{item.badge}</span>}
        </button>
      ))}
    </div>
  );

  const panels = (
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
        justified && 'nw-tabs--justified',
        className,
      )}
      data-direction={direction ?? undefined}
      {...props}
    >
      {placement === 'bottom' ? <>{panels}{nav}</> : <>{nav}{panels}</>}
    </div>
  );
});

Tabs.displayName = 'Tabs';

export default Tabs;
