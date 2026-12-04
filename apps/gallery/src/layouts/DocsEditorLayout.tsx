import './docs-editor.css';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumb,
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Drawer,
  Dropdown,
  Highlight,
  Icon,
  Input,
  Modal,
  ScrollProgress,
  Select,
  ShimmeringText,
  SlidingNumber,
  Tabs,
  Textarea,
  Tooltip,
  toast,
  type DropdownItem,
} from '@neowave/core';
import {
  DOCS_ME,
  docsBlockIcons,
  docsBlockLabels,
  docsCovers,
  docsMember,
  docsMembers,
  initialDocsPages,
  initialDocsPresence,
  initialDocsThreads,
  type DocsBlock,
  type DocsBlockType,
  type DocsPage,
  type DocsThread,
} from './docs-editor-data';
import {
  DocsBlockRow,
  caretOffset,
  caretOnEdgeLine,
  caretRect,
  filterSlashCommands,
  openBlockMenu,
  placeCaret,
  selectionCollapsed,
  type DocsBlockAction,
  type SlashCommand,
} from './docs-editor-blocks';

/* ---- helpers ---------------------------------------------------------------------- */

type Access = 'team' | 'link' | 'private';
type Thread = DocsThread & { resolved?: boolean };
type Pending = { id: string; at: number | 'start' | 'end'; slash?: boolean } | null;
type Slash = { blockId: string; start: number; query: string; index: number; top: number; left: number } | null;
type TreeRow = { page: DocsPage; level: number; hasChildren: boolean; expanded: boolean; posinset: number; setsize: number };

const NARROW = 900;
let uid = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++uid}`;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const textBlock = (block: DocsBlock) => block.type !== 'divider';
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

function relative(at: number, now: number) {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.floor(hours / 24)}일 전`;
}

const today = () =>
  new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

function markdown(page: DocsPage) {
  const lines = page.blocks.map((block) => {
    const text = block.text;
    switch (block.type) {
      case 'h1':
        return `## ${text}`;
      case 'h2':
        return `### ${text}`;
      case 'h3':
        return `#### ${text}`;
      case 'todo':
        return `- [${block.checked ? 'x' : ' '}] ${text}`;
      case 'bullet':
        return `- ${text}`;
      case 'quote':
        return `> ${text}`;
      case 'callout':
        return `> **안내** ${text}`;
      case 'code':
        return `\`\`\`css\n${text}\n\`\`\``;
      case 'divider':
        return '---';
      default:
        return text;
    }
  });
  return [`# ${page.title || '제목 없음'}`, ...lines].join('\n\n');
}

/** 레이아웃 폭(컨테이너 쿼리와 같은 기준)을 잰다 */
function useWidth(ref: React.RefObject<HTMLElement>) {
  const [width, setWidth] = useState(1200);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/* ---- layout ------------------------------------------------------------------------ */

export function DocsEditorLayout() {
  const baseId = useId();
  const root = useRef<HTMLDivElement>(null);
  const width = useWidth(root);
  const narrow = width < NARROW;

  const [pages, setPages] = useState<DocsPage[]>(initialDocsPages);
  const [currentId, setCurrentId] = useState('motion');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['system', 'roadmap']));
  const [treeFocus, setTreeFocus] = useState('motion');
  const [query, setQuery] = useState('');
  const [threads, setThreads] = useState<Thread[]>(initialDocsThreads);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentTab, setCommentTab] = useState('open');
  const [commentTarget, setCommentTarget] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [focusThread, setFocusThread] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [savedAt, setSavedAt] = useState(() => Date.now() - 12 * 60_000);
  const [now, setNow] = useState(() => Date.now());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [slash, setSlash] = useState<Slash>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [activeHeading, setActiveHeading] = useState<string | null>(null);
  const [focusedBlock, setFocusedBlock] = useState<string | null>(null);
  const [entering, setEntering] = useState(true);
  const [access, setAccess] = useState<Access>('team');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('edit');
  const [inviteError, setInviteError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const page = pages.find((item) => item.id === currentId) ?? pages[0];
  const blocks = page.blocks;

  const editables = useRef(new Map<string, HTMLElement>());
  const handles = useRef(new Map<string, HTMLElement>());
  const treeItems = useRef(new Map<string, HTMLElement>());
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const commentsToggle = useRef<HTMLButtonElement>(null);
  const pending = useRef<Pending>(null);
  const pendingTitle = useRef(false);
  const flip = useRef<Map<string, number> | null>(null);
  const saveTimer = useRef(0);
  const flashTimer = useRef(0);
  const headingLock = useRef(0);

  const slashMenuId = `${baseId}-slash`;
  const commentsId = `${baseId}-comments`;
  const slashOptions = useMemo(() => (slash ? filterSlashCommands(slash.query) : []), [slash]);

  /* ---- derived ---- */
  const childrenOf = useMemo(() => {
    const map = new Map<string | null, DocsPage[]>();
    pages.forEach((item) => map.set(item.parentId, [...(map.get(item.parentId) ?? []), item]));
    return map;
  }, [pages]);

  const ancestors = useMemo(() => {
    const chain: DocsPage[] = [];
    let cursor: DocsPage | undefined = page;
    while (cursor) {
      chain.unshift(cursor);
      const parentId: string | null = cursor.parentId;
      cursor = parentId ? pages.find((item) => item.id === parentId) : undefined;
    }
    return chain;
  }, [page, pages]);

  const rows = useMemo(() => {
    const list: TreeRow[] = [];
    const walk = (parentId: string | null, level: number) => {
      const siblings = childrenOf.get(parentId) ?? [];
      siblings.forEach((item, index) => {
        const hasChildren = (childrenOf.get(item.id) ?? []).length > 0;
        const open = hasChildren && expanded.has(item.id);
        list.push({ page: item, level, hasChildren, expanded: open, posinset: index + 1, setsize: siblings.length });
        if (open) walk(item.id, level + 1);
      });
    };
    walk(null, 1);
    return list;
  }, [childrenOf, expanded]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return pages.filter((item) =>
      `${item.title} ${item.blocks.map((block) => block.text).join(' ')}`.toLowerCase().includes(needle),
    );
  }, [pages, query]);

  const headings = blocks.filter((block) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3');
  const pageThreads = threads.filter((thread) => thread.pageId === page.id);
  const openThreads = pageThreads.filter((thread) => !thread.resolved);
  const resolvedThreads = pageThreads.filter((thread) => thread.resolved);
  const commentCounts = useMemo(() => {
    const map = new Map<string, number>();
    openThreads.forEach((thread) => thread.blockId && map.set(thread.blockId, (map.get(thread.blockId) ?? 0) + 1));
    return map;
  }, [openThreads]);
  const allText = [page.title, ...blocks.filter(textBlock).map((block) => block.text)].join(' ');
  const wordCount = words(allText);
  const charCount = allText.replace(/\s/g, '').length;
  const readMinutes = Math.max(1, Math.ceil(charCount / 500));
  const favorites = pages.filter((item) => item.favorite);
  const others = docsMembers.filter((member) => member.id !== DOCS_ME && member.online);

  /* ---- effects ---- */
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(saveTimer.current);
      window.clearTimeout(flashTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!narrow) setDrawerOpen(false);
  }, [narrow]);

  useEffect(() => {
    if (!(narrow && drawerOpen)) return;
    const frame = requestAnimationFrame(() => (treeItems.current.get(currentId) ?? searchRef.current)?.focus());
    return () => cancelAnimationFrame(frame);
    // 열릴 때 한 번만 옮긴다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow, drawerOpen]);

  // 페이지가 바뀌면 블록이 차례로 올라온다. 그 뒤 새로 만든 블록은 움직이지 않는다.
  useEffect(() => {
    setEntering(true);
    const timer = window.setTimeout(() => setEntering(false), 700);
    return () => window.clearTimeout(timer);
  }, [currentId]);

  // 렌더 뒤: 블록 이동 FLIP, 대기 중인 캐럿 배치
  useLayoutEffect(() => {
    const before = flip.current;
    if (before && canvas.current) {
      flip.current = null;
      if (!reducedMotion()) {
        canvas.current.querySelectorAll<HTMLElement>('[data-block-id]').forEach((element) => {
          const top = before.get(element.dataset.blockId ?? '');
          if (top === undefined) return;
          const delta = top - element.getBoundingClientRect().top;
          if (Math.abs(delta) < 1) return;
          element.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
            duration: 300,
            easing: 'cubic-bezier(.16,1,.3,1)',
          });
        });
      }
    }
    const next = pending.current;
    if (next) {
      const element = editables.current.get(next.id);
      if (element) {
        pending.current = null;
        placeCaret(element, next.at);
        if (next.slash) openSlashAt(next.id, element, 0);
      }
    }
    if (pendingTitle.current && titleRef.current) {
      pendingTitle.current = false;
      placeCaret(titleRef.current, 'end');
    }
  });

  // 제목 DOM은 상태와 다를 때만 덮어쓴다(캐럿 유지)
  useLayoutEffect(() => {
    const element = titleRef.current;
    if (element && element.textContent !== page.title) element.textContent = page.title;
  });

  // 목차: 스크롤 위치에서 지금 읽는 제목
  const headingKey = headings.map((block) => block.id).join(',');
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (Date.now() < headingLock.current) return;
        const ids = headingKey ? headingKey.split(',') : [];
        if (!ids.length) return setActiveHeading(null);
        const atBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 4;
        if (atBottom && element.scrollTop > 0) return setActiveHeading(ids[ids.length - 1]);
        const line = element.getBoundingClientRect().top + 96;
        let current = ids[0];
        ids.forEach((id) => {
          const row = canvas.current?.querySelector<HTMLElement>(`[data-block-id="${id}"]`);
          if (row && row.getBoundingClientRect().top <= line) current = id;
        });
        setActiveHeading(current);
      });
    };
    measure();
    element.addEventListener('scroll', measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('scroll', measure);
    };
  }, [headingKey, currentId]);

  // 슬래시 메뉴: 바깥을 누르면 닫는다, 활성 항목은 보이게
  useEffect(() => {
    if (!slash) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Node;
      if (document.getElementById(slashMenuId)?.contains(target)) return;
      if (editables.current.get(slash.blockId)?.contains(target)) return;
      setSlash(null);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [slash, slashMenuId]);
  useEffect(() => {
    if (!slash) return;
    document.getElementById(`${slashMenuId}-${slashOptions[slash.index]?.type}`)?.scrollIntoView({ block: 'nearest' });
  }, [slash, slashMenuId, slashOptions]);

  // 댓글 패널에서 특정 스레드로
  useEffect(() => {
    if (!commentsOpen || !focusThread) return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(`${baseId}-thread-${focusThread}`);
      element?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
      element?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [commentsOpen, focusThread, baseId]);

  /* ---- saving ---- */
  function markDirty() {
    setSaveState('saving');
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      setSaveState('saved');
      setSavedAt(Date.now());
      setNow(Date.now());
      setAnnouncement('변경 사항을 저장했습니다.');
    }, 900);
  }
  function saveNow() {
    window.clearTimeout(saveTimer.current);
    setSaveState('saved');
    setSavedAt(Date.now());
    setNow(Date.now());
    setAnnouncement('문서를 저장했습니다.');
  }

  function updatePage(id: string, change: (item: DocsPage) => DocsPage, dirty = true) {
    setPages((current) => current.map((item) => (item.id === id ? { ...change(item), updatedAt: Date.now() } : item)));
    if (dirty) markDirty();
  }
  function updateBlocks(change: (list: DocsBlock[]) => DocsBlock[]) {
    updatePage(page.id, (item) => {
      const next = change(item.blocks);
      return { ...item, blocks: next.length ? next : [{ id: newId('b'), type: 'p', text: '' }] };
    });
  }
  function flash(id: string) {
    window.clearTimeout(flashTimer.current);
    setFlashId(null);
    requestAnimationFrame(() => setFlashId(id));
    flashTimer.current = window.setTimeout(() => setFlashId(null), 1400);
  }
  function captureFlip() {
    const map = new Map<string, number>();
    canvas.current
      ?.querySelectorAll<HTMLElement>('[data-block-id]')
      .forEach((element) => map.set(element.dataset.blockId ?? '', element.getBoundingClientRect().top));
    flip.current = map;
  }

  /* ---- pages ---- */
  function openPage(id: string, options: { focusTitle?: boolean } = {}) {
    setSlash(null);
    setCurrentId(id);
    setTreeFocus(id);
    setReplyTo(null);
    setCommentTarget(null);
    setFocusThread(null);
    setExpanded((current) => {
      const next = new Set(current);
      let cursor = pages.find((item) => item.id === id);
      while (cursor?.parentId) {
        next.add(cursor.parentId);
        const parentId: string = cursor.parentId;
        cursor = pages.find((item) => item.id === parentId);
      }
      return next;
    });
    scroller.current?.scrollTo({ top: 0 });
    if (narrow && drawerOpen) {
      setDrawerOpen(false);
      pendingTitle.current = true;
    }
    if (options.focusTitle) pendingTitle.current = true;
  }

  function addPage(parentId: string | null, title = '') {
    const id = newId('page');
    const created: DocsPage = {
      id,
      title,
      icon: 'file',
      parentId,
      favorite: false,
      cover: null,
      author: DOCS_ME,
      createdAt: today(),
      updatedAt: Date.now(),
      blocks: [{ id: newId('b'), type: 'p', text: '' }],
    };
    setPages((current) => [...current, created]);
    if (parentId) setExpanded((current) => new Set(current).add(parentId));
    setQuery('');
    markDirty();
    setAnnouncement(`새 페이지를 만들었습니다${parentId ? ' (하위 페이지)' : ''}.`);
    // 새 페이지가 상태에 들어간 다음 연다
    requestAnimationFrame(() => openPage(id, { focusTitle: true }));
  }

  function duplicatePage(id: string) {
    const source = pages.find((item) => item.id === id);
    if (!source) return;
    const copy: DocsPage = {
      ...source,
      id: newId('page'),
      title: `${source.title || '제목 없음'} (사본)`,
      favorite: false,
      updatedAt: Date.now(),
      blocks: source.blocks.map((block) => ({ ...block, id: newId('b') })),
    };
    setPages((current) => {
      const index = current.findIndex((item) => item.id === id);
      return [...current.slice(0, index + 1), copy, ...current.slice(index + 1)];
    });
    markDirty();
    toast.success(`‘${copy.title}’을 만들었습니다.`, { placement: 'bottom-center', autoClose: 2600 });
  }

  function deletePage(id: string) {
    const doomed = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      pages.forEach((item) => {
        if (item.parentId && doomed.has(item.parentId) && !doomed.has(item.id)) {
          doomed.add(item.id);
          grew = true;
        }
      });
    }
    const snapshot = pages;
    const target = pages.find((item) => item.id === id);
    const remaining = pages.filter((item) => !doomed.has(item.id));
    if (!remaining.length) return;
    setPages(remaining);
    if (doomed.has(currentId)) openPage(target?.parentId && !doomed.has(target.parentId) ? target.parentId : remaining[0].id);
    markDirty();
    let handle: { close: () => void } | undefined;
    handle = toast.info(`‘${target?.title || '제목 없음'}’ 페이지를 삭제했습니다.`, {
      placement: 'bottom-center',
      autoClose: 6000,
      actions: (
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            setPages(snapshot);
            handle?.close();
            setAnnouncement('삭제를 되돌렸습니다.');
          }}
        >
          되돌리기
        </Button>
      ),
    });
  }

  function toggleFavorite(id: string) {
    const target = pages.find((item) => item.id === id);
    updatePage(id, (item) => ({ ...item, favorite: !item.favorite }), false);
    setAnnouncement(target?.favorite ? '즐겨찾기에서 뺐습니다.' : '즐겨찾기에 추가했습니다.');
  }

  function toggleExpand(id: string, open?: boolean) {
    setExpanded((current) => {
      const next = new Set(current);
      if (open ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function treeKey(event: KeyboardEvent<HTMLElement>, row: TreeRow) {
    const index = rows.findIndex((item) => item.page.id === row.page.id);
    let target: string | undefined;
    switch (event.key) {
      case 'ArrowDown':
        target = rows[index + 1]?.page.id;
        break;
      case 'ArrowUp':
        target = rows[index - 1]?.page.id;
        break;
      case 'Home':
        target = rows[0]?.page.id;
        break;
      case 'End':
        target = rows[rows.length - 1]?.page.id;
        break;
      case 'ArrowRight':
        if (row.hasChildren && !row.expanded) toggleExpand(row.page.id, true);
        else if (row.expanded) target = rows[index + 1]?.page.id;
        break;
      case 'ArrowLeft':
        if (row.expanded) toggleExpand(row.page.id, false);
        else target = row.page.parentId ?? undefined;
        break;
      case 'Enter':
      case ' ':
        openPage(row.page.id);
        break;
      default:
        return;
    }
    event.preventDefault();
    if (target) {
      setTreeFocus(target);
      treeItems.current.get(target)?.focus();
    }
  }

  /* ---- slash menu ---- */
  function openSlashAt(blockId: string, element: HTMLElement, start: number) {
    const host = canvas.current;
    if (!host) return;
    const rect = caretRect(element);
    const box = host.getBoundingClientRect();
    const menuWidth = Math.min(300, box.width - 8);
    setSlash({
      blockId,
      start,
      query: '',
      index: 0,
      top: rect.bottom - box.top + 6,
      left: Math.max(0, Math.min(rect.left - box.left, box.width - menuWidth)),
    });
    setAnnouncement('블록 메뉴를 열었습니다. 위아래 화살표로 고르고 Enter로 넣습니다.');
  }

  function applySlash(command: SlashCommand) {
    if (!slash) return;
    const block = blocks.find((item) => item.id === slash.blockId);
    if (!block) return setSlash(null);
    const end = slash.start + 1 + slash.query.length;
    const rest = block.text.slice(0, slash.start) + block.text.slice(end);
    setSlash(null);
    const fresh = (type: DocsBlockType): DocsBlock => ({
      id: newId('b'),
      type,
      text: '',
      ...(type === 'todo' ? { checked: false } : {}),
    });
    if (command.type === 'divider') {
      const after = fresh('p');
      updateBlocks((list) =>
        list.flatMap((item) => {
          if (item.id !== block.id) return [item];
          const divider = fresh('divider');
          return rest.trim() ? [{ ...item, text: rest }, divider, after] : [divider, after];
        }),
      );
      pending.current = { id: after.id, at: 'start' };
    } else if (!rest.trim()) {
      updateBlocks((list) =>
        list.map((item) =>
          item.id === block.id
            ? { ...item, type: command.type, text: '', ...(command.type === 'todo' ? { checked: false } : {}) }
            : item,
        ),
      );
      pending.current = { id: block.id, at: 'end' };
    } else {
      const inserted = fresh(command.type);
      updateBlocks((list) =>
        list.flatMap((item) => (item.id === block.id ? [{ ...item, text: rest }, inserted] : [item])),
      );
      pending.current = { id: inserted.id, at: 'start' };
    }
    setAnnouncement(`${command.label} 블록을 넣었습니다.`);
  }

  /* ---- block editing ---- */
  function neighbour(index: number, step: 1 | -1) {
    for (let cursor = index + step; cursor >= 0 && cursor < blocks.length; cursor += step) {
      if (textBlock(blocks[cursor])) return blocks[cursor];
    }
    return undefined;
  }

  function onText(block: DocsBlock, element: HTMLElement) {
    const text = element.textContent ?? '';
    const offset = caretOffset(element) ?? text.length;
    if (slash && slash.blockId === block.id) {
      const queryText = text.slice(slash.start + 1, offset);
      if (offset <= slash.start || text[slash.start] !== '/' || /^\s/.test(queryText) || queryText.length > 24)
        setSlash(null);
      else setSlash({ ...slash, query: queryText, index: 0 });
    } else if (block.type !== 'code' && text[offset - 1] === '/' && (offset === 1 || /\s/.test(text[offset - 2]))) {
      openSlashAt(block.id, element, offset - 1);
    }
    updateBlocks((list) => list.map((item) => (item.id === block.id ? { ...item, text } : item)));
  }

  function blockAction(id: string, action: DocsBlockAction, fromKeyboard = false) {
    const index = blocks.findIndex((item) => item.id === id);
    if (index < 0) return;
    const element = editables.current.get(id);
    const offset = element ? caretOffset(element) : null;
    setSlash(null);
    if (action === 'up' || action === 'down') {
      const target = action === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= blocks.length) return;
      captureFlip();
      updateBlocks((list) => {
        const next = [...list];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      });
      if (fromKeyboard && element) pending.current = { id, at: offset ?? 'end' };
      setAnnouncement(action === 'up' ? '블록을 위로 옮겼습니다.' : '블록을 아래로 옮겼습니다.');
    } else if (action === 'duplicate') {
      const copy = { ...blocks[index], id: newId('b') };
      captureFlip();
      updateBlocks((list) => [...list.slice(0, index + 1), copy, ...list.slice(index + 1)]);
      flash(copy.id);
      if (textBlock(copy)) pending.current = { id: copy.id, at: 'end' };
      setAnnouncement('블록을 복제했습니다.');
    } else if (action === 'delete') {
      const fallback = neighbour(index, -1) ?? neighbour(index, 1);
      updateBlocks((list) => list.filter((item) => item.id !== id));
      if (fallback) pending.current = { id: fallback.id, at: 'end' };
      setAnnouncement('블록을 삭제했습니다.');
    } else if (action === 'comment') {
      setCommentTarget(id);
      setCommentTab('open');
      setCommentsOpen(true);
      requestAnimationFrame(() => composerRef.current?.focus());
    }
  }

  function convertBlock(id: string, type: DocsBlockType) {
    updateBlocks((list) =>
      list.map((item) => (item.id === id ? { ...item, type, ...(type === 'todo' ? { checked: Boolean(item.checked) } : {}) } : item)),
    );
    pending.current = { id, at: 'end' };
    setAnnouncement(`${docsBlockLabels[type]} 블록으로 바꿨습니다.`);
  }

  function addBelow(id: string) {
    const inserted: DocsBlock = { id: newId('b'), type: 'p', text: '/' };
    updateBlocks((list) => {
      const index = list.findIndex((item) => item.id === id);
      return [...list.slice(0, index + 1), inserted, ...list.slice(index + 1)];
    });
    pending.current = { id: inserted.id, at: 'end', slash: true };
  }

  function onBlockKey(event: KeyboardEvent<HTMLElement>, block: DocsBlock) {
    if (event.nativeEvent.isComposing) return;
    const element = event.currentTarget;
    const text = element.textContent ?? '';
    const index = blocks.findIndex((item) => item.id === block.id);
    const mod = event.ctrlKey || event.metaKey;

    if (slash && slash.blockId === block.id) {
      const count = slashOptions.length;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (count) setSlash({ ...slash, index: (slash.index + (event.key === 'ArrowDown' ? 1 : -1) + count) % count });
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        if (slashOptions[slash.index]) applySlash(slashOptions[slash.index]);
        else setSlash(null);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        setSlash(null);
        setAnnouncement('블록 메뉴를 닫았습니다.');
        return;
      }
    }

    if (mod && event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      blockAction(block.id, event.key === 'ArrowUp' ? 'up' : 'down', true);
      return;
    }
    if (mod && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      blockAction(block.id, 'duplicate', true);
      return;
    }
    if (mod && (event.key === 'Backspace' || event.key === 'Delete') && event.shiftKey) {
      event.preventDefault();
      blockAction(block.id, 'delete', true);
      return;
    }
    if ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu') {
      event.preventDefault();
      openBlockMenu(handles.current.get(block.id) ?? null);
      return;
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      if (block.type === 'code' && !mod) return; // 코드 블록에서는 줄바꿈
      event.preventDefault();
      if ((block.type === 'todo' || block.type === 'bullet') && text === '') {
        convertBlock(block.id, 'p');
        return;
      }
      const offset = block.type === 'code' ? text.length : (caretOffset(element) ?? text.length);
      const listy = block.type === 'todo' || block.type === 'bullet';
      const inserted: DocsBlock = {
        id: newId('b'),
        type: listy ? block.type : 'p',
        text: text.slice(offset),
        ...(block.type === 'todo' ? { checked: false } : {}),
      };
      updateBlocks((list) =>
        list.flatMap((item) => (item.id === block.id ? [{ ...item, text: text.slice(0, offset) }, inserted] : [item])),
      );
      pending.current = { id: inserted.id, at: 'start' };
      return;
    }

    if (event.key === 'Backspace' && selectionCollapsed() && caretOffset(element) === 0) {
      event.preventDefault();
      if (block.type !== 'p') {
        convertBlock(block.id, 'p');
        pending.current = { id: block.id, at: 'start' };
        return;
      }
      const previous = blocks[index - 1];
      if (!previous) return;
      if (previous.type === 'divider') {
        updateBlocks((list) => list.filter((item) => item.id !== previous.id));
        pending.current = { id: block.id, at: 'start' };
        return;
      }
      const joinAt = previous.text.length;
      updateBlocks((list) =>
        list
          .filter((item) => item.id !== block.id)
          .map((item) => (item.id === previous.id ? { ...item, text: item.text + text } : item)),
      );
      pending.current = { id: previous.id, at: joinAt };
      return;
    }

    if (event.key === 'Delete' && selectionCollapsed() && caretOffset(element) === text.length) {
      const next = blocks[index + 1];
      if (!next) return;
      event.preventDefault();
      updateBlocks((list) =>
        list
          .filter((item) => item.id !== next.id)
          .map((item) => (item.id === block.id ? { ...item, text: item.text + (textBlock(next) ? next.text : '') } : item)),
      );
      pending.current = { id: block.id, at: text.length };
      return;
    }

    const offset = caretOffset(element);
    const goPrevious =
      (event.key === 'ArrowUp' && caretOnEdgeLine(element, 'first')) || (event.key === 'ArrowLeft' && offset === 0);
    const goNext =
      (event.key === 'ArrowDown' && caretOnEdgeLine(element, 'last')) ||
      (event.key === 'ArrowRight' && offset === text.length);
    if ((goPrevious || goNext) && !event.shiftKey && selectionCollapsed()) {
      const target = neighbour(index, goPrevious ? -1 : 1);
      const targetElement = target ? editables.current.get(target.id) : goPrevious ? titleRef.current : null;
      if (!targetElement) return;
      event.preventDefault();
      placeCaret(targetElement, goPrevious ? 'end' : 'start');
    }
  }

  function onTitleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing) return;
    const element = event.currentTarget;
    const lastLine = caretOnEdgeLine(element, 'last');
    if (event.key === 'Enter' || (event.key === 'ArrowDown' && lastLine)) {
      event.preventDefault();
      const first = blocks.find(textBlock);
      if (first) placeCaret(editables.current.get(first.id) ?? element, 'start');
    }
  }

  function onTitleInput(event: FormEvent<HTMLElement>) {
    const title = (event.currentTarget.textContent ?? '').replace(/\n/g, ' ');
    updatePage(page.id, (item) => ({ ...item, title }));
  }

  function focusEnd() {
    const last = blocks[blocks.length - 1];
    if (last && last.type === 'p' && last.text === '') {
      const element = editables.current.get(last.id);
      if (element) placeCaret(element, 'start');
      return;
    }
    const inserted: DocsBlock = { id: newId('b'), type: 'p', text: '' };
    updateBlocks((list) => [...list, inserted]);
    pending.current = { id: inserted.id, at: 'start' };
  }

  function jumpToBlock(id: string) {
    const host = scroller.current;
    const row = canvas.current?.querySelector<HTMLElement>(`[data-block-id="${id}"]`);
    if (!host || !row) return;
    const top = host.scrollTop + row.getBoundingClientRect().top - host.getBoundingClientRect().top - 32;
    host.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
    if (headings.some((block) => block.id === id)) {
      headingLock.current = Date.now() + 900;
      setActiveHeading(id);
    }
    flash(id);
    const element = editables.current.get(id);
    if (element) placeCaret(element, 'end', true);
  }

  /* ---- comments ---- */
  function addThread() {
    const text = commentDraft.trim();
    if (!text) return;
    const target = commentTarget ? blocks.find((block) => block.id === commentTarget) : undefined;
    const thread: Thread = {
      id: newId('thread'),
      pageId: page.id,
      blockId: target?.id ?? null,
      quote: target ? target.text.slice(0, 60) : '',
      author: DOCS_ME,
      text,
      at: Date.now(),
      replies: [],
    };
    setThreads((current) => [...current, thread]);
    setCommentDraft('');
    setCommentTarget(null);
    setCommentTab('open');
    setFocusThread(thread.id);
    setAnnouncement('댓글을 남겼습니다.');
  }
  function addReply(threadId: string) {
    const text = replyDraft.trim();
    if (!text) return;
    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId
          ? { ...thread, replies: [...thread.replies, { id: newId('reply'), author: DOCS_ME, text, at: Date.now() }] }
          : thread,
      ),
    );
    setReplyDraft('');
    setReplyTo(null);
    setAnnouncement('답글을 남겼습니다.');
  }
  function resolveThread(threadId: string, resolved: boolean) {
    setThreads((current) => current.map((thread) => (thread.id === threadId ? { ...thread, resolved } : thread)));
    setAnnouncement(resolved ? '댓글을 해결됨으로 옮겼습니다.' : '댓글을 다시 열었습니다.');
  }
  function showComments(blockId: string) {
    const thread = openThreads.find((item) => item.blockId === blockId);
    setCommentTab('open');
    setCommentsOpen(true);
    setFocusThread(thread?.id ?? null);
  }

  /* ---- sharing ---- */
  function copyLink() {
    const url = `${location.origin}${location.pathname}#/layout?layout=NW-L-DOCS-EDITOR&page=${page.id}`;
    void navigator.clipboard?.writeText(url).catch(() => undefined);
    toast.success('페이지 링크를 복사했습니다.', { placement: 'bottom-center', autoClose: 2400 });
  }
  function exportMarkdown() {
    const blob = new Blob([markdown(page)], { type: 'text/markdown' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${page.title || '제목 없음'}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    toast.success('Markdown 파일을 내려받았습니다.', { placement: 'bottom-center', autoClose: 2400 });
  }
  function changeAccess(next: Access) {
    setAccess(next);
    const label = next === 'team' ? '팀 전체' : next === 'link' ? '링크가 있는 사람' : '나만 보기';
    toast.info(`공개 범위를 ‘${label}’(으)로 바꿨습니다.`, { placement: 'bottom-center', autoClose: 2400 });
  }
  function sendInvite() {
    const email = inviteEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setInviteError('올바른 이메일 주소를 입력하세요.');
      return;
    }
    setInviteOpen(false);
    setInviteEmail('');
    setInviteError('');
    toast.success(`${email}에 초대 메일을 보냈습니다.`, { placement: 'bottom-center', autoClose: 2800 });
  }

  const shareItems: DropdownItem[] = [
    { key: 'title-share', type: 'title', label: '공유' },
    { key: 'copy', label: '링크 복사', icon: <Icon name="link" size={16} />, onClick: copyLink },
    { key: 'invite', label: '멤버 초대…', icon: <Icon name="user-round-plus" size={16} />, onClick: () => setInviteOpen(true) },
    { key: 'd1', type: 'divider' },
    { key: 'title-access', type: 'title', label: '공개 범위' },
    { key: 'team', label: '팀 전체 · 편집', icon: <Icon name="users" size={16} />, active: access === 'team', onClick: () => changeAccess('team') },
    { key: 'link', label: '링크가 있는 사람 · 보기', icon: <Icon name="globe" size={16} />, active: access === 'link', onClick: () => changeAccess('link') },
    { key: 'private', label: '나만 보기', icon: <Icon name="lock" size={16} />, active: access === 'private', onClick: () => changeAccess('private') },
    { key: 'd2', type: 'divider' },
    { key: 'md', label: 'Markdown으로 내보내기', icon: <Icon name="download" size={16} />, onClick: exportMarkdown },
  ];

  const cycleCover = () => {
    const index = docsCovers.findIndex((cover) => cover.id === page.cover);
    const next = docsCovers[(index + 1) % docsCovers.length];
    updatePage(page.id, (item) => ({ ...item, cover: next.id }));
    setAnnouncement(`커버를 ‘${next.label}’ 무늬로 바꿨습니다.`);
  };

  /* ---- render: sidebar ---- */
  const highlightTitle = (title: string) => {
    const needle = query.trim();
    const at = needle ? title.toLowerCase().indexOf(needle.toLowerCase()) : -1;
    if (at < 0) return title || '제목 없음';
    return (
      <>
        {title.slice(0, at)}
        <mark>{title.slice(at, at + needle.length)}</mark>
        {title.slice(at + needle.length)}
      </>
    );
  };
  const pathOf = (item: DocsPage) => {
    const names: string[] = [];
    let cursor = item.parentId ? pages.find((candidate) => candidate.id === item.parentId) : undefined;
    while (cursor) {
      names.unshift(cursor.title || '제목 없음');
      const parentId = cursor.parentId;
      cursor = parentId ? pages.find((candidate) => candidate.id === parentId) : undefined;
    }
    return names.join(' / ') || '워크스페이스';
  };

  const sidebar = (
    <nav className="docs-editor-sidebar" aria-label="페이지 탐색">
      <div className="docs-editor-workspace">
        <span className="docs-editor-workspace-mark" aria-hidden="true">
          NW
        </span>
        <span className="docs-editor-workspace-name">
          <strong>제품팀 위키</strong>
          <small>멤버 {docsMembers.length}명 · 페이지 {pages.length}개</small>
        </span>
        {narrow && (
          <Button
            variant="ghost"
            size="sm"
            shape="square"
            aria-label="페이지 목록 닫기"
            onClick={() => {
              setDrawerOpen(false);
              menuButton.current?.focus();
            }}
          >
            <Icon name="x" size={18} />
          </Button>
        )}
      </div>
      <Input
        ref={searchRef}
        size="sm"
        type="search"
        value={query}
        aria-label="페이지 검색"
        placeholder="페이지 검색"
        leftIcon={<Icon name="search" size={16} />}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && query) {
            event.stopPropagation();
            setQuery('');
          }
        }}
      />
      <div className="docs-editor-sidebar-scroll">
        {query.trim() ? (
          <section className="docs-editor-side-section" aria-label="검색 결과">
            <p className="docs-editor-side-label" role="status">
              검색 결과 {results.length}개
            </p>
            {results.length ? (
              <ul className="docs-editor-results">
                {results.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="docs-editor-result"
                      aria-current={item.id === currentId ? 'page' : undefined}
                      onClick={() => {
                        openPage(item.id);
                        setQuery('');
                      }}
                    >
                      <Icon name={item.icon} size={16} />
                      <span>
                        <strong>{highlightTitle(item.title)}</strong>
                        <small>{pathOf(item)}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="docs-editor-empty">
                <Icon name="search" size={22} />
                <p>‘{query.trim()}’와 일치하는 페이지가 없습니다.</p>
                <Button size="xs" variant="soft" leftIcon={<Icon name="plus" size={14} />} onClick={() => addPage(null, query.trim())}>
                  이 제목으로 새 페이지
                </Button>
              </div>
            )}
          </section>
        ) : (
          <>
            <section className="docs-editor-side-section" aria-labelledby={`${baseId}-fav`}>
              <h3 id={`${baseId}-fav`} className="docs-editor-side-label">
                즐겨찾기
              </h3>
              {favorites.length ? (
                <ul className="docs-editor-favorites">
                  {favorites.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="docs-editor-fav"
                        aria-current={item.id === currentId ? 'page' : undefined}
                        onClick={() => openPage(item.id)}
                      >
                        <Icon name={item.icon} size={16} />
                        <span>{item.title || '제목 없음'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="docs-editor-side-hint">별표한 페이지가 여기에 모입니다.</p>
              )}
            </section>
            <section className="docs-editor-side-section" aria-labelledby={`${baseId}-tree`}>
              <div className="docs-editor-side-head">
                <h3 id={`${baseId}-tree`} className="docs-editor-side-label">
                  페이지
                </h3>
                <Tooltip content="새 페이지" placement="left">
                  <Button variant="ghost" size="xs" shape="square" aria-label="새 페이지" onClick={() => addPage(null)}>
                    <Icon name="plus" size={14} />
                  </Button>
                </Tooltip>
              </div>
              <div role="tree" aria-labelledby={`${baseId}-tree`} className="docs-editor-tree">
                {rows.map((row) => (
                  <ContextMenu key={row.page.id}>
                    <ContextMenuTrigger
                      ref={(element) => {
                        if (element) treeItems.current.set(row.page.id, element);
                        else treeItems.current.delete(row.page.id);
                      }}
                      role="treeitem"
                      aria-level={row.level}
                      aria-setsize={row.setsize}
                      aria-posinset={row.posinset}
                      aria-expanded={row.hasChildren ? row.expanded : undefined}
                      aria-selected={row.page.id === currentId}
                      tabIndex={row.page.id === treeFocus ? 0 : -1}
                      className="docs-editor-tree-item"
                      style={{ '--level': row.level - 1, '--i': row.posinset - 1 } as CSSProperties}
                      onClick={() => openPage(row.page.id)}
                      onFocus={() => setTreeFocus(row.page.id)}
                      onKeyDown={(event) => treeKey(event, row)}
                    >
                      <span
                        className="docs-editor-tree-toggle"
                        data-open={row.expanded || undefined}
                        data-leaf={!row.hasChildren || undefined}
                        aria-hidden="true"
                        onClick={(event) => {
                          event.stopPropagation();
                          if (row.hasChildren) toggleExpand(row.page.id);
                        }}
                      >
                        <Icon name="chevron-right" size={14} />
                      </span>
                      <Icon name={row.page.icon} size={16} className="docs-editor-tree-icon" />
                      <span className="docs-editor-tree-title">{row.page.title || '제목 없음'}</span>
                      {row.page.favorite && <Icon name="star" size={12} className="docs-editor-tree-star" aria-hidden="true" />}
                      <span
                        className="docs-editor-tree-add"
                        aria-hidden="true"
                        title="하위 페이지 추가"
                        onClick={(event) => {
                          event.stopPropagation();
                          addPage(row.page.id);
                        }}
                      >
                        <Icon name="plus" size={14} />
                      </span>
                    </ContextMenuTrigger>
                    <ContextMenuContent className="docs-editor-tree-menu">
                      <ContextMenuItem onClick={() => openPage(row.page.id)}>
                        <Icon name="external-link" size={16} />
                        열기
                      </ContextMenuItem>
                      <ContextMenuItem onClick={() => addPage(row.page.id)}>
                        <Icon name="plus" size={16} />
                        하위 페이지 추가
                      </ContextMenuItem>
                      <ContextMenuItem onClick={() => toggleFavorite(row.page.id)}>
                        <Icon name="star" size={16} />
                        {row.page.favorite ? '즐겨찾기에서 빼기' : '즐겨찾기에 추가'}
                      </ContextMenuItem>
                      <ContextMenuItem onClick={() => duplicatePage(row.page.id)}>
                        <Icon name="copy" size={16} />
                        복제
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        variant="destructive"
                        disabled={pages.length <= 1}
                        onClick={() => deletePage(row.page.id)}
                      >
                        <Icon name="trash-2" size={16} />
                        삭제
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                ))}
              </div>
              <p className="docs-editor-side-hint docs-editor-tree-hint">
                화살표로 이동 · Shift+F10으로 페이지 메뉴
              </p>
            </section>
          </>
        )}
      </div>
      <div className="docs-editor-sidebar-foot">
        <Button size="sm" variant="ghost" block leftIcon={<Icon name="plus" size={16} />} onClick={() => addPage(null)}>
          새 페이지
        </Button>
      </div>
    </nav>
  );

  const drawerSidebar = (
    <div
      className="docs-editor-drawer-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="페이지 목록"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setDrawerOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      {sidebar}
    </div>
  );

  /* ---- render: comments ---- */
  const threadCard = (thread: Thread) => {
    const author = docsMember(thread.author);
    const quoteBlock = thread.blockId ? blocks.find((block) => block.id === thread.blockId) : undefined;
    return (
      <li key={thread.id}>
        <article
          id={`${baseId}-thread-${thread.id}`}
          tabIndex={-1}
          className="docs-editor-thread"
          data-focus={focusThread === thread.id || undefined}
          aria-label={`${author.name}의 댓글`}
        >
          {thread.quote && (
            <button
              type="button"
              className="docs-editor-thread-quote"
              disabled={!quoteBlock}
              onClick={() => quoteBlock && jumpToBlock(quoteBlock.id)}
            >
              <span className="nw-sr-only">본문으로 이동: </span>
              {thread.quote}
            </button>
          )}
          <header className="docs-editor-thread-head">
            <Avatar size="xs" initials={author.initials} color={author.color} aria-hidden="true" />
            <strong>{author.name}</strong>
            <time dateTime={new Date(thread.at).toISOString()}>{relative(thread.at, now)}</time>
          </header>
          <p>{thread.text}</p>
          {thread.replies.length > 0 && (
            <ul className="docs-editor-replies" aria-label={`답글 ${thread.replies.length}개`}>
              {thread.replies.map((reply) => {
                const who = docsMember(reply.author);
                return (
                  <li key={reply.id} className="docs-editor-reply">
                    <header className="docs-editor-thread-head">
                      <Avatar size="xs" initials={who.initials} color={who.color} aria-hidden="true" />
                      <strong>{who.name}</strong>
                      <time dateTime={new Date(reply.at).toISOString()}>{relative(reply.at, now)}</time>
                    </header>
                    <p>{reply.text}</p>
                  </li>
                );
              })}
            </ul>
          )}
          {replyTo === thread.id ? (
            <form
              className="docs-editor-reply-form"
              onSubmit={(event) => {
                event.preventDefault();
                addReply(thread.id);
              }}
            >
              <Input
                size="sm"
                autoFocus
                value={replyDraft}
                aria-label="답글"
                placeholder="답글 쓰기"
                onChange={(event) => setReplyDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    setReplyTo(null);
                  }
                }}
              />
              <Button type="submit" size="sm" color="primary" disabled={!replyDraft.trim()}>
                보내기
              </Button>
            </form>
          ) : (
            <div className="docs-editor-thread-actions">
              {!thread.resolved && (
                <Button size="xs" variant="ghost" onClick={() => setReplyTo(thread.id)}>
                  답글
                </Button>
              )}
              <Button
                size="xs"
                variant="ghost"
                leftIcon={<Icon name={thread.resolved ? 'refresh-cw' : 'circle-check'} size={14} />}
                onClick={() => resolveThread(thread.id, !thread.resolved)}
              >
                {thread.resolved ? '다시 열기' : '해결'}
              </Button>
            </div>
          )}
        </article>
      </li>
    );
  };

  const targetBlock = commentTarget ? blocks.find((block) => block.id === commentTarget) : undefined;
  const comments = commentsOpen && (
    <aside
      id={commentsId}
      className="docs-editor-comments"
      aria-label="댓글"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation();
          setCommentsOpen(false);
          commentsToggle.current?.focus();
        }
      }}
    >
      <header className="docs-editor-comments-head">
        <h3>
          댓글 <Badge size="sm" variant="soft">{openThreads.length}</Badge>
        </h3>
        <Button
          variant="ghost"
          size="sm"
          shape="square"
          aria-label="댓글 닫기"
          onClick={() => {
            setCommentsOpen(false);
            commentsToggle.current?.focus();
          }}
        >
          <Icon name="x" size={18} />
        </Button>
      </header>
      <Tabs
        size="sm"
        variant="box"
        justified
        activeKey={commentTab}
        onChange={setCommentTab}
        className="docs-editor-comment-tabs"
        items={[
          {
            key: 'open',
            label: `열림 ${openThreads.length}`,
            content: openThreads.length ? (
              <ul className="docs-editor-threads">{openThreads.map(threadCard)}</ul>
            ) : (
              <div className="docs-editor-empty">
                <Icon name="message-circle" size={22} />
                <p>열린 댓글이 없습니다. 블록 메뉴의 ‘댓글 달기’로 의견을 남겨 보세요.</p>
              </div>
            ),
          },
          {
            key: 'resolved',
            label: `해결됨 ${resolvedThreads.length}`,
            content: resolvedThreads.length ? (
              <ul className="docs-editor-threads">{resolvedThreads.map(threadCard)}</ul>
            ) : (
              <div className="docs-editor-empty">
                <Icon name="circle-check" size={22} />
                <p>해결한 댓글이 여기에 모입니다.</p>
              </div>
            ),
          },
        ]}
      />
      <form
        className="docs-editor-composer"
        onSubmit={(event) => {
          event.preventDefault();
          addThread();
        }}
      >
        <p className="docs-editor-composer-target">
          {targetBlock ? (
            <>
              <Icon name={docsBlockIcons[targetBlock.type]} size={14} />
              <span>‘{targetBlock.text.slice(0, 28) || docsBlockLabels[targetBlock.type]}’에 댓글</span>
              <button type="button" aria-label="블록 지정 해제" onClick={() => setCommentTarget(null)}>
                <Icon name="x" size={12} />
              </button>
            </>
          ) : (
            <>
              <Icon name="file" size={14} />
              <span>페이지 전체에 댓글</span>
            </>
          )}
        </p>
        <Textarea
          ref={composerRef}
          size="sm"
          rows={2}
          value={commentDraft}
          aria-label="새 댓글"
          placeholder="댓글을 남기세요 · Ctrl+Enter로 등록"
          onChange={(event) => setCommentDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              addThread();
            }
          }}
        />
        <Button type="submit" size="sm" color="primary" disabled={!commentDraft.trim()}>
          댓글 등록
        </Button>
      </form>
    </aside>
  );

  /* ---- render ---- */
  const crumbs = ancestors.map((item, index) => ({
    id: item.id,
    label: item.title || '제목 없음',
    icon: index === 0 ? <Icon name={item.icon} size={14} /> : undefined,
    href: index < ancestors.length - 1 ? '#' : undefined,
    onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      openPage(item.id);
    },
  }));
  const author = docsMember(page.author);

  return (
    <div
      ref={root}
      className="docs-editor"
      data-narrow={narrow || undefined}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
          event.preventDefault();
          saveNow();
        }
      }}
    >
      <Drawer
        className="docs-editor-drawer"
        open={narrow && drawerOpen}
        onOpenChange={setDrawerOpen}
        sidebar={narrow ? drawerSidebar : null}
        sidebarClassName="docs-editor-drawer-panel"
      >
        <div className="docs-editor-shell">
          {!narrow && sidebar}
          <div className="docs-editor-work" {...(narrow && drawerOpen ? { inert: '' } : {})}>
            <header className="docs-editor-topbar">
              {narrow && (
                <Button
                  ref={menuButton}
                  variant="ghost"
                  size="sm"
                  shape="square"
                  aria-label="페이지 목록 열기"
                  aria-expanded={drawerOpen}
                  onClick={() => setDrawerOpen(true)}
                >
                  <Icon name="menu" size={18} />
                </Button>
              )}
              <Breadcrumb className="docs-editor-crumbs" aria-label="페이지 경로" items={crumbs} />
              <span className="docs-editor-save" data-state={saveState}>
                {saveState === 'saving' ? (
                  <>
                    <span className="docs-editor-save-dot" aria-hidden="true" />
                    <ShimmeringText>저장 중…</ShimmeringText>
                  </>
                ) : (
                  <>
                    <Icon name="check" size={14} aria-hidden="true" />
                    <span>
                      저장됨<span className="docs-editor-save-time"> · {relative(savedAt, now)}</span>
                    </span>
                  </>
                )}
              </span>
              <div className="docs-editor-topbar-actions">
                <Tooltip content={`${others.map((member) => member.name).join(', ')} 님이 함께 보고 있습니다`} placement="bottom">
                  <div className="docs-editor-presence" tabIndex={0} aria-label={`함께 보는 사람 ${others.length + 1}명`}>
                    <AvatarGroup size="xs" max={3}>
                      {[docsMember(DOCS_ME), ...others].map((member) => (
                        <Avatar key={member.id} initials={member.initials} color={member.color} status="online" />
                      ))}
                    </AvatarGroup>
                  </div>
                </Tooltip>
                <Button
                  ref={commentsToggle}
                  variant={commentsOpen ? 'soft' : 'ghost'}
                  size="sm"
                  className="docs-editor-comments-toggle"
                  aria-pressed={commentsOpen}
                  aria-controls={commentsOpen ? commentsId : undefined}
                  aria-label={`댓글 ${openThreads.length}개`}
                  onClick={() => {
                    if (!commentsOpen) setCommentTarget(focusedBlock && blocks.some((block) => block.id === focusedBlock) ? focusedBlock : null);
                    setCommentsOpen(!commentsOpen);
                  }}
                >
                  <Icon name="message-square-more" size={16} />
                  <span className="docs-editor-hide-sm">댓글</span>
                  {openThreads.length > 0 && <span className="docs-editor-count">{openThreads.length}</span>}
                </Button>
                <Dropdown
                  align="end"
                  size="sm"
                  menuClassName="docs-editor-share-menu"
                  items={shareItems}
                  trigger={
                    <Button
                      as="div"
                      role="button"
                      tabIndex={0}
                      size="sm"
                      color="primary"
                      aria-haspopup="menu"
                      aria-label="공유"
                      className="docs-editor-share"
                    >
                      <Icon name={access === 'private' ? 'lock' : 'share-2'} size={16} />
                      <span className="docs-editor-hide-sm">공유</span>
                    </Button>
                  }
                />
                <Button
                  variant="ghost"
                  size="sm"
                  shape="square"
                  className="docs-editor-star"
                  aria-pressed={page.favorite}
                  aria-label={page.favorite ? '즐겨찾기에서 빼기' : '즐겨찾기에 추가'}
                  onClick={() => toggleFavorite(page.id)}
                >
                  <Icon name="star" size={16} />
                </Button>
              </div>
            </header>

            <div className="docs-editor-body" data-comments={commentsOpen || undefined}>
              <section className="docs-editor-main" aria-label="문서 본문">
                <ScrollProgress position="inline" container={scroller} className="docs-editor-progress" />
                <div ref={scroller} className="docs-editor-scroll">
                  <article key={page.id} className="docs-editor-page" data-entering={entering || undefined}>
                    {page.cover && (
                      <div className="docs-editor-cover" data-cover={page.cover}>
                        <span key={page.cover} className="docs-editor-cover-art" aria-hidden="true" />
                        <div className="docs-editor-cover-actions">
                          <Button size="xs" variant="surface" leftIcon={<Icon name="image" size={14} />} onClick={cycleCover}>
                            커버 변경
                          </Button>
                          <Button
                            size="xs"
                            variant="surface"
                            onClick={() => updatePage(page.id, (item) => ({ ...item, cover: null }))}
                          >
                            제거
                          </Button>
                        </div>
                      </div>
                    )}
                    <div className="docs-editor-head" data-cover={page.cover ? true : undefined}>
                      <span className="docs-editor-page-icon" aria-hidden="true">
                        <Icon name={page.icon} size={28} />
                      </span>
                      {!page.cover && (
                        <Button
                          size="xs"
                          variant="ghost"
                          className="docs-editor-add-cover"
                          leftIcon={<Icon name="image-plus" size={14} />}
                          onClick={() => updatePage(page.id, (item) => ({ ...item, cover: 'waves' }))}
                        >
                          커버 추가
                        </Button>
                      )}
                      <h2
                        ref={titleRef}
                        className="docs-editor-title docs-editor-editable"
                        contentEditable="plaintext-only"
                        suppressContentEditableWarning
                        role="textbox"
                        aria-label="페이지 제목"
                        data-placeholder="제목 없음"
                        data-empty={page.title === '' || undefined}
                        onInput={onTitleInput}
                        onKeyDown={onTitleKey}
                      />
                      <div className="docs-editor-byline">
                        <Avatar size="xs" initials={author.initials} color={author.color} aria-hidden="true" />
                        <span>{author.name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{relative(page.updatedAt, now)} 수정</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {access === 'team' ? '팀 전체 공개' : access === 'link' ? '링크 공개' : '나만 보기'}
                        </span>
                      </div>
                    </div>
                    <div ref={canvas} className="docs-editor-canvas">
                      {blocks.map((block, index) => (
                        <div
                          key={block.id}
                          className="docs-editor-block-slot"
                          style={{ '--i': Math.min(index, 12) } as CSSProperties}
                        >
                          <DocsBlockRow
                            block={block}
                            first={index === 0}
                            last={index === blocks.length - 1}
                            flash={flashId === block.id}
                            comments={commentCounts.get(block.id) ?? 0}
                            presence={initialDocsPresence[block.id] ? docsMember(initialDocsPresence[block.id]) : undefined}
                            slash={
                              slash?.blockId === block.id
                                ? {
                                    menuId: slashMenuId,
                                    activeId: slashOptions[slash.index]
                                      ? `${slashMenuId}-${slashOptions[slash.index].type}`
                                      : undefined,
                                  }
                                : undefined
                            }
                            registerEditable={(id, element) => {
                              if (element) editables.current.set(id, element);
                              else editables.current.delete(id);
                            }}
                            registerHandle={(id, element) => {
                              if (element) handles.current.set(id, element);
                              else handles.current.delete(id);
                            }}
                            onText={onText}
                            onKeyDown={onBlockKey}
                            onFocusBlock={(id) => {
                              setFocusedBlock(id);
                              if (slash && slash.blockId !== id) setSlash(null);
                            }}
                            onToggle={(id, checked) => {
                              updateBlocks((list) => list.map((item) => (item.id === id ? { ...item, checked } : item)));
                              setAnnouncement(checked ? '할 일을 완료했습니다.' : '할 일을 다시 열었습니다.');
                            }}
                            onAction={(id, action) => blockAction(id, action)}
                            onConvert={convertBlock}
                            onAddBelow={addBelow}
                            onShowComments={showComments}
                          />
                        </div>
                      ))}
                      {slash && (
                        <div
                          id={slashMenuId}
                          className="docs-editor-slash"
                          role="listbox"
                          aria-label="넣을 블록"
                          style={{ top: slash.top, left: slash.left }}
                        >
                          <p className="docs-editor-slash-label" aria-hidden="true">
                            {slash.query ? `‘${slash.query}’ 검색` : '기본 블록'}
                          </p>
                          {slashOptions.length ? (
                            slashOptions.map((command, index) => (
                              <div
                                key={command.type}
                                id={`${slashMenuId}-${command.type}`}
                                role="option"
                                aria-selected={index === slash.index}
                                className="docs-editor-slash-option"
                                onMouseDown={(event) => event.preventDefault()}
                                onMouseMove={() =>
                                  setSlash((current) => (current && current.index !== index ? { ...current, index } : current))
                                }
                                onClick={() => applySlash(command)}
                              >
                                <span className="docs-editor-slash-icon" data-level={command.type} aria-hidden="true">
                                  {command.type === 'h1' || command.type === 'h2' || command.type === 'h3' ? (
                                    <strong>{command.type.toUpperCase()}</strong>
                                  ) : (
                                    <Icon name={docsBlockIcons[command.type]} size={16} />
                                  )}
                                </span>
                                <span className="docs-editor-slash-text">
                                  <strong>{command.label}</strong>
                                  <small>{command.hint}</small>
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="docs-editor-slash-empty">일치하는 블록이 없습니다</p>
                          )}
                        </div>
                      )}
                    </div>
                    <button type="button" className="docs-editor-tail" tabIndex={-1} aria-hidden="true" onClick={focusEnd}>
                      <span>클릭해서 이어 쓰기</span>
                    </button>
                  </article>
                </div>
              </section>

              <aside className="docs-editor-outline" aria-label="문서 개요와 정보">
                <section aria-labelledby={`${baseId}-toc`}>
                  <h3 id={`${baseId}-toc`} className="docs-editor-side-label">
                    목차
                  </h3>
                  {headings.length ? (
                    <Highlight mode="active" className="docs-editor-toc">
                      <ul>
                        {headings.map((heading) => (
                          <li key={heading.id}>
                            <button
                              type="button"
                              data-highlight-item
                              data-level={heading.type}
                              aria-current={activeHeading === heading.id ? 'location' : undefined}
                              onClick={() => jumpToBlock(heading.id)}
                            >
                              {heading.text || '제목 없음'}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </Highlight>
                  ) : (
                    <p className="docs-editor-side-hint">제목 블록을 넣으면 목차가 만들어집니다.</p>
                  )}
                </section>
                <section aria-labelledby={`${baseId}-info`} className="docs-editor-info">
                  <h3 id={`${baseId}-info`} className="docs-editor-side-label">
                    페이지 정보
                  </h3>
                  <dl>
                    <div>
                      <dt>작성자</dt>
                      <dd className="docs-editor-info-author">
                        <Avatar size="xs" initials={author.initials} color={author.color} aria-hidden="true" />
                        {author.name}
                      </dd>
                    </div>
                    <div>
                      <dt>만든 날</dt>
                      <dd>{page.createdAt}</dd>
                    </div>
                    <div>
                      <dt>수정 시간</dt>
                      <dd>{relative(page.updatedAt, now)}</dd>
                    </div>
                    <div>
                      <dt>단어 수</dt>
                      <dd>
                        <SlidingNumber value={wordCount} locale="ko-KR" />
                      </dd>
                    </div>
                    <div>
                      <dt>글자 수</dt>
                      <dd>
                        <SlidingNumber value={charCount} locale="ko-KR" />
                      </dd>
                    </div>
                    <div>
                      <dt>읽는 시간</dt>
                      <dd>약 {readMinutes}분</dd>
                    </div>
                  </dl>
                </section>
                <section aria-labelledby={`${baseId}-people`} className="docs-editor-people">
                  <h3 id={`${baseId}-people`} className="docs-editor-side-label">
                    공동 작업자
                  </h3>
                  <ul>
                    {docsMembers.map((member) => (
                      <li key={member.id}>
                        <Avatar
                          size="xs"
                          initials={member.initials}
                          color={member.color}
                          status={member.online ? 'online' : 'offline'}
                          aria-hidden="true"
                        />
                        <span>
                          <strong>
                            {member.name}
                            {member.id === DOCS_ME && ' (나)'}
                          </strong>
                          <small>{member.online ? '지금 보는 중' : member.role}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </aside>
              {comments}
            </div>
          </div>
        </div>
      </Drawer>

      <Modal
        open={inviteOpen}
        size="sm"
        title="멤버 초대"
        onClose={() => {
          setInviteOpen(false);
          setInviteError('');
        }}
        footer={
          <>
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>
              취소
            </Button>
            <Button color="primary" onClick={sendInvite}>
              초대 보내기
            </Button>
          </>
        }
      >
        <form
          className="docs-editor-invite"
          onSubmit={(event) => {
            event.preventDefault();
            sendInvite();
          }}
        >
          <label htmlFor={`${baseId}-email`}>이메일</label>
          <Input
            id={`${baseId}-email`}
            type="email"
            value={inviteEmail}
            placeholder="name@company.com"
            color={inviteError ? 'error' : undefined}
            aria-invalid={Boolean(inviteError)}
            aria-describedby={inviteError ? `${baseId}-email-error` : undefined}
            onChange={(event) => {
              setInviteEmail(event.target.value);
              setInviteError('');
            }}
          />
          {inviteError && (
            <p id={`${baseId}-email-error`} className="docs-editor-invite-error" role="alert">
              {inviteError}
            </p>
          )}
          <label htmlFor={`${baseId}-role`}>권한</label>
          <Select
            id={`${baseId}-role`}
            value={inviteRole}
            onChange={(event) => setInviteRole(event.target.value)}
            options={[
              { value: 'edit', label: '편집 가능' },
              { value: 'comment', label: '댓글 가능' },
              { value: 'view', label: '보기 가능' },
            ]}
          />
        </form>
      </Modal>

      <p className="nw-sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
