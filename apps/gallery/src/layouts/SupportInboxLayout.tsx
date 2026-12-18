import './support-inbox.css';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Badge, Button, Card, CommandDialog, Drawer, EmptyState, Icon, Indicator, Kbd, Menu, Modal, Navbar, ShortcutList, Tabs, ThemeController, type CommandGroup } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { copyWithToast } from '../shared/clipboard';
import { layoutPage } from '../shared/hash';
import { newId } from '../shared/ids';
import { josa } from '../shared/josa';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { dateTime, useNow } from '../shared/time';
import { notify } from '../shared/toast';
import { AGENTS, CANNED, ME, fillCanned, type TicketMessage } from './helpdesk-data';
import {
  CONTACT_MAP,
  PRIORITY_LABEL,
  STATUSES,
  STATUS_LABEL,
  STATUS_TO,
  TEAM_NAME,
  VIEWS,
  demoConversations,
  demoNotices,
  matchesQuery,
  sortConversations,
  type Conversation,
  type InboxStatus,
  type SortId,
  type StatusFilter,
} from './support-inbox-data';
import { INBOX_AGENTS, InboxAgents, type InboxAgent } from './support-inbox-agents';
import { SupportBoard } from './support-inbox-board';
import { GAP, InboxSplit } from './support-inbox-columns';
import { InboxDetails, type DetailsTab } from './support-inbox-details';
import { NewConversationDialog, type NewConversationValues } from './support-inbox-dialogs';
import { InboxList } from './support-inbox-list';
import { InboxAccount, InboxNav, InboxRail } from './support-inbox-nav';
import { InboxThread } from './support-inbox-thread';
import type { ComposeMode } from './support-parts';

/** 칸의 최소 폭(px) — 손잡이로 여기까지 줄인다. rail은 이름까지 보일 때 */
const MIN = { rail: 148, nav: 172, details: 256 };
/** 접은 앱 줄 — 아이콘만 */
const RAIL = 56;
/** 접은 받은편지함 카드 — 앱 줄 | 탭 아이콘 줄(같은 폭) */
const SIDE_FOLDED = RAIL * 2;
/** 받은편지함 카드의 탭 — 늘어날 수 있어 아이콘만 보이고, 접으면 같은 아이콘이 세로 줄에 남는다 */
const SIDE_TABS = [
  { key: 'inbox', label: '받은편지함', icon: 'list' },
  { key: 'chat', label: '채팅', icon: 'messages-square' },
] as const;
type SideTab = (typeof SIDE_TABS)[number]['key'];

/** 칸의 처음 폭(px). 넓은 화면이면 조금씩 더 */
const COLUMNS = { nav: 192, details: 276 };
const COLUMNS_WIDE = { nav: 224, details: 336 };
const WIDE = 1500;

/**
 * 화면의 두 모양 — 고객 상세는 같고 앞쪽 칸들이 다르다.
 * inbox: 앱 줄 | 보기 목록 | 대화 목록 | 대화.
 * workspace: 받은편지함 카드 하나(앱 줄 + 탭 "받은편지함"(보기 목록) | "채팅"(목록 ↔ 대화)) | 상담 현황판.
 * min · max · size · wide는 앞 칸의 폭(workspace는 앱 줄 RAIL을 더한 값), rest는 남는 폭을 받는 뒤 칸의 최소 폭
 */
const SHAPES = {
  inbox: { pageId: 'NW-L-SUPPORT-INBOX', id: 'list', label: '대화 목록 폭 조절', min: 236, max: 480, size: 264, wide: 336, rest: 320 },
  workspace: { pageId: 'NW-L-SUPPORT-WORKSPACE', id: 'side', label: '받은편지함 폭 조절', min: RAIL + 320, max: RAIL + 640, size: RAIL + 360, wide: RAIL + 440, rest: 200 },
};

/** 화면 구성이 바뀌는 폭 = 그 칸들의 최소 폭이 모두 들어가는 폭(바깥 여백도 GAP). 그래서 저절로 접히는 칸이 없다 */
function breakpoints(shape: keyof typeof SHAPES) {
  const { min, rest } = SHAPES[shape];
  /** workspace는 앱 줄 · 보기 목록이 받은편지함 카드 안에 있다 — 서랍으로 가는 것은 고객 상세뿐 */
  const grouped = shape === 'workspace';
  /** 이 폭 아래면 한 칸 — inbox 목록 ↔ 대화(앱 줄은 보기 목록 서랍 안으로) 744, workspace 받은편지함 ↔ 현황판 606 */
  const single = GAP + (grouped ? 0 : MIN.rail + GAP) + min + GAP + rest + GAP;
  /** 이 폭 이상이면 보기 목록이 옆에 붙는다. 아래면 Drawer. 926 */
  const nav = grouped ? single : single + MIN.nav + GAP;
  /** 이 폭 이상이면 고객 상세가 옆에 붙는다. 아래면 Drawer. 1192 · 872 */
  const details = nav + MIN.details + GAP;
  return { single, nav, details };
}

const AGENT_MAP = new Map(AGENTS.map((agent) => [agent.id, agent]));
const ANSWERS = ['네, 확인했어요. 그대로 해 볼게요!', '빠르게 알려 주셔서 감사해요.', '아, 그렇군요. 해 보고 다시 말씀드릴게요.'];
/** 처음 여는 보기 */
const HOME_VIEW = 'all';

export interface SupportInboxLayoutProps {
  /**
   * inbox 대화 목록 | 대화. workspace 위에 헤더(로고 · AI 에이전트 · 화면 모드 · 로그인한 사용자), 받은편지함 카드(앱 줄 + 탭 받은편지함 · 채팅) | 상담 현황판
   * @default 'inbox'
   */
  shape?: keyof typeof SHAPES;
  /** workspace의 가운데 칸에 상담 현황판 대신 넣을 내용(카드 안에 놓인다) */
  children?: ReactNode;
}

/**
 * 상담 받은편지함 — 앱 줄 | 보기 목록(내 담당 · 멘션 · 미배정 · 팀 · 저장한 보기) | 대화 목록 | 대화 + 답장 | 고객 상세 · AI 도우미.
 * 채팅과 이메일이 한 목록에 모이고, 팀이 보기를 나눠 함께 답한다.
 * 티켓의 기한 · 처리 순서를 관리하는 화면은 고객 지원(HelpdeskLayout) — 대화 한 줄과 작성기는 support-parts를 함께 쓴다.
 * 헤더가 있고 가운데가 상담 현황판인 모양은 SupportWorkspaceLayout(`shape="workspace"`).
 */
export function SupportInboxLayout({ shape = 'inbox', children }: SupportInboxLayoutProps) {
  const workspace = shape === 'workspace';
  const middle = SHAPES[shape];
  const limits = breakpoints(shape);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  // 0 = 아직 재지 않았다. 칸의 처음 폭이 화면 폭을 따르므로 잰 뒤에 그린다(첫 페인트 전)
  const width = useElementWidth(root, 0);
  const detailsInline = width >= limits.details;
  /** workspace는 보기 목록이 받은편지함 카드의 탭에 있다 */
  const navInline = workspace || width >= limits.nav;
  const single = width < limits.single;
  /** 목록 ↔ 대화가 한 칸에서 바뀐다 */
  const stacked = workspace || single;
  const now = useNow(30_000);
  const [start] = useState(() => Date.now());
  const [notices] = useState(() => demoNotices(start));
  const [conversations, setConversations] = useState<Conversation[]>(() => demoConversations(start));
  const [viewId, setViewId] = useState(HOME_VIEW);
  const [status, setStatus] = useState<StatusFilter>('open');
  const [sort, setSort] = useState<SortId>('recent');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>('c-142');
  /** 값이 바뀌어 거르기에서 빠져도 다른 대화를 고를 때까지 목록에 남긴다 */
  const [keptId, setKeptId] = useState<string | null>(null);
  const [pane, setPane] = useState<'list' | 'thread'>(workspace ? 'thread' : 'list');
  /** workspace 받은편지함 카드의 탭 — 보기 목록 | 채팅(목록 ↔ 대화) */
  const [sideTab, setSideTab] = useState<SideTab>('chat');
  /** workspace 받은편지함 카드를 펴 두었나 — 접으면 앱 줄 옆에 탭 아이콘만 */
  const [sideOpen, setSideOpen] = useState(true);
  /** 탭을 열고, 접혀 있으면 편다 */
  const showSide = (next: SideTab) => {
    setSideTab(next);
    setSideOpen(true);
  };
  /** 한 칸 화면에서는 받은편지함 카드가 화면을 채운다 — 접지 않는다 */
  const foldable = workspace && !single;
  const folded = foldable && !sideOpen;
  const [railOpen, setRailOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(true);
  /** 한 칸 화면에서 채팅 대신 현황판을 본다 */
  const [boardOpen, setBoardOpen] = useState(false);
  /** 좁은 화면의 서랍 */
  const [drawer, setDrawer] = useState<'nav' | 'details' | null>(null);
  const [tab, setTab] = useState<DetailsTab>('details');
  /** 헤더에서 부른 AI 에이전트 */
  const [agentId, setAgentId] = useState<string | null>(null);
  const [mode, setMode] = useState<ComposeMode>('reply');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [typingId, setTypingId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'new' | 'command' | 'help' | null>(null);
  const [message, announce] = useAnnouncer();
  const composeRef = useRef<HTMLTextAreaElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  /** 데모: 첫 이메일 답장은 한 번 실패한다 · 채팅 고객은 대화마다 한 번 답한다 */
  const failNext = useRef(true);
  const answered = useRef(new Set<string>());
  /** 다시 보낼 때 쓸 "보낸 뒤 상태" */
  const afterFor = useRef(new Map<string, InboxStatus | undefined>());

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  // 넓어져 칸이 옆에 붙으면 서랍은 닫는다
  useEffect(() => {
    setDrawer((current) => ((current === 'nav' && navInline) || (current === 'details' && detailsInline) ? null : current));
  }, [navInline, detailsInline]);

  const view = VIEWS.find((item) => item.id === viewId) ?? VIEWS[0];
  const inView = useMemo(() => conversations.filter((item) => view.match(item) && matchesQuery(item, query)), [conversations, view, query]);
  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = { open: 0, snoozed: 0, resolved: 0, any: inView.length };
    inView.forEach((item) => {
      result[item.status] += 1;
    });
    return result;
  }, [inView]);
  const list = useMemo(() => {
    const shown = new Set(inView.filter((item) => status === 'any' || item.status === status).map((item) => item.id));
    return sortConversations(
      conversations.filter((item) => shown.has(item.id) || item.id === keptId),
      sort,
    );
  }, [conversations, inView, status, sort, keptId]);
  const conversation = conversations.find((item) => item.id === selectedId) ?? null;
  const contact = conversation ? (CONTACT_MAP.get(conversation.contactId) ?? null) : null;

  const patch = (target: string, update: (item: Conversation) => Conversation) =>
    setConversations((current) => current.map((item) => (item.id === target ? update(item) : item)));
  const record = (text: string): TicketMessage => ({ id: newId(), kind: 'event', authorId: ME, at: Date.now(), text, fresh: true });

  /* ---- 고르기 · 옮기기 ------------------------------------------------------ */

  const select = (target: string, focusThread = stacked) => {
    if (target !== selectedId) {
      setKeptId(null);
      setMode('reply');
    }
    setSelectedId(target);
    patch(target, (item) => (item.unread ? { ...item, unread: 0 } : item));
    setPane('thread');
    showSide('chat');
    setBoardOpen(false);
    setDrawer(null);
    if (focusThread) requestAnimationFrame(() => document.getElementById(`${id}-thread`)?.focus());
  };
  /** 알림 · 다른 대화에서 열 때 — 지금 목록에 없으면 전체 보기로 */
  const reveal = (target: string) => {
    if (!list.some((item) => item.id === target)) {
      setViewId(HOME_VIEW);
      setStatus('any');
      setQuery('');
      setSearching(false);
    }
    select(target, true);
  };
  const back = () => {
    setPane('list');
    requestAnimationFrame(() =>
      (root.current?.querySelector<HTMLElement>(`[data-conversation="${selectedId}"]`) ?? document.getElementById(`${id}-list`))?.focus(),
    );
  };
  const changeView = (next: string) => {
    setViewId(next);
    setKeptId(null);
    setStatus('open');
    setPane('list');
    showSide('chat');
    setBoardOpen(false);
    setDrawer(null);
  };
  /** 현황판의 숫자에서 — 그 대화들이 목록에 보이고, 포커스가 목록 제목으로 간다 */
  const showList = (next: string, order: SortId, text: string) => {
    changeView(next);
    setSort(order);
    setQuery('');
    setSearching(false);
    announce(text);
    requestAnimationFrame(() => document.getElementById(`${id}-list`)?.focus());
  };

  /* ---- 처리 ---------------------------------------------------------------- */

  /** 값을 바꾸고 대화에 기록 줄을 남긴다 */
  const save = (update: Partial<Conversation>, text: string) => {
    if (!conversation) return;
    setKeptId(conversation.id);
    patch(conversation.id, (item) => ({ ...item, ...update, messages: [...item.messages, record(text)] }));
    announce(`${text}.`);
  };
  const changeStatus = (next: InboxStatus) => {
    if (conversation && conversation.status !== next) save({ status: next }, `상태를 ${STATUS_TO[next]} 바꿨어요`);
  };
  const assign = (agentId: string | null) => {
    if (!conversation || conversation.assigneeId === agentId) return;
    save({ assigneeId: agentId }, agentId === ME ? '나에게 배정했어요' : agentId ? `${AGENT_MAP.get(agentId)?.name}님에게 배정했어요` : '배정을 풀었어요');
  };

  /** 고객이 쓰고 한 번 답한다(데모) */
  const answer = (target: string) => {
    if (answered.current.has(target)) return;
    const text = ANSWERS[answered.current.size % ANSWERS.length];
    answered.current.add(target);
    later(() => setTypingId(target), 1800);
    later(() => {
      setTypingId(null);
      const seen = selectedRef.current === target;
      patch(target, (item) => ({
        ...item,
        unread: seen ? 0 : item.unread + 1,
        messages: [...item.messages, { id: newId(), kind: 'customer', authorId: item.contactId, at: Date.now(), text, fresh: true }],
      }));
      announce(`고객이 답했어요: ${text}`);
    }, 4200);
  };

  const deliver = (item: Conversation, messageId: string, after?: InboxStatus) => {
    const mark = (change: Partial<TicketMessage>) =>
      patch(item.id, (current) => ({ ...current, messages: current.messages.map((entry) => (entry.id === messageId ? { ...entry, ...change } : entry)) }));
    later(() => {
      if (item.channel === 'email' && failNext.current) {
        failNext.current = false;
        mark({ status: 'failed' });
        announce('답장을 보내지 못했어요. 다시 보내기를 눌러 주세요.');
        return;
      }
      mark({ status: undefined });
      if (after) {
        if (selectedRef.current === item.id) setKeptId(item.id);
        patch(item.id, (current) =>
          current.status === after ? current : { ...current, status: after, messages: [...current.messages, record(`상태를 ${STATUS_TO[after]} 바꿨어요`)] },
        );
      }
      announce(after ? `답장을 보내고 상태를 ${STATUS_TO[after]} 바꿨어요.` : '답장을 보냈어요.');
      if (item.channel !== 'chat') return;
      later(() => mark({ read: true }), 900);
      if (!after) answer(item.id);
    }, 700);
  };

  const send = (kind: ComposeMode, text: string, files: string[], after?: InboxStatus) => {
    if (!conversation) return;
    const entry: TicketMessage = { id: newId(), kind, authorId: ME, at: Date.now(), text, files, fresh: true, status: kind === 'reply' ? 'sending' : undefined };
    patch(conversation.id, (item) => ({ ...item, messages: [...item.messages, entry] }));
    setDrafts((current) => ({ ...current, [conversation.id]: '' }));
    if (kind === 'note') {
      announce('내부 메모를 남겼어요.');
      return;
    }
    afterFor.current.set(entry.id, after);
    deliver(conversation, entry.id, after);
  };
  const retry = (messageId: string) => {
    if (!conversation) return;
    patch(conversation.id, (item) => ({ ...item, messages: item.messages.map((entry) => (entry.id === messageId ? { ...entry, status: 'sending' } : entry)) }));
    announce('다시 보내는 중이에요.');
    composeRef.current?.focus();
    deliver(conversation, messageId, afterFor.current.get(messageId));
  };

  const create = (values: NewConversationValues) => {
    const next: Conversation = {
      id: newId('c'),
      number: Math.max(...conversations.map((item) => item.number)) + 1,
      contactId: values.contactId,
      subject: values.subject,
      channel: 'email',
      status: 'open',
      priority: 'medium',
      assigneeId: ME,
      teamId: 'support',
      tags: [],
      unread: 0,
      messages: [{ id: newId(), kind: 'reply', authorId: ME, at: Date.now(), text: values.text, fresh: true }],
      draft: '보내 드린 내용을 확인하셨나요? 궁금한 점이 있으면 편하게 답장해 주세요.',
      suggestedTags: ['먼저 연락'],
    };
    setConversations((current) => [next, ...current]);
    setDialog(null);
    setViewId(HOME_VIEW);
    setStatus('open');
    setQuery('');
    setSearching(false);
    setKeptId(null);
    setSelectedId(next.id);
    setPane('thread');
    showSide('chat');
    setMode('reply');
    notify.success(`${CONTACT_MAP.get(values.contactId)?.name}님에게 보냈어요.`);
    requestAnimationFrame(() => document.getElementById(`${id}-thread`)?.focus());
  };

  /* ---- 답장 칸 · 검색 -------------------------------------------------------- */

  const setDraft = (text: string) => {
    if (conversation) setDrafts((current) => ({ ...current, [conversation.id]: text }));
  };
  const focusCompose = (next: ComposeMode) => {
    if (!conversation) return;
    setMode(next);
    setPane('thread');
    showSide('chat');
    setBoardOpen(false);
    setDrawer(null);
    requestAnimationFrame(() => composeRef.current?.focus());
  };
  const insert = (text: string) => {
    if (!conversation) return;
    const current = drafts[conversation.id]?.trim();
    setDraft(current ? `${current}\n\n${text}` : text);
    focusCompose('reply');
    announce('답장 칸에 넣었어요. 보내기 전에 확인해 주세요.');
  };
  const openSearch = () => {
    setSearching(true);
    setPane('list');
    showSide('chat');
    setBoardOpen(false);
    setDrawer(null);
    requestAnimationFrame(() => searchRef.current?.focus());
  };
  const closeSearch = () => {
    setSearching(false);
    setQuery('');
    requestAnimationFrame(() =>
      (root.current?.querySelector<HTMLElement>('.support-inbox-row[data-active] button') ?? document.getElementById(`${id}-list`))?.focus(),
    );
  };
  const copyThread = () => {
    if (!conversation || !contact) return;
    const lines = conversation.messages
      .filter((entry) => entry.kind === 'customer' || entry.kind === 'reply')
      .map((entry) => `[${dateTime(entry.at)}] ${entry.kind === 'customer' ? contact.name : AGENT_MAP.get(entry.authorId ?? '')?.name}: ${entry.text}`);
    void copyWithToast(lines.join('\n'), { ok: '대화 내용을 복사했어요.' });
  };
  const markUnread = () => {
    if (!conversation) return;
    patch(conversation.id, (item) => ({ ...item, unread: Math.max(1, item.unread) }));
    announce('안 읽음으로 바꿨어요.');
    if (stacked) back();
  };

  /** 헤더의 에이전트 — 오른쪽 AI 도우미가 그 에이전트로 열린다 */
  const callAgent = (agent: InboxAgent) => {
    setAgentId(agent.id);
    setTab('ai');
    if (detailsInline) setDetailsOpen(true);
    else setDrawer('details');
    announce(`AI 도우미를 ${josa(agent.name, '으로/로')} 열었어요.`);
  };

  /* ---- 명령(Ctrl+K) · 단축키 ------------------------------------------------- */

  const commands: CommandGroup[] = [
    ...(conversation
      ? [
          {
            id: 'act',
            heading: '이 대화',
            items: [
              ...STATUSES.filter((value) => value !== conversation.status).map((value) => ({
                id: `status:${value}`,
                label: `상태를 ${STATUS_TO[value]} 바꾸기`,
                icon: <Icon name="circle-dot" size={16} />,
                keywords: STATUS_LABEL[value],
              })),
              ...AGENTS.filter((agent) => agent.id !== conversation.assigneeId).map((agent) => ({
                id: `assign:${agent.id}`,
                label: agent.id === ME ? '나에게 배정' : `${agent.name}님에게 배정`,
                icon: <Icon name="user-round" size={16} />,
                shortcut: agent.id === ME ? ['A'] : undefined,
              })),
            ],
          },
          {
            id: 'canned',
            heading: '템플릿 넣기',
            items: CANNED.map((item) => ({ id: `canned:${item.id}`, label: item.title, icon: <Icon name="file-text" size={16} /> })),
          },
        ]
      : []),
    { id: 'view', heading: '보기로 가기', items: VIEWS.map((item) => ({ id: `view:${item.id}`, label: item.label, icon: <Icon name={item.icon ?? 'funnel'} size={16} /> })) },
  ];
  const runCommand = (command: string) => {
    const at = command.indexOf(':');
    const kind = command.slice(0, at);
    const value = command.slice(at + 1);
    if (kind === 'status') changeStatus(value as InboxStatus);
    else if (kind === 'assign') assign(value);
    else if (kind === 'view') changeView(value);
    else if (contact) insert(fillCanned(CANNED.find((item) => item.id === value)?.text ?? '', contact));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || dialog) return;
    // 갤러리 검색(Ctrl+K) 대신 이 화면의 명령을 연다
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyK') {
      event.preventDefault();
      event.stopPropagation();
      setDialog('command');
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    const { code } = event;
    if (event.key === 'Escape' && single && boardOpen) {
      event.preventDefault();
      setBoardOpen(false);
    } else if (event.key === 'Escape' && stacked && pane === 'thread' && !(workspace && (sideTab === 'inbox' || folded))) {
      event.preventDefault();
      back();
    } else if (event.key === '?') {
      event.preventDefault();
      setDialog('help');
    } else if (event.key === '/') {
      event.preventDefault();
      openSearch();
    } else if (code === 'KeyJ' || code === 'KeyK') {
      if (!list.length) return;
      event.preventDefault();
      const at = list.findIndex((item) => item.id === selectedId);
      const next = list[Math.min(list.length - 1, Math.max(0, at < 0 ? 0 : at + (code === 'KeyJ' ? 1 : -1)))];
      select(next.id);
      if (!stacked) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-conversation="${next.id}"]`)?.focus());
    } else if (code === 'KeyR' || code === 'KeyN') {
      event.preventDefault();
      focusCompose(code === 'KeyR' ? 'reply' : 'note');
    } else if (code === 'KeyA') {
      event.preventDefault();
      assign(ME);
    } else if (code === 'KeyE') {
      event.preventDefault();
      changeStatus('resolved');
    }
  };

  /** 지금 보이는 대화(목록이 보이면 목록)의 제목 — 옆 칸이 사라질 때 포커스를 받는다. 받은편지함 탭이 열려 있으면 그 탭 */
  const paneTitle = () =>
    folded
      ? document.getElementById(`${id}-unfold`)
      : workspace && sideTab === 'inbox'
        ? root.current?.querySelector<HTMLElement>('.support-inbox-side [role="tab"][aria-selected="true"]')
        : document.getElementById(stacked && pane === 'list' ? `${id}-list` : `${id}-thread`);
  /** 받은편지함 카드를 접고 편다 — 누른 버튼이 사라지므로 포커스가 반대 버튼(펴기) · 고른 탭으로 간다 */
  const fold = (next: boolean) => {
    setSideOpen(!next);
    requestAnimationFrame(() =>
      (next ? document.getElementById(`${id}-unfold`) : root.current?.querySelector<HTMLElement>('.support-inbox-side [role="tab"][aria-selected="true"]'))?.focus(),
    );
  };

  const rail = <InboxRail pageId={middle.pageId} account={!workspace} notices={notices} onNotice={(notice) => reveal(notice.id)} />;
  const nav = (
    <InboxNav
      conversations={conversations}
      viewId={viewId}
      onView={(next) => {
        changeView(next);
        // workspace: 고른 보기의 목록이 채팅 탭에 열린다 — 누른 항목이 감춰지므로 포커스가 목록 제목으로 간다
        if (workspace) requestAnimationFrame(() => document.getElementById(`${id}-list`)?.focus());
      }}
      onNew={() => {
        setDrawer(null);
        setDialog('new');
      }}
      onSearch={openSearch}
      titleId={`${id}-nav`}
      heading={!workspace}
    />
  );
  const details =
    conversation && contact ? (
      <InboxDetails
        conversation={conversation}
        contact={contact}
        others={conversations.filter((item) => item.contactId === contact.id && item.id !== conversation.id)}
        agents={AGENT_MAP}
        agentList={AGENTS}
        me={ME}
        now={now}
        tab={tab}
        onTab={setTab}
        assistantAgent={INBOX_AGENTS.find((agent) => agent.id === agentId)}
        onAssign={assign}
        onTeam={(teamId) => save({ teamId }, teamId ? `${TEAM_NAME.get(teamId)} 팀으로 보냈어요` : '팀 배정을 풀었어요')}
        onPriority={(priority) => save({ priority }, `우선순위를 ${josa(PRIORITY_LABEL[priority], '으로/로')} 바꿨어요`)}
        onTags={(tags) => {
          setKeptId(conversation.id);
          patch(conversation.id, (item) => ({ ...item, tags }));
        }}
        onOpen={reveal}
        onInsert={insert}
        onClose={() => {
          if (detailsInline) setDetailsOpen(false);
          else setDrawer(null);
          requestAnimationFrame(() => paneTitle()?.focus());
        }}
        announce={announce}
      />
    ) : null;
  const showDetails = detailsInline && detailsOpen && details !== null;
  const showBoard = !single || boardOpen;
  const columns = width >= WIDE ? COLUMNS_WIDE : COLUMNS;
  // 안쪽부터 쌓은 최소 폭 — 바깥 칸을 넓혀도 안쪽 칸이 이보다 줄지 않는다
  const restMin = single ? 0 : middle.rest;
  const middleRest = restMin + (showDetails ? GAP + MIN.details : 0);
  const navRest = single ? 0 : (folded ? SIDE_FOLDED : middle.min) + GAP + middleRest;
  const railRest = navRest + (navInline && navOpen ? MIN.nav + GAP : 0);
  // 창이 한 번에 크게 줄면 새 구성을 그리기 전에 칸이 먼저 눌린다 — 지금 구성의 최소 폭 아래로는 줄지 않게 한다
  const bodyMin = single ? undefined : workspace ? GAP + navRest + GAP : GAP + (railOpen ? MIN.rail : RAIL) + GAP + railRest + GAP;
  const arrangement = `${navInline}-${detailsInline}-${width >= WIDE}`;
  /** 손잡이로 접으면 손잡이가 사라진다 — 거기 있던 포커스를 옮긴다 */
  const leaveHandle = (target: () => HTMLElement | null | undefined) => {
    if (document.activeElement?.getAttribute('role') === 'separator') requestAnimationFrame(() => target()?.focus());
  };

  const listPane = (
    <InboxList
      title={view.label}
      titleId={`${id}-list`}
      items={list}
      counts={counts}
      status={status}
      onStatus={(next) => {
        setStatus(next);
        setKeptId(null);
      }}
      sort={sort}
      onSort={setSort}
      query={query}
      onQuery={setQuery}
      searching={searching}
      onSearchClose={closeSearch}
      searchRef={searchRef}
      selectedId={selectedId}
      onSelect={(target) => select(target)}
      onReset={() => {
        setStatus('open');
        setQuery('');
        setSearching(false);
      }}
      now={now}
      navOpen={navInline ? navOpen : drawer === 'nav'}
      onNav={workspace ? undefined : () => (navInline ? setNavOpen((open) => !open) : setDrawer('nav'))}
      onSearch={workspace ? openSearch : undefined}
    />
  );
  const threadPane =
    conversation && contact ? (
      <InboxThread
        key={conversation.id}
        conversation={conversation}
        contact={contact}
        agents={AGENT_MAP}
        agentList={AGENTS}
        me={ME}
        now={now}
        titleId={`${id}-thread`}
        typing={typingId === conversation.id}
        mode={mode}
        onMode={setMode}
        draft={drafts[conversation.id] ?? ''}
        onDraft={setDraft}
        onSend={send}
        onRetry={retry}
        onStatus={changeStatus}
        onUnread={markUnread}
        onCopy={copyThread}
        onHelp={() => setDialog('help')}
        onCommand={() => setDialog('command')}
        announce={announce}
        composeRef={composeRef}
        onBack={stacked ? back : undefined}
        detailsOpen={showDetails}
        onDetails={() => (detailsInline ? setDetailsOpen(true) : setDrawer('details'))}
      />
    ) : (
      <section className="support-inbox-thread" aria-label="대화">
        <EmptyState
          fill
          icon={<Icon name="inbox" size={22} />}
          title="대화를 골라 주세요"
          description={
            <>
              목록에서 고르거나 <Kbd>J</Kbd> <Kbd>K</Kbd>로 옮겨 다닐 수 있어요.
            </>
          }
        />
      </section>
    );

  /** workspace — 앱 줄과 받은편지함이 한 카드. 탭 "받은편지함"(보기 목록) | "채팅"(목록 ↔ 대화, 옆 칸이던 채팅이 여기로) */
  const unreadChats = conversations.filter((item) => item.unread > 0).length;
  const sideContent: Record<SideTab, ReactNode> = {
    inbox: nav,
    chat: (
      <div className="support-inbox-chat">
        {listPane}
        {threadPane}
      </div>
    ),
  };
  const side = workspace && (
    <div className="support-inbox-side" data-folded={folded || undefined}>
      {rail}
      {/* 접어도 내용은 남긴다(감춤) — 검색어 · 스크롤 · 열린 대화가 그대로다 */}
      <div className="support-inbox-side-panel">
        <Tabs
          fill
          iconOnly
          variant="box"
          size="sm"
          panelSpacing="none"
          listLabel="받은편지함"
          activeKey={sideTab}
          onChange={(key) => setSideTab(key as SideTab)}
          countLabel={(count) => `안 읽은 대화 ${count}건`}
          items={SIDE_TABS.map((item) => ({
            key: item.key,
            label: item.label,
            icon: <Icon name={item.icon} size={16} />,
            count: item.key === 'chat' ? unreadChats : undefined,
            content: sideContent[item.key],
          }))}
          actions={
            foldable && (
              <Button size="sm" variant="ghost" shape="square" className="support-inbox-tabs-end" aria-label="받은편지함 접기" title="받은편지함 접기" aria-expanded onClick={() => fold(true)}>
                <Icon name="panel-left-close" size={16} />
              </Button>
            )
          }
        />
      </div>
      {folded && (
        <div className="support-inbox-side-strip">
          <Button id={`${id}-unfold`} size="sm" variant="ghost" shape="square" aria-label="받은편지함 펴기" title="받은편지함 펴기" aria-expanded={false} onClick={() => fold(false)}>
            <Icon name="panel-left-open" size={16} />
          </Button>
          <nav aria-label="받은편지함 탭">
            <Menu
              variant="plain"
              rail
              items={SIDE_TABS.map((item) => ({
                id: item.key,
                label: item.key === 'chat' && unreadChats ? `${item.label}, 안 읽은 대화 ${unreadChats}건` : item.label,
                icon:
                  item.key === 'chat' ? (
                    <Indicator as="span" offset="inset" item={unreadChats ? <Badge dot size="xs" color="error" /> : undefined}>
                      <Icon name={item.icon} size={18} />
                    </Indicator>
                  ) : (
                    <Icon name={item.icon} size={18} />
                  ),
                active: item.key === sideTab,
                current: 'true',
                onClick: () => {
                  showSide(item.key);
                  requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('.support-inbox-side [role="tab"][aria-selected="true"]')?.focus());
                },
              }))}
            />
          </nav>
        </div>
      )}
    </div>
  );
  /** 남는 폭을 받는 칸(대화 · 현황판)과 그 옆의 고객 상세 */
  const detailsSplit = (
    <InboxSplit
      id="details"
      label="고객 상세 폭 조절"
      arrangement={arrangement}
      side="end"
      column={detailsInline && details}
      size={columns.details}
      min={MIN.details}
      max={460}
      restMin={restMin}
      collapsed={!detailsOpen}
      onCollapsedChange={(collapsed) => {
        setDetailsOpen(!collapsed);
        if (collapsed) leaveHandle(paneTitle);
      }}
    >
      {workspace && !children ? (
        showBoard && (
          <SupportBoard
            conversations={conversations}
            agents={AGENT_MAP}
            now={now}
            agentId={agentId}
            onAgent={callAgent}
            onWaiting={() => showList(HOME_VIEW, 'oldest', '오래 기다린 순서로 보여 드려요.')}
            onUnassigned={() => showList('unassigned', sort, '미배정 대화를 보여 드려요.')}
            onOpen={reveal}
          />
        )
      ) : (
        <Card className="support-inbox-card">{workspace ? children : threadPane}</Card>
      )}
    </InboxSplit>
  );
  /** inbox 대화 목록, workspace 받은편지함 카드 | 나머지. 한 칸 화면이면 둘이 번갈아 보인다 */
  const middleSplit = (
    <InboxSplit
      id={middle.id}
      label={middle.label}
      arrangement={arrangement}
      stacked={single}
      column={workspace ? side : listPane}
      size={width >= WIDE ? middle.wide : middle.size}
      min={middle.min}
      max={middle.max}
      restMin={middleRest}
      collapsedSize={SIDE_FOLDED}
      collapsed={foldable ? folded : undefined}
      onCollapsedChange={
        foldable
          ? (collapsed) => {
              setSideOpen(!collapsed);
              if (collapsed) leaveHandle(() => document.getElementById(`${id}-unfold`));
            }
          : undefined
      }
    >
      {detailsSplit}
    </InboxSplit>
  );

  return (
    <div ref={root} className="support-inbox" data-pane={stacked ? pane : undefined} data-single={single || undefined} data-board={(single && boardOpen) || undefined} onKeyDown={onKeyDown}>
      {workspace && (
        <Navbar
          className="support-inbox-top"
          variant="ghost"
          shadow={false}
          aria-label="상단 바"
          brand={
            <>
              NEO<em>WAVE</em>
            </>
          }
          brandHref={layoutPage(middle.pageId)}
          center={<InboxAgents activeId={agentId} onPick={callAgent} />}
          actions={
            <>
              {/* 한 칸 화면에서는 채팅과 현황판이 번갈아 보인다 */}
              {single && (
                <Button variant="ghost" size="sm" shape="circle" pressed={boardOpen} aria-label="상담 현황" onClick={() => setBoardOpen((open) => !open)}>
                  <Icon name="activity" size={18} />
                </Button>
              )}
              <ThemeController variant="toggle" />
              {/* 좁으면 사진만 — 에이전트가 로고와 같은 줄에 남는다 */}
              <InboxAccount place="header" compact={!detailsInline} />
            </>
          }
        />
      )}
      <div className="support-inbox-main">
        <Drawer
          fill
          size="sm"
          open={!navInline && drawer === 'nav'}
          onOpenChange={(open) => setDrawer(open ? 'nav' : null)}
          sidebar={
            navInline ? null : (
              <div className="support-inbox-nav-drawer">
                {single && rail}
                {nav}
              </div>
            )
          }
          sidebarProps={{ 'aria-label': '보기 목록' }}
        >
          <Drawer
            fill
            side="end"
            size="md"
            open={!detailsInline && drawer === 'details'}
            onOpenChange={(open) => setDrawer(open ? 'details' : null)}
            sidebar={detailsInline ? null : details}
            sidebarProps={{ 'aria-label': '고객 상세' }}
          >
            <div className="support-inbox-body" style={{ minWidth: bodyMin }}>
              {width > 0 &&
                (workspace ? (
                  middleSplit
                ) : (
                  <InboxSplit
                    id="rail"
                    label="앱 줄 폭 조절"
                    arrangement={arrangement}
                    column={!single && rail}
                    size={RAIL}
                    min={MIN.rail}
                    max={220}
                    restMin={railRest}
                    collapsedSize={RAIL}
                    collapsed={!railOpen}
                    onCollapsedChange={(collapsed) => setRailOpen(!collapsed)}
                  >
                    <InboxSplit
                      id="nav"
                      label="보기 목록 폭 조절"
                      arrangement={arrangement}
                      column={navInline && nav}
                      size={columns.nav}
                      min={MIN.nav}
                      max={320}
                      restMin={navRest}
                      collapsed={!navOpen}
                      onCollapsedChange={(collapsed) => {
                        setNavOpen(!collapsed);
                        if (collapsed) leaveHandle(() => root.current?.querySelector<HTMLElement>('.support-inbox-list .support-inbox-head button'));
                      }}
                    >
                      {middleSplit}
                    </InboxSplit>
                  </InboxSplit>
                ))}
            </div>
          </Drawer>
        </Drawer>
      </div>

      <NewConversationDialog open={dialog === 'new'} onClose={() => setDialog(null)} onCreate={create} />
      <CommandDialog
        open={dialog === 'command'}
        onClose={() => setDialog(null)}
        label="대화 명령"
        placeholder="상태 · 배정 · 템플릿 · 보기 찾기"
        groups={commands}
        onSelect={runCommand}
        empty="맞는 명령이 없어요"
      />
      <Modal open={dialog === 'help'} onClose={() => setDialog(null)} title="단축키" size="sm">
        <ShortcutList
          items={[
            { label: '다음 · 이전 대화', keys: ['J', 'K'] },
            { label: '공개 답변 쓰기', keys: ['R'] },
            { label: '내부 메모 쓰기', keys: ['N'] },
            { label: '나에게 배정', keys: ['A'] },
            { label: '해결로 바꾸기', keys: ['E'] },
            { label: '보내기', keys: [['Ctrl', 'Enter']] },
            { label: '명령 열기', keys: [['Ctrl', 'K']] },
            { label: '대화 검색', keys: ['/'] },
            { label: '이 목록', keys: ['?'] },
          ]}
        />
      </Modal>
      <LiveRegion message={message} />
    </div>
  );
}
