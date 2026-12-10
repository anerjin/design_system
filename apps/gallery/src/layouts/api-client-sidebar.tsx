/** API 테스트 — 왼쪽 칸: 요청 모음(폴더 나무 · 찾기 · 메뉴)과 보낸 기록 */
import { useMemo, useRef, type KeyboardEvent, type ReactNode } from 'react';
import {
  Badge,
  Button,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  Dropdown,
  EmptyState,
  HighlightText,
  Icon,
  Input,
  Kbd,
  List,
  Tabs,
  Tree,
  type TreeNode,
} from '@neowave/core';
import { relativeTime } from '../shared/time';
import { MethodBadge } from './api-client-fields';
import { requestTitle, searchNodes, statusTone, type ApiNode, type ApiRequest, type Outcome } from './api-client-model';

export interface HistoryEntry {
  id: string;
  at: number;
  request: ApiRequest;
  /** 변수를 바꾼 주소(비밀 값은 이름으로) */
  url: string;
  outcome: Outcome;
}

export type SidebarView = 'nodes' | 'history';

export interface NodeActions {
  open: (id: string) => void;
  addRequest: (parent: string) => void;
  addFolder: (parent: string) => void;
  edit: (id: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
}

export interface ApiSidebarProps {
  view: SidebarView;
  onView: (view: SidebarView) => void;
  nodes: readonly ApiNode[];
  /** 지금 탭이 저장된 요청이면 그 id */
  activeId: string | null;
  expanded: readonly string[];
  onExpanded: (ids: string[]) => void;
  query: string;
  onQuery: (query: string) => void;
  /** 찾기 칸의 id — 단축키가 포커스를 옮긴다 */
  searchId: string;
  actions: NodeActions;
  history: readonly HistoryEntry[];
  onHistory: (entry: HistoryEntry) => void;
  onClearHistory: () => void;
  onHelp: () => void;
}

export function ApiSidebar(props: ApiSidebarProps) {
  const { view, onView, history, onHistory, onClearHistory, onHelp } = props;
  return (
    <div className="api-client-sidebar">
      <Tabs
        fill
        size="sm"
        variant="box"
        justified
        panelSpacing="sm"
        className="api-client-sidebar-tabs"
        listLabel="요청 모음과 기록"
        activeKey={view}
        onChange={(key) => onView(key as SidebarView)}
        items={[
          { key: 'nodes', label: '모음', content: view === 'nodes' && <Collection {...props} /> },
          { key: 'history', label: '기록', content: view === 'history' && <HistoryList history={history} onHistory={onHistory} onClear={onClearHistory} /> },
        ]}
      />
      <Button size="xs" variant="ghost" className="api-client-help" leftIcon={<Icon name="circle-help" size={13} />} onClick={onHelp}>
        단축키{' '}
        <Kbd size="xs" variant="outline">
          ?
        </Kbd>
      </Button>
    </div>
  );
}

function Collection({ nodes, activeId, expanded, onExpanded, query, onQuery, searchId, actions }: ApiSidebarProps) {
  const tree = useRef<HTMLDivElement>(null);
  const searching = query.trim() !== '';
  const shown = useMemo(() => searchNodes(nodes, query), [nodes, query]);
  const byId = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const open = useMemo(() => (searching ? shown.filter((node) => !node.request).map((node) => node.id) : expanded), [searching, shown, expanded]);

  const toItems = (parent: string): TreeNode[] =>
    shown
      .filter((node) => node.parent === parent)
      .map((node) => ({
        id: node.id,
        label: node.name,
        icon: node.request ? undefined : <Icon name={open.includes(node.id) ? 'folder-open' : 'folder'} size={16} />,
        children: node.request ? undefined : toItems(node.id),
      }));

  const renderLabel = (item: TreeNode): ReactNode => {
    const request = byId.get(item.id)?.request;
    return (
      <>
        {request && <MethodBadge method={request.method} />}
        <HighlightText className="nw-tree__text" text={byId.get(item.id)?.name ?? ''} query={query.trim().split(/\s+/)} />
      </>
    );
  };

  /** 지운 줄의 자리로 포커스를 옮긴다 */
  const remove = (id: string) => {
    const rows = () => [...(tree.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])];
    const index = rows().findIndex((row) => row.dataset.nodeId === id);
    actions.remove(id);
    requestAnimationFrame(() => {
      const left = rows();
      (left[Math.min(index, left.length - 1)] ?? document.getElementById(searchId))?.focus();
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const row = event.target as HTMLElement;
    const id = row.getAttribute('role') === 'treeitem' ? row.dataset.nodeId : undefined;
    if (!id) return;
    if (event.key === 'F2') actions.edit(id);
    else if (event.key === 'Delete') remove(id);
    else return;
    event.preventDefault();
  };

  const menu = ({ id }: TreeNode) => {
    const node = byId.get(id);
    if (!node) return null;
    const folder = node.request ? node.parent : node.id;
    return (
      <ContextMenuContent>
        <ContextMenuItem onClick={() => actions.addRequest(folder)}>
          <Icon name="plus" size={16} />
          {node.request ? '옆에 새 요청' : '이 폴더에 새 요청'}
        </ContextMenuItem>
        <ContextMenuItem onClick={() => actions.addFolder(folder)}>
          <Icon name="folder" size={16} />새 폴더…
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => actions.edit(id)}>
          <Icon name="pencil" size={16} />
          이름 · 폴더 바꾸기…
          <ContextMenuShortcut>F2</ContextMenuShortcut>
        </ContextMenuItem>
        {node.request && (
          <ContextMenuItem onClick={() => actions.duplicate(id)}>
            <Icon name="copy" size={16} />
            하나 더 만들기
          </ContextMenuItem>
        )}
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onClick={() => remove(id)}>
          <Icon name="trash-2" size={16} />
          지우기
          <ContextMenuShortcut>Delete</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    );
  };

  return (
    <div className="api-client-collection">
      <div className="api-client-collection-bar">
        <Input
          id={searchId}
          className="api-client-find-input"
          size="sm"
          block
          clearable
          leftIcon={<Icon name="search" size={14} />}
          placeholder="이름 · 주소 찾기"
          aria-label="요청 모음에서 찾기"
          value={query}
          onClear={() => onQuery('')}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !query || event.nativeEvent.isComposing) return;
            event.stopPropagation();
            onQuery('');
          }}
        />
        <Dropdown
          className="api-client-collection-add"
          align="end"
          trigger={
            <Button size="sm" variant="surface" shape="square" aria-label="모음에 더하기">
              <Icon name="plus" size={16} />
            </Button>
          }
          items={[
            { key: 'request', label: '새 요청', icon: <Icon name="send" size={16} />, onClick: () => actions.addRequest('') },
            { key: 'folder', label: '새 폴더', icon: <Icon name="folder" size={16} />, onClick: () => actions.addFolder('') },
          ]}
        />
      </div>
      <div className="api-client-scroll">
        {shown.length ? (
          <Tree
            ref={tree}
            aria-label="요청 모음"
            size="sm"
            selectable="leaves"
            items={toItems('')}
            expanded={open}
            onExpandedChange={(ids) => !searching && onExpanded(ids)}
            selected={activeId}
            onSelect={(id) => actions.open(id)}
            renderLabel={renderLabel}
            contextMenu={menu}
            onKeyDown={onKeyDown}
          />
        ) : searching ? (
          <EmptyState size="sm" icon={<Icon name="search-x" />} title="찾은 요청이 없어요" description="이름, 메서드, 주소로 찾을 수 있어요." />
        ) : (
          <EmptyState
            size="sm"
            icon={<Icon name="folder-open" />}
            title="저장한 요청이 없어요"
            actions={
              <Button size="sm" variant="surface" onClick={() => actions.addRequest('')}>
                새 요청
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}

const OUTCOME_LABEL: Record<Exclude<Outcome['kind'], 'response'>, string> = { timeout: '시간 초과', cancelled: '취소', failed: '못 보냄' };

function HistoryList({ history, onHistory, onClear }: { history: readonly HistoryEntry[]; onHistory: (entry: HistoryEntry) => void; onClear: () => void }) {
  if (!history.length) return <EmptyState size="sm" icon={<Icon name="history" />} title="보낸 기록이 없어요" description="요청을 보내면 답과 함께 여기에 남아요." />;
  return (
    <div className="api-client-collection">
      <div className="api-client-collection-bar">
        <span className="api-client-muted">최근 {history.length}개</span>
        <Button size="xs" variant="ghost" onClick={onClear}>
          모두 지우기
        </Button>
      </div>
      <div className="api-client-scroll">
        <List
          variant="plain"
          size="sm"
          aria-label="보낸 기록"
          items={history.map((entry) => ({
            id: entry.id,
            content: (
              <span className="api-client-history-name">
                <MethodBadge method={entry.request.method} />
                <span title={entry.url}>{requestTitle(entry.request)}</span>
              </span>
            ),
            description: relativeTime(entry.at),
            trailing:
              entry.outcome.kind === 'response' ? (
                <Badge variant="soft" color={statusTone(entry.outcome.response.status)}>
                  {entry.outcome.response.status}
                </Badge>
              ) : (
                <Badge variant="soft" color={entry.outcome.kind === 'cancelled' ? undefined : 'error'}>
                  {OUTCOME_LABEL[entry.outcome.kind]}
                </Badge>
              ),
            onClick: () => onHistory(entry),
          }))}
        />
      </div>
    </div>
  );
}
