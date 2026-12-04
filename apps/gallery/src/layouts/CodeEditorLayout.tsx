import './code-editor.css';
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { foldAll, unfoldAll } from '@codemirror/language';
import { toggleComment } from '@codemirror/commands';
import { selectNextOccurrence } from '@codemirror/search';
import {
  Badge,
  Breadcrumb,
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
  Drawer,
  Dropdown,
  Icon,
  KbdGroup,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  Status,
  Tooltip,
  TooltipShortcut,
  usePanelRef,
  type DropdownItem,
  type IconName,
} from '@neowave/core';
import {
  CODE_EDITOR_BRANCH,
  CODE_EDITOR_PROJECT,
  codeEditorFiles,
  codeEditorFolders,
  codeEditorHead,
  codeEditorInitialTabs,
} from './code-editor-data';
import {
  ancestorsOf,
  basename,
  changesOf,
  checkFile,
  detectIndent,
  dirname,
  isInside,
  joinPath,
  languageLabels,
  languageOf,
  nameError,
  regexpError,
  replaceAllIn,
  searchFiles,
  severityOrder,
  type Change,
  type ChangeStatus,
  type Problem,
  type ProblemSeverity,
} from './code-editor-model';
import { defaultCodeEditorSettings, type CodeEditorSettings } from './code-editor-cm';
import { CodeEditorPane, emptyCursor, type CodeEditorPaneHandle, type CursorInfo } from './code-editor-editor';
import { Explorer } from './code-editor-explorer';
import { ChangesView, SearchView, SettingsView, initialSearch, type Commit, type SearchState } from './code-editor-side';
import { BottomPanel, type OutputLine, type PanelTab } from './code-editor-bottom';
import { CommandPalette, type PaletteCommand } from './code-editor-palette';
import { DeleteModal, ShortcutsModal, UnsavedModal } from './code-editor-dialogs';
import { useTerminal, type TerminalContext, type TermTask } from './code-editor-terminal';
import { FileIcon, isTypingTarget, useInert } from './code-editor-parts';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { notify } from '../shared/toast';
import { useNow } from '../shared/time';

/* ---- helpers ---------------------------------------------------------------------- */

type SideView = 'explorer' | 'search' | 'changes' | 'settings';
type Doc = { text: string; saved: string };

/** Below this width the side panel is a Drawer */
const NARROW = 900;
/** Below this width the activity bar gives way to a top bar (editor only + menu) */
const COMPACT = 560;

const VIEWS: { id: SideView; label: string; icon: IconName; keys?: string[] }[] = [
  { id: 'explorer', label: '탐색기', icon: 'file', keys: ['Ctrl', 'Shift', 'E'] },
  { id: 'search', label: '검색', icon: 'search', keys: ['Ctrl', 'Shift', 'F'] },
  { id: 'changes', label: '변경 사항', icon: 'git-branch' },
  { id: 'settings', label: '설정', icon: 'settings' },
];
const VIEW_LABEL: Record<SideView, string> = { explorer: '탐색기', search: '검색', changes: '변경 사항', settings: '설정' };

const HOUR = 3_600_000;
const initialCommits = (): Commit[] => [
  { id: 'a41c9e2', message: 'feat: 할 일에 마감일 필드 추가', at: Date.now() - 2 * HOUR, files: 2 },
  { id: '7d03b18', message: 'fix: 빈 할 일은 추가하지 않음', at: Date.now() - 26 * HOUR, files: 1 },
  { id: 'c2f5e60', message: 'chore: 프로젝트 시작', at: Date.now() - 74 * HOUR, files: 13 },
];

let outputId = 0;
const outputLine = (level: OutputLine['level'], text: string): OutputLine => ({ id: (outputId += 1), at: Date.now(), level, text });

/** Tiny external store: the status bar follows the cursor without re-rendering the layout */
function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
type Store<T> = ReturnType<typeof createStore<T>>;

/** The layout's own width (the same edge the container queries use) */
function useWidth(ref: RefObject<HTMLElement>) {
  const [width, setWidth] = useState(1200);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    setWidth(element.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const shortHash = () => Math.floor(Math.random() * 0xfffffff).toString(16).padStart(7, '0');

/* ---- layout ------------------------------------------------------------------------ */

export function CodeEditorLayout() {
  const baseId = useId();
  const root = useRef<HTMLDivElement>(null);
  const width = useWidth(root);
  const narrow = width < NARROW;
  const compact = width < COMPACT;

  /* ---- project state ---- */
  const [docs, setDocs] = useState<Record<string, Doc>>(() =>
    Object.fromEntries(Object.entries(codeEditorFiles).map(([path, text]) => [path, { text, saved: text }])),
  );
  const [head, setHead] = useState<Record<string, string>>(codeEditorHead);
  const [folders, setFolders] = useState<string[]>(codeEditorFolders);
  const [commits, setCommits] = useState<Commit[]>(initialCommits);
  const [tabs, setTabs] = useState<string[]>(codeEditorInitialTabs);
  const [active, setActive] = useState<string | null>(codeEditorInitialTabs[codeEditorInitialTabs.length - 1]);
  const [recent, setRecent] = useState<string[]>(() => [...codeEditorInitialTabs].reverse());
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['src', 'src/components']));
  const [indents, setIndents] = useState<Record<string, 2 | 4>>({});
  const [settings, setSettings] = useState<CodeEditorSettings>(defaultCodeEditorSettings);

  /* ---- chrome state ---- */
  const [view, setView] = useState<SideView>('explorer');
  const [sideOpen, setSideOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState<PanelTab>('problems');
  const [search, setSearch] = useState<SearchState>(initialSearch);
  const [palette, setPalette] = useState({ open: false, query: '' });
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [deleting, setDeleting] = useState<{ path: string; folder: boolean } | null>(null);
  const [closing, setClosing] = useState<string[] | null>(null);
  const [output, setOutput] = useState<OutputLine[]>(() => [
    outputLine('info', `[git] 저장소를 열었습니다: ${CODE_EDITOR_PROJECT} (${CODE_EDITOR_BRANCH})`),
    outputLine('info', `[TypeScript] 프로젝트를 불러왔습니다. 파일 ${Object.keys(codeEditorFiles).length}개`),
  ]);
  const [reveal, setReveal] = useState<{ path: string; tick: number } | null>(null);
  const [afterOpen, setAfterOpen] = useState<{ path: string; from?: number; to?: number; focus: boolean; tick: number } | null>(null);
  const [dragTab, setDragTab] = useState<string | null>(null);
  const [announcement, announce] = useAnnouncer();
  const now = useNow(30_000);

  const pane = useRef<CodeEditorPaneHandle>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const terminalInput = useRef<HTMLInputElement>(null);
  const tabRefs = useRef(new Map<string, HTMLElement>());
  const sidePanel = usePanelRef();
  const bottomPanel = usePanelRef();
  const sideBox = useRef<HTMLDivElement>(null);
  const panelBox = useRef<HTMLDivElement>(null);
  const cursor = useMemo(() => createStore<CursorInfo>(emptyCursor), []);
  const docsRef = useRef(docs);
  docsRef.current = docs;

  const editorPanelId = `${baseId}-editor`;
  const tabId = (path: string) => `${baseId}-tab-${path}`;

  /* ---- derived ---- */
  const pathKey = Object.keys(docs).sort().join('\n');
  const paths = useMemo(() => (pathKey ? pathKey.split('\n') : []), [pathKey]);
  const dirty = useMemo(() => new Set(paths.filter((path) => docs[path].text !== docs[path].saved)), [docs, paths]);
  const saved = useMemo(() => Object.fromEntries(paths.map((path) => [path, docs[path].saved])), [docs, paths]);
  const changes = useMemo(() => changesOf(saved, head), [saved, head]);
  const changeMap = useMemo(() => new Map<string, ChangeStatus>(changes.map((change) => [change.path, change.status])), [changes]);

  const deferredDocs = useDeferredValue(docs);
  const texts = useMemo(
    () => Object.fromEntries(Object.entries(deferredDocs).map(([path, doc]) => [path, doc.text])),
    [deferredDocs],
  );
  const problems = useMemo(
    () => Object.keys(texts).flatMap((path) => checkFile(path, texts[path])),
    [texts],
  );
  const worst = useMemo(() => {
    const map = new Map<string, ProblemSeverity>();
    problems.forEach((problem) => {
      const known = map.get(problem.path);
      if (!known || severityOrder[problem.severity] < severityOrder[known]) map.set(problem.path, problem.severity);
    });
    return map;
  }, [problems]);
  const problemCounts = useMemo(() => {
    const counts: Record<ProblemSeverity, number> = { error: 0, warning: 0, info: 0 };
    problems.forEach((problem) => (counts[problem.severity] += 1));
    return counts;
  }, [problems]);

  const deferredSearch = useDeferredValue(search);
  const searchError = regexpError(deferredSearch);
  const results = useMemo(() => searchFiles(texts, deferredSearch), [texts, deferredSearch]);

  const indentOf = useCallback(
    (path: string): 2 | 4 => {
      const known = indents[path];
      if (known) return known;
      const text = docsRef.current[path]?.text ?? '';
      return text.trim() ? detectIndent(text) : settings.defaultIndent;
    },
    [indents, settings.defaultIndent],
  );

  /* ---- terminal ---- */
  const terminalContext = useRef<TerminalContext>({
    project: CODE_EDITOR_PROJECT,
    branch: CODE_EDITOR_BRANCH,
    files: {},
    folders: [],
    problems: [],
    changes: [],
    commits: [],
  });
  terminalContext.current = {
    project: CODE_EDITOR_PROJECT,
    branch: CODE_EDITOR_BRANCH,
    files: Object.fromEntries(paths.map((path) => [path, docs[path].text])),
    folders,
    problems,
    changes,
    commits,
  };
  const log = useCallback((level: OutputLine['level'], text: string) => {
    setOutput((current) => [...current, outputLine(level, text)].slice(-300));
  }, []);
  const onTaskEnd = useCallback(
    (task: TermTask, ok: boolean) => {
      if (task === 'build') {
        log(ok ? 'success' : 'error', ok ? '[빌드] 성공했습니다.' : '[빌드] 실패했습니다. 문제 패널을 확인하세요.');
        announce(ok ? '빌드에 성공했습니다.' : '빌드에 실패했습니다.');
      } else if (task === 'test') {
        log(ok ? 'success' : 'error', ok ? '[테스트] 모두 통과했습니다.' : '[테스트] 실패한 테스트가 있습니다.');
        announce(ok ? '테스트를 모두 통과했습니다.' : '실패한 테스트가 있습니다.');
      }
    },
    [announce, log],
  );
  const terminal = useTerminal(terminalContext, onTaskEnd);
  const { notifySave } = terminal; // stable: saving does not change when the terminal prints

  /* ---- panels ---- */
  const sideVisible = sideOpen && !narrow;
  useEffect(() => {
    const handle = sidePanel.current;
    if (!handle) return;
    if (sideVisible && handle.isCollapsed()) handle.expand();
    else if (!sideVisible && !handle.isCollapsed()) handle.collapse();
  }, [sideVisible, sidePanel]);
  useEffect(() => {
    const handle = bottomPanel.current;
    if (!handle) return;
    if (panelOpen && handle.isCollapsed()) handle.expand();
    else if (!panelOpen && !handle.isCollapsed()) handle.collapse();
  }, [panelOpen, bottomPanel]);
  useInert(sideBox, !sideVisible);
  useInert(panelBox, !panelOpen);

  useEffect(() => {
    if (!narrow) setDrawerOpen(false);
  }, [narrow]);
  // very narrow: editor only (the panel stays one tap away in the top bar)
  useEffect(() => {
    if (compact) setPanelOpen(false);
  }, [compact]);

  /* ---- after opening: reveal a range / move focus into the editor ---- */
  useEffect(() => {
    if (!afterOpen || afterOpen.path !== active) return;
    const handle = pane.current;
    if (!handle) return;
    if (afterOpen.from !== undefined) handle.reveal(afterOpen.path, afterOpen.from, afterOpen.to);
    else if (afterOpen.focus) handle.focus();
    setAfterOpen(null);
  }, [afterOpen, active]);

  /* ---- files ---- */
  const openFile = useCallback(
    (path: string, options: { focus?: boolean; from?: number; to?: number } = {}) => {
      if (!(path in docsRef.current)) return;
      setTabs((current) => {
        if (current.includes(path)) return current;
        const at = active ? current.indexOf(active) + 1 : current.length;
        return [...current.slice(0, at), path, ...current.slice(at)];
      });
      setActive(path);
      setRecent((current) => [path, ...current.filter((item) => item !== path)].slice(0, 20));
      setIndents((current) => {
        if (current[path]) return current;
        const text = docsRef.current[path]?.text ?? '';
        return { ...current, [path]: text.trim() ? detectIndent(text) : settings.defaultIndent };
      });
      if (options.focus || options.from !== undefined) {
        setAfterOpen({ path, from: options.from, to: options.to, focus: !!options.focus, tick: Date.now() });
        setDrawerOpen(false);
      }
    },
    [active, settings.defaultIndent],
  );

  const onEditorChange = useCallback((path: string, text: string) => {
    setDocs((current) => (current[path] && current[path].text !== text ? { ...current, [path]: { ...current[path], text } } : current));
  }, []);

  const onCursor = useCallback(
    (info: CursorInfo) => {
      const known = cursor.get();
      if (
        known.line !== info.line ||
        known.col !== info.col ||
        known.selections !== info.selections ||
        known.selected !== info.selected ||
        known.lines !== info.lines
      )
        cursor.set(info);
    },
    [cursor],
  );

  /** Change a file's text from outside the editor (replace in files, revert) */
  const writeText = (path: string, text: string) => {
    if (pane.current) pane.current.setDoc(path, text);
    else onEditorChange(path, text);
  };

  const save = useCallback(
    (path: string | null, quiet = false) => {
      if (!path) return;
      const doc = docsRef.current[path];
      if (!doc) return;
      if (doc.text !== doc.saved) {
        setDocs((current) => (current[path] ? { ...current, [path]: { ...current[path], saved: current[path].text } } : current));
        log('info', `저장: ${path}`);
        notifySave(path);
      }
      if (!quiet) announce(`${basename(path)}을(를) 저장했습니다.`);
    },
    [announce, log, notifySave],
  );

  const saveAll = useCallback(() => {
    const list = Object.keys(docsRef.current).filter((path) => docsRef.current[path].text !== docsRef.current[path].saved);
    list.forEach((path) => save(path, true));
    announce(list.length ? `파일 ${list.length}개를 저장했습니다.` : '저장할 변경 사항이 없습니다.');
  }, [announce, save]);

  // auto save: 1s after the last edit — not while the unsaved-changes dialog is asking about those files
  useEffect(() => {
    if (!settings.autoSave || !dirty.size || closing) return undefined;
    const timer = window.setTimeout(() => {
      Object.keys(docsRef.current)
        .filter((path) => docsRef.current[path].text !== docsRef.current[path].saved)
        .forEach((path) => save(path, true));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [docs, dirty.size, settings.autoSave, save, closing]);

  /** Close tabs without asking. `discard`: unsaved text goes back to the saved version. */
  const finishClose = (closed: string[], discard: boolean) => {
    if (!closed.length) return;
    const remaining = tabs.filter((path) => !closed.includes(path));
    closed.forEach((path) => pane.current?.drop(path));
    if (discard) {
      setDocs((current) => {
        const next = { ...current };
        closed.forEach((path) => {
          if (next[path]) next[path] = { ...next[path], text: next[path].saved };
        });
        return next;
      });
    }
    setTabs(remaining);
    if (active && closed.includes(active)) {
      const index = tabs.indexOf(active);
      const next =
        recent.find((path) => remaining.includes(path)) ?? remaining[Math.min(index, remaining.length - 1)] ?? null;
      setActive(next);
      if (next) requestAnimationFrame(() => tabRefs.current.get(next)?.focus({ preventScroll: true }));
    }
    announce(closed.length === 1 ? `${basename(closed[0])}을(를) 닫았습니다.` : `탭 ${closed.length}개를 닫았습니다.`);
  };

  const closeTabs = (closed: string[]) => {
    const unsaved = closed.filter((path) => dirty.has(path));
    if (unsaved.length) setClosing(closed);
    else finishClose(closed, false);
  };

  // nothing left to ask about (saved meanwhile): finish the close instead of leaving the dialog half open
  useEffect(() => {
    if (closing && !closing.some((path) => dirty.has(path))) {
      finishClose(closing, false);
      setClosing(null);
    }
    // finishClose reads the current tabs; run only when the question or the dirty set changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing, dirty]);

  /* ---- explorer operations ---- */
  const toggleFolder = (path: string, open?: boolean) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (open ?? !next.has(path)) next.add(path);
      else next.delete(path);
      return next;
    });

  const siblingsOf = (parent: string) => [
    ...paths.filter((path) => dirname(path) === parent).map(basename),
    ...folders.filter((path) => dirname(path) === parent).map(basename),
  ];

  const createEntry = (parent: string, name: string, kind: 'file' | 'folder'): string => {
    const clean = name.trim().replace(/\/+$/, '');
    const error = nameError(clean, []);
    if (error) return error;
    const path = joinPath(parent, clean);
    if (path in docs || folders.includes(path)) return `‘${clean}’이(가) 이미 있습니다.`;
    const above = ancestorsOf(path);
    if (above.some((folder) => folder in docs)) return '같은 이름의 파일이 경로에 있습니다.';
    setFolders((current) => Array.from(new Set([...current, ...above, ...(kind === 'folder' ? [path] : [])])));
    setExpanded((current) => new Set([...current, ...above, ...(kind === 'folder' ? [path] : [])]));
    if (kind === 'file') {
      setDocs((current) => ({ ...current, [path]: { text: '', saved: '' } }));
      setIndents((current) => ({ ...current, [path]: settings.defaultIndent }));
      // the new file exists after this render
      requestAnimationFrame(() => {
        docsRef.current = { ...docsRef.current, [path]: docsRef.current[path] ?? { text: '', saved: '' } };
        openFile(path, { focus: true });
      });
      log('info', `새 파일: ${path}`);
      announce(`${clean} 파일을 만들었습니다.`);
    } else {
      log('info', `새 폴더: ${path}`);
      announce(`${clean} 폴더를 만들었습니다.`);
    }
    return '';
  };

  const renameEntry = (path: string, name: string): string => {
    const clean = name.trim();
    if (clean.includes('/')) return '이름에 / 를 쓸 수 없습니다.';
    const error = nameError(clean, siblingsOf(dirname(path)).filter((item) => item !== basename(path)));
    if (error) return error;
    const next = joinPath(dirname(path), clean);
    const move = (item: string) => (item === path ? next : isInside(item, path) ? next + item.slice(path.length) : item);
    setDocs((current) => Object.fromEntries(Object.entries(current).map(([key, doc]) => [move(key), doc])));
    setFolders((current) => current.map(move));
    setTabs((current) => current.map(move));
    setActive((current) => (current ? move(current) : current));
    setRecent((current) => current.map(move));
    setExpanded((current) => new Set([...current].map(move)));
    setIndents((current) => Object.fromEntries(Object.entries(current).map(([key, value]) => [move(key), value])));
    pane.current?.rename(path, next);
    log('info', `이름 바꿈: ${path} → ${next}`);
    announce(`${basename(path)}의 이름을 ${clean}(으)로 바꿨습니다.`);
    return '';
  };

  const deleteEntry = () => {
    if (!deleting) return;
    const { path, folder } = deleting;
    const doomed = (item: string) => item === path || isInside(item, path);
    const removedDocs = Object.fromEntries(Object.entries(docs).filter(([key]) => doomed(key)));
    const removedFolders = folders.filter(doomed);
    const closed = tabs.filter(doomed);
    finishClose(closed, false);
    pane.current?.drop(path);
    setDocs((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !doomed(key))));
    setFolders((current) => current.filter((item) => !doomed(item)));
    setDeleting(null);
    log('info', `삭제: ${path}`);
    let handle: { close: () => void } | undefined;
    handle = notify.info(`‘${basename(path)}’ ${folder ? '폴더를' : '파일을'} 삭제했습니다.`, {
      autoClose: 6000,
      actions: (
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            setDocs((current) => ({ ...current, ...removedDocs }));
            setFolders((current) => Array.from(new Set([...current, ...removedFolders])));
            handle?.close();
            announce('삭제를 되돌렸습니다.');
          }}
        >
          되돌리기
        </Button>
      ),
    });
  };

  const revealInExplorer = (path: string) => {
    setExpanded((current) => new Set([...current, ...ancestorsOf(path)]));
    setView('explorer');
    if (narrow) setDrawerOpen(true);
    else setSideOpen(true);
    setReveal({ path, tick: Date.now() });
  };

  /* ---- changes ---- */
  const revertChange = (change: Change) => {
    if (change.status === 'added') {
      setDeleting({ path: change.path, folder: false });
      return;
    }
    const text = head[change.path];
    if (change.status === 'deleted') {
      setDocs((current) => ({ ...current, [change.path]: { text, saved: text } }));
      setFolders((current) => Array.from(new Set([...current, ...ancestorsOf(change.path)])));
    } else {
      writeText(change.path, text);
      setDocs((current) => (current[change.path] ? { ...current, [change.path]: { text, saved: text } } : current));
    }
    log('info', `[git] 되돌림: ${change.path}`);
    announce(`${basename(change.path)}의 변경을 취소했습니다.`);
  };

  const commit = (message: string) => {
    const count = changes.length;
    setHead(saved);
    const id = shortHash();
    setCommits((current) => [{ id, message, at: Date.now(), files: count }, ...current]);
    log('success', `[git] ${CODE_EDITOR_BRANCH} ${id}: ${message} (파일 ${count}개)`);
    notify.success(`${CODE_EDITOR_BRANCH}에 커밋했습니다 · 파일 ${count}개`, { autoClose: 2600 });
    announce(`커밋했습니다. 파일 ${count}개.`);
  };

  /* ---- search ---- */
  const replaceInFiles = () => {
    // search again with the current query and text (the results list may still show the deferred one)
    const current = Object.fromEntries(Object.entries(docsRef.current).map(([path, doc]) => [path, doc.text]));
    let files = 0;
    let count = 0;
    searchFiles(current, search).forEach(({ path }) => {
      const doc = docsRef.current[path];
      if (!doc) return;
      const replaced = replaceAllIn(doc.text, search, search.replace);
      if (replaced.count) {
        writeText(path, replaced.text);
        files += 1;
        count += replaced.count;
      }
    });
    const message = `파일 ${files}개에서 ${count}곳을 바꿨습니다. 저장은 따로 하세요.`;
    notify.success(message, { autoClose: 3000 });
    announce(message);
  };

  /* ---- views & panels ---- */
  const showView = (next: SideView, options: { toggle?: boolean } = {}) => {
    if (narrow) {
      setView(next);
      setDrawerOpen(true);
    } else if (options.toggle && view === next && sideOpen) {
      setSideOpen(false);
    } else {
      setView(next);
      setSideOpen(true);
    }
    if (next === 'search')
      requestAnimationFrame(() => {
        searchInput.current?.focus();
        searchInput.current?.select(); // typing replaces the prefilled selection
      });
  };

  const toggleSide = () => {
    if (narrow) setDrawerOpen((open) => !open);
    else setSideOpen((open) => !open);
  };

  const togglePanel = () => setPanelOpen((open) => !open);

  const showPanel = (tab: PanelTab, focus = false) => {
    setPanelTab(tab);
    setPanelOpen(true);
    if (focus && tab === 'terminal') requestAnimationFrame(() => terminalInput.current?.focus());
  };

  const searchSelection = () => {
    let selected = '';
    pane.current?.run((target) => {
      const { from, to } = target.state.selection.main;
      selected = target.state.sliceDoc(from, to);
      return true;
    });
    if (selected && !selected.includes('\n')) setSearch((current) => ({ ...current, query: selected }));
    showView('search');
  };

  const openPalette = (query: string) => setPalette({ open: true, query });

  const goToLine = (line: number, col: number) => {
    if (!active) return;
    const lines = (docsRef.current[active]?.text ?? '').split('\n');
    const target = Math.min(Math.max(1, line), lines.length);
    const offset = lines.slice(0, target - 1).reduce((sum, item) => sum + item.length + 1, 0) + Math.min(col - 1, lines[target - 1].length);
    // like opening a file: reveal (and focus) after the palette dialog has closed and the page is no longer inert
    setAfterOpen({ path: active, from: offset, to: offset, focus: true, tick: Date.now() });
  };

  const runInEditor = (command: Parameters<CodeEditorPaneHandle['run']>[0]) => pane.current?.run(command);

  /* ---- commands (palette) ---- */
  const commands: PaletteCommand[] = [
    { id: 'quick-open', category: '파일', label: '파일 빠르게 열기', keys: ['Ctrl', 'P'], run: () => openPalette('') },
    { id: 'save', category: '파일', label: '저장', keys: ['Ctrl', 'S'], run: () => save(active), disabled: !active },
    { id: 'save-all', category: '파일', label: '모두 저장', keys: ['Ctrl', 'Alt', 'S'], run: saveAll, disabled: !dirty.size },
    { id: 'new-file', category: '파일', label: '새 파일', run: () => showView('explorer') },
    { id: 'close', category: '보기', label: '편집기 닫기', keys: ['Alt', 'W'], run: () => active && closeTabs([active]), disabled: !active },
    { id: 'close-others', category: '보기', label: '다른 편집기 닫기', run: () => closeTabs(tabs.filter((path) => path !== active)), disabled: tabs.length < 2 },
    { id: 'close-all', category: '보기', label: '모든 편집기 닫기', run: () => closeTabs(tabs), disabled: !tabs.length },
    { id: 'explorer', category: '보기', label: '탐색기 표시', keys: ['Ctrl', 'Shift', 'E'], run: () => showView('explorer') },
    { id: 'search', category: '보기', label: '검색 표시', keys: ['Ctrl', 'Shift', 'F'], run: () => showView('search') },
    { id: 'changes', category: '보기', label: '변경 사항 표시', run: () => showView('changes') },
    { id: 'settings', category: '보기', label: '설정 열기', run: () => showView('settings') },
    { id: 'toggle-side', category: '보기', label: '사이드바 보이기/숨기기', keys: ['Ctrl', 'B'], run: toggleSide },
    { id: 'toggle-panel', category: '보기', label: '하단 패널 보이기/숨기기', keys: ['Ctrl', 'J'], run: togglePanel },
    { id: 'problems', category: '보기', label: '문제 보기', run: () => showPanel('problems') },
    { id: 'output', category: '보기', label: '출력 보기', run: () => showPanel('output') },
    { id: 'terminal', category: '터미널', label: '터미널 열기', keys: ['Ctrl', '`'], run: () => showPanel('terminal', true) },
    { id: 'npm-dev', category: '터미널', label: 'npm run dev', run: () => { showPanel('terminal', true); terminal.run('npm run dev'); }, disabled: !!terminal.task },
    { id: 'npm-build', category: '터미널', label: 'npm run build', run: () => { showPanel('terminal', true); terminal.run('npm run build'); }, disabled: !!terminal.task },
    { id: 'npm-test', category: '터미널', label: 'npm test', run: () => { showPanel('terminal', true); terminal.run('npm test'); }, disabled: !!terminal.task },
    { id: 'find', category: '편집', label: '찾기', keys: ['Ctrl', 'F'], run: () => pane.current?.openFind(false), disabled: !active },
    { id: 'replace', category: '편집', label: '바꾸기', keys: ['Ctrl', 'H'], run: () => pane.current?.openFind(true), disabled: !active },
    { id: 'go-to-line', category: '편집', label: '줄로 이동', keys: ['Ctrl', 'Alt', 'G'], run: () => openPalette(':'), disabled: !active },
    { id: 'comment', category: '편집', label: '줄 주석 토글', keys: ['Ctrl', '/'], run: () => runInEditor(toggleComment), disabled: !active },
    { id: 'next-occurrence', category: '편집', label: '다음 같은 단어도 선택', keys: ['Ctrl', 'D'], run: () => runInEditor(selectNextOccurrence), disabled: !active },
    { id: 'fold-all', category: '편집', label: '모두 접기', keys: ['Ctrl', 'Alt', '['], run: () => runInEditor(foldAll), disabled: !active },
    { id: 'unfold-all', category: '편집', label: '모두 펼치기', keys: ['Ctrl', 'Alt', ']'], run: () => runInEditor(unfoldAll), disabled: !active },
    { id: 'wrap', category: '보기', label: settings.wordWrap ? '줄 바꿈 끄기' : '줄 바꿈 켜기', keys: ['Alt', 'Z'], run: () => setSettings((current) => ({ ...current, wordWrap: !current.wordWrap })) },
    { id: 'whitespace', category: '보기', label: settings.whitespace ? '공백 문자 숨기기' : '공백 문자 표시', run: () => setSettings((current) => ({ ...current, whitespace: !current.whitespace })) },
    { id: 'indent-2', category: '편집', label: '들여쓰기: 공백 2칸', run: () => active && setIndents((current) => ({ ...current, [active]: 2 })), disabled: !active },
    { id: 'indent-4', category: '편집', label: '들여쓰기: 공백 4칸', run: () => active && setIndents((current) => ({ ...current, [active]: 4 })), disabled: !active },
    { id: 'shortcuts', category: '도움말', label: '키보드 단축키', keys: ['?'], run: () => setShortcutsOpen(true) },
  ];

  /* ---- global shortcuts ---- */
  const handlers = useRef({ save, saveAll, openPalette, toggleSide, togglePanel, showPanel, showView, searchSelection, closeTabs, active, panelOpen, panelTab, setSettings, setShortcutsOpen });
  handlers.current = { save, saveAll, openPalette, toggleSide, togglePanel, showPanel, showView, searchSelection, closeTabs, active, panelOpen, panelTab, setSettings, setShortcutsOpen };
  const modalOpen = palette.open || shortcutsOpen || !!deleting || !!closing;
  const modalRef = useRef(modalOpen);
  modalRef.current = modalOpen;

  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    let inside = false;
    const mark = (event: Event) => {
      const target = event.target as Element | null;
      // focus falling back to an ancestor (after a click on plain text) does not leave the layout
      if (event.type === 'focusin' && target instanceof Node && target.contains(element)) return;
      inside = !!target && (element.contains(target) || !!target.closest?.('.nw-context-menu__positioner, .nw-toast'));
    };
    const onKey = (event: KeyboardEvent) => {
      if (!inside || modalRef.current || event.defaultPrevented || event.isComposing) return;
      const target = event.target as Element | null;
      // a click on plain text inside the layout leaves focus on an ancestor (body, the gallery's <main>)
      if (target && !element.contains(target) && !target.contains(element)) return;
      if (target?.closest('dialog, [role="menu"]')) return;
      const h = handlers.current;
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (isTypingTarget(target)) {
        // keep the browser's "save page" dialog away, but do nothing while typing in a field
        if (mod && key === 's') event.preventDefault();
        return;
      }
      const inEditor = !!target?.closest('.cm-content');
      let handled = true;
      if ((mod && event.shiftKey && key === 'p') || event.key === 'F1') h.openPalette('>');
      else if (mod && !event.shiftKey && key === 'p') h.openPalette('');
      else if (mod && event.altKey && key === 's') h.saveAll();
      else if (mod && key === 's') h.save(h.active);
      else if (mod && event.shiftKey && key === 'e') h.showView('explorer');
      else if (mod && event.shiftKey && key === 'f') h.searchSelection();
      else if (mod && !event.shiftKey && key === 'b') h.toggleSide();
      else if (mod && !event.shiftKey && key === 'j') h.togglePanel();
      else if (mod && (event.key === '`' || event.code === 'Backquote')) {
        if (h.panelOpen && h.panelTab === 'terminal') h.togglePanel();
        else h.showPanel('terminal', true);
      } else if ((mod || event.altKey) && !event.shiftKey && key === 'w') {
        if (h.active) h.closeTabs([h.active]);
      } else if (event.altKey && !mod && key === 'z') h.setSettings((current) => ({ ...current, wordWrap: !current.wordWrap }));
      else if (!inEditor && !mod && !event.altKey && event.key === '?') h.setShortcutsOpen(true);
      else handled = false;
      if (handled) event.preventDefault();
    };
    document.addEventListener('pointerdown', mark, true);
    document.addEventListener('focusin', mark, true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', mark, true);
      document.removeEventListener('focusin', mark, true);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  /* ---- tabs ---- */
  const moveTab = (path: string, step: -1 | 1) => {
    setTabs((current) => {
      const index = current.indexOf(path);
      const target = index + step;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    requestAnimationFrame(() => tabRefs.current.get(path)?.focus());
    announce(step < 0 ? '탭을 왼쪽으로 옮겼습니다.' : '탭을 오른쪽으로 옮겼습니다.');
  };

  const tabKey = (event: ReactKeyboardEvent<HTMLElement>, path: string) => {
    if (event.target !== event.currentTarget) return;
    const index = tabs.indexOf(path);
    let next: string | undefined;
    if (event.altKey && event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      moveTab(path, event.key === 'ArrowLeft' ? -1 : 1);
      return;
    }
    switch (event.key) {
      case 'ArrowLeft':
        next = tabs[(index - 1 + tabs.length) % tabs.length];
        break;
      case 'ArrowRight':
        next = tabs[(index + 1) % tabs.length];
        break;
      case 'Home':
        next = tabs[0];
        break;
      case 'End':
        next = tabs[tabs.length - 1];
        break;
      case 'Delete':
        event.preventDefault();
        closeTabs([path]);
        return;
      case 'Enter':
        event.preventDefault();
        pane.current?.focus();
        return;
      default:
        return;
    }
    event.preventDefault();
    if (next) {
      openFile(next);
      tabRefs.current.get(next)?.focus();
    }
  };

  const dropTab = (event: DragEvent<HTMLElement>, path: string) => {
    event.preventDefault();
    const from = dragTab;
    setDragTab(null);
    if (!from || from === path) return;
    setTabs((current) => {
      const without = current.filter((item) => item !== from);
      const at = without.indexOf(path);
      const before = current.indexOf(from) > current.indexOf(path);
      return [...without.slice(0, before ? at : at + 1), from, ...without.slice(before ? at : at + 1)];
    });
  };

  // names that appear twice get their folder as a hint
  const duplicateNames = useMemo(() => {
    const seen = new Map<string, number>();
    tabs.forEach((path) => seen.set(basename(path), (seen.get(basename(path)) ?? 0) + 1));
    return seen;
  }, [tabs]);

  // keep the active tab in view — scroll only the strip (scrollIntoView would also move the page)
  useEffect(() => {
    const tab = active ? tabRefs.current.get(active) : undefined;
    const strip = tab?.parentElement;
    if (!tab || !strip) return;
    const box = tab.getBoundingClientRect();
    const view = strip.getBoundingClientRect();
    if (box.left < view.left) strip.scrollLeft -= view.left - box.left;
    else if (box.right > view.right) strip.scrollLeft += box.right - view.right;
  }, [active, tabs]);

  /* ---- render pieces ---- */
  const activityBar = (orientation: 'vertical' | 'horizontal') => (
    <ActivityBar
      orientation={orientation}
      view={view}
      open={narrow ? drawerOpen : sideOpen}
      changes={changes.length}
      onSelect={(next) => showView(next, { toggle: true })}
      onShortcuts={() => setShortcutsOpen(true)}
    />
  );

  const sideView: ReactNode =
    view === 'explorer' ? (
      <Explorer
        projectName={CODE_EDITOR_PROJECT}
        files={paths}
        folders={folders}
        activePath={active}
        dirty={dirty}
        status={changeMap}
        problems={worst}
        expanded={expanded}
        onToggleFolder={toggleFolder}
        onCollapseAll={() => setExpanded(new Set())}
        onOpen={(path, focus) => openFile(path, { focus })}
        onCreate={createEntry}
        onRename={renameEntry}
        onDelete={(path, folder) => setDeleting({ path, folder })}
        onCopyPath={(path) => void copyWithToast(path, { ok: '경로를 복사했습니다.' })}
        reveal={reveal}
      />
    ) : view === 'search' ? (
      <SearchView
        state={search}
        onState={(patch) => setSearch((current) => ({ ...current, ...patch }))}
        results={results}
        error={searchError}
        inputRef={searchInput}
        onReveal={(path, from, to) => openFile(path, { from, to })}
        onReplaceAll={replaceInFiles}
      />
    ) : view === 'changes' ? (
      <ChangesView
        branch={CODE_EDITOR_BRANCH}
        changes={changes}
        unsaved={[...dirty]}
        saved={saved}
        head={head}
        commits={commits}
        now={now}
        onOpen={(path) => openFile(path, { focus: true })}
        onRevert={revertChange}
        onCommit={commit}
        onSaveAll={saveAll}
      />
    ) : (
      <SettingsView
        settings={settings}
        onSettings={(patch) => setSettings((current) => ({ ...current, ...patch }))}
        onShowShortcuts={() => setShortcutsOpen(true)}
      />
    );

  const drawerSide = (
    <div className="code-editor-drawer-body">
      <div className="code-editor-drawer-head">
        {compact ? activityBar('horizontal') : <strong>{VIEW_LABEL[view]}</strong>}
        <Button variant="ghost" size="sm" shape="square" aria-label="사이드바 닫기" onClick={() => setDrawerOpen(false)}>
          <Icon name="x" size={18} />
        </Button>
      </div>
      <div className="code-editor-side">{sideView}</div>
    </div>
  );

  const ancestors = active ? ancestorsOf(active) : [];
  const crumbs = active
    ? [
        ...ancestors.map((folder) => ({
          id: folder,
          label: basename(folder),
          href: '#',
          onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
            event.preventDefault();
            revealInExplorer(folder);
          },
        })),
        { id: active, label: basename(active), icon: <FileIcon path={active} size={14} /> },
      ]
    : [];

  const moreItems: DropdownItem[] = [
    { key: 'save', label: '저장', icon: <Icon name="save" size={16} />, disabled: !active || !dirty.has(active), onClick: () => save(active) },
    { key: 'save-all', label: `모두 저장${dirty.size ? ` (${dirty.size})` : ''}`, icon: <Icon name="save" size={16} />, disabled: !dirty.size, onClick: saveAll },
    { key: 'd1', type: 'divider' },
    { key: 'wrap', label: '줄 바꿈', icon: <Icon name="text-align-start" size={16} />, active: settings.wordWrap, onClick: () => setSettings((current) => ({ ...current, wordWrap: !current.wordWrap })) },
    { key: 'fold', label: '모두 접기', icon: <Icon name="chevron-up" size={16} />, onClick: () => runInEditor(foldAll) },
    { key: 'unfold', label: '모두 펼치기', icon: <Icon name="chevron-down" size={16} />, onClick: () => runInEditor(unfoldAll) },
    { key: 'd2', type: 'divider' },
    { key: 'close-saved', label: '저장된 편집기 닫기', icon: <Icon name="check" size={16} />, onClick: () => finishClose(tabs.filter((path) => !dirty.has(path)), false) },
    { key: 'close-all', label: '모든 편집기 닫기', icon: <Icon name="x" size={16} />, onClick: () => closeTabs(tabs) },
  ];

  const tabStrip = (
    <div className="code-editor-tabbar">
      <div className="code-editor-tabs" role="tablist" aria-label="열린 편집기">
        {tabs.map((path, index) => {
          const isActive = path === active;
          const isDirty = dirty.has(path);
          const duplicate = (duplicateNames.get(basename(path)) ?? 0) > 1;
          return (
            <ContextMenu key={path}>
              <ContextMenuTrigger
                ref={(element) => {
                  if (element) tabRefs.current.set(path, element);
                  else tabRefs.current.delete(path);
                }}
                role="tab"
                id={tabId(path)}
                aria-selected={isActive}
                aria-controls={isActive ? editorPanelId : undefined}
                tabIndex={isActive ? 0 : -1}
                title={path}
                className="code-editor-tab"
                data-dirty={isDirty || undefined}
                data-dragging={dragTab === path || undefined}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
                draggable
                onDragStart={(event) => {
                  setDragTab(path);
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', path);
                }}
                onDragOver={(event) => {
                  if (dragTab) event.preventDefault();
                }}
                onDrop={(event) => dropTab(event, path)}
                onDragEnd={() => setDragTab(null)}
                onClick={() => openFile(path)}
                onMouseDown={(event) => {
                  if (event.button === 1) event.preventDefault();
                }}
                onAuxClick={(event) => {
                  if (event.button === 1) {
                    event.preventDefault();
                    closeTabs([path]);
                  }
                }}
                onKeyDown={(event) => tabKey(event, path)}
              >
                <FileIcon path={path} size={14} />
                <span className="code-editor-tab-name">{basename(path)}</span>
                {duplicate && <span className="code-editor-tab-dir">{dirname(path) || '/'}</span>}
                {isDirty && <span className="nw-sr-only">, 저장 안 됨</span>}
                <span
                  className="code-editor-tab-close"
                  aria-hidden="true"
                  title="닫기 (Alt+W)"
                  onClick={(event) => {
                    event.stopPropagation();
                    closeTabs([path]);
                  }}
                >
                  <Icon name="x" size={12} />
                </span>
              </ContextMenuTrigger>
              <ContextMenuContent className="code-editor-menu">
                <ContextMenuItem onClick={() => closeTabs([path])}>
                  <Icon name="x" size={16} />
                  닫기
                  <ContextMenuShortcut>Alt+W</ContextMenuShortcut>
                </ContextMenuItem>
                <ContextMenuItem disabled={tabs.length < 2} onClick={() => closeTabs(tabs.filter((item) => item !== path))}>
                  <Icon name="minus" size={16} />
                  다른 탭 닫기
                </ContextMenuItem>
                <ContextMenuItem disabled={index === tabs.length - 1} onClick={() => closeTabs(tabs.slice(index + 1))}>
                  <Icon name="chevrons-right" size={16} />
                  오른쪽 탭 닫기
                </ContextMenuItem>
                <ContextMenuItem onClick={() => closeTabs(tabs)}>
                  <Icon name="x" size={16} />
                  모두 닫기
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem disabled={index === 0} onClick={() => moveTab(path, -1)}>
                  <Icon name="arrow-left" size={16} />
                  왼쪽으로 옮기기
                  <ContextMenuShortcut>Alt+Shift+←</ContextMenuShortcut>
                </ContextMenuItem>
                <ContextMenuItem disabled={index === tabs.length - 1} onClick={() => moveTab(path, 1)}>
                  <Icon name="arrow-right" size={16} />
                  오른쪽으로 옮기기
                  <ContextMenuShortcut>Alt+Shift+→</ContextMenuShortcut>
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onClick={() => void copyWithToast(path, { ok: '경로를 복사했습니다.' })}>
                  <Icon name="copy" size={16} />
                  경로 복사
                </ContextMenuItem>
                <ContextMenuItem onClick={() => revealInExplorer(path)}>
                  <Icon name="folder-open" size={16} />
                  탐색기에서 보기
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        })}
      </div>
      <div className="code-editor-tabbar-actions">
        <Tooltip content={<TooltipShortcut label="찾기" keys={['Ctrl', 'F']} />} placement="bottom">
          <Button size="xs" variant="ghost" shape="square" aria-label="파일에서 찾기" disabled={!active} onClick={() => pane.current?.openFind(false)}>
            <Icon name="search" size={14} />
          </Button>
        </Tooltip>
        <Dropdown
          align="end"
          size="sm"
          menuClassName="code-editor-more-menu"
          items={moreItems}
          trigger={
            <Button as="div" role="button" tabIndex={0} size="xs" variant="ghost" shape="square" aria-label="편집기 메뉴">
              <Icon name="ellipsis" size={14} />
            </Button>
          }
        />
      </div>
    </div>
  );

  const editorGroup = (
    <section className="code-editor-group" aria-label="편집기">
      {tabs.length && active ? (
        <>
          {tabStrip}
          <div className="code-editor-crumbs">
            <Breadcrumb size="xs" aria-label="파일 경로" items={crumbs} />
          </div>
          <CodeEditorPane
            ref={pane}
            id={editorPanelId}
            labelledBy={tabId(active)}
            path={active}
            getText={(path) => docsRef.current[path]?.text ?? ''}
            indent={indentOf(active)}
            indentOf={indentOf}
            settings={settings}
            onChange={onEditorChange}
            onCursor={onCursor}
            onGoToLine={() => openPalette(':')}
          />
        </>
      ) : (
        <Welcome
          recent={recent.filter((path) => path in docs).slice(0, 5)}
          onOpen={(path) => openFile(path, { focus: true })}
          onNewFile={() => showView('explorer')}
          onQuickOpen={() => openPalette('')}
          onCommands={() => openPalette('>')}
          onTerminal={() => showPanel('terminal', true)}
        />
      )}
    </section>
  );

  const workbench = (
    <ResizablePanelGroup orientation="vertical" className="code-editor-split">
      <ResizablePanel id="code-editor-editors" minSize={120} className="code-editor-editors">
        {editorGroup}
      </ResizablePanel>
      <ResizableHandle className="code-editor-split-handle" aria-label="하단 패널 높이 조절" />
      <ResizablePanel
        id="code-editor-panel"
        panelRef={bottomPanel}
        defaultSize={compact ? 180 : 232}
        minSize={110}
        maxSize="80%"
        collapsible
        groupResizeBehavior="preserve-pixel-size"
        className="code-editor-panel-slot"
        onResize={() => {
          const collapsed = bottomPanel.current?.isCollapsed();
          if (collapsed === undefined) return;
          if (collapsed && panelOpen) setPanelOpen(false);
          else if (!collapsed && !panelOpen) setPanelOpen(true);
        }}
      >
        <div ref={panelBox} className="code-editor-panel-box">
          <BottomPanel
            tab={panelTab}
            onTab={setPanelTab}
            problems={problems}
            onRevealProblem={(problem: Problem) => openFile(problem.path, { from: problem.from, to: problem.to })}
            output={output}
            onClearOutput={() => setOutput([])}
            terminal={terminal}
            terminalInput={terminalInput}
            onClose={() => setPanelOpen(false)}
          />
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );

  const activeDirty = !!active && dirty.has(active);

  return (
    <div ref={root} className="code-editor" data-narrow={narrow || undefined} data-compact={compact || undefined}>
      <Drawer
        className="code-editor-drawer"
        open={narrow && drawerOpen}
        onOpenChange={setDrawerOpen}
        sidebar={narrow ? drawerSide : null}
        sidebarClassName="code-editor-drawer-panel"
        sidebarProps={{ 'aria-label': VIEW_LABEL[view] }}
      >
        <div className="code-editor-shell">
          {!compact && activityBar('vertical')}
          <div className="code-editor-main">
            {compact && (
              <header className="code-editor-topbar">
                <Button variant="ghost" size="sm" shape="square" aria-label="사이드바 열기" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}>
                  <Icon name="menu" size={18} />
                </Button>
                <span className="code-editor-topbar-title">
                  {active ? basename(active) : CODE_EDITOR_PROJECT}
                  {activeDirty && (
                    <>
                      <span className="code-editor-dirty-dot" aria-hidden="true" />
                      <span className="nw-sr-only">, 저장 안 됨</span>
                    </>
                  )}
                </span>
                <Button variant="ghost" size="sm" shape="square" aria-label="파일 빠르게 열기" onClick={() => openPalette('')}>
                  <Icon name="search" size={18} />
                </Button>
                <Button variant="ghost" size="sm" shape="square" aria-label="명령 팔레트" onClick={() => openPalette('>')}>
                  <Icon name="command" size={18} />
                </Button>
                <Button
                  variant={panelOpen ? 'soft' : 'ghost'}
                  size="sm"
                  shape="square"
                  aria-label="하단 패널"
                  aria-pressed={panelOpen}
                  onClick={togglePanel}
                >
                  <Icon name="square-code" size={18} />
                </Button>
              </header>
            )}
            <div className="code-editor-work">
              <ResizablePanelGroup orientation="horizontal" className="code-editor-split">
                <ResizablePanel
                  id="code-editor-side"
                  panelRef={sidePanel}
                  defaultSize={264}
                  minSize={180}
                  maxSize="45%"
                  collapsible
                  groupResizeBehavior="preserve-pixel-size"
                  className="code-editor-side-slot"
                  onResize={() => {
                    // follow the layout (dragged shut / reopened), not the animated pixel sizes in between
                    const collapsed = sidePanel.current?.isCollapsed();
                    if (narrow || collapsed === undefined) return;
                    if (collapsed && sideOpen) setSideOpen(false);
                    else if (!collapsed && !sideOpen) setSideOpen(true);
                  }}
                >
                  <div ref={sideBox} className="code-editor-side" aria-label={VIEW_LABEL[view]} role="region">
                    {!narrow && sideView}
                  </div>
                </ResizablePanel>
                <ResizableHandle
                  className="code-editor-split-handle"
                  aria-label="사이드바 폭 조절"
                  data-collapsed={!sideVisible || undefined}
                />
                <ResizablePanel id="code-editor-center" minSize={240} className="code-editor-center">
                  {workbench}
                </ResizablePanel>
              </ResizablePanelGroup>
            </div>
            <StatusBar
              cursor={cursor}
              active={active}
              activeDirty={activeDirty}
              autoSave={settings.autoSave}
              indent={active ? indentOf(active) : settings.defaultIndent}
              onIndent={(size) => active && setIndents((current) => ({ ...current, [active]: size }))}
              problems={problemCounts}
              changes={changes.length}
              devServer={terminal.task === 'dev'}
              onProblems={() => showPanel('problems')}
              onChanges={() => showView('changes')}
              onTerminal={() => showPanel('terminal', true)}
              onGoToLine={() => openPalette(':')}
            />
          </div>
        </div>
      </Drawer>

      <CommandPalette
        open={palette.open}
        initialQuery={palette.query}
        files={paths}
        recent={recent}
        commands={commands}
        activePath={active}
        lineCount={active ? (docs[active]?.text.split('\n').length ?? 1) : 0}
        onOpenFile={(path) => openFile(path, { focus: true })}
        onGoToLine={goToLine}
        onClose={() => setPalette((current) => ({ ...current, open: false }))}
      />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <DeleteModal
        target={deleting}
        count={deleting?.folder ? paths.filter((path) => isInside(path, deleting.path)).length : 0}
        onCancel={() => setDeleting(null)}
        onConfirm={deleteEntry}
      />
      <UnsavedModal
        paths={closing ? closing.filter((path) => dirty.has(path)) : null}
        onCancel={() => setClosing(null)}
        onDiscard={() => {
          if (closing) finishClose(closing, true);
          setClosing(null);
        }}
        onSave={() => {
          if (closing) {
            closing.filter((path) => dirty.has(path)).forEach((path) => save(path, true));
            finishClose(closing, false);
          }
          setClosing(null);
        }}
      />
      <LiveRegion message={announcement} />
    </div>
  );
}

/* ---- activity bar ------------------------------------------------------------------ */

function ActivityBar({
  orientation,
  view,
  open,
  changes,
  onSelect,
  onShortcuts,
}: {
  orientation: 'vertical' | 'horizontal';
  view: SideView;
  open: boolean;
  changes: number;
  onSelect: (view: SideView) => void;
  onShortcuts: () => void;
}) {
  const vertical = orientation === 'vertical';
  const placement = vertical ? 'right' : 'bottom';
  const move = (event: ReactKeyboardEvent<HTMLElement>) => {
    const keys = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    if (!keys.includes(event.key) && event.key !== 'Home' && event.key !== 'End') return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next =
      event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === keys[0] ? -1 : 1) + buttons.length) % buttons.length;
    buttons[next].focus();
  };
  return (
    <nav
      className="code-editor-activity"
      data-orientation={orientation}
      aria-label="활동 막대"
      onKeyDown={move}
    >
      <ul className="code-editor-activity-list">
        {VIEWS.slice(0, 3).map((item) => (
          <li key={item.id} className="code-editor-activity-item" data-active={(view === item.id && open) || undefined}>
            <Tooltip content={item.keys ? <TooltipShortcut label={item.label} keys={item.keys} /> : item.label} placement={placement}>
              <Button
                variant={view === item.id && open ? 'soft' : 'ghost'}
                size="md"
                shape="square"
                aria-label={item.id === 'changes' && changes ? `${item.label} ${changes}개` : item.label}
                aria-pressed={view === item.id && open}
                onClick={() => onSelect(item.id)}
              >
                <Icon name={item.icon} size={20} />
              </Button>
            </Tooltip>
            {item.id === 'changes' && changes > 0 && (
              <Badge size="xs" color="primary" className="code-editor-activity-badge" aria-hidden="true">
                {changes}
              </Badge>
            )}
          </li>
        ))}
      </ul>
      <ul className="code-editor-activity-list">
        <li className="code-editor-activity-item">
          <Tooltip content={<TooltipShortcut label="단축키" keys={['?']} />} placement={placement}>
            <Button variant="ghost" size="md" shape="square" aria-label="키보드 단축키" onClick={onShortcuts}>
              <Icon name="circle-help" size={20} />
            </Button>
          </Tooltip>
        </li>
        <li className="code-editor-activity-item" data-active={(view === 'settings' && open) || undefined}>
          <Tooltip content="설정" placement={placement}>
            <Button
              variant={view === 'settings' && open ? 'soft' : 'ghost'}
              size="md"
              shape="square"
              aria-label="설정"
              aria-pressed={view === 'settings' && open}
              onClick={() => onSelect('settings')}
            >
              <Icon name="settings" size={20} />
            </Button>
          </Tooltip>
        </li>
      </ul>
    </nav>
  );
}

/* ---- status bar -------------------------------------------------------------------- */

function StatusBar({
  cursor,
  active,
  activeDirty,
  autoSave,
  indent,
  onIndent,
  problems,
  changes,
  devServer,
  onProblems,
  onChanges,
  onTerminal,
  onGoToLine,
}: {
  cursor: Store<CursorInfo>;
  active: string | null;
  activeDirty: boolean;
  autoSave: boolean;
  indent: 2 | 4;
  onIndent: (size: 2 | 4) => void;
  problems: Record<ProblemSeverity, number>;
  changes: number;
  devServer: boolean;
  onProblems: () => void;
  onChanges: () => void;
  onTerminal: () => void;
  onGoToLine: () => void;
}) {
  const info = useSyncExternalStore(cursor.subscribe, cursor.get, cursor.get);
  const language = active ? languageLabels[languageOf(active)] : '';
  return (
    <footer className="code-editor-status" aria-label="상태 표시줄">
      <div className="code-editor-status-group">
        <button type="button" className="code-editor-status-item" onClick={onChanges} aria-label={`브랜치 ${CODE_EDITOR_BRANCH}, 변경 ${changes}개`}>
          <Icon name="git-branch" size={14} />
          {CODE_EDITOR_BRANCH}
          {changes > 0 && <span className="code-editor-status-soft">{changes}</span>}
        </button>
        <button
          type="button"
          className="code-editor-status-item"
          onClick={onProblems}
          aria-label={`오류 ${problems.error}개, 경고 ${problems.warning}개, 정보 ${problems.info}개`}
        >
          <span className="code-editor-status-problem" data-severity={problems.error ? 'error' : undefined}>
            <Icon name="circle-x" size={14} />
            {problems.error}
          </span>
          <span className="code-editor-status-problem" data-severity={problems.warning ? 'warning' : undefined}>
            <Icon name="triangle-alert" size={14} />
            {problems.warning}
          </span>
          <span className="code-editor-status-problem code-editor-status-optional">
            <Icon name="info" size={14} />
            {problems.info}
          </span>
        </button>
        {devServer && (
          <button type="button" className="code-editor-status-item code-editor-status-optional" onClick={onTerminal}>
            <Status color="success" size="xs" pulse />
            dev :5173
          </button>
        )}
      </div>
      {active && (
        <div className="code-editor-status-group">
          <button type="button" className="code-editor-status-item" onClick={onGoToLine} aria-label={`줄 ${info.line}, 열 ${info.col}. 줄로 이동`}>
            줄 {info.line}, 열 {info.col}
            {info.selected > 0 && <span className="code-editor-status-soft">({info.selected} 선택)</span>}
          </button>
          {info.selections > 1 && <span className="code-editor-status-item code-editor-status-static">커서 {info.selections}개</span>}
          <Dropdown
            placement="top"
            align="end"
            size="sm"
            className="code-editor-status-optional"
            menuClassName="code-editor-more-menu"
            items={[
              { key: 'title', type: 'title', label: '들여쓰기' },
              { key: '2', label: '공백 2칸', active: indent === 2, onClick: () => onIndent(2) },
              { key: '4', label: '공백 4칸', active: indent === 4, onClick: () => onIndent(4) },
            ]}
            trigger={
              <button type="button" className="code-editor-status-item" aria-label={`들여쓰기: 공백 ${indent}칸. 바꾸기`}>
                공백: {indent}
              </button>
            }
          />
          <span className="code-editor-status-item code-editor-status-static code-editor-status-optional">UTF-8</span>
          <span className="code-editor-status-item code-editor-status-static code-editor-status-optional">LF</span>
          <span className="code-editor-status-item code-editor-status-static code-editor-status-optional">{language}</span>
          <span className="code-editor-status-item code-editor-status-static" data-state={activeDirty ? 'dirty' : 'saved'}>
            <Status color={activeDirty ? 'warning' : 'success'} size="xs" />
            {activeDirty ? (autoSave ? '저장 대기' : '저장 안 됨') : '저장됨'}
          </span>
        </div>
      )}
    </footer>
  );
}

/* ---- welcome (no open file) -------------------------------------------------------- */

function Welcome({
  recent,
  onOpen,
  onNewFile,
  onQuickOpen,
  onCommands,
  onTerminal,
}: {
  recent: string[];
  onOpen: (path: string) => void;
  onNewFile: () => void;
  onQuickOpen: () => void;
  onCommands: () => void;
  onTerminal: () => void;
}) {
  const start: { label: string; icon: IconName; keys?: string[]; run: () => void }[] = [
    { label: '새 파일…', icon: 'plus', run: onNewFile },
    { label: '파일 열기…', icon: 'search', keys: ['Ctrl', 'P'], run: onQuickOpen },
    { label: '명령 팔레트', icon: 'command', keys: ['Ctrl', 'Shift', 'P'], run: onCommands },
    { label: '터미널 열기', icon: 'square-code', keys: ['Ctrl', '`'], run: onTerminal },
  ];
  return (
    <div className="code-editor-welcome">
      <div className="code-editor-welcome-inner">
        <p className="code-editor-welcome-brand">NEOWAVE Code</p>
        <p className="code-editor-welcome-sub">
          {CODE_EDITOR_PROJECT} · {CODE_EDITOR_BRANCH} — 열린 편집기가 없습니다.
        </p>
        <div className="code-editor-welcome-cols">
          <section aria-labelledby="code-editor-welcome-start">
            <h3 id="code-editor-welcome-start" className="code-editor-view-label">
              시작
            </h3>
            <ul className="code-editor-welcome-list">
              {start.map((item, index) => (
                <li key={item.label} style={{ '--i': index } as CSSProperties}>
                  <button type="button" className="code-editor-welcome-link" onClick={item.run}>
                    <Icon name={item.icon} size={16} />
                    <span>{item.label}</span>
                    {item.keys && <KbdGroup keys={item.keys} size="xs" />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="code-editor-welcome-recent">
            <h3 id="code-editor-welcome-recent" className="code-editor-view-label">
              최근 파일
            </h3>
            {recent.length ? (
              <ul className="code-editor-welcome-list">
                {recent.map((path, index) => (
                  <li key={path} style={{ '--i': index + start.length } as CSSProperties}>
                    <button type="button" className="code-editor-welcome-link" onClick={() => onOpen(path)}>
                      <FileIcon path={path} />
                      <span>{basename(path)}</span>
                      <small>{dirname(path)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="code-editor-view-meta">아직 연 파일이 없습니다.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
