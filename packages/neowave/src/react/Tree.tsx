import React, { forwardRef, useId, useMemo, useRef, useState } from 'react';
import { cx } from './utils';
import { Icon } from './Icon';
import { ContextMenu, ContextMenuTrigger } from './ContextMenu';

export interface TreeNode {
  /** 트리 안에서 고유한 값. 펼침·선택 상태와 `data-node-id`에 쓰인다 */
  id: string;

  /** 이름. 기본 표시이자 접근성 이름(`aria-label`)이고 글자 입력 이동(type-ahead)의 기준이다 — 상태는 description으로 */
  label: string;

  /** 이름 앞 아이콘 (예: `<Icon name="folder" size={16} />`) */
  icon?: React.ReactNode;

  /** 하위 노드. 배열이 있으면(비어 있어도 — 빈 폴더) 펼칠 수 있는 노드다 */
  children?: readonly TreeNode[];

  /** 화면 낭독기에 덧붙여 읽을 상태(`aria-description`) — 예: "저장 안 됨, 수정됨" */
  description?: string;

  /** 고르거나 펼칠 수 없다. 방향키로는 지나간다(화면 낭독기가 읽을 수 있게) */
  disabled?: boolean;
}

export type TreeSize = 'sm' | 'md';

/** 'all': 모든 노드를 고른다 · 'leaves': 끝 노드만 고르고, 하위가 있는 노드는 누르면 펼친다(파일 탐색기) */
export type TreeSelectable = 'all' | 'leaves';

/** renderLabel·actions·contextMenu가 받는 행 상태 */
export interface TreeItemState {
  /** 1부터 시작하는 깊이 */
  level: number;
  hasChildren: boolean;
  expanded: boolean;
  selected: boolean;
  disabled: boolean;
}

export interface TreeExpandedChange {
  /** 바뀐 노드 (`*`로 형제를 한꺼번에 펼치면 여럿) */
  ids: string[];
  expanded: boolean;
}

export interface TreeProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children' | 'defaultValue' | 'contextMenu'> {
  /** 노드 목록 */
  items: readonly TreeNode[];

  /** 펼친 노드 id (제어) */
  expanded?: readonly string[] | ReadonlySet<string>;

  /** 처음 펼쳐 둘 노드 id (비제어) */
  defaultExpanded?: readonly string[];

  /** 펼침이 바뀔 때 — 새 목록 전체와 이번에 바뀐 노드 */
  onExpandedChange?: (expanded: string[], change: TreeExpandedChange) => void;

  /** 선택된 노드 id (제어). `null`이면 선택 없음 */
  selected?: string | null;

  /** 처음 선택된 노드 id (비제어) */
  defaultSelected?: string | null;

  /** 노드를 고를 때 — 클릭, Enter, Space. `event`로 어떻게 골랐는지 구분할 수 있다 */
  onSelect?: (id: string, node: TreeNode, event: React.SyntheticEvent) => void;

  /** 노드를 "연다" — Enter와 더블클릭. onSelect 다음에 불린다(예: 편집기로 포커스 옮기기) */
  onActivate?: (id: string, node: TreeNode, event: React.SyntheticEvent) => void;

  /**
   * 고를 수 있는 노드
   * @default 'all'
   */
  selectable?: TreeSelectable;

  /**
   * 이름 자리를 바꾼다 — 이름 바꾸기 입력, 저장 안 됨 점, 변경 상태 글자 등.
   * 기본은 `<span className="nw-tree__text">{node.label}</span>`(한 줄 말줄임). 자리는 가로 flex다
   */
  renderLabel?: (node: TreeNode, state: TreeItemState) => React.ReactNode;

  /**
   * 행 오른쪽 버튼 자리. 마우스 포인터에서는 hover·포커스일 때만 보인다.
   * 마우스 지름길이라 낭독기에는 숨기므로(`aria-hidden`) 버튼에 `tabIndex={-1}`을 주고,
   * 같은 명령을 contextMenu에도 둔다(키보드는 Shift+F10으로 메뉴를 연다)
   */
  actions?: (node: TreeNode, state: TreeItemState) => React.ReactNode;

  /** 행 우클릭·Shift+F10 메뉴. `<ContextMenuContent>…</ContextMenuContent>`를 돌려준다 */
  contextMenu?: (node: TreeNode, state: TreeItemState) => React.ReactNode;

  /**
   * 들여쓰기 안내선
   * @default false
   */
  guides?: boolean;

  /**
   * 크기 (행 높이 24 / 32px, 들여쓰기 12 / 16px)
   * @default 'md'
   */
  size?: TreeSize;
}

const SIZE: Record<TreeSize, string> = {
  sm: 'nw-tree--sm',
  md: 'nw-tree--md',
};

/** 글자 입력 이동: 이 시간 안에 친 글자는 이어 붙여 찾는다 */
const TYPEAHEAD_MS = 500;
/** 새로 보이는 행의 순차 진입은 이 개수까지만 늦춘다 */
const STAGGER_CAP = 12;

interface Row {
  node: TreeNode;
  level: number;
  parentId: string | null;
}

/** 펼칠 수 있는 노드 — children 배열이 있으면(비어 있어도) */
const hasKids = (node: TreeNode) => node.children !== undefined;

/**
 * NEOWAVE Tree — `nw-tree`
 *
 * 데이터(`items`)로 그리는 WAI-ARIA tree. 포커스는 roving tabindex(트리 전체가 Tab 한 번)이고
 * ↑↓ 이동, → 펼침·첫 자식, ← 접힘·부모, Home·End, Enter·Space 선택, `*` 형제 모두 펼침, 글자 입력 이동을 지원한다.
 * 펼침·선택은 제어/비제어 둘 다 된다. 사용처마다 다른 것은 renderLabel·actions·contextMenu 슬롯으로 받는다.
 * 각 행(`role="treeitem"`)에는 `data-node-id`가 있어 바깥에서 특정 행에 포커스를 줄 수 있다.
 *
 * @example
 * ```tsx
 * <Tree
 *   aria-label="파일"
 *   items={[{ id: 'src', label: 'src', children: [{ id: 'src/App.tsx', label: 'App.tsx' }] }]}
 *   defaultExpanded={['src']}
 *   selectable="leaves"
 *   onSelect={(id) => open(id)}
 * />
 * ```
 */
export const Tree = forwardRef<HTMLDivElement, TreeProps>(({
  items,
  expanded,
  defaultExpanded,
  onExpandedChange,
  selected,
  defaultSelected = null,
  onSelect,
  onActivate,
  selectable = 'all',
  renderLabel,
  actions,
  contextMenu,
  guides = false,
  size = 'md',
  className,
  ...props
}, ref) => {
  const baseId = useId();
  const [innerExpanded, setInnerExpanded] = useState<ReadonlySet<string>>(() => new Set(defaultExpanded ?? []));
  const [innerSelected, setInnerSelected] = useState<string | null>(defaultSelected);
  const [focusId, setFocusId] = useState<string | null>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  // 한 번이라도 펼친 노드는 하위를 계속 그려 둔다 — 다시 접을 때도 높이 모션이 보이게
  const opened = useRef(new Set<string>());
  const typeahead = useRef({ text: '', at: 0 });

  const expandedSet = useMemo<ReadonlySet<string>>(
    () => (expanded !== undefined ? new Set(expanded) : innerExpanded),
    [expanded, innerExpanded],
  );
  const selectedId = selected !== undefined ? selected : innerSelected;

  // 화면에 보이는 행(펼친 노드의 하위만) — 키보드 이동의 순서
  const rows = useMemo(() => {
    const list: Row[] = [];
    const walk = (nodes: readonly TreeNode[], level: number, parentId: string | null) => {
      nodes.forEach((node) => {
        list.push({ node, level, parentId });
        if (hasKids(node) && expandedSet.has(node.id)) walk(node.children!, level + 1, node.id);
      });
    };
    walk(items, 1, null);
    return list;
  }, [items, expandedSet]);

  /** 고를 수 있는 종류의 노드(비활성이어도) — aria-selected를 단다 */
  const selectableKind = (node: TreeNode) => selectable === 'all' || !hasKids(node);
  const canSelect = (node: TreeNode) => !node.disabled && selectableKind(node);
  const rowOf = useMemo(() => new Map(rows.map((row) => [row.node.id, row])), [rows]);

  // Tab으로 들어오는 행: 마지막 포커스 → 선택된 행 → 첫 행
  const tabStop =
    (focusId !== null && rows.some((row) => row.node.id === focusId) && focusId) ||
    (selectedId !== null && rows.some((row) => row.node.id === selectedId) && selectedId) ||
    rows[0]?.node.id;

  const setExpanded = (ids: string[], open: boolean) => {
    const changed = ids.filter((id) => expandedSet.has(id) !== open);
    if (!changed.length) return;
    const next = new Set(expandedSet);
    changed.forEach((id) => (open ? next.add(id) : next.delete(id)));
    if (expanded === undefined) setInnerExpanded(next);
    onExpandedChange?.([...next], { ids: changed, expanded: open });
  };

  const choose = (node: TreeNode, event: React.SyntheticEvent, activate: boolean) => {
    if (selected === undefined) setInnerSelected(node.id);
    onSelect?.(node.id, node, event);
    if (activate) onActivate?.(node.id, node, event);
  };

  const focusRow = (id: string | undefined) => {
    if (!id) return;
    setFocusId(id);
    const element = elements.current.get(id);
    element?.focus();
    element?.scrollIntoView?.({ block: 'nearest' });
  };

  const onKey = (event: React.KeyboardEvent<HTMLElement>, row: Row) => {
    // 행 안의 입력(이름 바꾸기 등)과 버튼에서 온 키는 그대로 둔다
    if (event.target !== event.currentTarget || event.nativeEvent.isComposing) return;
    const { node } = row;
    const index = rows.indexOf(row);
    const kids = hasKids(node);
    const open = kids && expandedSet.has(node.id);
    let target: string | undefined;
    switch (event.key) {
      case 'ArrowDown':
        target = rows[index + 1]?.node.id;
        break;
      case 'ArrowUp':
        target = rows[index - 1]?.node.id;
        break;
      case 'Home':
        target = rows[0]?.node.id;
        break;
      case 'End':
        target = rows[rows.length - 1]?.node.id;
        break;
      case 'ArrowRight':
        if (kids && !open && !node.disabled) setExpanded([node.id], true);
        else if (open) target = rows[index + 1]?.node.id;
        break;
      case 'ArrowLeft':
        if (open && !node.disabled) setExpanded([node.id], false);
        else target = row.parentId ?? undefined;
        break;
      case 'Enter':
        if (canSelect(node)) choose(node, event, true);
        else if (kids && !node.disabled) setExpanded([node.id], !open);
        break;
      case ' ':
        if (canSelect(node)) choose(node, event, false);
        else if (kids && !node.disabled) setExpanded([node.id], !open);
        break;
      case '*': {
        const siblings = rows.filter((item) => item.parentId === row.parentId && hasKids(item.node) && !item.node.disabled);
        setExpanded(siblings.map((item) => item.node.id), true);
        break;
      }
      default: {
        if (event.key.length !== 1 || !/\S/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
        const now = Date.now();
        const state = typeahead.current;
        state.text = now - state.at > TYPEAHEAD_MS ? event.key : state.text + event.key;
        state.at = now;
        const needle = state.text.toLocaleLowerCase();
        // 한 글자면 다음 행부터(같은 글자로 돌아가며), 이어 치는 중이면 지금 행부터 찾는다
        const start = needle.length === 1 ? index + 1 : index;
        const order = [...rows.slice(start), ...rows.slice(0, start)];
        target = order.find((item) => item.node.label.toLocaleLowerCase().startsWith(needle))?.node.id;
        if (!target) return;
      }
    }
    event.preventDefault();
    if (target) focusRow(target);
  };

  const onRowClick = (event: React.MouseEvent<HTMLElement>, node: TreeNode) => {
    // 행 안의 입력·버튼을 누른 것은 행을 고른 것이 아니다
    const control = (event.target as HTMLElement).closest('input, textarea, select, button, a, [role="button"], [contenteditable="true"]');
    if (control && control !== event.currentTarget && event.currentTarget.contains(control)) return;
    if (node.disabled) return;
    if (canSelect(node)) choose(node, event, false);
    else if (hasKids(node)) setExpanded([node.id], !expandedSet.has(node.id));
  };

  const renderNodes = (nodes: readonly TreeNode[], level: number, parentId: string | null): React.ReactNode =>
    nodes.map((node, index) => {
      const kids = hasKids(node);
      const open = kids && expandedSet.has(node.id);
      if (open) opened.current.add(node.id);
      const state: TreeItemState = {
        level,
        hasChildren: kids,
        expanded: open,
        selected: selectedId === node.id,
        disabled: !!node.disabled,
      };
      const row: Row = rowOf.get(node.id) ?? { node, level, parentId };
      const groupId = `${baseId}-${node.id}-group`;
      const itemProps = {
        ref: (element: HTMLElement | null) => {
          if (element) elements.current.set(node.id, element);
          else elements.current.delete(node.id);
        },
        role: 'treeitem',
        // 이름은 label로 고정한다 — renderLabel·actions에 든 입력·버튼 이름이 행 이름에 섞이지 않게
        'aria-label': node.label,
        className: 'nw-tree__item',
        'data-node-id': node.id,
        'aria-level': level,
        'aria-setsize': nodes.length,
        'aria-posinset': index + 1,
        'aria-expanded': kids ? open : undefined,
        'aria-selected': selectableKind(node) ? state.selected : undefined,
        'aria-disabled': node.disabled || undefined,
        'aria-description': node.description || undefined,
        'aria-owns': kids && opened.current.has(node.id) ? groupId : undefined,
        tabIndex: node.id === tabStop ? 0 : -1,
        style: { '--_level': level - 1, '--_i': Math.min(index, STAGGER_CAP) } as React.CSSProperties,
        onClick: (event: React.MouseEvent<HTMLElement>) => onRowClick(event, node),
        onDoubleClick: (event: React.MouseEvent<HTMLElement>) => {
          if (canSelect(node)) onActivate?.(node.id, node, event);
        },
        onFocus: (event: React.FocusEvent<HTMLElement>) => {
          if (event.target === event.currentTarget) setFocusId(node.id);
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => onKey(event, row),
      };
      const content = (
        <>
          <span
            className="nw-tree__toggle"
            data-leaf={!kids || undefined}
            aria-hidden="true"
            onClick={(event) => {
              if (!kids) return;
              event.stopPropagation();
              if (!node.disabled) setExpanded([node.id], !open);
            }}
          >
            {kids && <Icon name="chevron-right" size={14} />}
          </span>
          {node.icon && <span className="nw-tree__icon">{node.icon}</span>}
          <span className="nw-tree__label">
            {renderLabel ? renderLabel(node, state) : <span className="nw-tree__text">{node.label}</span>}
          </span>
          {/* 마우스 지름길이라 낭독기에는 숨긴다(행 이름에 버튼 이름이 섞이지 않게). 같은 명령은 contextMenu에 */}
          {actions && (
            <span className="nw-tree__actions" aria-hidden="true">
              {actions(node, state)}
            </span>
          )}
        </>
      );
      return (
        <div key={node.id} role="none" className="nw-tree__node">
          {contextMenu ? (
            <ContextMenu>
              <ContextMenuTrigger {...itemProps}>{content}</ContextMenuTrigger>
              {contextMenu(node, state)}
            </ContextMenu>
          ) : (
            <div {...itemProps}>{content}</div>
          )}
          {kids && opened.current.has(node.id) && (
            <div
              id={groupId}
              role="group"
              className={cx('nw-tree__group', open && 'is-open')}
              style={{ '--_level': level - 1 } as React.CSSProperties}
            >
              <div role="none" className="nw-tree__group-inner">
                {renderNodes(node.children!, level + 1, node.id)}
              </div>
            </div>
          )}
        </div>
      );
    });

  return (
    <div
      ref={ref}
      role="tree"
      className={cx('nw-tree', SIZE[size], guides && 'nw-tree--guides', className)}
      {...props}
    >
      {renderNodes(items, 1, null)}
    </div>
  );
});

Tree.displayName = 'Tree';

export default Tree;
