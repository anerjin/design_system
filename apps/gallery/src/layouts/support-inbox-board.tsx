import './support-inbox-board.css';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Card, CountingNumber, DotMatrix, DotNumber, EmptyState, List, Progress, RadialProgress, Sparkline, Status, TypingText } from '@neowave/core';
import { clock, durationText, relativeTime, useNow } from '../shared/time';
import type { Agent } from './helpdesk-data';
import { INBOX_AGENTS, type InboxAgent } from './support-inbox-agents';
import { BUSY_HOURS, WEEKDAYS, agentFrame, recentActivity, replyStats, trafficAt, waitingConversations } from './support-inbox-board-data';
import { CONTACT_MAP, type Conversation } from './support-inbox-data';

/* 상담 현황판 — 상담 워크스페이스의 가운데 칸. 카드가 바탕 위에 빈틈없이 놓이고, 칸의 폭에 따라 1 · 2 · 4열이 된다.
 * 답장 대기 · 미배정 · 첫 답장 · 가장 오래 기다린 대화 · 방금 일어난 일은 지금 대화 상태에서 센다(왼쪽에서 바꾸면 따라 바뀐다).
 * 지금 오가는 메시지 · 요일별 상담량 · 에이전트가 한 일의 수는 샘플이다. */

const two = (value: number) => String(value).padStart(2, '0');

interface BoardHeadProps {
  label: ReactNode;
  right?: ReactNode;
}
/** 카드 첫 줄 — 작은 이름 | 보조 글자. 버튼 카드 안에도 놓이므로 span만 쓴다 */
function BoardHead({ label, right }: BoardHeadProps) {
  return (
    <span className="support-board-head">
      <span>{label}</span>
      {right && <span>{right}</span>}
    </span>
  );
}

/* ---- 시계 ------------------------------------------------------------------- */

/** 점 시계와 지금 할 일 한 줄. 매초 이 카드만 다시 그린다 */
function ClockCard({ lines }: { lines: string[] }) {
  const now = useNow(1000);
  const date = new Date(now);
  return (
    <Card className="support-board-clock">
      <div className="support-board-clock-face">
        <BoardHead label="지금" right={date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} />
        <div className="support-board-clock-time">
          <Status color="success" size="sm" pulse />
          <DotNumber value={`${two(date.getHours())}:${two(date.getMinutes())}`} label={clock(now)} />
          <span className="support-board-clock-seconds" aria-hidden="true">
            <DotNumber value={two(date.getSeconds())} />
          </span>
        </div>
        <div className="support-board-clock-foot">
          <strong>{date.toLocaleDateString('ko-KR', { weekday: 'long' })}</strong>
          <TypingText className="support-board-clock-line" text={lines} speed={45} pause={3200} caretShape="block" />
        </div>
      </div>
    </Card>
  );
}

/* ---- 숫자 ------------------------------------------------------------------- */

interface CountCardProps {
  area: string;
  label: string;
  value: number;
  total: number;
  note: string;
  /** 누르면 어디로 가는지 — 이름 뒤에 붙는다 */
  action: string;
  onClick: () => void;
}
/** 점 숫자 + 전체 중 몇인지 칸 막대. 누르면 그 대화들만 목록에 보인다 */
function CountCard({ area, label, value, total, note, action, onClick }: CountCardProps) {
  return (
    <Card as="button" className="support-board-count" data-area={area} aria-label={`${label} ${value}개, ${note}. ${action}`} onClick={onClick}>
      <BoardHead label={label} />
      <span className="support-board-figure">
        <DotNumber value={value} />
      </span>
      <Progress value={value} max={Math.max(1, total)} segments={Math.max(2, total)} aria-hidden="true" />
      <span className="support-board-note">{note}</span>
    </Card>
  );
}

/** 하루 안에 첫 답장한 비율과 첫 답장까지 걸린 시간의 중간값 */
function ReplyCard({ conversations }: { conversations: Conversation[] }) {
  const { rate, median } = useMemo(() => replyStats(conversations), [conversations]);
  return (
    <Card className="support-board-reply" data-area="reply">
      <BoardHead label="첫 답장" right="하루 안" />
      <RadialProgress value={rate} size="4.75rem" role="img" aria-label={`하루 안에 첫 답장한 대화 ${rate}%`}>
        <CountingNumber value={rate} suffix="%" aria-hidden="true" />
      </RadialProgress>
      <span className="support-board-note">보통 {durationText(median / 1000)}</span>
    </Card>
  );
}

/** 답장을 가장 오래 기다린 대화 — 누르면 그 대화가 열린다 */
function OldestCard({ conversation, now, onOpen }: { conversation?: Conversation; now: number; onOpen: (id: string) => void }) {
  if (!conversation) {
    return (
      <Card className="support-board-oldest" data-area="oldest">
        <BoardHead label="가장 오래 기다린 대화" />
        <span className="support-board-figure">
          <DotNumber value={0} />
        </span>
        <span className="support-board-note">모두 답장했어요.</span>
      </Card>
    );
  }
  const name = CONTACT_MAP.get(conversation.contactId)?.name ?? '고객';
  const minutes = Math.floor((now - (conversation.messages.filter((item) => item.kind === 'customer').pop()?.at ?? now)) / 60_000);
  const days = Math.floor(minutes / 1440);
  const waited = days ? `${days}일` : durationText(minutes * 60);
  return (
    <Card
      as="button"
      className="support-board-oldest"
      data-area="oldest"
      aria-label={`가장 오래 기다린 대화, ${name} ${waited}. ${conversation.subject}. 대화 열기`}
      onClick={() => onOpen(conversation.id)}
    >
      <BoardHead label="가장 오래 기다린 대화" right={`#${conversation.number}`} />
      <span className="support-board-figure">
        <DotNumber value={days || `${Math.floor(minutes / 60)}:${two(minutes % 60)}`} />
        {days > 0 && <small>일</small>}
      </span>
      <span className="support-board-note">
        {name} · {conversation.subject}
      </span>
    </Card>
  );
}

/* ---- AI 에이전트 -------------------------------------------------------------- */

const TURN_MS = 4000;
const BLINK_MS = 160;

/** 점으로 그린 에이전트 얼굴. 다섯이 차례로 나오고(가리키거나 포커스하면 멈춘다), 누르면 그 에이전트가 AI 도우미로 열리고 카드에 남는다 */
function AgentCard({ activeId, onPick }: { activeId: string | null; onPick: (agent: InboxAgent) => void }) {
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);
  const [blink, setBlink] = useState(false);
  const agent = INBOX_AGENTS.find((item) => item.id === activeId) ?? INBOX_AGENTS[turn % INBOX_AGENTS.length];

  useEffect(() => {
    if (activeId || held) return undefined;
    const timer = window.setInterval(() => setTurn((value) => value + 1), TURN_MS);
    return () => window.clearInterval(timer);
  }, [activeId, held]);
  useEffect(() => {
    const close = window.setInterval(() => setBlink(true), TURN_MS * 0.65);
    return () => window.clearInterval(close);
  }, []);
  useEffect(() => {
    if (!blink) return undefined;
    const open = window.setTimeout(() => setBlink(false), BLINK_MS);
    return () => window.clearTimeout(open);
  }, [blink]);

  const frame = agentFrame(agent.id, blink);
  return (
    <Card
      as="button"
      className="support-board-agent"
      data-area="agent"
      aria-label={`AI 에이전트 ${agent.name}, ${agent.role}. 오늘 ${frame.done}건. AI 도우미로 열기`}
      onClick={() => onPick(agent)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <BoardHead label={agent.name} right={agent.role} />
      <DotMatrix cols={frame.cols} values={frame.values} fill={agent.color} size="fluid" shape="square" aria-hidden="true" />
      <span className="support-board-note">오늘 {frame.done}건</span>
    </Card>
  );
}

/* ---- 흐름 ------------------------------------------------------------------- */

const TICKS = 32;
const TICK_MS = 1500;

/** 1분에 오가는 메시지 수 — 막대가 왼쪽으로 흐른다. 이 화면에서 오간 글도 그때의 막대를 높인다 */
function TrafficCard({ messages }: { messages: number }) {
  const [state, setState] = useState(() => ({ at: TICKS, seen: messages, bars: Array.from({ length: TICKS }, (_, index) => trafficAt(index)) }));
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setState(({ at, seen, bars }) => ({ at: at + 1, seen: messages, bars: [...bars.slice(1), trafficAt(at) + Math.max(0, messages - seen) * 8] }));
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [messages]);
  const last = state.bars[TICKS - 1];
  return (
    <Card className="support-board-traffic" data-area="traffic">
      <BoardHead
        label="지금 오가는 메시지"
        right={
          <span className="support-board-live">
            <Status color="success" size="xs" pulse />
            실시간
          </span>
        }
      />
      <span className="support-board-figure">
        <DotNumber value={last} label={`1분에 ${last}개`} />
        <small aria-hidden="true">개 / 분</small>
      </span>
      <Sparkline variant="bar" values={state.bars} min={0} max={24} highlight={TICKS - 1} fill="var(--nw-ink)" height="2.75rem" aria-hidden="true" />
    </Card>
  );
}

const HOUR_LABELS = Array.from({ length: 24 }, (_, hour) => (hour % 6 === 0 ? `${hour}시` : ''));
// 점이 이름보다 작다 — 하루 걸러 하나씩만 적는다
const DAY_LABELS = WEEKDAYS.map((day, index) => (index % 2 === 0 ? day : ''));

/** 요일 × 시간 상담량. 지금 칸이 빛난다 */
function BusyCard({ now }: { now: number }) {
  const date = new Date(now);
  const here = ((date.getDay() + 6) % 7) * 24 + date.getHours();
  const peak = BUSY_HOURS.indexOf(Math.max(...BUSY_HOURS));
  const peakText = `${WEEKDAYS[Math.floor(peak / 24)]}요일 ${peak % 24}시`;
  return (
    <Card className="support-board-busy" data-area="busy">
      <BoardHead label="요일 · 시간별 상담량" right="최근 4주" />
      <DotMatrix
        cols={24}
        values={BUSY_HOURS}
        marks={[here]}
        size="fluid"
        shape="square"
        rowLabels={DAY_LABELS}
        colLabels={HOUR_LABELS}
        label={`요일과 시간별 상담량. 가장 붐비는 때는 ${peakText}`}
      />
      <span className="support-board-note">가장 붐비는 때 {peakText}</span>
    </Card>
  );
}

/** 모든 대화의 최근 글 · 메모 · 처리 기록. 누르면 그 대화가 열린다 */
function ActivityCard({ conversations, agents, now, onOpen }: { conversations: Conversation[]; agents: Map<string, Agent>; now: number; onOpen: (id: string) => void }) {
  const items = useMemo(() => recentActivity(conversations, agents), [conversations, agents]);
  return (
    <Card className="support-board-activity" data-area="activity">
      <BoardHead label="방금 일어난 일" />
      {items.length ? (
        <List
          variant="plain"
          size="sm"
          items={items.map((item) => ({
            id: item.id,
            content: (
              <span className="support-board-activity-who">
                {item.who} <small>{item.what}</small>
              </span>
            ),
            description: item.text,
            trailing: <span className="support-board-note">{relativeTime(item.at, now)}</span>,
            onClick: () => onOpen(item.conversationId),
          }))}
        />
      ) : (
        <EmptyState size="sm" title="아직 조용해요" description="새 글과 처리 기록이 여기에 쌓여요." />
      )}
    </Card>
  );
}

/* ---- 현황판 ------------------------------------------------------------------ */

export interface SupportBoardProps {
  conversations: Conversation[];
  agents: Map<string, Agent>;
  now: number;
  /** AI 도우미로 부른 에이전트 */
  agentId: string | null;
  onAgent: (agent: InboxAgent) => void;
  /** 답장 대기 — 오래 기다린 순서로 목록을 연다 */
  onWaiting: () => void;
  onUnassigned: () => void;
  /** 대화 하나를 연다 */
  onOpen: (id: string) => void;
}

export function SupportBoard({ conversations, agents, now, agentId, onAgent, onWaiting, onUnassigned, onOpen }: SupportBoardProps) {
  const open = conversations.filter((item) => item.status === 'open');
  const waiting = useMemo(() => waitingConversations(conversations), [conversations]);
  const unassigned = open.filter((item) => item.assigneeId === null).length;
  const messages = conversations.reduce((sum, item) => sum + item.messages.length, 0);
  const lines = [
    waiting.length ? `${waiting.length}명이 답장을 기다려요.` : '기다리는 고객이 없어요.',
    unassigned ? `담당이 없는 대화가 ${unassigned}개 있어요.` : '모든 대화에 담당이 있어요.',
    `열린 대화는 ${open.length}개예요.`,
  ];
  return (
    <section className="support-board" aria-label="상담 현황">
      <div className="support-board-grid">
        <ClockCard lines={lines} />
        <CountCard area="waiting" label="답장 대기" value={waiting.length} total={open.length} note={`열린 대화 ${open.length}개 중`} action="오래 기다린 순서로 보기" onClick={onWaiting} />
        <CountCard area="unassigned" label="미배정" value={unassigned} total={open.length} note="담당을 정해 주세요" action="미배정 대화 보기" onClick={onUnassigned} />
        <ReplyCard conversations={conversations} />
        <AgentCard activeId={agentId} onPick={onAgent} />
        <OldestCard conversation={waiting[0]} now={now} onOpen={onOpen} />
        <TrafficCard messages={messages} />
        <BusyCard now={now} />
        <ActivityCard conversations={conversations} agents={agents} now={now} onOpen={onOpen} />
      </div>
    </section>
  );
}
