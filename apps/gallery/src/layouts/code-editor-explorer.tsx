import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
  Icon,
  Input,
  Tooltip,
} from '@neowave/core';
import {
  basename,
  buildTree,
  dirname,
  flattenTree,
  type ChangeStatus,
  type ProblemSeverity,
  type TreeRow,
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
  const [focusId, setFocusId] = useState<string | null>(activePath);
  const [editing, setEditing] = useState<Editing>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const pendingFocus = useRef<string | null>(null);

  const tree = useMemo(() => buildTree(files, folders), [files, folders]);
  const rows = useMemo(() => flattenTree(tree, expanded), [tree, expanded]);
  const current = rows.some((row) => row.node.path === focusId)
    ? focusId
    : (rows.find((row) => row.node.path === activePath)?.node.path ?? rows[0]?.node.path ?? null);

  // focus after the tree re-rendered (rename, create, reveal)
  useEffect(() => {
    const path = pendingFocus.current;
    if (!path) return;
    const element = items.current.get(path);
    if (element) {
      pendingFocus.current = null;
      element.focus();
      element.scrollIntoView({ block: 'nearest' });
    }
  });

  useEffect(() => {
    if (!reveal) return;
    setFocusId(reveal.path);
    pendingFocus.current = reveal.path;
    // the rows may not exist yet (ancestors expanding) — the effect above retries on the next render
    requestAnimationFrame(() => {
      const element = items.current.get(reveal.path);
      if (element && pendingFocus.current === reveal.path) {
        pendingFocus.current = null;
        element.focus();
        element.scrollIntoView({ block: 'nearest' });
      }
    });
  }, [reveal]);

  const focusRow = (path: string) => {
    setFocusId(path);
    items.current.get(path)?.focus();
  };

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
    setFocusId(next);
    if (!fromBlur && editing.kind !== 'file') pendingFocus.current = next;
  };

  const cancel = () => {
    if (!editing) return;
    const back = editing.kind === 'rename' ? editing.target : editing.target || current;
    setEditing(null);
    if (back) pendingFocus.current = back;
  };

  const treeKey = (event: KeyboardEvent<HTMLElement>, row: TreeRow) => {
    if (event.target !== event.currentTarget) return;
    const index = rows.findIndex((item) => item.node.path === row.node.path);
    const { node } = row;
    const open = node.folder && expanded.has(node.path);
    let target: string | undefined;
    switch (event.key) {
      case 'ArrowDown':
        target = rows[index + 1]?.node.path;
        break;
      case 'ArrowUp':
        target = rows[index - 1]?.node.path;
        break;
      case 'Home':
        target = rows[0]?.node.path;
        break;
      case 'End':
        target = rows[rows.length - 1]?.node.path;
        break;
      case 'ArrowRight':
        if (node.folder && !open) onToggleFolder(node.path, true);
        else if (open) target = rows[index + 1]?.node.path;
        break;
      case 'ArrowLeft':
        if (open) onToggleFolder(node.path, false);
        else target = row.parent || undefined;
        break;
      case 'Enter':
        if (node.folder) onToggleFolder(node.path);
        else onOpen(node.path, true);
        break;
      case ' ':
        if (node.folder) onToggleFolder(node.path);
        else onOpen(node.path, false);
        break;
      case 'F2':
        startRename(node.path);
        break;
      case 'Delete':
        onDelete(node.path, node.folder);
        break;
      default:
        // type-ahead: jump to the next row starting with the letter
        if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const letter = event.key.toLowerCase();
          const order = [...rows.slice(index + 1), ...rows.slice(0, index + 1)];
          target = order.find((item) => item.node.name.toLowerCase().startsWith(letter))?.node.path;
          if (!target) return;
          break;
        }
        return;
    }
    event.preventDefault();
    if (target) focusRow(target);
  };

  const editRow = (level: number, kind: 'rename' | 'file' | 'folder', path: string) => {
    const errorId = `${baseId}-edit-error`;
    const icon = kind === 'folder' ? <Icon name="folder" size={16} /> : <FileIcon path={kind === 'rename' ? path : editing?.value || 'file'} />;
    return (
      <div
        key={`edit-${kind}-${path}`}
        className="code-editor-tree-edit"
        role="treeitem"
        aria-level={level}
        aria-selected={false}
        style={{ '--level': level - 1 } as CSSProperties}
      >
        <span className="code-editor-tree-chevron" data-leaf="" aria-hidden="true" />
        {icon}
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
      </div>
    );
  };

  const creatingAt = editing && editing.kind !== 'rename' ? editing.target : null;
  const rendered: ReactNode[] = [];
  if (creatingAt === '' && editing) rendered.push(editRow(1, editing.kind, ''));
  rows.forEach((row) => {
    const { node } = row;
    if (editing?.kind === 'rename' && editing.target === node.path) {
      rendered.push(editRow(row.level, 'rename', node.path));
    } else {
      rendered.push(treeRow(row));
    }
    if (editing && creatingAt === node.path && node.folder) rendered.push(editRow(row.level + 1, editing.kind, node.path));
  });

  function treeRow(row: TreeRow) {
    const { node } = row;
    const open = node.folder && expanded.has(node.path);
    const change = status.get(node.path);
    const problem = problems.get(node.path);
    const folderOf = node.folder ? node.path : dirname(node.path);
    const extra = [dirty.has(node.path) ? '저장 안 됨' : '', change ? STATUS_LABEL[change] : '', problem ? PROBLEM_LABEL[problem] : '']
      .filter(Boolean)
      .join(', ');
    return (
      <ContextMenu key={node.path}>
        <ContextMenuTrigger
          ref={(element) => {
            if (element) items.current.set(node.path, element);
            else items.current.delete(node.path);
          }}
          role="treeitem"
          aria-level={row.level}
          aria-setsize={row.setsize}
          aria-posinset={row.posinset}
          aria-expanded={node.folder ? open : undefined}
          aria-selected={!node.folder && node.path === activePath}
          aria-description={extra || undefined}
          tabIndex={node.path === current ? 0 : -1}
          className="code-editor-tree-item"
          data-folder={node.folder || undefined}
          data-problem={problem}
          data-change={change}
          style={{ '--level': row.level - 1, '--i': Math.min(row.posinset - 1, 12) } as CSSProperties}
          onClick={() => {
            setFocusId(node.path);
            if (node.folder) onToggleFolder(node.path);
            else onOpen(node.path, false);
          }}
          onDoubleClick={() => !node.folder && onOpen(node.path, true)}
          onFocus={() => setFocusId(node.path)}
          onKeyDown={(event) => treeKey(event, row)}
        >
          <span className="code-editor-tree-chevron" data-open={open || undefined} data-leaf={!node.folder || undefined} aria-hidden="true">
            {node.folder && <Icon name="chevron-right" size={14} />}
          </span>
          {node.folder ? (
            <Icon name={open ? 'folder-open' : 'folder'} size={16} className="code-editor-tree-folder" />
          ) : (
            <FileIcon path={node.path} />
          )}
          <span className="code-editor-tree-name">{node.name}</span>
          {dirty.has(node.path) && <span className="code-editor-dirty-dot" aria-hidden="true" />}
          {change && !node.folder && (
            <span className="code-editor-tree-status" data-change={change} aria-hidden="true">
              {STATUS_LETTER[change]}
            </span>
          )}
        </ContextMenuTrigger>
        <ContextMenuContent className="code-editor-menu">
          {!node.folder && (
            <ContextMenuItem onClick={() => onOpen(node.path, true)}>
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
          <ContextMenuItem onClick={() => startRename(node.path)}>
            <Icon name="pencil" size={16} />
            이름 바꾸기
            <ContextMenuShortcut>F2</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem onClick={() => onCopyPath(node.path)}>
            <Icon name="copy" size={16} />
            경로 복사
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onClick={() => onDelete(node.path, node.folder)}>
            <Icon name="trash-2" size={16} />
            삭제
            <ContextMenuShortcut>Delete</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    );
  }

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
        {rows.length || editing ? (
          <div role="tree" aria-labelledby={treeLabel} className="code-editor-tree">
            {rendered}
          </div>
        ) : (
          <div className="code-editor-view-empty">
            <p>프로젝트가 비었습니다.</p>
            <Button size="xs" variant="soft" leftIcon={<Icon name="plus" size={14} />} onClick={() => startCreate('', 'file')}>
              새 파일
            </Button>
          </div>
        )}
      </div>
      <p className="code-editor-view-hint">화살표로 이동 · F2 이름 바꾸기 · Shift+F10 메뉴</p>
    </section>
  );
}
