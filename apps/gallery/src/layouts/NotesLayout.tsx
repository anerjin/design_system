/**
 * 메모(NW-L-NOTES) — owner: 54
 *
 * 세 칸: 폴더·태그(core Menu) → 메모 목록(검색 · 정렬 · 고정 메모 먼저) → 편집 칸(notes-editor).
 * 목록은 한 탭 정지 listbox(↑↓ · Home/End로 옮기며 연다, Enter는 본문으로). 편집은 멈춘 뒤 0.7초에 자동 저장.
 * 휴지통: 넣기 · 복원 · 영구 삭제 · 비우기(확인). 단축키: N 새 메모, / 검색, Esc 목록으로, ? 단축키 목록.
 * 900px 아래에서는 폴더 칸이 Drawer로, 700px 아래에서는 목록과 편집 칸이 한 칸씩 바뀐다.
 */
import './notes.css';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Button, Drawer, EmptyState, HighlightText, Icon, Input, Kbd, Menu, Modal, Select, ShortcutList } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { downloadFile } from '../shared/download';
import { newId } from '../shared/ids';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { relativeTime, shortDate } from '../shared/time';
import { notify } from '../shared/toast';
import { NotesEditor, type SaveState } from './notes-editor';
import {
  NOTE_FOLDERS,
  SORTS,
  fileNameOf,
  inView,
  sameView,
  seedNotes,
  snippet,
  tagCounts,
  taskProgress,
  toMarkdown,
  visibleNotes,
  type Note,
  type NotesSort,
  type NotesView,
} from './notes-data';

const SAVE_DELAY = 700;

export function NotesLayout() {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const width = useElementWidth(root);
  const compact = width < 900;
  const narrow = width < 700;

  const [notes, setNotes] = useState<Note[]>(() => seedNotes(Date.now()));
  const [view, setView] = useState<NotesView>({ kind: 'all' });
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<NotesSort>('updated');
  const [selectedId, setSelectedId] = useState<string | null>('n1');
  const [pane, setPane] = useState<'list' | 'editor'>('list');
  const [drawer, setDrawer] = useState(false);
  const [save, setSave] = useState<SaveState>({ state: 'idle' });
  const [fresh, setFresh] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | { kind: 'delete'; note: Note } | { kind: 'empty' }>(null);
  const [help, setHelp] = useState(false);
  const [announcement, announce] = useAnnouncer();
  const saveTimer = useRef<number | undefined>(undefined);
  const searchInput = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  const list = useMemo(() => visibleNotes(notes, view, query, sort), [notes, view, query, sort]);
  const selected = notes.find((note) => note.id === selectedId && inView(note, view)) ?? null;
  const live = notes.filter((note) => note.trashedAt === null);
  const trashCount = notes.length - live.length;
  const tags = tagCounts(notes);

  const viewTitle =
    view.kind === 'all'
      ? '모든 메모'
      : view.kind === 'pinned'
        ? '고정한 메모'
        : view.kind === 'trash'
          ? '휴지통'
          : view.kind === 'tag'
            ? `#${view.tag}`
            : (NOTE_FOLDERS.find((f) => f.id === view.id)?.name ?? '폴더');

  /* ---- 고르기 · 보기 바꾸기 ------------------------------------------------------- */

  const open = (note: Note, toEditor = true) => {
    setSelectedId(note.id);
    setFresh(null);
    if (toEditor && narrow) setPane('editor');
  };

  const changeView = (next: NotesView) => {
    setView(next);
    setDrawer(false);
    setPane('list');
    const first = visibleNotes(notes, next, query, sort)[0];
    setSelectedId(first?.id ?? null);
  };

  /* ---- 바꾸기 · 자동 저장 --------------------------------------------------------- */

  const patch = (noteId: string, change: Partial<Note>, quiet = false) => {
    setNotes((current) =>
      current.map((note) =>
        note.id === noteId
          ? {
              ...note,
              ...change,
              updatedAt: quiet ? note.updatedAt : Date.now(),
            }
          : note,
      ),
    );
    if (quiet) return;
    // 멈춘 뒤 저장한 척 — 저장 중 → 저장됨
    setSave({ state: 'saving', id: noteId });
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSave({ state: 'saved', id: noteId, at: Date.now() }), SAVE_DELAY);
  };

  const create = () => {
    const folderId = view.kind === 'folder' ? view.id : 'work';
    const note: Note = {
      id: newId('note'),
      title: '',
      body: '',
      folderId,
      tags: view.kind === 'tag' ? [view.tag] : [],
      pinned: view.kind === 'pinned',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      trashedAt: null,
    };
    setNotes((current) => [note, ...current]);
    if (view.kind === 'trash') setView({ kind: 'all' });
    setQuery('');
    setSelectedId(note.id);
    setFresh(note.id);
    setPane('editor');
    setDrawer(false);
    setSave({ state: 'idle' });
    announce('새 메모를 만들었어요.');
  };

  /** 지금 메모가 목록에서 빠질 때 — 다음(없으면 앞) 메모를 고른다 */
  const selectNeighbor = (gone: string) => {
    const index = list.findIndex((note) => note.id === gone);
    const next = list[index + 1] ?? list[index - 1] ?? null;
    setSelectedId(next?.id ?? null);
    if (!next) setPane('list');
    requestAnimationFrame(() =>
      (next ? listRef.current?.querySelector<HTMLElement>(`[data-note="${next.id}"]`) : searchInput.current)?.focus(),
    );
  };

  const trash = (note: Note) => {
    selectNeighbor(note.id);
    patch(note.id, { trashedAt: Date.now(), pinned: false }, true);
    announce(`‘${note.title || '제목 없음'}’을(를) 휴지통에 넣었어요.`);
    notify.info('휴지통으로 옮겼어요. 휴지통에서 복원할 수 있어요.');
  };

  const restore = (note: Note) => {
    selectNeighbor(note.id);
    patch(note.id, { trashedAt: null }, true);
    announce(`‘${note.title || '제목 없음'}’을(를) 복원했어요.`);
    notify.success('메모를 복원했어요.');
  };

  const deleteForever = (note: Note) => {
    selectNeighbor(note.id);
    setNotes((current) => current.filter((item) => item.id !== note.id));
    setConfirm(null);
    announce('메모를 영구 삭제했어요.');
  };

  const emptyTrash = () => {
    setNotes((current) => current.filter((note) => note.trashedAt === null));
    setConfirm(null);
    setSelectedId(null);
    announce('휴지통을 비웠어요.');
    requestAnimationFrame(() => searchInput.current?.focus());
  };

  const duplicate = (note: Note) => {
    const copy: Note = {
      ...note,
      id: newId('note'),
      title: `${note.title || '제목 없음'} 사본`,
      pinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setNotes((current) => [copy, ...current]);
    setSelectedId(copy.id);
    announce('메모를 복제했어요.');
  };

  /* ---- 키보드 --------------------------------------------------------------------- */

  const onListKeyDown = (event: ReactKeyboardEvent<HTMLElement>, note: Note) => {
    const index = list.findIndex((item) => item.id === note.id);
    const to =
      event.key === 'ArrowDown'
        ? index + 1
        : event.key === 'ArrowUp'
          ? index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? list.length - 1
              : null;
    if (to !== null) {
      event.preventDefault();
      const next = list[Math.max(0, Math.min(list.length - 1, to))];
      if (!next) return;
      open(next, false);
      listRef.current?.querySelector<HTMLElement>(`[data-note="${next.id}"]`)?.focus();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      open(note);
      requestAnimationFrame(() =>
        root.current?.querySelector<HTMLElement>('.notes-body textarea, textarea.notes-body, .notes-title input')?.focus(),
      );
    } else if (event.key === 'Delete' && note.trashedAt === null) {
      event.preventDefault();
      trash(note);
    }
  };

  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'Escape' && narrow && pane === 'editor') {
        setPane('list');
        return;
      }
      if (isTypingTarget(event.target)) return;
      if (event.key === 'n' || event.key === 'N' || event.key === 'ㅜ') {
        event.preventDefault();
        create();
      } else if (event.key === '/') {
        event.preventDefault();
        if (narrow) setPane('list');
        requestAnimationFrame(() => searchInput.current?.focus());
      } else if (event.key === '?') {
        event.preventDefault();
        setHelp(true);
      }
    };
    element.addEventListener('keydown', onKey);
    return () => element.removeEventListener('keydown', onKey);
  });

  /* ---- 그리기 --------------------------------------------------------------------- */

  const count = (match: NotesView) => notes.filter((note) => inView(note, match)).length;
  const menuItem = (key: string, label: string, icon: Parameters<typeof Icon>[0]['name'], match: NotesView, n: number) => ({
    id: key,
    icon: <Icon name={icon} size={16} />,
    label,
    trailing: n ? <span className="notes-count">{n}</span> : undefined,
    active: sameView(view, match),
    onClick: () => changeView(match),
  });

  const sidebar = (
    <nav className="notes-sidebar" aria-label="메모 폴더">
      <Button color="primary" size="sm" className="notes-new" leftIcon={<Icon name="plus" size={15} />} onClick={create}>
        새 메모
      </Button>
      <Menu
        variant="plain"
        size="sm"
        items={[
          menuItem('all', '모든 메모', 'sticky-note', { kind: 'all' }, live.length),
          menuItem('pinned', '고정한 메모', 'pin', { kind: 'pinned' }, count({ kind: 'pinned' })),
        ]}
      />
      <Menu
        variant="plain"
        size="sm"
        title="폴더"
        items={NOTE_FOLDERS.map((folder) =>
          menuItem(
            `folder-${folder.id}`,
            folder.name,
            'folder',
            { kind: 'folder', id: folder.id },
            count({ kind: 'folder', id: folder.id }),
          ),
        )}
      />
      {tags.length > 0 && (
        <Menu
          variant="plain"
          size="sm"
          title="태그"
          items={tags.map(([tag, n]) => menuItem(`tag-${tag}`, tag, 'hash', { kind: 'tag', tag }, n))}
        />
      )}
      <Menu
        variant="plain"
        size="sm"
        className="notes-trash-menu"
        items={[menuItem('trash', '휴지통', 'trash-2', { kind: 'trash' }, trashCount)]}
      />
      <Button
        size="xs"
        variant="ghost"
        className="notes-help"
        leftIcon={<Icon name="circle-help" size={13} />}
        onClick={() => setHelp(true)}
      >
        단축키 <Kbd size="xs" variant="outline">?</Kbd>
      </Button>
    </nav>
  );

  const empty = query.trim() ? (
    <EmptyState
      size="sm"
      icon={<Icon name="search" size={24} />}
      title="찾는 메모가 없어요"
      description={`‘${query.trim()}’와(과) 맞는 메모가 없어요.`}
      actions={
        <Button size="sm" variant="surface" onClick={() => setQuery('')}>
          검색 지우기
        </Button>
      }
    />
  ) : view.kind === 'trash' ? (
    <EmptyState size="sm" icon={<Icon name="trash-2" size={24} />} title="휴지통이 비었어요" description="지운 메모가 여기에 모여요." />
  ) : (
    <EmptyState
      size="sm"
      variant="dashed"
      icon={<Icon name="sticky-note" size={24} />}
      title={view.kind === 'pinned' ? '고정한 메모가 없어요' : '아직 메모가 없어요'}
      description={view.kind === 'pinned' ? '메모를 열고 고정 버튼을 눌러 보세요.' : '새 메모로 첫 메모를 적어 보세요.'}
      actions={
        view.kind === 'pinned' ? undefined : (
          <Button size="sm" color="primary" onClick={create}>
            새 메모
          </Button>
        )
      }
    />
  );

  const pinnedCount = view.kind === 'trash' ? 0 : list.filter((note) => note.pinned).length;

  const listPane = (
    <section className="notes-list" aria-labelledby={`${id}-title`}>
      <header className="notes-list-head">
        {compact && (
          <Button size="sm" variant="ghost" shape="square" aria-label="폴더 열기" onClick={() => setDrawer(true)}>
            <Icon name="menu" size={16} />
          </Button>
        )}
        <h2 id={`${id}-title`} className="notes-list-title">
          {viewTitle}
          <span className="notes-count">{list.length}</span>
        </h2>
        {view.kind === 'trash' && trashCount > 0 && (
          <Button size="xs" variant="ghost" color="error" onClick={() => setConfirm({ kind: 'empty' })}>
            비우기
          </Button>
        )}
      </header>
      <div className="notes-list-tools">
        <Input
          ref={searchInput}
          size="sm"
          type="search"
          className="notes-search"
          aria-label="메모 검색"
          placeholder="검색 (/)"
          leftIcon={<Icon name="search" size={14} />}
          clearable
          onClear={() => setQuery('')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' && list[0]) {
              event.preventDefault();
              open(list[0], false);
              listRef.current?.querySelector<HTMLElement>(`[data-note="${list[0].id}"]`)?.focus();
            }
          }}
        />
        <Select
          size="sm"
          className="notes-sort"
          aria-label="정렬"
          value={sort}
          onChange={(event) => setSort(event.target.value as NotesSort)}
          options={SORTS}
        />
      </div>
      {list.length ? (
        <ul ref={listRef} role="listbox" aria-label={`${viewTitle} 목록`} className="notes-items">
          {list.map((note, index) => {
            const progress = taskProgress(note.body);
            const isSelected = note.id === selected?.id;
            const focusable = isSelected || (!selected && index === 0);
            return (
              <li
                key={note.id}
                role="option"
                data-note={note.id}
                aria-selected={isSelected}
                tabIndex={focusable ? 0 : -1}
                className="notes-item"
                data-fresh={fresh === note.id || undefined}
                data-group-start={
                  (index === 0 && pinnedCount > 0) || (index === pinnedCount && pinnedCount > 0)
                    ? index === 0
                      ? '고정'
                      : '메모'
                    : undefined
                }
                style={{ '--i': Math.min(index, 10) } as CSSProperties}
                onClick={() => open(note)}
                onKeyDown={(event) => onListKeyDown(event, note)}
              >
                <span className="notes-item-title">
                  {note.pinned && <Icon name="pin" size={12} className="notes-item-pin" aria-label="고정" />}
                  <HighlightText text={note.title || '제목 없음'} query={query} />
                </span>
                <span className="notes-item-snippet">
                  <HighlightText text={snippet(note.body) || '내용 없음'} query={query} />
                </span>
                <span className="notes-item-meta">
                  <time dateTime={new Date(note.updatedAt).toISOString()}>
                    {view.kind === 'trash' && note.trashedAt
                      ? `${relativeTime(note.trashedAt)} 지움`
                      : Date.now() - note.updatedAt < 7 * 86_400_000
                        ? relativeTime(note.updatedAt)
                        : shortDate(note.updatedAt)}
                  </time>
                  {progress && (
                    <span className="notes-item-tasks" data-done={progress[0] === progress[1] || undefined}>
                      <Icon name="square-check" size={11} /> {progress[0]}/{progress[1]}
                    </span>
                  )}
                  {note.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="notes-item-tag">
                      #{tag}
                    </span>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="notes-list-empty">{empty}</div>
      )}
    </section>
  );

  const editorPane = selected ? (
    <NotesEditor
      note={selected}
      folders={NOTE_FOLDERS}
      save={save}
      narrow={narrow}
      focusTitle={fresh === selected.id}
      onChange={(change) => patch(selected.id, change)}
      onBack={() => {
        setPane('list');
        requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-note="${selected.id}"]`)?.focus());
      }}
      onDuplicate={() => duplicate(selected)}
      onDownload={() => {
        downloadFile(fileNameOf(selected), toMarkdown(selected), 'text/markdown;charset=utf-8');
        announce('마크다운 파일로 내려받았어요.');
      }}
      onTrash={() => trash(selected)}
      onRestore={() => restore(selected)}
      onDeleteForever={() => setConfirm({ kind: 'delete', note: selected })}
    />
  ) : (
    <div className="notes-editor-empty">
      <EmptyState
        size="sm"
        icon={<Icon name="file-text" size={28} />}
        title={list.length ? '메모를 골라 주세요' : '열린 메모가 없어요'}
        description={list.length ? '목록에서 메모를 누르거나 ↑↓로 고르세요.' : 'N을 누르면 새 메모를 만들어요.'}
        actions={
          <Button size="sm" variant="surface" leftIcon={<Icon name="plus" size={14} />} onClick={create}>
            새 메모
          </Button>
        }
      />
    </div>
  );

  return (
    <div ref={root} className="notes" data-compact={compact || undefined} data-narrow={narrow || undefined} data-pane={pane}>
      <Drawer
        fill
        className="notes-drawer"
        open={compact && drawer}
        onOpenChange={setDrawer}
        sidebar={compact ? sidebar : null}
        sidebarClassName="notes-drawer-panel"
        sidebarProps={{ 'aria-label': '메모 폴더' }}
      >
        <div className="notes-shell">
          {!compact && sidebar}
          {(!narrow || pane === 'list') && listPane}
          {(!narrow || pane === 'editor') && <div className="notes-editor-pane">{editorPane}</div>}
        </div>
      </Drawer>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        size="sm"
        title={confirm?.kind === 'empty' ? '휴지통을 비울까요?' : '메모를 영구 삭제할까요?'}
        footer={
          <>
            <Button variant="surface" onClick={() => setConfirm(null)}>
              취소
            </Button>
            <Button color="error" onClick={() => (confirm?.kind === 'delete' ? deleteForever(confirm.note) : emptyTrash())}>
              {confirm?.kind === 'empty' ? `${trashCount}개 삭제` : '영구 삭제'}
            </Button>
          </>
        }
      >
        <p className="notes-confirm">
          {confirm?.kind === 'delete' ? `‘${confirm.note.title || '제목 없음'}’은(는) ` : '휴지통의 메모는 '}
          되돌릴 수 없어요.
        </p>
      </Modal>

      <Modal open={help} onClose={() => setHelp(false)} size="sm" title="단축키">
        <ShortcutList
          groups={[
            {
              title: '목록',
              items: [
                { label: '새 메모', keys: ['N'] },
                { label: '검색으로', keys: ['/'] },
                {
                  label: '메모 옮겨 다니기',
                  keys: [['↑'], ['↓']],
                  between: '/',
                },
                { label: '본문으로', keys: ['Enter'] },
                { label: '휴지통으로', keys: ['Delete'] },
              ],
            },
            {
              title: '본문',
              items: [
                {
                  label: '굵게 · 기울임 · 링크',
                  keys: [
                    ['Ctrl', 'B'],
                    ['Ctrl', 'I'],
                    ['Ctrl', 'K'],
                  ],
                },
                { label: '목록 · 체크리스트 잇기', keys: ['Enter'] },
                { label: '목록으로(좁은 화면)', keys: ['Esc'] },
              ],
            },
          ]}
        />
      </Modal>
      <LiveRegion message={announcement} />
    </div>
  );
}
