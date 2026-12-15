import './helpdesk.css';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Button, Drawer, EmptyState, Icon, Kbd, Modal, ShortcutList, Tooltip, TooltipShortcut } from '@neowave/core';
import { LiveRegion, useAnnouncer } from '../shared/announce';
import { newId } from '../shared/ids';
import { isTypingTarget } from '../shared/keyboard';
import { useElementWidth } from '../shared/size';
import { useNow } from '../shared/time';
import { notify } from '../shared/toast';
import {
  AGENTS,
  DEFAULT_FILTER,
  ME,
  MINUTE_MS,
  PRIORITY_TO,
  SLA_MINUTES,
  STATUS_TO,
  countBy,
  demoCustomers,
  demoTickets,
  incomingTicket,
  matches,
  sortQueue,
  type Filter,
  type Ticket,
  type TicketMessage,
  type TicketPriority,
  type TicketStatus,
} from './helpdesk-data';
import { HelpdeskCustomer } from './helpdesk-customer';
import { HelpdeskQueue } from './helpdesk-queue';
import { HelpdeskThread, type AfterSend, type SavingField } from './helpdesk-thread';
import type { ComposeMode } from './support-parts';

/** 이 폭 이상이면 고객 칸이 옆에 늘 보인다. 아래면 Drawer */
const SIDE = 1180;
/** 이 폭 아래면 목록 ↔ 대화가 한 칸에서 바뀐다 */
const SINGLE = 760;

const AGENT_MAP = new Map(AGENTS.map((agent) => [agent.id, agent]));

/**
 * 고객 지원 — 티켓 목록(담당 보기 · 검색 · 상태 · 우선순위, SLA 순) | 대화(고객 글 · 답변 · 내부 메모 · 기록,
 * 상태 · 우선순위 · 담당자 바꾸기, 템플릿, 보낸 뒤 상태) | 고객 정보(다른 문의). 좁으면 고객 칸은 Drawer, 더 좁으면 한 칸.
 */
export function HelpdeskLayout() {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const width = useElementWidth(root);
  const sideInline = width >= SIDE;
  const single = width < SINGLE;
  const now = useNow(30_000);
  const [start] = useState(() => Date.now());
  const customers = useMemo(() => new Map(demoCustomers(start).map((customer) => [customer.id, customer])), [start]);
  const [selectedId, setSelectedId] = useState<string | null>('4820');
  // 처음 연 티켓은 읽은 것으로
  const [tickets, setTickets] = useState<Ticket[]>(() =>
    demoTickets(start).map((item) => (item.id === selectedId ? { ...item, unread: false } : item)),
  );
  const [filter, setFilter] = useState<Filter>(DEFAULT_FILTER);
  // 바꾼 뒤 거르기에서 빠져도 다른 티켓을 고를 때까지 목록에 남긴다
  const [keptId, setKeptId] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'thread'>('list');
  const [mode, setMode] = useState<ComposeMode>('reply');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<{ ticketId: string; field: SavingField } | null>(null);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [help, setHelp] = useState(false);
  const [message, announce] = useAnnouncer();
  const composeRef = useRef<HTMLTextAreaElement>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const ticketsRef = useRef(tickets);
  ticketsRef.current = tickets;
  const timers = useRef<number[]>([]);
  const savingTimer = useRef<number>();
  // 데모: 첫 답변은 한 번 실패한다(다시 보내기) · 첫 확인에서 새 티켓이 들어온다
  const failNext = useRef(true);
  const arrived = useRef(false);
  const afterFor = useRef(new Map<string, AfterSend>());

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(savingTimer.current);
    },
    [],
  );
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // 넓어지면 Drawer를 닫는다(고객 칸이 옆에 보인다)
  useEffect(() => {
    if (sideInline) setCustomerOpen(false);
  }, [sideInline]);

  const filtered =
    filter.view !== DEFAULT_FILTER.view ||
    filter.status !== DEFAULT_FILTER.status ||
    filter.priority !== DEFAULT_FILTER.priority ||
    Boolean(filter.query.trim());
  const list = useMemo(
    () =>
      sortQueue(
        tickets.filter((ticket) => ticket.id === keptId || matches(ticket, filter, customers.get(ticket.customerId)?.name ?? '')),
      ),
    [tickets, filter, keptId, customers],
  );
  const counts = useMemo(
    () => ({ mine: countBy(tickets, 'mine'), unassigned: countBy(tickets, 'unassigned'), all: countBy(tickets, 'all') }),
    [tickets],
  );
  const ticket = tickets.find((item) => item.id === selectedId) ?? null;
  const customer = ticket ? customers.get(ticket.customerId) ?? null : null;
  const open = tickets.filter((item) => item.status === 'new' || item.status === 'open');
  const overdue = open.filter((item) => item.dueAt < now).length;

  const patch = (ticketId: string, update: (ticket: Ticket) => Ticket) =>
    setTickets((current) => current.map((item) => (item.id === ticketId ? update(item) : item)));
  const record = (text: string): TicketMessage => ({ id: newId(), kind: 'event', authorId: ME, at: Date.now(), text, fresh: true });

  const select = (ticketId: string, { focusThread = single }: { focusThread?: boolean } = {}) => {
    setSelectedId(ticketId);
    if (ticketId !== selectedId) {
      setKeptId(null);
      setMode('reply');
    }
    patch(ticketId, (item) => (item.unread ? { ...item, unread: false } : item));
    setView('thread');
    setCustomerOpen(false);
    if (focusThread) requestAnimationFrame(() => document.getElementById(`${id}-thread`)?.focus());
  };

  const back = () => {
    setView('list');
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-ticket="${selectedId}"]`)?.focus());
  };

  const save = (field: SavingField, update: (ticket: Ticket) => Ticket, text: string) => {
    if (!ticket) return;
    setKeptId(ticket.id);
    patch(ticket.id, (item) => {
      const next = update(item);
      return { ...next, messages: [...next.messages, record(text)] };
    });
    setSaving({ ticketId: ticket.id, field });
    window.clearTimeout(savingTimer.current);
    savingTimer.current = window.setTimeout(() => setSaving(null), 600);
    announce(`#${ticket.id} ${text}.`);
  };

  const changeStatus = (status: TicketStatus) => {
    if (!ticket || ticket.status === status) return;
    save(
      'status',
      (item) => ({
        ...item,
        status,
        // 다시 열면 기한이 새로 흐른다
        dueAt: (status === 'new' || status === 'open') && (item.status === 'pending' || item.status === 'solved') ? Date.now() + SLA_MINUTES[item.priority] * MINUTE_MS : item.dueAt,
      }),
      `상태를 ${STATUS_TO[status]} 바꿨어요`,
    );
  };
  const changePriority = (priority: TicketPriority) => {
    if (!ticket || ticket.priority === priority) return;
    save('priority', (item) => ({ ...item, priority }), `우선순위를 ${PRIORITY_TO[priority]} 바꿨어요`);
  };
  const assign = (agentId: string | null) => {
    if (!ticket || ticket.assigneeId === agentId) return;
    const text = agentId === ME ? '나에게 배정했어요' : agentId ? `${AGENT_MAP.get(agentId)?.name}님에게 배정했어요` : '배정을 풀었어요';
    save('assignee', (item) => ({ ...item, assigneeId: agentId, status: item.status === 'new' && agentId ? 'open' : item.status }), text);
  };

  const deliver = (ticketId: string, messageId: string, after: AfterSend) => {
    later(() => {
      if (failNext.current) {
        failNext.current = false;
        afterFor.current.set(messageId, after);
        patch(ticketId, (item) => ({
          ...item,
          messages: item.messages.map((entry) => (entry.id === messageId ? { ...entry, status: 'failed' } : entry)),
        }));
        announce('답변을 보내지 못했어요. 다시 보내기를 눌러 주세요.');
        return;
      }
      const current = ticketsRef.current.find((item) => item.id === ticketId);
      if (!current) return;
      const status: TicketStatus = after === 'pending' ? 'pending' : after === 'solved' ? 'solved' : current.status === 'new' ? 'open' : current.status;
      setKeptId((kept) => kept ?? ticketId);
      patch(ticketId, (item) => ({
        ...item,
        status,
        unread: false,
        dueAt: status === 'open' ? Date.now() + SLA_MINUTES[item.priority] * MINUTE_MS : item.dueAt,
        messages: [
          ...item.messages.map((entry) => (entry.id === messageId ? { ...entry, status: undefined } : entry)),
          ...(status !== item.status ? [record(`상태를 ${STATUS_TO[status]} 바꿨어요`)] : []),
        ],
      }));
      announce(status !== current.status ? `답변을 보내고 상태를 ${STATUS_TO[status]} 바꿨어요.` : '답변을 보냈어요.');
    }, 800);
  };

  const send = (kind: ComposeMode, text: string, after: AfterSend) => {
    if (!ticket) return;
    const entry: TicketMessage = {
      id: newId(),
      kind: kind === 'reply' ? 'reply' : 'note',
      authorId: ME,
      at: Date.now(),
      text,
      fresh: true,
      status: kind === 'reply' ? 'sending' : undefined,
    };
    patch(ticket.id, (item) => ({ ...item, messages: [...item.messages, entry] }));
    setDrafts((current) => ({ ...current, [ticket.id]: '' }));
    if (kind === 'note') {
      announce('내부 메모를 남겼어요.');
      return;
    }
    deliver(ticket.id, entry.id, after);
  };

  const retry = (messageId: string) => {
    if (!ticket) return;
    patch(ticket.id, (item) => ({
      ...item,
      messages: item.messages.map((entry) => (entry.id === messageId ? { ...entry, status: 'sending' } : entry)),
    }));
    announce('다시 보내는 중이에요.');
    deliver(ticket.id, messageId, afterFor.current.get(messageId) ?? 'keep');
  };

  const refresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    later(() => {
      setRefreshing(false);
      if (arrived.current) {
        notify.info('새 티켓이 없어요.');
        return;
      }
      arrived.current = true;
      setTickets((current) => [incomingTicket(Date.now()), ...current]);
      announce('새 티켓 1건이 들어왔어요. #4822 웹훅이 두 번씩 호출돼요.');
    }, 800);
  };

  const focusCompose = (next: ComposeMode) => {
    if (!ticket) return;
    setMode(next);
    if (single) setView('thread');
    requestAnimationFrame(() => composeRef.current?.focus());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.nativeEvent.isComposing || document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape' && single && view === 'thread' && !isTypingTarget(event.target)) {
      event.preventDefault();
      back();
      return;
    }
    if (isTypingTarget(event.target)) return;
    // 한글 자판에서도 같은 자리의 키로 — event.code
    const code = event.code;
    if (event.key === '?') {
      event.preventDefault();
      setHelp(true);
    } else if (event.key === '/') {
      event.preventDefault();
      if (single) setView('list');
      requestAnimationFrame(() => searchRef.current?.focus());
    } else if (code === 'KeyJ' || code === 'KeyK') {
      if (!list.length) return;
      event.preventDefault();
      const at = list.findIndex((item) => item.id === selectedId);
      const next = list[Math.min(list.length - 1, Math.max(0, at < 0 ? 0 : at + (code === 'KeyJ' ? 1 : -1)))];
      select(next.id, { focusThread: false });
      requestAnimationFrame(() => {
        if (single) document.getElementById(`${id}-thread`)?.focus();
        else root.current?.querySelector<HTMLElement>(`[data-ticket="${next.id}"]`)?.focus();
      });
    } else if (code === 'KeyR' || code === 'KeyN') {
      event.preventDefault();
      focusCompose(code === 'KeyR' ? 'reply' : 'note');
    } else if (code === 'KeyA' && ticket && ticket.assigneeId !== ME) {
      event.preventDefault();
      assign(ME);
    }
  };

  const customerPanel =
    ticket && customer ? (
      <HelpdeskCustomer
        customer={customer}
        tickets={tickets.filter((item) => item.customerId === customer.id)}
        currentId={ticket.id}
        onOpen={(ticketId) => select(ticketId, { focusThread: true })}
        now={now}
        headingId={`${id}-customer`}
      />
    ) : null;

  return (
    <div ref={root} className="helpdesk" data-view={single ? view : undefined} onKeyDown={onKeyDown}>
      <header className="helpdesk-top">
        <h1>
          <Icon name="message-circle" size={18} />
          고객 지원
        </h1>
        <ul className="helpdesk-stats" aria-label="지금 상황">
          <li data-key="open">
            열린 티켓 <strong>{open.length}</strong>
          </li>
          <li data-key="overdue" data-tone={overdue ? 'error' : undefined}>
            기한 지남 <strong>{overdue}</strong>
          </li>
          <li data-key="mine">
            내 담당 <strong>{counts.mine}</strong>
          </li>
        </ul>
        <Tooltip content={<TooltipShortcut label="단축키" keys={['?']} />} placement="bottom">
          <Button size="sm" variant="ghost" shape="circle" aria-label="단축키 보기" aria-keyshortcuts="?" onClick={() => setHelp(true)}>
            <Icon name="circle-help" size={18} />
          </Button>
        </Tooltip>
      </header>

      <Drawer
        fill
        side="end"
        className="helpdesk-drawer"
        open={!sideInline && customerOpen}
        onOpenChange={setCustomerOpen}
        sidebar={!sideInline ? customerPanel : null}
        size="md"
        sidebarClassName="helpdesk-drawer-panel"
        sidebarProps={{ 'aria-label': '고객 정보' }}
      >
        <div className="helpdesk-body" data-side={sideInline || undefined}>
          <HelpdeskQueue
            tickets={list}
            counts={counts}
            customers={customers}
            agents={AGENT_MAP}
            filter={filter}
            onFilter={(next) => {
              setFilter(next);
              setKeptId(null);
            }}
            filtered={filtered}
            onResetFilter={() => {
              setFilter(DEFAULT_FILTER);
              setKeptId(null);
              announce('거르기를 처음 상태로 되돌렸어요.');
            }}
            selectedId={selectedId}
            onSelect={(ticketId) => select(ticketId)}
            now={now}
            titleId={`${id}-queue`}
            refreshing={refreshing}
            onRefresh={refresh}
            searchRef={searchRef}
          />

          {ticket && customer ? (
            <HelpdeskThread
              key={ticket.id}
              ticket={ticket}
              customer={customer}
              agents={AGENT_MAP}
              agentList={AGENTS}
              me={ME}
              now={now}
              titleId={`${id}-thread`}
              saving={saving?.ticketId === ticket.id ? saving.field : null}
              onStatus={changeStatus}
              onPriority={changePriority}
              onAssign={assign}
              mode={mode}
              onMode={setMode}
              draft={drafts[ticket.id] ?? ''}
              onDraft={(text) => setDrafts((current) => ({ ...current, [ticket.id]: text }))}
              onSend={send}
              onRetry={retry}
              composeRef={composeRef}
              onBack={single ? back : undefined}
              onCustomer={sideInline ? undefined : () => setCustomerOpen(true)}
              customerOpen={customerOpen}
            />
          ) : (
            <section className="helpdesk-thread helpdesk-thread--empty" aria-label="티켓 대화">
              <EmptyState
                icon={<Icon name="message-circle" size={22} />}
                title="티켓을 골라 주세요"
                description={
                  <>
                    목록에서 고르거나 <Kbd>J</Kbd> <Kbd>K</Kbd>로 옮겨 다닐 수 있어요.
                  </>
                }
              />
            </section>
          )}

          {sideInline && customerPanel && (
            <aside className="helpdesk-side" aria-label="고객 정보">
              {customerPanel}
            </aside>
          )}
        </div>
      </Drawer>

      <Modal open={help} onClose={() => setHelp(false)} title="단축키" size="sm">
        <ShortcutList
          items={[
            { label: '다음 · 이전 티켓', keys: ['J', 'K'] },
            { label: '목록 안에서 옮기기', keys: ['↑', '↓'] },
            { label: '공개 답변 쓰기', keys: ['R'] },
            { label: '내부 메모 쓰기', keys: ['N'] },
            { label: '나에게 배정', keys: ['A'] },
            { label: '보내기', keys: [['Ctrl', 'Enter']] },
            { label: '검색으로', keys: ['/'] },
            { label: '이 목록', keys: ['?'] },
          ]}
        />
      </Modal>
      <LiveRegion message={message} />
    </div>
  );
}
