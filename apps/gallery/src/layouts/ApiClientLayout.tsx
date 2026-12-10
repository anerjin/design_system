/**
 * NW-L-API-CLIENT — API 테스트. 요청 모음 · 기록 | 열린 요청 탭 · 주소 막대 · 요청 내용 | 응답.
 *
 * 실제 요청은 보내지 않는다. 화면 안의 가짜 서버(api-client-server)가 답하고, 만들고 고치고 지운 회원은
 * 화면이 열려 있는 동안 남는다. 변수 · 주소와 표 · 코드 만들기는 api-client-model의 순수 함수다.
 *
 * 폭: 760px 미만이면 왼쪽 칸이 Drawer로, 가운데 폭이 900px 미만이면 요청과 응답이 위아래로,
 * 560px 미만이면 둘 가운데 하나만 보인다(보내면 응답으로 넘어간다).
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Button,
  Drawer,
  EmptyState,
  Icon,
  Join,
  KbdGroup,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  Select,
  Tabs,
  Tooltip,
  TooltipShortcut,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { notify } from '../shared/toast';
import { ENVIRONMENTS, NODES, TIMEOUT } from './api-client-data';
import { ApiCodeDialog, ApiEnvironmentDialog, ApiHelpDialog, ApiNodeDialog, ApiUnsavedDialog, type NodeNaming } from './api-client-dialogs';
import { MethodBadge } from './api-client-fields';
import {
  BLANK,
  STATUS_TEXT,
  nodeFamily,
  nodePath,
  prepare,
  requestTitle,
  restoreNodes,
  sameRequest,
  setUrl,
  variablesOf,
  wireHeaders,
  type ApiNode,
  type ApiRequest,
  type Environment,
  type Outcome,
  type Prepared,
} from './api-client-model';
import { ApiAddress, ApiRequestPanel, sectionOf, type RequestSection } from './api-client-request';
import { ApiResponseView } from './api-client-response';
import { DATABASE, SERVERS, serve, type Database } from './api-client-server';
import { ApiSidebar, type HistoryEntry, type NodeActions, type SidebarView } from './api-client-sidebar';
import './api-client.css';

/** 열린 요청 하나 */
interface OpenTab {
  id: string;
  /** 저장된 요청이면 그 칸. 새 요청 · 기록에서 연 요청은 null */
  nodeId: string | null;
  /** 기록에서 열었으면 그 기록 */
  historyId?: string;
  draft: ApiRequest;
  /** 저장하지 않은 요청이 처음에 가졌던 내용 — 바뀌었는지 본다 */
  origin: ApiRequest;
  section: RequestSection;
  outcome: Outcome | null;
  sending: number | null;
}

const HISTORY_LIMIT = 50;

const wire = (prepared: Prepared) => ({ method: prepared.method, url: prepared.url, headers: wireHeaders(prepared), body: prepared.body });

const openTab = (request: ApiRequest, more: Partial<OpenTab> = {}): OpenTab => ({
  id: newId('tab'),
  nodeId: null,
  draft: request,
  origin: request,
  section: sectionOf(request),
  outcome: null,
  sending: null,
  ...more,
});

/** 처음 화면 — 회원 목록을 한 번 보낸 뒤 */
function firstState() {
  const request = (id: string) => NODES.find((node) => node.id === id)?.request ?? BLANK;
  const variables = variablesOf(ENVIRONMENTS[0]);
  const now = Date.now();
  const history = ([['users-list', 2, 184], ['errors-404', 9, 126], ['login-create', 14, 268]] as const).map(([id, minutes, ms]): HistoryEntry => {
    const at = now - minutes * 60_000;
    const reply = serve(DATABASE, wire(prepare(request(id), variables)), at);
    return {
      id: newId('history'),
      at,
      request: request(id),
      url: prepare(request(id), variables, { keepSecrets: true }).url,
      outcome: reply ? { kind: 'response', response: { status: reply.status, headers: reply.headers, body: reply.body, ms } } : { kind: 'failed', message: '' },
    };
  });
  const tabs = [openTab(request('users-list'), { nodeId: 'users-list', outcome: history[0].outcome }), openTab(request('users-create'), { nodeId: 'users-create' })];
  return { tabs, active: tabs[0].id, history };
}

const outcomeText = (outcome: Outcome): string => {
  if (outcome.kind === 'response') return `응답 ${outcome.response.status} ${STATUS_TEXT[outcome.response.status] ?? ''}, ${outcome.response.ms}밀리초`;
  if (outcome.kind === 'timeout') return '시간이 초과됐어요.';
  if (outcome.kind === 'cancelled') return '요청을 취소했어요.';
  return `보내지 못했어요. ${outcome.message}`;
};

export function ApiClientLayout() {
  const uid = useId();
  const tabsId = `${uid}-tabs`;
  const panelId = `${uid}-panel`;
  const urlId = `${uid}-url`;
  const searchId = `${uid}-search`;
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const width = useElementWidth(root, 1440);
  const mainWidth = useElementWidth(main, 1100);
  const compact = width < 760;
  const single = mainWidth < 560;
  const [message, announce] = useAnnouncer();

  const [first] = useState(firstState);
  const [nodes, setNodes] = useState<readonly ApiNode[]>(NODES);
  const [expanded, setExpanded] = useState<readonly string[]>(['users', 'errors']);
  const [query, setQuery] = useState('');
  const [tabs, setTabs] = useState<readonly OpenTab[]>(first.tabs);
  const [activeId, setActiveId] = useState(first.active);
  const [history, setHistory] = useState<readonly HistoryEntry[]>(first.history);
  const [environments, setEnvironments] = useState<readonly Environment[]>(ENVIRONMENTS);
  const [environmentId, setEnvironmentId] = useState(ENVIRONMENTS[0].id);

  const [view, setView] = useState<SidebarView>('nodes');
  const [pane, setPane] = useState<'request' | 'response'>('request');
  const [drawer, setDrawer] = useState(false);
  const [naming, setNaming] = useState<NodeNaming | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [coding, setCoding] = useState<ApiRequest | null>(null);
  const [editingVariables, setEditingVariables] = useState(false);
  const [help, setHelp] = useState(false);

  const database = useRef<Database>(DATABASE);
  const flights = useRef(new Map<string, { timer: number; started: number; entry: Omit<HistoryEntry, 'id' | 'at' | 'outcome'> }>());
  useEffect(() => {
    const flying = flights.current;
    return () => {
      flying.forEach(({ timer }) => window.clearTimeout(timer));
      flying.clear();
    };
  }, []);

  const variables = useMemo(() => variablesOf(environments.find((environment) => environment.id === environmentId)), [environments, environmentId]);
  const byId = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const tab = tabs.find((item) => item.id === activeId) ?? null;

  const nameOf = (item: OpenTab) => (item.nodeId && byId.get(item.nodeId)?.name) || requestTitle(item.draft);
  const isDirty = (item: OpenTab) => !sameRequest(item.draft, (item.nodeId && byId.get(item.nodeId)?.request) || item.origin);

  const patchTab = useCallback((id: string, change: Partial<OpenTab>) => setTabs((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item))), []);
  const edit = (change: (request: ApiRequest) => ApiRequest) => tab && patchTab(tab.id, { draft: change(tab.draft) });

  /* ---- 탭 ------------------------------------------------------------------------ */

  const show = (id: string, next: typeof pane = 'request') => {
    setActiveId(id);
    setPane(next);
    setDrawer(false);
  };
  const add = (item: OpenTab, next?: typeof pane) => {
    setTabs((current) => [...current, item]);
    show(item.id, next);
  };
  const focusLater = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

  const newRequest = () => {
    add(openTab(BLANK));
    focusLater(urlId);
  };

  const openNode = (id: string) => {
    const request = byId.get(id)?.request;
    if (!request) return;
    const open = tabs.find((item) => item.nodeId === id);
    if (open) show(open.id);
    else add(openTab(request, { nodeId: id }));
  };

  const openHistory = (entry: HistoryEntry) => {
    const open = tabs.find((item) => item.historyId === entry.id);
    if (open) show(open.id, 'response');
    else add(openTab(entry.request, { historyId: entry.id, outcome: entry.outcome }), 'response');
  };

  const drop = (id: string) => {
    const flight = flights.current.get(id);
    if (flight) window.clearTimeout(flight.timer);
    flights.current.delete(id);
    const index = tabs.findIndex((item) => item.id === id);
    const left = tabs.filter((item) => item.id !== id);
    setTabs(left);
    if (id === activeId) setActiveId(left[Math.min(index, left.length - 1)]?.id ?? '');
    if (!left.length) focusLater(`${uid}-new`);
  };
  const close = (id: string) => {
    const target = tabs.find((item) => item.id === id);
    if (!target) return;
    if (isDirty(target)) setClosing(id);
    else drop(id);
  };

  /* ---- 보내기 --------------------------------------------------------------------- */

  const finish = (id: string, outcome: Outcome) => {
    const flight = flights.current.get(id);
    if (!flight) return;
    flights.current.delete(id);
    patchTab(id, { outcome, sending: null });
    setHistory((current) => [{ ...flight.entry, id: newId('history'), at: Date.now(), outcome }, ...current].slice(0, HISTORY_LIMIT));
    announce(outcomeText(outcome));
  };

  const send = () => {
    if (!tab || flights.current.has(tab.id)) return;
    const { id, draft } = tab;
    const prepared = prepare(draft, variables);
    setPane('response');
    if (prepared.error) {
      const outcome: Outcome = { kind: 'failed', message: prepared.error };
      patchTab(id, { outcome });
      announce(outcomeText(outcome));
      return;
    }
    const request = wire(prepared);
    const started = performance.now();
    const delay = serve(database.current, request, Date.now())?.delay ?? 300;
    const timer = window.setTimeout(
      () => {
        const ms = Math.round(performance.now() - started);
        if (delay > TIMEOUT) {
          finish(id, { kind: 'timeout', ms });
          return;
        }
        // 답은 도착할 때의 자료로 만든다 — 그사이 다른 탭이 보낸 것까지 들어 있다
        const reply = serve(database.current, request, Date.now());
        if (!reply) {
          finish(id, {
            kind: 'failed',
            message: `${new URL(request.url).host} 서버를 찾지 못했어요. 이 화면은 실제 요청을 보내지 않고 ${Object.keys(SERVERS).join(', ')}만 답해요.`,
          });
          return;
        }
        database.current = reply.database;
        finish(id, { kind: 'response', response: { status: reply.status, headers: reply.headers, body: reply.body, ms } });
      },
      Math.min(delay, TIMEOUT),
    );
    flights.current.set(id, { timer, started, entry: { request: draft, url: prepare(draft, variables, { keepSecrets: true }).url } });
    patchTab(id, { sending: started });
    announce('요청을 보냈어요.');
  };

  const cancel = () => {
    const flight = tab && flights.current.get(tab.id);
    if (!tab || !flight) return;
    window.clearTimeout(flight.timer);
    finish(tab.id, { kind: 'cancelled', ms: Math.round(performance.now() - flight.started) });
  };

  /* ---- 요청 모음 ------------------------------------------------------------------- */

  const reveal = (parent: string) => parent && setExpanded((current) => [...new Set([...current, ...nodePath(nodes, parent).map((node) => node.id)])]);

  /** 저장한다. 처음 저장하는 요청은 이름과 폴더를 묻는다 */
  const save = (item: OpenTab, closeAfter = false) => {
    if (item.nodeId && byId.has(item.nodeId)) {
      const { nodeId, draft } = item;
      setNodes((current) => current.map((node) => (node.id === nodeId ? { ...node, request: draft } : node)));
      if (closeAfter) drop(item.id);
      announce(`${josa(`‘${nameOf(item)}’`, '을/를')} 저장했어요.`);
      return;
    }
    const last = requestTitle(item.draft);
    setNaming({
      title: '요청 저장',
      submit: '저장',
      name: last === '새 요청' ? '' : last,
      parent: '',
      onSubmit: (name, parent) => {
        const id = newId('node');
        setNodes((current) => [...current, { id, name, parent, request: item.draft }]);
        if (closeAfter) drop(item.id);
        else patchTab(item.id, { nodeId: id, historyId: undefined });
        reveal(parent);
        announce(`${josa(`‘${name}’`, '을/를')} 저장했어요.`);
      },
    });
  };

  const actions: NodeActions = {
    open: openNode,
    addRequest: (parent) => {
      setDrawer(false);
      setNaming({
        title: '새 요청',
        submit: '만들기',
        name: '새 요청',
        parent,
        onSubmit: (name, into) => {
          const id = newId('node');
          setNodes((current) => [...current, { id, name, parent: into, request: BLANK }]);
          add(openTab(BLANK, { nodeId: id }));
          reveal(into);
          focusLater(urlId);
        },
      });
    },
    addFolder: (parent) => {
      setDrawer(false);
      setNaming({
        title: '새 폴더',
        submit: '만들기',
        name: '새 폴더',
        parent,
        onSubmit: (name, into) => {
          const id = newId('node');
          setNodes((current) => [...current, { id, name, parent: into }]);
          setExpanded((current) => [...new Set([...current, ...nodePath(nodes, into).map((node) => node.id), id])]);
          announce(`‘${name}’ 폴더를 만들었어요.`);
        },
      });
    },
    edit: (id) => {
      const node = byId.get(id);
      if (!node) return;
      setDrawer(false);
      setNaming({
        title: node.request ? '요청 이름 · 폴더 바꾸기' : '폴더 이름 · 자리 바꾸기',
        submit: '바꾸기',
        name: node.name,
        parent: node.parent,
        self: id,
        onSubmit: (name, parent) => {
          setNodes((current) => current.map((item) => (item.id === id ? { ...item, name, parent } : item)));
          reveal(parent);
          announce(`${josa(`‘${name}’`, '으로/로')} 바꿨어요.`);
        },
      });
    },
    duplicate: (id) => {
      const node = byId.get(id);
      if (!node?.request) return;
      const copy: ApiNode = { ...node, id: newId('node'), name: `${node.name} 사본` };
      setNodes((current) => current.flatMap((item) => (item.id === id ? [item, copy] : [item])));
      add(openTab(node.request, { nodeId: copy.id }));
      announce(`${josa(`‘${copy.name}’`, '을/를')} 만들었어요.`);
    },
    remove: (id) => {
      const node = byId.get(id);
      if (!node) return;
      const removed = nodeFamily(nodes, id);
      const gone = new Map(removed.map((item) => [item.id, item]));
      const touched = tabs.filter((item) => item.nodeId && gone.has(item.nodeId));
      setNodes((current) => current.filter((item) => !gone.has(item.id)));
      // 열린 탭은 남긴다 — 저장하지 않은 요청이 된다
      setTabs((current) => current.map((item) => (item.nodeId && gone.has(item.nodeId) ? { ...item, nodeId: null, origin: gone.get(item.nodeId)?.request ?? item.origin } : item)));
      const text = node.request ? `${josa(`‘${node.name}’`, '을/를')} 지웠어요.` : `‘${node.name}’ 폴더와 안에 든 요청 ${removed.filter((item) => item.request).length}개를 지웠어요.`;
      announce(text);
      notify.info(text, {
        autoClose: 6000,
        action: {
          label: '되돌리기',
          onClick: () => {
            setNodes((current) => restoreNodes(current, nodes, removed));
            // 그사이 따로 저장하지 않은 탭만 다시 잇는다
            setTabs((current) => current.map((item) => (item.nodeId ? item : { ...item, nodeId: touched.find((old) => old.id === item.id)?.nodeId ?? null })));
            announce('되돌렸어요.');
          },
        },
      });
    },
  };

  const clearHistory = () => {
    const before = history;
    setHistory([]);
    announce('기록을 모두 지웠어요.');
    notify.info(`기록 ${before.length}개를 지웠어요.`, {
      autoClose: 6000,
      action: { label: '되돌리기', onClick: () => setHistory((current) => [...current, ...before].slice(0, HISTORY_LIMIT)) },
    });
    focusLater(`${uid}-new`);
  };

  /* ---- 단축키 --------------------------------------------------------------------- */

  const onKey = (event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229 || document.querySelector('dialog[open]')) return;
    const take = (run: () => void) => {
      event.preventDefault();
      event.stopPropagation();
      run();
    };
    const mod = event.ctrlKey || event.metaKey;
    if (mod && !event.altKey && !event.shiftKey) {
      if (event.key === 'Enter') take(send);
      else if (event.code === 'KeyS') take(() => tab && isDirty(tab) && save(tab));
      return;
    }
    if (event.altKey && !mod && !event.shiftKey) {
      if (event.code === 'KeyN') take(newRequest);
      else if (event.code === 'KeyW') take(() => tab && close(tab.id));
      return;
    }
    if (mod || event.altKey) return;
    if (event.key === 'Escape' && tab && tab.sending !== null) {
      take(cancel);
      return;
    }
    // 나무는 글자 입력으로 줄을 찾는다
    if (isTypingTarget(event.target) || (event.target instanceof Element && event.target.closest('[role="tree"], [role="menu"]'))) return;
    if (event.key === '?') take(() => setHelp(true));
    else if (event.code === 'Slash') {
      take(() => {
        setView('nodes');
        if (compact) setDrawer(true);
        focusLater(searchId);
      });
    } else if (event.code === 'KeyU' && !event.shiftKey) take(() => focusLater(urlId));
  };
  const latestKey = useRef(onKey);
  latestKey.current = onKey;
  useEffect(() => {
    // 편집기(CodeMirror)보다 먼저 받는다 — Ctrl+Enter를 줄 넣기로 쓴다
    const listen = (event: KeyboardEvent) => latestKey.current(event);
    window.addEventListener('keydown', listen, true);
    return () => window.removeEventListener('keydown', listen, true);
  }, []);

  /* ---- 그리기 --------------------------------------------------------------------- */

  const sidebar = (
    <ApiSidebar
      view={view}
      onView={setView}
      nodes={nodes}
      activeId={tab?.nodeId ?? null}
      expanded={expanded}
      onExpanded={setExpanded}
      query={query}
      onQuery={setQuery}
      searchId={searchId}
      actions={actions}
      history={history}
      onHistory={openHistory}
      onClearHistory={clearHistory}
      onHelp={() => {
        setDrawer(false);
        setHelp(true);
      }}
    />
  );

  const bar = (
    <header className="api-client-bar">
      {compact && (
        <Button variant="ghost" size="sm" shape="square" aria-label="요청 모음 열기" aria-expanded={drawer} onClick={() => setDrawer(true)}>
          <Icon name="menu" size={18} />
        </Button>
      )}
      <Tabs
        id={tabsId}
        className="api-client-tabs"
        variant="lift"
        size="sm"
        listLabel="열린 요청"
        panels={false}
        controls={panelId}
        activeKey={activeId}
        onChange={(id) => setActiveId(id)}
        onClose={close}
        onReorder={(key, to) =>
          setTabs((current) => {
            const moved = current.find((item) => item.id === key);
            const rest = current.filter((item) => item.id !== key);
            return moved ? [...rest.slice(0, to), moved, ...rest.slice(to)] : current;
          })
        }
        closeLabel="닫기 (Alt+W)"
        items={tabs.map((item) => ({
          key: item.id,
          label: nameOf(item),
          icon: <MethodBadge method={item.draft.method} />,
          closable: true,
          dirty: isDirty(item),
          title: item.nodeId
            ? nodePath(nodes, item.nodeId)
                .map((node) => node.name)
                .join(' / ')
            : '모음에 저장하지 않은 요청',
        }))}
      />
      <Tooltip content={<TooltipShortcut label="새 요청" keys={['Alt', 'N']} />}>
        <Button id={`${uid}-new`} variant="ghost" size="sm" shape="square" aria-label="새 요청" onClick={newRequest}>
          <Icon name="plus" size={18} />
        </Button>
      </Tooltip>
      <div className="api-client-environment">
        <Select
          size="sm"
          fit
          aria-label="환경"
          value={environmentId}
          onChange={(event) => setEnvironmentId(event.target.value)}
          options={[...environments.map((environment) => ({ value: environment.id, label: environment.name })), { value: '', label: '환경 없음' }]}
        />
        <Tooltip content="환경 변수">
          <Button variant="ghost" size="sm" shape="square" aria-label="환경 변수" onClick={() => setEditingVariables(true)}>
            <Icon name="braces" size={16} />
          </Button>
        </Tooltip>
      </div>
    </header>
  );

  const requestPanel = tab && (
    <ApiRequestPanel
      key={tab.id}
      request={tab.draft}
      onChange={(draft) => patchTab(tab.id, { draft })}
      section={tab.section}
      onSection={(section) => patchTab(tab.id, { section })}
      variables={variables}
    />
  );
  const responsePanel = tab && <ApiResponseView key={tab.id} outcome={tab.outcome} sending={tab.sending} onSend={send} onCancel={cancel} />;
  const beside = mainWidth >= 900;

  const work = tab ? (
    <div id={panelId} className="api-client-work" role="tabpanel" aria-labelledby={`${tabsId}-tab-${tab.id}`}>
      <ApiAddress
        urlId={urlId}
        request={tab.draft}
        onMethod={(method) => edit((request) => ({ ...request, method }))}
        onUrl={(url) => edit((request) => setUrl(request, url, () => newId('field')))}
        variables={variables}
        sending={tab.sending !== null}
        dirty={isDirty(tab)}
        onSend={send}
        onCancel={cancel}
        onSave={() => save(tab)}
        onCode={() => setCoding(tab.draft)}
      />
      {single ? (
        <>
          <Join segmented fill role="group" aria-label="볼 것" className="api-client-panes">
            <Button size="sm" active={pane === 'request'} aria-pressed={pane === 'request'} onClick={() => setPane('request')}>
              요청
            </Button>
            <Button size="sm" active={pane === 'response'} aria-pressed={pane === 'response'} onClick={() => setPane('response')}>
              응답{tab.outcome?.kind === 'response' ? ` ${tab.outcome.response.status}` : ''}
            </Button>
          </Join>
          <div className="api-client-pane">{pane === 'request' ? requestPanel : responsePanel}</div>
        </>
      ) : (
        <ResizablePanelGroup key={beside ? 'beside' : 'below'} orientation={beside ? 'horizontal' : 'vertical'} className="api-client-split">
          <ResizablePanel id="api-client-request" defaultSize={beside ? '50%' : '45%'} minSize={beside ? 320 : 160} className="api-client-pane">
            {requestPanel}
          </ResizablePanel>
          <ResizableHandle aria-label="요청과 응답 크기 조절" />
          <ResizablePanel id="api-client-response" minSize={beside ? 320 : 160} className="api-client-pane">
            {responsePanel}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </div>
  ) : (
    <EmptyState
      fill
      icon={<Icon name="send" />}
      title="열린 요청이 없어요"
      description={
        <>
          모음에서 요청을 고르거나 <KbdGroup size="sm" keys={['Alt', 'N']} />을 눌러 새로 만드세요.
        </>
      }
      actions={
        <Button variant="surface" leftIcon={<Icon name="plus" size={16} />} onClick={newRequest}>
          새 요청
        </Button>
      }
    />
  );

  const closingTab = tabs.find((item) => item.id === closing);

  return (
    <div ref={root} className="api-client code-theme">
      <Drawer
        fill
        className="api-client-drawer"
        open={compact && drawer}
        onOpenChange={setDrawer}
        sidebar={compact ? sidebar : null}
        sidebarClassName="api-client-drawer-side"
        sidebarProps={{ 'aria-label': '요청 모음과 기록' }}
      >
        <div className="api-client-shell">
          {!compact && (
            <aside className="api-client-side" aria-label="요청 모음과 기록">
              {sidebar}
            </aside>
          )}
          <div ref={main} className="api-client-main">
            {bar}
            {work}
          </div>
        </div>
      </Drawer>

      <ApiNodeDialog naming={naming} nodes={nodes} onClose={() => setNaming(null)} />
      <ApiUnsavedDialog
        name={closingTab ? nameOf(closingTab) : null}
        onClose={() => setClosing(null)}
        onDiscard={() => {
          setClosing(null);
          if (closingTab) drop(closingTab.id);
        }}
        onSave={() => {
          setClosing(null);
          if (closingTab) save(closingTab, true);
        }}
      />
      <ApiCodeDialog request={coding} variables={variables} onClose={() => setCoding(null)} />
      <ApiEnvironmentDialog
        open={editingVariables}
        environments={environments}
        current={environmentId}
        onClose={() => setEditingVariables(false)}
        onSave={(next, shown) => {
          setEnvironments(next);
          setEnvironmentId(shown);
          setEditingVariables(false);
          announce('환경 변수를 저장했어요.');
        }}
      />
      <ApiHelpDialog open={help} onClose={() => setHelp(false)} />
      <LiveRegion message={message} />
    </div>
  );
}
