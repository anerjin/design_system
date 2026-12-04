import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { EditorSelection, type EditorState, type StateEffect } from '@codemirror/state';
import { EditorView, runScopeHandlers, type Panel } from '@codemirror/view';
import {
  SearchQuery,
  closeSearchPanel,
  findNext,
  findPrevious,
  getSearchQuery,
  openSearchPanel,
  replaceAll,
  replaceNext,
  searchPanelOpen,
  selectMatches,
  setSearchQuery,
} from '@codemirror/search';
import { Button, Icon, Input, Tooltip } from '@neowave/core';
import {
  createEditorState,
  filePath,
  reconfigure,
  type CodeEditorHooks,
  type CodeEditorSettings,
} from './code-editor-cm';
import { SearchToggles } from './code-editor-parts';

/**
 * Center a position in the editor's own scroller. `EditorView.scrollIntoView(pos, { y: 'center' })` also
 * centers it in every scrolling ancestor, which would move the gallery page under the layout.
 */
function centerInScroller(view: EditorView, pos: number) {
  view.requestMeasure({
    read: (target) => {
      const block = target.lineBlockAt(pos);
      const scroller = target.scrollDOM;
      const documentOffset = target.documentTop - scroller.getBoundingClientRect().top + scroller.scrollTop;
      return documentOffset + block.top + block.height / 2 - scroller.clientHeight / 2;
    },
    write: (top, target) => {
      target.scrollDOM.scrollTop = Math.max(0, top);
    },
  });
}

export interface CursorInfo {
  line: number;
  col: number;
  /** Number of selection ranges (cursors) */
  selections: number;
  /** Selected characters across all ranges */
  selected: number;
  lines: number;
}

export const emptyCursor: CursorInfo = { line: 1, col: 1, selections: 1, selected: 0, lines: 1 };

export interface CodeEditorPaneHandle {
  focus: () => void;
  /** Select a range in `path` (now if it is showing, else as soon as it opens) and scroll to it */
  reveal: (path: string, from: number, to?: number) => void;
  openFind: (replace?: boolean) => void;
  /** Replace the text of a file, keeping undo history when it has an editor state */
  setDoc: (path: string, text: string) => void;
  /** A file or folder was renamed */
  rename: (from: string, to: string) => void;
  /** Forget the editor state (closed without saving, deleted) */
  drop: (path: string) => void;
  run: (command: (view: EditorView) => boolean) => void;
}

export interface CodeEditorPaneProps {
  path: string;
  /** Text to start a file's editor state from */
  getText: (path: string) => string;
  indent: 2 | 4;
  indentOf: (path: string) => 2 | 4;
  settings: CodeEditorSettings;
  onChange: (path: string, text: string) => void;
  onCursor: (info: CursorInfo) => void;
  onGoToLine: () => void;
  id?: string;
  labelledBy?: string;
}

const settingsKey = (indent: number, settings: CodeEditorSettings) =>
  `${indent}|${settings.wordWrap}|${settings.whitespace}|${settings.closeBrackets}`;

/** Smallest single change that turns `before` into `after` (keeps the cursor where text did not move). */
function minimalChange(before: string, after: string) {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1;
  let endBefore = before.length;
  let endAfter = after.length;
  while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
    endBefore -= 1;
    endAfter -= 1;
  }
  return { from: start, to: endBefore, insert: after.slice(start, endAfter) };
}

/**
 * One CodeMirror view. Each open file keeps its own EditorState (undo history, selection,
 * folds, search query); switching tabs swaps the state into the view and restores the scroll.
 */
export const CodeEditorPane = forwardRef<CodeEditorPaneHandle, CodeEditorPaneProps>(function CodeEditorPane(
  props,
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const states = useRef(new Map<string, EditorState>());
  const configured = useRef(new Map<string, string>());
  const scrolls = useRef(new Map<string, StateEffect<unknown>>());
  const current = useRef<string | null>(null);
  const pendingReveal = useRef<{ path: string; from: number; to: number } | null>(null);
  const latest = useRef(props);
  latest.current = props;

  const [findHost, setFindHost] = useState<HTMLElement | null>(null);
  const [findVersion, setFindVersion] = useState(0);
  const [replaceOpen, setReplaceOpen] = useState(false);
  /** Set when Ctrl+F / Ctrl+H / openFind opens the panel: the new find widget takes focus once. */
  const focusRequest = useRef<'find' | 'replace' | null>(null);

  const report = (state: EditorState) => {
    const main = state.selection.main;
    const line = state.doc.lineAt(main.head);
    latest.current.onCursor({
      line: line.number,
      col: main.head - line.from + 1,
      selections: state.selection.ranges.length,
      selected: state.selection.ranges.reduce((sum, range) => sum + range.to - range.from, 0),
      lines: state.doc.lines,
    });
  };

  const hooks = useMemo<CodeEditorHooks>(
    () => ({
      onUpdate(update) {
        if (update.docChanged) latest.current.onChange(update.state.facet(filePath), update.state.doc.toString());
        if (update.docChanged || update.selectionSet) report(update.state);
      },
      createFindPanel(): Panel {
        const dom = document.createElement('div');
        dom.className = 'code-editor-find-host';
        return {
          dom,
          top: true,
          mount: () => setFindHost(dom),
          update: () => setFindVersion((version) => version + 1),
          destroy: () => setFindHost((found) => (found === dom ? null : found)),
        };
      },
      openFind(target) {
        if (searchPanelOpen(target.state)) return openSearchPanel(target); // focuses and selects the field
        focusRequest.current = 'find';
        return openSearchPanel(target);
      },
      openReplace(target) {
        setReplaceOpen(true);
        if (!searchPanelOpen(target.state)) {
          focusRequest.current = 'replace';
          openSearchPanel(target);
        } else {
          // the replace row may render on the next frame
          requestAnimationFrame(() => target.dom.querySelector<HTMLInputElement>('[data-find-replace]')?.focus());
        }
        return true;
      },
      goToLine() {
        latest.current.onGoToLine();
        return true;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const stateFor = (path: string) => {
    const stored = states.current.get(path);
    if (stored) return stored;
    const { getText, indentOf, settings } = latest.current;
    const indent = indentOf(path);
    configured.current.set(path, settingsKey(indent, settings));
    return createEditorState(path, getText(path), indent, settings, hooks);
  };

  const applyReveal = () => {
    const target = view.current;
    const pending = pendingReveal.current;
    if (!target || !pending || pending.path !== current.current) return;
    pendingReveal.current = null;
    const length = target.state.doc.length;
    const from = Math.min(pending.from, length);
    const to = Math.min(pending.to, length);
    target.dispatch({ selection: EditorSelection.single(from, to) });
    centerInScroller(target, from);
    target.focus();
  };

  // mount once; the view lives as long as a file is open
  useLayoutEffect(() => {
    if (!host.current) return undefined;
    const path = latest.current.path;
    const created = new EditorView({ parent: host.current, state: stateFor(path) });
    view.current = created;
    current.current = path;
    report(created.state);
    applyReveal();
    return () => {
      created.destroy();
      view.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // switch files
  useLayoutEffect(() => {
    const target = view.current;
    const path = props.path;
    if (!target || current.current === path) return;
    if (current.current) {
      states.current.set(current.current, target.state);
      scrolls.current.set(current.current, target.scrollSnapshot());
    }
    target.setState(stateFor(path));
    current.current = path;
    const key = settingsKey(latest.current.indent, latest.current.settings);
    if (configured.current.get(path) !== key) {
      target.dispatch({ effects: reconfigure(path, latest.current.indent, latest.current.settings) });
      configured.current.set(path, key);
    }
    const scroll = scrolls.current.get(path);
    if (scroll) target.dispatch({ effects: scroll });
    report(target.state);
    applyReveal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.path]);

  // settings or this file's indentation changed
  const key = settingsKey(props.indent, props.settings);
  useEffect(() => {
    const target = view.current;
    const path = current.current;
    if (!target || !path || configured.current.get(path) === key) return;
    target.dispatch({ effects: reconfigure(path, latest.current.indent, latest.current.settings) });
    configured.current.set(path, key);
  }, [key]);

  useImperativeHandle(
    ref,
    (): CodeEditorPaneHandle => ({
      focus: () => view.current?.focus(),
      reveal(path, from, to = from) {
        pendingReveal.current = { path, from, to };
        applyReveal();
      },
      openFind(replace = false) {
        const target = view.current;
        if (!target) return;
        setReplaceOpen(replace);
        if (!searchPanelOpen(target.state)) {
          focusRequest.current = replace ? 'replace' : 'find';
          openSearchPanel(target);
          return;
        }
        requestAnimationFrame(() => {
          const field = target.dom.querySelector<HTMLInputElement>(replace ? '[data-find-replace]' : '[main-field]');
          field?.focus();
          field?.select();
        });
      },
      setDoc(path, text) {
        const target = view.current;
        if (target && current.current === path) {
          const before = target.state.doc.toString();
          if (before !== text) target.dispatch({ changes: minimalChange(before, text) });
          return;
        }
        const stored = states.current.get(path);
        if (stored) {
          const before = stored.doc.toString();
          if (before !== text) states.current.set(path, stored.update({ changes: minimalChange(before, text) }).state);
        }
        latest.current.onChange(path, text);
      },
      rename(from, to) {
        const move = <T,>(map: Map<string, T>) => {
          Array.from(map.keys()).forEach((path) => {
            if (path === from || path.startsWith(`${from}/`)) {
              const value = map.get(path) as T;
              map.delete(path);
              map.set(to + path.slice(from.length), value);
            }
          });
        };
        move(states.current);
        move(scrolls.current);
        configured.current.clear();
        // stored states pick up the new path (language, accessible name) when they are shown
        const target = view.current;
        const shown = current.current;
        if (target && shown && (shown === from || shown.startsWith(`${from}/`))) {
          const next = to + shown.slice(from.length);
          current.current = next;
          target.dispatch({ effects: reconfigure(next, latest.current.indentOf(next), latest.current.settings) });
          configured.current.set(next, settingsKey(latest.current.indentOf(next), latest.current.settings));
        }
      },
      drop(path) {
        [states.current, scrolls.current, configured.current].forEach((map) => {
          Array.from(map.keys()).forEach((key) => {
            if (key === path || key.startsWith(`${path}/`)) map.delete(key);
          });
        });
        // the shown file's state lives in the view, not in the map: forget it so the next file switch
        // does not store it again (a reopened or recreated file must start from the layout's text)
        const shown = current.current;
        if (shown && (shown === path || shown.startsWith(`${path}/`))) current.current = null;
      },
      run(command) {
        const target = view.current;
        if (target) {
          command(target);
          target.focus();
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <div className="code-editor-editor" data-font={props.settings.fontSize} id={props.id} role="tabpanel" aria-labelledby={props.labelledBy}>
      <div ref={host} className="code-editor-cm" />
      {findHost &&
        view.current &&
        createPortal(
          <FindWidget
            view={view.current}
            takeFocus={() => {
              const request = focusRequest.current;
              focusRequest.current = null;
              return request;
            }}
            version={findVersion}
            replaceOpen={replaceOpen}
            onReplaceOpen={setReplaceOpen}
          />,
          findHost,
        )}
    </div>
  );
});

/* ---- find / replace widget (CodeMirror search panel rendered with core controls) ---- */

function FindWidget({
  view,
  takeFocus,
  version,
  replaceOpen,
  onReplaceOpen,
}: {
  view: EditorView;
  /** The focus request that opened this panel, if any (consumed once) */
  takeFocus: () => 'find' | 'replace' | null;
  version: number;
  replaceOpen: boolean;
  onReplaceOpen: (open: boolean) => void;
}) {
  const findRef = useRef<HTMLInputElement>(null);
  const query = getSearchQuery(view.state);

  // The panel is rebuilt on every file switch: take focus only when it was just opened on purpose
  // (Ctrl+F, Ctrl+H, the find button) — never from a tab, a list, a search result or a problem jump.
  useEffect(() => {
    const request = takeFocus();
    if (request === 'replace') {
      view.dom.querySelector<HTMLInputElement>('[data-find-replace]')?.focus();
    } else if (request) {
      findRef.current?.focus();
      findRef.current?.select();
    }
    // mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (patch: Partial<Pick<SearchQuery, 'search' | 'caseSensitive' | 'wholeWord' | 'regexp' | 'replace'>>) => {
    const next = new SearchQuery({
      search: query.search,
      caseSensitive: query.caseSensitive,
      wholeWord: query.wholeWord,
      regexp: query.regexp,
      replace: query.replace,
      literal: !(patch.regexp ?? query.regexp),
      ...patch,
    });
    if (!next.eq(query)) view.dispatch({ effects: setSearchQuery.of(next) });
  };

  const counts = useMemo(() => {
    if (!query.valid) return { total: 0, index: 0 };
    const main = view.state.selection.main;
    const cursor = query.getCursor(view.state);
    let total = 0;
    let index = 0;
    for (let next = cursor.next(); !next.done && total < 999; next = cursor.next()) {
      total += 1;
      if (next.value.from === main.from && next.value.to === main.to) index = total;
    }
    return { total, index };
    // version changes on every editor update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, query]);

  const invalid = query.regexp && query.search !== '' && !query.valid;
  const countText = !query.search
    ? ''
    : invalid
      ? '정규식 오류'
      : counts.total === 0
        ? '결과 없음'
        : `${counts.index || '?'}/${counts.total >= 999 ? '999+' : counts.total}`;

  const close = () => {
    closeSearchPanel(view);
    view.focus();
  };

  const onKey = (event: KeyboardEvent<HTMLInputElement>, field: 'find' | 'replace') => {
    if (event.nativeEvent.isComposing) return;
    if (runScopeHandlers(view, event.nativeEvent, 'search-panel')) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (field === 'replace') {
        if (event.ctrlKey && event.altKey) replaceAll(view);
        else replaceNext(view);
      } else if (event.altKey) selectMatches(view);
      else if (event.shiftKey) findPrevious(view);
      else findNext(view);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  };

  return (
    <div className="code-editor-find" role="search" aria-label="파일에서 찾기">
      <Button
        size="xs"
        variant="ghost"
        shape="square"
        className="code-editor-find-expand"
        aria-expanded={replaceOpen}
        aria-label={replaceOpen ? '바꾸기 숨기기' : '바꾸기 표시'}
        data-open={replaceOpen || undefined}
        onClick={() => onReplaceOpen(!replaceOpen)}
      >
        <Icon name="chevron-right" size={14} />
      </Button>
      <div className="code-editor-find-rows">
        <div className="code-editor-find-row">
          <Input
            ref={findRef}
            size="sm"
            className="code-editor-find-field"
            main-field="true"
            value={query.search}
            placeholder="찾기"
            aria-label="찾기"
            aria-invalid={invalid || undefined}
            color={invalid ? 'error' : undefined}
            rightIcon={
              <SearchToggles
                options={query}
                onChange={(toggle, value) =>
                  set(toggle === 'caseSensitive' ? { caseSensitive: value } : toggle === 'wholeWord' ? { wholeWord: value } : { regexp: value })
                }
              />
            }
            onChange={(event) => set({ search: event.target.value })}
            onKeyDown={(event) => onKey(event, 'find')}
          />
          <span className="code-editor-find-count" aria-live="polite">
            {countText}
          </span>
          <span className="code-editor-find-actions">
            <Tooltip content="이전 결과 (Shift+Enter)" placement="bottom">
              <Button size="xs" variant="ghost" shape="square" aria-label="이전 결과" disabled={!counts.total} onClick={() => findPrevious(view)}>
                <Icon name="chevron-up" size={14} />
              </Button>
            </Tooltip>
            <Tooltip content="다음 결과 (Enter)" placement="bottom">
              <Button size="xs" variant="ghost" shape="square" aria-label="다음 결과" disabled={!counts.total} onClick={() => findNext(view)}>
                <Icon name="chevron-down" size={14} />
              </Button>
            </Tooltip>
            <Tooltip content="모든 결과 선택 (Alt+Enter)" placement="bottom">
              <Button size="xs" variant="ghost" shape="square" aria-label="모든 결과 선택" disabled={!counts.total} onClick={() => selectMatches(view)}>
                <Icon name="text-align-start" size={14} />
              </Button>
            </Tooltip>
            <Tooltip content="닫기 (Esc)" placement="bottom">
              <Button size="xs" variant="ghost" shape="square" aria-label="찾기 닫기" onClick={close}>
                <Icon name="x" size={14} />
              </Button>
            </Tooltip>
          </span>
        </div>
        {replaceOpen && (
          <div className="code-editor-find-row code-editor-find-replace">
            <Input
              size="sm"
              className="code-editor-find-field"
              data-find-replace=""
              value={query.replace}
              placeholder="바꾸기"
              aria-label="바꾸기"
              onChange={(event) => set({ replace: event.target.value })}
              onKeyDown={(event) => onKey(event, 'replace')}
            />
            <span className="code-editor-find-actions">
              <Button size="xs" variant="ghost" disabled={!counts.total} onClick={() => replaceNext(view)}>
                바꾸기
              </Button>
              <Button size="xs" variant="ghost" disabled={!counts.total} onClick={() => replaceAll(view)}>
                모두 바꾸기
              </Button>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
