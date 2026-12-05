import React, { forwardRef } from 'react';
import { KbdGroup } from './Kbd';
import { cx } from './utils';

export type ShortcutListSize = 'sm' | 'md';
export type ShortcutListTitleTag = 'h2' | 'h3' | 'h4' | 'p';

const SIZE: Record<ShortcutListSize, string> = {
  sm: 'nw-shortcut-list--sm',
  md: 'nw-shortcut-list--md',
};

/** 키 하나(`'K'`) 또는 함께 누르는 조합(`['Ctrl', 'K']`) */
export type ShortcutCombo = string | readonly string[];

export interface ShortcutItem {
  /** 하는 일 — "명령 팔레트 열기" */
  label: React.ReactNode;
  /** 누를 키. 항목 하나가 대안 하나다 — `['←', '→']`는 둘 중 하나, `[['Ctrl', 'K']]`는 함께 */
  keys: readonly ShortcutCombo[];
  /**
   * 이 항목의 키 사이 문구. 대안이 아닐 때 — 차례로 누름(`'다음'`), 키마다 다른 동작(`'·'`)
   * @default orLabel
   */
  between?: React.ReactNode;
}

export interface ShortcutGroup {
  /** 묶음 이름 — "재생", "편집" */
  title: React.ReactNode;
  items: readonly ShortcutItem[];
}

export interface ShortcutListProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 묶음 없이 한 목록일 때 */
  items?: readonly ShortcutItem[];
  /** 묶음별 목록. 넓으면 여러 칸으로 흐른다 */
  groups?: readonly ShortcutGroup[];
  /**
   * 묶음 제목 요소
   * @default 'h3'
   */
  groupTitleAs?: ShortcutListTitleTag;
  /**
   * 크기 — sm은 좁은 패널·사이드바
   * @default 'md'
   */
  size?: ShortcutListSize;
  /**
   * 대안 키 사이 문구(스크린리더도 읽는다)
   * @default '또는'
   */
  orLabel?: React.ReactNode;
}

function Keys({ keys, size, orLabel }: { keys: readonly ShortcutCombo[]; size: ShortcutListSize; orLabel: React.ReactNode }) {
  return (
    <>
      {keys.map((combo, index) => (
        <React.Fragment key={index}>
          {index > 0 && <span className="nw-shortcut-list__or">{orLabel}</span>}
          <KbdGroup keys={typeof combo === 'string' ? [combo] : [...combo]} size={size === 'sm' ? 'xs' : 'sm'} />
        </React.Fragment>
      ))}
    </>
  );
}

function Rows({ items, size, orLabel }: { items: readonly ShortcutItem[]; size: ShortcutListSize; orLabel: React.ReactNode }) {
  return (
    <dl className="nw-shortcut-list__items">
      {items.map((item, index) => (
        <div key={index} className="nw-shortcut-list__row">
          <dt className="nw-shortcut-list__label">{item.label}</dt>
          <dd className="nw-shortcut-list__keys">
            <Keys keys={item.keys} size={size} orLabel={item.between ?? orLabel} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * NEOWAVE ShortcutList — `nw-shortcut-list`
 *
 * 키보드 단축키 안내 목록. 하는 일(왼쪽)과 키(오른쪽)를 `<dl>`로 짝짓고, 묶음이 있으면 넓은 폭에서
 * 여러 칸으로 흐른다. 대안 키는 '또는'으로 잇는다. 보통 `Modal` 안이나 도움말 패널에 둔다.
 * 나타날 때 줄이 차례로 떠오른다(reduced motion에서는 정지).
 *
 * @example
 * ```tsx
 * <ShortcutList
 *   groups={[
 *     { title: '일반', items: [{ label: '명령 팔레트', keys: [['Ctrl', 'K']] }, { label: '도움말', keys: ['?'] }] },
 *     { title: '재생', items: [{ label: '5초 이동', keys: ['←', '→'] }] },
 *   ]}
 * />
 * ```
 */
export const ShortcutList = forwardRef<HTMLDivElement, ShortcutListProps>(
  ({ items, groups, groupTitleAs: Title = 'h3', size = 'md', orLabel = '또는', className, ...props }, ref) => (
    <div ref={ref} className={cx('nw-shortcut-list', SIZE[size], className)} {...props}>
      {items && items.length > 0 && <Rows items={items} size={size} orLabel={orLabel} />}
      {groups?.map((group, index) => (
        <section key={index} className="nw-shortcut-list__group" style={{ '--i': index } as React.CSSProperties}>
          <Title className="nw-shortcut-list__title">{group.title}</Title>
          <Rows items={group.items} size={size} orLabel={orLabel} />
        </section>
      ))}
    </div>
  ),
);

ShortcutList.displayName = 'ShortcutList';

export default ShortcutList;
