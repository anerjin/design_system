import React, { forwardRef, useCallback, useRef } from 'react';
import { BadgedIcon, iconBadgeText } from './badged-icon';
import { useActiveIndicator } from './motion';
import { cx, type Size } from './utils';

const SIZE: Record<Size, string> = {
  xs: 'nw-dock--xs',
  sm: 'nw-dock--sm',
  md: 'nw-dock--md',
  lg: 'nw-dock--lg',
  xl: 'nw-dock--xl',
};

/** 모양 — 화면 아래에 붙은 막대 · 가장자리에서 떠 있는 알약 */
export type DockVariant = 'bar' | 'floating';

/** 아이콘 아래 글자 — 늘 · 현재 항목만 · 숨김(화면 읽기에는 남는다) */
export type DockLabels = 'always' | 'active' | 'none';

const VARIANT: Record<DockVariant, string> = {
  bar: 'nw-dock--bar',
  floating: 'nw-dock--floating',
};

const LABELS: Record<DockLabels, string> = {
  always: 'nw-dock--labels-always',
  active: 'nw-dock--labels-active',
  none: 'nw-dock--labels-none',
};

export interface DockItem {
  /** 고유 식별자 */
  id: string;

  /** 아이콘 */
  icon: React.ReactNode;

  /** 아이콘 아래 글자 */
  label?: React.ReactNode;

  /** 현재 위치로 강조 */
  active?: boolean;

  /** 클릭 핸들러 */
  onClick?: () => void;

  /**
   * 아이콘 모서리 표시 — 수 > 0이면 개수(99+), `true`면 점. 0 · `false`면 없다.
   * 새로 나타나면 튀어나온다(Indicator).
   */
  badge?: number | boolean;

  /**
   * 표시를 읽어 줄 문구(보이는 숫자는 낭독기에서 숨긴다)
   * @default 수면 'N개', 점이면 '새 소식 있음'
   */
  badgeLabel?: string;

  /** 주면 링크(`<a href>`)로 그린다 — 화면 이동이 주소로 되는 앱 */
  href?: string;
  /**
   * 가운데의 주요 동작(새 글 · 올리기) — 주요 색 원 안의 아이콘. 글자는 화면 읽기에만 남는다
   * @default false
   */
  primary?: boolean;
}

export interface DockProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 항목 목록 */
  items: DockItem[];

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 모양. floating은 가장자리에서 떠 있는 알약(그림자, 가운데 정렬, 최대 28rem)
   * @default 'bar'
   */
  variant?: DockVariant;

  /**
   * 아이콘 아래 글자. active는 현재 항목만 보이고(나타날 때 떠오름), none은 모두 숨긴다 — 둘 다 화면 읽기에는 남는다
   * @default 'always'
   */
  labels?: DockLabels;
}

/**
 * NEOWAVE Dock — `nw-dock`
 *
 * 화면 아래에 고정되는 모바일용 탭바다. `position: fixed`가 이미 들어 있으므로
 * 본문 아래쪽에 그만큼 여백을 줘야 가려지지 않는다.
 * 항목에 `badge`(개수 · 점)를 달 수 있고, `href`를 주면 링크로 그린다.
 * 가운데 주요 동작은 `primary` 항목, 떠 있는 알약은 `variant="floating"`, 글자 줄이기는 `labels`.
 *
 * @example
 * ```tsx
 * <Dock
 *   items={[
 *     { id: 'home', icon: <Icon name="house" size="1em"  />, label: '홈', active: true },
 *     { id: 'search', icon: <Icon name="search" size="1em"  />, label: '검색' },
 *   ]}
 * />
 * ```
 */
export const Dock = forwardRef<HTMLDivElement, DockProps>(({
  items,
  size = 'md',
  variant = 'bar',
  labels = 'always',
  className,
  ...props
}, ref) => {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // 현재 항목 표시 막대가 항목 사이를 미끄러진다 (dock.css의 ::before)
  const activeId = items.find((item) => item.active)?.id;
  useActiveIndicator(innerRef, { active: '.nw-dock__item.is-active', deps: [activeId, size] });

  return (
    <div ref={setRefs} className={cx('nw-dock', SIZE[size], VARIANT[variant], LABELS[labels], className)} {...props}>
      {items.map((item) => {
        const badgeText = iconBadgeText(item.badge, item.badgeLabel);
        const content = (
          <>
            {item.primary ? (
              <span className="nw-dock__primary">{item.icon}</span>
            ) : item.badge === undefined ? (
              item.icon
            ) : (
              <BadgedIcon icon={item.icon} badge={item.badge} />
            )}
            {item.label && <span className="nw-dock__label">{item.label}</span>}
            {badgeText && <span className="nw-sr-only">{`, ${badgeText}`}</span>}
          </>
        );
        const shared = {
          className: cx('nw-dock__item', item.active && 'is-active', item.primary && 'nw-dock__item--primary'),
          'aria-current': item.active ? ('page' as const) : undefined,
          onClick: item.onClick,
        };
        return item.href !== undefined ? (
          <a key={item.id} href={item.href} {...shared}>
            {content}
          </a>
        ) : (
          <button key={item.id} type="button" {...shared}>
            {content}
          </button>
        );
      })}
    </div>
  );
});

Dock.displayName = 'Dock';

export default Dock;
