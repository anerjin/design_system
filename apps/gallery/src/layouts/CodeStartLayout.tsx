/**
 * 코드 편집 시작(NW-L-CODE-START) — AI 코딩 도우미의 첫 화면.
 *
 * 왼쪽: 홈/코드 전환 · 새 세션·내 작업·자동화 · 세션 목록(찾기·상태 거르기) · 사용자.
 * 가운데: 큰 제목 · 프롬프트 카드(프로젝트 · core Composer · 첨부 · 진행 방식 · 모델/추론 수준 · 음성) · 먼저 해 볼 것 3장.
 * 보내면 세션이 생기고 단계(요청 읽기 → 계획 → 파일 → 미리 보기)가 진행된다. 대화형은 계획 뒤에 확인을 받는다.
 * 세션 화면 오른쪽에는 패널(미리 보기 · 코드 · 터미널)이 열린다 — 끌어서 폭을 바꾸고, 본문이 좁으면 대화 위에 덮여 뜬다.
 * 모든 데이터는 메모리에만 있다. 폭 900 이하에서 사이드바는 서랍이 된다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Drawer,
  Icon,
  Kbd,
  Modal,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  Tooltip,
  TooltipShortcut,
  type PanelImperativeHandle,
} from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { useNow } from '../shared/time';
import { notify } from '../shared/toast';
import { NEW_PROJECT, PROMPT_EXAMPLE, initialSessions } from './code-start-data';
import {
  advanceSessions,
  approveTurn,
  PLAN_DONE,
  isActive,
  lastTurn,
  projectsOf,
  retryTurn,
  sessionOutput,
  sessionStatus,
  stopTurn,
  titleFromPrompt,
  updateLastTurn,
  type CodeAttachment,
  type CodeEffort,
  type CodeMode,
  type CodeSession,
  type CodeTurn,
  type TurnStatus,
} from './code-start-model';
import { CodeStartPanel, type CodeStartPanelTab } from './code-start-panel';
import { CodeStartPrompt } from './code-start-prompt';
import { CodeStartSession } from './code-start-session';
import { CodeStartSidebar, type CodeStartView } from './code-start-sidebar';
import { CodeStartAutomations, CodeStartHome, CodeStartStart, CodeStartWork } from './code-start-views';
import './code-start.css';

/** 단계 하나가 끝나는 간격(데모) */
const STEP_MS = 1100;
/** 프레임 폭이 이 값 이하면 사이드바 대신 서랍 */
const NARROW = 900;
/** 본문 폭이 이 값보다 좁으면 오른쪽 패널은 대화 위에 덮여 뜬다 */
const PANEL_OVERLAY = 760;
const NEW_KEY = 'new';

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['Enter'], label: '요청 보내기' },
  { keys: ['Shift', 'Enter'], label: '줄 바꾸기' },
  { keys: ['Esc'], label: '진행 중인 요청 중지(입력칸에서)' },
  { keys: ['/'], label: '입력칸으로 이동' },
  { keys: ['['], label: '사이드바 접기·펼치기' },
  { keys: [']'], label: '미리 보기·코드 패널 열기·닫기(세션에서)' },
  { keys: ['?'], label: '단축키 보기' },
];

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || !!target.closest('[role="textbox"]'))
  );
}

type FocusTarget = 'heading' | 'composer';

export function CodeStartLayout() {
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const sideSlot = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const panelOpener = useRef<HTMLElement | null>(null);
  const tools = useRef<PanelImperativeHandle | null>(null);
  /** 마지막으로 연 패널 폭 — 세션을 바꿔도(분할이 다시 그려져도) 그 폭으로 연다 */
  const toolsSize = useRef('48%');
  const panelId = `${useId()}-panel`;
  const composer = useRef<HTMLTextAreaElement>(null);
  const [sessions, setSessions] = useState<CodeSession[]>(() => initialSessions(Date.now()));
  const [view, setView] = useState<CodeStartView>('start');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, CodeAttachment[]>>({});
  const [project, setProject] = useState(NEW_PROJECT);
  const [mode, setMode] = useState<CodeMode>('interactive');
  const [model, setModel] = useState('wave');
  const [effort, setEffort] = useState<CodeEffort>('medium');
  const [sideHidden, setSideHidden] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<CodeStartPanelTab>('preview');
  const [panelFile, setPanelFile] = useState<string | null>(null);
  const [mainWidth, setMainWidth] = useState(0);
  const [message, announce] = useAnnouncer();
  const now = useNow(30_000);
  const focusNext = useRef<FocusTarget | null>(null);

  const active = view === 'session' ? sessions.find((session) => session.id === activeId) : undefined;
  const draftKey = active ? active.id : NEW_KEY;
  const draft = drafts[draftKey] ?? '';
  const attachments = files[draftKey] ?? [];
  const projects = projectsOf(sessions);
  const overlay = mainWidth > 0 && mainWidth < PANEL_OVERLAY;
  const showPanel = !!active && panelOpen;

  // 폭 재기 — 창이 아니라 이 프레임의 폭
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return undefined;
    const measure = () => {
      const width = node.getBoundingClientRect().width;
      setNarrow(width > 0 && width <= NARROW);
      setMainWidth(main.current?.getBoundingClientRect().width ?? 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (main.current) observer.observe(main.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!narrow) setDrawerOpen(false);
  }, [narrow]);

  // 접힌 사이드바는 포커스·낭독에서 빠진다 (React 18 타입에 inert가 없어 속성으로 단다)
  useEffect(() => {
    sideSlot.current?.toggleAttribute('inert', sideHidden);
  }, [sideHidden, narrow]);

  // 패널 열고 닫기 → 분할 패널. 처음 그릴 때 접힌 채로 시작해(defaultSize 0) 빈 패널이 번쩍이지 않는다
  useEffect(() => {
    const panel = tools.current;
    if (!panel) return;
    if (showPanel && panel.isCollapsed()) panel.resize(toolsSize.current);
    else if (!showPanel && !panel.isCollapsed()) panel.collapse();
  }, [showPanel, overlay, activeId]);

  // 덮여 뜬 패널 아래의 대화는 포커스·낭독에서 빠진다
  useEffect(() => {
    chat.current?.toggleAttribute('inert', showPanel && overlay);
  }, [showPanel, overlay, activeId]);

  // 진행 중인 세션이 있으면 일정 간격으로 한 단계씩
  const running = sessions.some((session) => sessionStatus(session) === 'running');
  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setTimeout(() => setSessions((current) => advanceSessions(current, Date.now())), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [running, sessions]);

  // 상태가 바뀐 세션을 알린다(확인 필요·완료). 지금 보고 있지 않은 세션의 완료는 토스트로도
  const statuses = useRef(new Map<string, TurnStatus>());
  useEffect(() => {
    for (const session of sessions) {
      const status = sessionStatus(session);
      const before = statuses.current.get(session.id);
      statuses.current.set(session.id, status);
      if (!before || before === status) continue;
      const last = session.turns[session.turns.length - 1];
      if (status === 'waiting') announce(`‘${session.title}’ 계획을 확인해 주세요.`);
      if (status === 'done' && before === 'running') {
        const text = `‘${session.title}’ 세션을 마쳤습니다. 파일 ${last?.files.length ?? 0}개를 만들었습니다.`;
        announce(text);
        if (!(view === 'session' && activeId === session.id)) notify.success(text);
      }
    }
  }, [sessions, view, activeId, announce]);

  // 보고 있는 세션이 파일을 만들기 시작하면(계획 뒤) 미리 보기를 옆에 연다 — 만드는 과정이 패널에 보인다.
  // 요청마다 한 번만: 사용자가 닫으면 그 요청 동안 다시 열지 않는다. 덮여 뜨는 좁은 화면에서는 열지 않는다.
  const autoOpened = useRef(new Set<string>());
  const building = active ? lastTurn(active) : undefined;
  const buildingId = building && building.status === 'running' && building.done >= PLAN_DONE ? building.id : null;
  useEffect(() => {
    if (!buildingId || overlay || autoOpened.current.has(buildingId)) return;
    autoOpened.current.add(buildingId);
    setPanelTab('preview');
    setPanelOpen(true);
  }, [buildingId, overlay]);

  // 화면이 바뀐 뒤 포커스: 제목(목록에서 열 때) 또는 입력칸(새로 보냈을 때·새 세션)
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    requestAnimationFrame(() => (target === 'composer' ? composer.current : heading.current)?.focus());
  }, [view, activeId]);

  const go = (next: CodeStartView, focus: FocusTarget = 'heading') => {
    focusNext.current = focus;
    setView(next);
    setDrawerOpen(false);
  };

  const openSession = (id: string) => {
    focusNext.current = 'heading';
    if (id !== activeId) setPanelFile(null);
    if (overlay) setPanelOpen(false);
    setActiveId(id);
    setView('session');
    setDrawerOpen(false);
  };

  const setDraft = (value: string) => setDrafts((current) => ({ ...current, [draftKey]: value }));

  const makeTurn = (prompt: string): CodeTurn => ({
    id: newId('turn'),
    prompt,
    attachments,
    mode,
    model,
    effort,
    done: 0,
    status: 'running',
    approved: mode === 'auto',
    files: [],
  });

  const clearDraft = (key: string) => {
    setDrafts((current) => ({ ...current, [key]: '' }));
    setFiles((current) => ({ ...current, [key]: [] }));
  };

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    const at = Date.now();
    if (active) {
      if (isActive(sessionStatus(active))) return;
      setSessions((current) =>
        current.map((session) =>
          session.id === active.id ? { ...session, updatedAt: at, turns: [...session.turns, makeTurn(text)] } : session,
        ),
      );
      clearDraft(active.id);
      announce('이어서 요청했습니다.');
      return;
    }
    const title = titleFromPrompt(text);
    const session: CodeSession = {
      id: newId('session'),
      title,
      project: project === NEW_PROJECT ? title : project,
      turns: [makeTurn(text)],
      updatedAt: at,
    };
    setSessions((current) => [session, ...current]);
    clearDraft(NEW_KEY);
    setProject(NEW_PROJECT);
    focusNext.current = 'composer';
    setActiveId(session.id);
    setView('session');
    announce(`‘${title}’ 세션을 시작했습니다.`);
  };

  const changeActive = (update: (turn: CodeTurn) => CodeTurn, said: string) => {
    if (!active) return;
    const at = Date.now();
    setSessions((current) => current.map((session) => (session.id === active.id ? updateLastTurn(session, update, at) : session)));
    announce(said);
  };

  const deleteSession = (id: string) => {
    const target = sessions.find((session) => session.id === id);
    setSessions((current) => current.filter((session) => session.id !== id));
    if (activeId === id) setActiveId(null);
    if (target) announce(`‘${target.title}’ 세션을 삭제했습니다.`);
  };

  /** 패널 열기 — 덮여 뜨면 패널로 포커스를 옮기고, 닫을 때 연 버튼으로 돌려준다 */
  const openPanel = (tab: CodeStartPanelTab, file?: string) => {
    if (!panelOpen) panelOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPanelTab(tab);
    if (file) setPanelFile(file);
    setPanelOpen(true);
    if (overlay) requestAnimationFrame(() => document.getElementById(panelId)?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
    announce(file ? `${file} 코드를 엽니다.` : tab === 'preview' ? '미리 보기를 엽니다.' : '패널을 엽니다.');
  };
  const closePanel = () => {
    setPanelOpen(false);
    const opener = panelOpener.current;
    panelOpener.current = null;
    if (opener?.isConnected) requestAnimationFrame(() => opener.focus());
    announce('패널을 닫았습니다.');
  };
  const togglePanel = () => (panelOpen ? closePanel() : openPanel(panelTab));

  const unavailable = (label: string) => notify.info(`‘${label}’은 이 예제에 포함되어 있지 않습니다.`);

  const toggleSide = () => {
    if (narrow) setDrawerOpen((open) => !open);
    else {
      setSideHidden((hidden) => !hidden);
      announce(sideHidden ? '사이드바를 펼쳤습니다.' : '사이드바를 접었습니다.');
    }
  };

  // 단축키: / 입력칸, ? 도움말, [ 사이드바, ] 패널(세션에서). 입력 중·수정키·대화상자·inert에서는 무시
  const latest = useRef({ toggleSide, togglePanel, view, go, active });
  latest.current = { toggleSide, togglePanel, view, go, active };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!['/', '?', '[', ']'].includes(event.key)) return;
      const frame = root.current;
      if (!frame || isTyping(event.target) || frame.closest('[inert]') || document.querySelector('dialog[open]')) return;
      const { toggleSide: toggle, togglePanel: togglePanelNow, view: current, go: goTo, active: inSession } = latest.current;
      if (event.key === ']' && !inSession) return;
      event.preventDefault();
      if (event.key === '?') setHelpOpen(true);
      else if (event.key === '[') toggle();
      else if (event.key === ']') togglePanelNow();
      else if (current === 'start' || current === 'session') composer.current?.focus();
      else goTo('start', 'composer');
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const prompt = (compact: boolean) => {
    const status = active ? sessionStatus(active) : 'done';
    return (
      <CodeStartPrompt
        textareaRef={composer}
        compact={compact}
        menuPlacement={compact ? 'top' : 'bottom'}
        label={active ? `${active.title}에 이어서 요청하기` : '만들고 싶은 것'}
        placeholder={
          status === 'running'
            ? '만드는 중입니다. Esc나 중지 버튼으로 멈출 수 있습니다.'
            : status === 'waiting'
              ? '위의 계획을 먼저 확인해 주세요.'
              : active
                ? '이어서 바꾸거나 더할 것을 적어 주세요.'
                : `만들고 싶은 것을 적어 주세요. 예: ${PROMPT_EXAMPLE}`
        }
        value={draft}
        onValueChange={setDraft}
        onSubmit={submit}
        project={active ? undefined : project}
        projects={projects}
        onProjectChange={active ? undefined : setProject}
        mode={mode}
        onModeChange={(next) => {
          setMode(next);
          announce(`진행 방식을 ${next === 'auto' ? '자동' : '대화형'}으로 바꿨습니다.`);
        }}
        model={model}
        onModelChange={setModel}
        effort={effort}
        onEffortChange={setEffort}
        attachments={attachments}
        onAttach={(added) => {
          setFiles((current) => ({
            ...current,
            [draftKey]: [
              ...(current[draftKey] ?? []),
              ...added.map((file) => ({ id: newId('file'), name: file.name, size: file.size })),
            ],
          }));
          announce(`파일 ${added.length}개를 첨부했습니다.`);
        }}
        onRemoveAttachment={(fileId) =>
          setFiles((current) => ({ ...current, [draftKey]: (current[draftKey] ?? []).filter((file) => file.id !== fileId) }))
        }
        busy={status === 'running'}
        onStop={status === 'running' ? () => changeActive(stopTurn, '요청을 중지했습니다.') : undefined}
        canSubmit={status === 'waiting' ? false : undefined}
        announce={announce}
      />
    );
  };

  let content: React.ReactNode;
  if (view === 'session' && active) {
    const conversation = (
      <div ref={chat} className="code-start-chat">
        <CodeStartSession
          ref={heading}
          session={active}
          now={now}
          onApprove={() => changeActive(approveTurn, '계획대로 진행합니다.')}
          onStop={() => changeActive(stopTurn, '요청을 중지했습니다.')}
          onRetry={() => changeActive(retryTurn, '다시 진행합니다.')}
          composer={prompt(true)}
          panelId={panelId}
          panelOpen={panelOpen}
          onTogglePanel={togglePanel}
          onOpenFile={(file) => openPanel('code', file)}
          onOpenPreview={() => openPanel('preview')}
        />
      </div>
    );
    const panel = showPanel ? (
      <CodeStartPanel
        id={panelId}
        session={active}
        tab={panelTab}
        onTab={setPanelTab}
        file={panelFile ?? sessionOutput(active).files[0] ?? null}
        onFile={setPanelFile}
        onClose={closePanel}
        overlay={overlay}
        announce={announce}
      />
    ) : null;
    content = overlay ? (
      <div className="code-start-split" data-overlay="">
        {conversation}
        {panel}
      </div>
    ) : (
      <ResizablePanelGroup orientation="horizontal" className="code-start-split">
        <ResizablePanel id={`${panelId}-chat`} minSize={340} className="code-start-split-chat">
          {conversation}
        </ResizablePanel>
        <ResizableHandle
          className="code-start-split-handle"
          aria-label="미리 보기 패널 폭 조절"
          data-collapsed={!showPanel || undefined}
        />
        <ResizablePanel
          id={`${panelId}-tools`}
          panelRef={tools}
          defaultSize={showPanel ? toolsSize.current : 0}
          minSize={320}
          maxSize="70%"
          collapsible
          collapsedSize={0}
          onResize={(size) => {
            if (size.asPercentage > 0) toolsSize.current = `${size.asPercentage}%`;
          }}
          onCollapsedChange={(collapsed) => setPanelOpen(!collapsed)}
          className="code-start-split-tools"
        >
          {panel}
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  } else if (view === 'home') {
    content = <CodeStartHome ref={heading} sessions={sessions} now={now} onOpen={openSession} onNew={() => go('start', 'composer')} />;
  } else if (view === 'work') {
    content = (
      <CodeStartWork
        ref={heading}
        sessions={sessions}
        now={now}
        onOpen={openSession}
        onDelete={deleteSession}
        onNew={() => go('start', 'composer')}
      />
    );
  } else if (view === 'automations') {
    content = <CodeStartAutomations ref={heading} onCreate={() => unavailable('자동화 만들기')} />;
  } else {
    content = (
      <CodeStartStart
        ref={heading}
        prompt={prompt(false)}
        onPick={(idea) => {
          setDrafts((current) => ({ ...current, [NEW_KEY]: idea.prompt }));
          announce(`‘${idea.title}’ 요청을 입력칸에 넣었습니다. Enter로 보내세요.`);
          requestAnimationFrame(() => {
            const field = composer.current;
            if (!field) return;
            field.focus();
            field.setSelectionRange(field.value.length, field.value.length);
          });
        }}
      />
    );
  }

  const sidebar = (inDrawer: boolean) => (
    <CodeStartSidebar
      view={view === 'session' && !active ? 'start' : view}
      activeSessionId={activeId}
      sessions={sessions}
      inDrawer={inDrawer}
      onView={(next) => go(next, next === 'start' ? 'composer' : 'heading')}
      onOpenSession={openSession}
      onSettings={() => unavailable('설정')}
      onHide={inDrawer ? () => setDrawerOpen(false) : toggleSide}
      announce={announce}
    />
  );

  const showOpener = narrow || sideHidden;
  const openerLabel = narrow ? '메뉴 열기' : '사이드바 펼치기';

  return (
    <div ref={root} className="code-start" data-narrow={narrow || undefined}>
      <Drawer
        className="code-start-drawer"
        open={narrow && drawerOpen}
        onOpenChange={setDrawerOpen}
        sidebar={narrow ? sidebar(true) : null}
        sidebarClassName="code-start-drawer-panel"
        sidebarProps={{ 'aria-label': '코드 메뉴' }}
      >
        <div className="code-start-app" data-side={narrow ? 'drawer' : sideHidden ? 'hidden' : 'open'}>
          {!narrow && (
            <div ref={sideSlot} className="code-start-side-slot">
              {sidebar(false)}
            </div>
          )}
          <div ref={main} className="code-start-main">
            <div className="code-start-bar">
              {showOpener && (
                <Tooltip content={<TooltipShortcut label={openerLabel} keys={['[']} />} placement="bottom">
                  <Button
                    type="button"
                    size="sm"
                    shape="square"
                    variant="ghost"
                    aria-label={openerLabel}
                    aria-expanded={narrow ? drawerOpen : false}
                    aria-keyshortcuts="["
                    onClick={toggleSide}
                  >
                    <Icon name={narrow ? 'menu' : 'panel-left-open'} size={18} />
                  </Button>
                </Tooltip>
              )}
              <span className="code-start-bar-spacer" />
              <Badge size="sm" variant="outline" color="neutral">
                베타
              </Badge>
              <Tooltip content={<TooltipShortcut label="단축키" keys={['?']} />} placement="bottom">
                <Button
                  type="button"
                  size="sm"
                  shape="circle"
                  variant="ghost"
                  aria-label="단축키 보기"
                  aria-keyshortcuts="?"
                  onClick={() => setHelpOpen(true)}
                >
                  <Icon name="circle-help" size={18} />
                </Button>
              </Tooltip>
            </div>
            <div className="code-start-view" data-view={view} key={view === 'session' ? `session-${activeId}` : view}>
              {content}
            </div>
          </div>
        </div>
      </Drawer>

      <Modal
        open={helpOpen}
        size="sm"
        title="키보드 단축키"
        onClose={() => setHelpOpen(false)}
        footer={
          <Button variant="surface" onClick={() => setHelpOpen(false)}>
            닫기
          </Button>
        }
      >
        <dl className="code-start-shortcuts">
          {SHORTCUTS.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>
                {item.keys.map((key) => (
                  <Kbd key={key} size="sm">
                    {key}
                  </Kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </Modal>

      <LiveRegion message={message} />
    </div>
  );
}
