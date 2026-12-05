import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  EmptyState,
  Button,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  Icon,
  Input,
  Tooltip,
  Tree,
  type TreeNode,
} from '@neowave/core';
import {
  basename,
  buildTree,
  dirname,
  type ChangeStatus,
  type ProblemSeverity,
  type TreeNode as FileNode,
} from './code-editor-model';
import { FileIcon } from './code-editor-parts';

type Editing = { kind: 'rename' | 'file' | 'folder'; target: string; value: string; error: string } | null;

export interface ExplorerProps {
  projectName: string;
  files: string[];
  folders: string[];
  activePath: string | null;
  dirty: Set<string>;
  status: Map<string, ChangeStatus>;
  /** Worst problem per file */
  problems: Map<string, ProblemSeverity>;
  expanded: Set<string>;
  onToggleFolder: (path: string, open?: boolean) => void;
  onCollapseAll: () => void;
  /** `focusEditor`: Enter / double click move focus into the editor */
  onOpen: (path: string, focusEditor: boolean) => void;
  /** Returns an error message, or '' when created */
  onCreate: (parent: string, name: string, kind: 'file' | 'folder') => string;
  /** Returns an error message, or '' when renamed */
  onRename: (path: string, name: string) => string;
  onDelete: (path: string, folder: boolean) => void;
  onCopyPath: (path: string) => void;
  /** Focus this row (reveal in explorer); bump `tick` to repeat */
  reveal: { path: string; tick: number } | null;
}

const STATUS_LETTER: Record<ChangeStatus, string> = { modified: 'M', added: 'A', deleted: 'D' };
const STATUS_LABEL: Record<ChangeStatus, string> = { modified: '수정됨', added: '추가됨', deleted: '삭제됨' };
const PROBLEM_LABEL: Record<ProblemSeverity, string> = { error: '오류 있음', warning: '경고 있음', info: '메모 있음' };

/** The row that holds the name field of a new file or folder (never a real path: paths have no NUL) */
const NEW_ID = '\u0000new';

/**
 * Explorer — the project's files in a core `Tree` (`selectable="leaves"`: folders open on click).
 * The tree owns arrows, Home/End, type-ahead and roving focus; this view adds F2 / Delete, the name field
 * (renderLabel), the unsaved dot and change letter, and the row menu (contextMenu).
 */
export function Explorer(props: ExplorerProps) {
  const {
    projectName,
    files,
    folders,
    activePath,
    dirty,
    status,
    problems,
    expanded,
    onToggleFolder,
    onCollapseAll,
    onOpen,
    onCreate,
    onRename,
    onDelete,
    onCopyPath,
    reveal,
  } = props;
  const baseId = useId();
  const [editing, setEditing] = useState<Editing>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<string | null>(null);

  const tree = useMemo(() => buildTree(files, folders), [files, folders]);

  /** Focus a row by path; false when it is not rendered (yet) */
  const focusRow = (path: string) => {
    const element = treeRef.current?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(path)}"]`);
    if (!element) return false;
    element.focus();
    element.scrollIntoView({ block: 'nearest' });
    return true;
  };

  // focus after the tree re-rendered (rename, create, reveal)
  useEffect(() => {
    const path = pendingFocus.current;
    if (path && focusRow(path)) pendingFocus.current = null;
  });

  useEffect(() => {
    if (!reveal) return;
    pendingFocus.current = reveal.path;
    // the row may not exist yet (ancestors expanding) — the effect above retries on the next render
    requestAnimationFrame(() => {
      if (pendingFocus.current === reveal.path && focusRow(reveal.path)) pendingFocus.current = null;
    });
  }, [reveal]);

  const startCreate = (parent: string, kind: 'file' | 'folder') => {
    if (parent) onToggleFolder(parent, true);
    setEditing({ kind, target: parent, value: '', error: '' });
  };
  const startRename = (path: string) => setEditing({ kind: 'rename', target: path, value: basename(path), error: '' });

  const commit = (fromBlur = false) => {
    if (!editing) return;
    const value = editing.value.trim();
    if (editing.kind === 'rename' && value === basename(editing.target)) {
      setEditing(null);
      if (!fromBlur) pendingFocus.current = editing.target;
      return;
    }
    if (!value) {
      setEditing(null);
      return;
    }
    const error =
      editing.kind === 'rename' ? onRename(editing.target, value) : onCreate(editing.target, value, editing.kind);
    if (error) {
      if (fromBlur) setEditing(null);
      else setEditing({ ...editing, error });
      return;
    }
    const next =
      editing.kind === 'rename'
        ? (dirname(editing.target) ? `${dirname(editing.target)}/` : '') + value
        : (editing.target ? `${editing.target}/` : '') + value;
    setEditing(null);
    if (!fromBlur && editing.kind !== 'file') pendingFocus.current = next;
  };

  const cancel = () => {
    if (!editing) return;
    const back = editing.kind === 'rename' ? editing.target : editing.target || activePath;
    setEditing(null);
    if (back) pendingFocus.current = back;
  };

  const creating = editing && editing.kind !== 'rename' ? editing : null;
  const folderIcon = (open: boolean) => <Icon name={open ? 'folder-open' : 'folder'} size={16} />;

  const toItems = (nodes: FileNode[], parent: string): TreeNode[] => {
    const list = nodes.map<TreeNode>((node) => {
      const change = status.get(node.path);
      const problem = problems.get(node.path);
      const extra = [dirty.has(node.path) ? '저장 안 됨' : '', change ? STATUS_LABEL[change] : '', problem ? PROBLEM_LABEL[problem] : '']
        .filter(Boolean)
        .join(', ');
      return {
        id: node.path,
        label: node.name,
        icon: node.folder ? folderIcon(expanded.has(node.path)) : <FileIcon path={node.path} />,
        description: extra || undefined,
        children: node.folder ? toItems(node.children, node.path) : undefined,
      };
    });
    if (creating?.target !== parent) return list;
    const field: TreeNode = {
      id: NEW_ID,
      label: '',
      icon: creating.kind === 'folder' ? folderIcon(false) : <FileIcon path={creating.value || 'file'} />,
    };
    return [field, ...list];
  };
  const items = toItems(tree, '');

  const nameField = (kind: 'rename' | 'file' | 'folder', path: string) => {
    const errorId = `${baseId}-edit-error`;
    return (
      <span className="code-editor-tree-edit-field">
        <Input
          size="xs"
          autoFocus
          value={editing?.value ?? ''}
          aria-label={kind === 'rename' ? `${basename(path)} 새 이름` : kind === 'file' ? '새 파일 이름' : '새 폴더 이름'}
          placeholder={kind === 'folder' ? '폴더 이름' : '파일 이름 (예: Button.tsx)'}
          color={editing?.error ? 'error' : undefined}
          aria-invalid={editing?.error ? true : undefined}
          aria-describedby={editing?.error ? errorId : undefined}
          onFocus={(event) => {
            if (kind !== 'rename') return;
            const dot = event.target.value.lastIndexOf('.');
            event.target.setSelectionRange(0, dot > 0 ? dot : event.target.value.length);
          }}
          onChange={(event) => editing && setEditing({ ...editing, value: event.target.value, error: '' })}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              commit();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              cancel();
            }
          }}
          onBlur={() => commit(true)}
        />
        {editing?.error && (
          <span id={errorId} className="code-editor-tree-error" role="alert">
            {editing.error}
          </span>
        )}
      </span>
    );
  };

  const renderLabel = (node: TreeNode): ReactNode => {
    if (node.id === NEW_ID && creating) return nameField(creating.kind, creating.target);
    if (editing?.kind === 'rename' && editing.target === node.id) return nameField('rename', node.id);
    const change = status.get(node.id);
    return (
      <>
        <span className="nw-tree__text code-editor-tree-name" data-change={change} data-problem={problems.get(node.id)}>
          {node.label}
        </span>
        {dirty.has(node.id) && <span className="code-editor-dirty-dot" aria-hidden="true" />}
        {change && !node.children && (
          <span className="code-editor-tree-status" data-change={change} aria-hidden="true">
            {STATUS_LETTER[change]}
          </span>
        )}
      </>
    );
  };

  const rowMenu = (node: TreeNode) => {
    if (node.id === NEW_ID || (editing?.kind === 'rename' && editing.target === node.id)) return null;
    const folder = node.children !== undefined;
    const folderOf = folder ? node.id : dirname(node.id);
    return (
      <ContextMenuContent className="code-editor-menu">
        {!folder && (
          <ContextMenuItem onClick={() => onOpen(node.id, true)}>
            <Icon name="external-link" size={16} />
            열기
          </ContextMenuItem>
        )}
        <ContextMenuItem onClick={() => startCreate(folderOf, 'file')}>
          <Icon name="plus" size={16} />새 파일…
        </ContextMenuItem>
        <ContextMenuItem onClick={() => startCreate(folderOf, 'folder')}>
          <Icon name="folder" size={16} />새 폴더…
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => startRename(node.id)}>
          <Icon name="pencil" size={16} />
          이름 바꾸기
          <ContextMenuShortcut>F2</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onClick={() => onCopyPath(node.id)}>
          <Icon name="copy" size={16} />
          경로 복사
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onClick={() => onDelete(node.id, folder)}>
          <Icon name="trash-2" size={16} />
          삭제
          <ContextMenuShortcut>Delete</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    );
  };

  // F2 and Delete on a row (the tree handles the navigation keys first)
  const extraKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const row = event.target as HTMLElement;
    const path = row.getAttribute('role') === 'treeitem' ? row.dataset.nodeId : undefined;
    if (!path || path === NEW_ID) return;
    if (event.key === 'F2') startRename(path);
    else if (event.key === 'Delete') onDelete(path, row.hasAttribute('aria-expanded'));
    else return;
    event.preventDefault();
  };

  const treeLabel = `${baseId}-label`;
  return (
    <section className="code-editor-view" aria-labelledby={treeLabel}>
      <header className="code-editor-view-head">
        <h2 id={treeLabel} className="code-editor-view-title">
          {projectName}
        </h2>
        <span className="code-editor-view-actions">
          <Tooltip content="새 파일" placement="bottom">
            <Button size="xs" variant="ghost" shape="square" aria-label="새 파일" onClick={() => startCreate(activePath ? dirname(activePath) : '', 'file')}>
              <Icon name="plus" size={14} />
            </Button>
          </Tooltip>
          <Tooltip content="새 폴더" placement="bottom">
            <Button size="xs" variant="ghost" shape="square" aria-label="새 폴더" onClick={() => startCreate(activePath ? dirname(activePath) : '', 'folder')}>
              <Icon name="folder" size={14} />
            </Button>
          </Tooltip>
          <Tooltip content="모두 접기" placement="bottom">
            <Button size="xs" variant="ghost" shape="square" aria-label="폴더 모두 접기" onClick={onCollapseAll}>
              <Icon name="chevrons-left" size={14} />
            </Button>
          </Tooltip>
        </span>
      </header>
      <div className="code-editor-view-scroll">
        {items.length ? (
          <Tree
            ref={treeRef}
            aria-labelledby={treeLabel}
            size="sm"
            selectable="leaves"
            items={items}
            expanded={expanded}
            onExpandedChange={(_, change) => change.ids.forEach((path) => onToggleFolder(path, change.expanded))}
            selected={activePath}
            // a click or Space shows the file; Enter and double click (onActivate) also move focus into the editor
            onSelect={(path, _node, event) => {
              if (path === NEW_ID || (event.type === 'keydown' && (event as KeyboardEvent).key === 'Enter')) return;
              onOpen(path, false);
            }}
            onActivate={(path) => path !== NEW_ID && onOpen(path, true)}
            renderLabel={renderLabel}
            contextMenu={rowMenu}
            onKeyDown={extraKeys}
          />
        ) : (
          <EmptyState
            size="sm"
            description="프로젝트가 비었습니다."
            actions={
              <Button size="xs" variant="soft" leftIcon={<Icon name="plus" size={14} />} onClick={() => startCreate('', 'file')}>
                새 파일
              </Button>
            }
          />
        )}
      </div>
      <p className="code-editor-view-hint">화살표로 이동 · F2 이름 바꾸기 · Shift+F10 메뉴</p>
    </section>
  );
}
