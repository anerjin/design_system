import type { IconName } from '@neowave/core';

/** 고객 지원(HelpdeskLayout)의 데이터 모양 · 데모 · 순수 함수(거르기 · 정렬 · SLA). React 없음 */

export type TicketStatus = 'new' | 'open' | 'pending' | 'solved';
export type TicketPriority = 'urgent' | 'high' | 'normal' | 'low';
export type TicketChannel = 'email' | 'chat' | 'phone' | 'web';
export type TicketView = 'mine' | 'unassigned' | 'all';
/** 상태 거르기 — active = 해결됨이 아닌 것 전부 */
export type StatusFilter = 'active' | TicketStatus | 'any';
export type PriorityFilter = TicketPriority | 'any';

export interface Agent {
  id: string;
  name: string;
  initials: string;
}

export interface PastTicket {
  id: string;
  subject: string;
  status: TicketStatus;
  at: number;
}

export interface Customer {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  company?: string;
  plan: string;
  /** 가입한 달 */
  since: string;
  /** 고객의 지역(현지 시각 표시용 이름만) */
  location: string;
  tags: string[];
  /** 지금 목록에 없는 지난 문의 */
  history: PastTicket[];
}

export type MessageKind = 'customer' | 'reply' | 'note' | 'event';

export interface TicketMessage {
  id: string;
  kind: MessageKind;
  /** customer면 고객 id, reply·note·event면 상담원 id */
  authorId?: string;
  at: number;
  text: string;
  files?: string[];
  /** 공개 답변을 보내는 중 · 실패 */
  status?: 'sending' | 'failed';
  /** 고객이 읽었다(채팅) */
  read?: boolean;
  /** 방금 생겼다 — 떠오르며 들어온다 */
  fresh?: boolean;
}

export interface Ticket {
  id: string;
  subject: string;
  customerId: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
  channel: TicketChannel;
  createdAt: number;
  /** 다음 답변 기한(SLA). 대기 · 해결이면 멈춘다 */
  dueAt: number;
  /** 고객의 새 글을 아직 안 열었다 */
  unread: boolean;
  messages: TicketMessage[];
}

export interface Filter {
  view: TicketView;
  status: StatusFilter;
  priority: PriorityFilter;
  query: string;
}

export const DEFAULT_FILTER: Filter = { view: 'all', status: 'active', priority: 'any', query: '' };

export const STATUS_LABEL: Record<TicketStatus, string> = {
  new: '새 티켓',
  open: '진행 중',
  pending: '고객 답변 대기',
  solved: '해결됨',
};
export const STATUS_COLOR: Record<TicketStatus, 'info' | 'warning' | 'success' | undefined> = {
  new: 'info',
  open: undefined,
  pending: 'warning',
  solved: 'success',
};
export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  urgent: '긴급',
  high: '높음',
  normal: '보통',
  low: '낮음',
};
export const PRIORITY_COLOR: Record<TicketPriority, 'error' | 'warning' | undefined> = {
  urgent: 'error',
  high: 'warning',
  normal: undefined,
  low: undefined,
};
export const PRIORITY_ORDER: Record<TicketPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
/** 우선순위별 답변 기한 */
export const MINUTE_MS = 60_000;
export const SLA_MINUTES: Record<TicketPriority, number> = { urgent: 60, high: 240, normal: 480, low: 1440 };

export const CHANNEL: Record<TicketChannel, { label: string; icon: IconName }> = {
  email: { label: '이메일', icon: 'mail' },
  chat: { label: '채팅', icon: 'message-circle' },
  phone: { label: '전화', icon: 'phone' },
  web: { label: '웹 문의', icon: 'globe' },
};

export const ME = 'a-me';

export const AGENTS: Agent[] = [
  { id: ME, name: '김서연', initials: '서연' },
  { id: 'a-seojun', name: '박서준', initials: '서준' },
  { id: 'a-doyun', name: '이도윤', initials: '도윤' },
  { id: 'a-yuna', name: '정유나', initials: '유나' },
];

export interface CannedReply {
  id: string;
  title: string;
  /** {이름}은 고객 이름으로 바뀐다 */
  text: string;
}

export const CANNED: CannedReply[] = [
  { id: 'hello', title: '확인 중 안내', text: '{이름}님, 안녕하세요. 문의 주셔서 감사합니다. 말씀하신 내용을 확인하고 있어요. 확인되는 대로 바로 알려 드릴게요.' },
  { id: 'more', title: '추가 정보 요청', text: '{이름}님, 정확히 확인하려면 몇 가지가 더 필요해요. 문제가 생긴 시각, 쓰고 계신 기기와 브라우저, 가능하면 화면 캡처를 보내 주세요.' },
  { id: 'refund', title: '환불 일정', text: '{이름}님, 환불은 영업일 기준 3–5일 안에 결제하신 수단으로 돌아가요. 카드사에 따라 하루 이틀 더 걸릴 수 있어요.' },
  { id: 'password', title: '비밀번호 재설정', text: '{이름}님, 로그인 화면의 "비밀번호를 잊으셨나요?"에서 새 링크를 받으실 수 있어요. 링크는 30분 동안 쓸 수 있어요.' },
  { id: 'close', title: '해결 확인', text: '{이름}님, 문제가 해결된 것으로 보여 문의를 닫아 둘게요. 다시 문제가 생기면 이 글에 답장만 주시면 이어서 도와드릴게요.' },
];

export function fillCanned(text: string, customer: Pick<Customer, 'name'>): string {
  return text.split('{이름}').join(customer.name);
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function demoCustomers(now: number): Customer[] {
  return [
    {
      id: 'c-minjun',
      name: '최민준',
      initials: '민준',
      email: 'minjun.choi@example.com',
      phone: '010-2841-0937',
      plan: '프로 · 월간',
      since: '2024년 3월',
      location: '서울',
      tags: ['결제'],
      history: [{ id: '4760', subject: '카드 변경 후 결제 실패', status: 'solved', at: now - 41 * DAY }],
    },
    {
      id: 'c-jiwoo',
      name: '한지우',
      initials: '지우',
      email: 'jiwoo@baram.example',
      phone: '010-7714-2203',
      company: '바람컴퍼니',
      plan: '팀 · 연간 · 24석',
      since: '2023년 11월',
      location: '부산',
      tags: ['팀 관리자', '연간 계약'],
      history: [
        { id: '4712', subject: '좌석 10개 추가 견적', status: 'solved', at: now - 58 * DAY },
        { id: '4655', subject: 'SSO 연결 문의', status: 'solved', at: now - 92 * DAY },
      ],
    },
    {
      id: 'c-chaewon',
      name: '윤채원',
      initials: '채원',
      email: 'chaewon.yoon@example.com',
      phone: '010-3390-1182',
      company: '윤 디자인 스튜디오',
      plan: '프로 · 연간',
      since: '2025년 6월',
      location: '대전',
      tags: ['세금계산서'],
      history: [],
    },
    {
      id: 'c-sehun',
      name: '오세훈',
      initials: '세훈',
      email: 'sehun.oh@example.com',
      phone: '010-5521-6604',
      plan: '무료',
      since: '2026년 9월',
      location: '인천',
      tags: ['Android'],
      history: [{ id: '4790', subject: '앱 알림이 늦게 와요', status: 'solved', at: now - 12 * DAY }],
    },
    {
      id: 'c-jia',
      name: '서지아',
      initials: '지아',
      email: 'jia.seo@example.com',
      phone: '010-8812-4470',
      plan: '프로 · 월간',
      since: '2025년 1월',
      location: '서울',
      tags: [],
      history: [],
    },
    {
      id: 'c-taehyun',
      name: '김태현',
      initials: '태현',
      email: 'taehyun.kim@example.com',
      phone: '010-1207-3358',
      plan: '프로 · 연간',
      since: '2024년 8월',
      location: '광주',
      tags: ['베타 참여'],
      history: [],
    },
    {
      id: 'c-haeun',
      name: '정하은',
      initials: '하은',
      email: 'haeun.jung@nuri.example',
      phone: '02-6205-7710',
      company: '누리물류',
      plan: '엔터프라이즈',
      since: '2022년 5월',
      location: '서울',
      tags: ['엔터프라이즈', '전담 지원'],
      history: [
        { id: '4701', subject: '감사 로그 내보내기', status: 'solved', at: now - 64 * DAY },
        { id: '4588', subject: '관리자 권한 이전', status: 'solved', at: now - 150 * DAY },
      ],
    },
    {
      id: 'c-dohyun',
      name: '이도현',
      initials: '도현',
      email: 'dohyun@lab.example',
      phone: '010-4471-9025',
      company: '도현랩',
      plan: '팀 · 월간 · 5석',
      since: '2025년 10월',
      location: '성남',
      tags: ['API'],
      history: [],
    },
  ];
}

export function demoTickets(now: number): Ticket[] {
  return [
    {
      id: '4821',
      subject: '결제가 두 번 됐어요',
      customerId: 'c-minjun',
      status: 'new',
      priority: 'urgent',
      assigneeId: null,
      channel: 'chat',
      createdAt: now - 42 * MINUTE,
      dueAt: now + 18 * MINUTE,
      unread: true,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-minjun', at: now - 42 * MINUTE, text: '오늘 아침에 프로 요금제를 갱신했는데 카드에서 19,000원이 두 번 빠져나갔어요. 하나 취소해 주실 수 있나요?', files: ['카드 승인 내역.png'] },
      ],
    },
    {
      id: '4820',
      subject: '팀원 초대 메일이 안 와요',
      customerId: 'c-jiwoo',
      status: 'open',
      priority: 'high',
      assigneeId: ME,
      channel: 'email',
      createdAt: now - 5 * HOUR,
      dueAt: now + 2 * HOUR + 10 * MINUTE,
      unread: true,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-jiwoo', at: now - 5 * HOUR, text: '새로 온 팀원 세 명을 초대했는데 아무도 메일을 못 받았대요. 회사 메일 주소예요.' },
        { id: 'm2', kind: 'reply', authorId: ME, at: now - 4 * HOUR, text: '한지우님, 안녕하세요. 초대 기록을 보니 세 통 모두 발송은 됐어요. 받은편지함 말고 스팸함이나 격리함도 한번 봐 주시겠어요?' },
        { id: 'm3', kind: 'event', authorId: ME, at: now - 4 * HOUR, text: '상태를 진행 중으로 바꿨어요' },
        { id: 'm4', kind: 'note', authorId: 'a-seojun', at: now - 3 * HOUR, text: '@김서연 메일 서버 반송 기록 확인했어요. baram.example 쪽 필터가 막은 것 같아요. 발신 주소를 허용 목록에 넣어 달라고 안내하면 될 듯해요.' },
        { id: 'm5', kind: 'customer', authorId: 'c-jiwoo', at: now - 35 * MINUTE, text: '스팸함에도 없대요. 사내 보안 정책 때문일 수도 있나요? 다른 방법이 있을까요?' },
      ],
    },
    {
      id: '4806',
      subject: '관리자 계정에 로그인이 안 돼요',
      customerId: 'c-haeun',
      status: 'open',
      priority: 'urgent',
      assigneeId: ME,
      channel: 'phone',
      createdAt: now - 70 * MINUTE,
      dueAt: now + 40 * MINUTE,
      unread: false,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-haeun', at: now - 70 * MINUTE, text: '(전화 기록) 관리자 계정 두 개가 동시에 잠겼어요. 2단계 인증 기기를 바꾼 직후부터라고 하세요.' },
        { id: 'm2', kind: 'note', authorId: ME, at: now - 60 * MINUTE, text: '보안팀에 잠금 해제 요청 넣었어요. 본인 확인은 등록된 대표 번호로 마쳤어요.' },
      ],
    },
    {
      id: '4817',
      subject: '앱이 사진 올릴 때마다 꺼져요',
      customerId: 'c-sehun',
      status: 'open',
      priority: 'high',
      assigneeId: 'a-seojun',
      channel: 'web',
      createdAt: now - 6 * HOUR,
      dueAt: now - 25 * MINUTE,
      unread: true,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-sehun', at: now - 6 * HOUR, text: '갤럭시에서 사진을 두 장 넘게 고르면 앱이 바로 꺼져요. 어제 업데이트 이후부터예요.', files: ['crash.log'] },
        { id: 'm2', kind: 'note', authorId: 'a-seojun', at: now - 5 * HOUR, text: '모바일 팀에 재현 요청했어요. 같은 기종 제보가 두 건 더 있어요.' },
      ],
    },
    {
      id: '4815',
      subject: '연간 요금제로 바꾸면 남은 기간은 어떻게 되나요?',
      customerId: 'c-jia',
      status: 'new',
      priority: 'normal',
      assigneeId: null,
      channel: 'email',
      createdAt: now - 3 * HOUR,
      dueAt: now + 5 * HOUR,
      unread: true,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-jia', at: now - 3 * HOUR, text: '월간을 쓰고 있는데 이번 달 중간에 연간으로 바꾸면 이번 달에 남은 날짜만큼 빼 주시나요?' },
      ],
    },
    {
      id: '4818',
      subject: '영수증에 사업자 번호를 넣고 싶어요',
      customerId: 'c-chaewon',
      status: 'pending',
      priority: 'normal',
      assigneeId: ME,
      channel: 'email',
      createdAt: now - DAY - 2 * HOUR,
      dueAt: now + 8 * HOUR,
      unread: false,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-chaewon', at: now - DAY - 2 * HOUR, text: '지난달부터 영수증을 회사 이름으로 받고 싶어요. 사업자 번호도 넣을 수 있나요?' },
        { id: 'm2', kind: 'reply', authorId: ME, at: now - DAY, text: '윤채원님, 가능해요. 사업자 등록증 사본을 이 글에 첨부해 주시면 지난달 영수증까지 다시 발행해 드릴게요.' },
        { id: 'm3', kind: 'event', authorId: ME, at: now - DAY, text: '상태를 고객 답변 대기로 바꿨어요' },
      ],
    },
    {
      id: '4812',
      subject: '다크 모드에서 표 글자가 흐려요',
      customerId: 'c-taehyun',
      status: 'open',
      priority: 'low',
      assigneeId: 'a-doyun',
      channel: 'web',
      createdAt: now - 2 * DAY,
      dueAt: now + 20 * HOUR,
      unread: false,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-taehyun', at: now - 2 * DAY, text: '다크 모드에서 보고서 표의 회색 글자가 배경이랑 거의 구분이 안 돼요.' },
        { id: 'm2', kind: 'reply', authorId: 'a-doyun', at: now - DAY - 20 * HOUR, text: '김태현님, 알려 주셔서 감사해요. 디자인 팀에 전달했고 다음 업데이트에 고쳐질 예정이에요.' },
      ],
    },
    {
      id: '4803',
      subject: 'API 호출 한도를 늘릴 수 있나요?',
      customerId: 'c-dohyun',
      status: 'pending',
      priority: 'low',
      assigneeId: 'a-yuna',
      channel: 'email',
      createdAt: now - 3 * DAY,
      dueAt: now + DAY,
      unread: false,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-dohyun', at: now - 3 * DAY, text: '분당 600번 한도에 자주 걸려요. 팀 요금제에서 한도를 올릴 방법이 있을까요?' },
        { id: 'm2', kind: 'reply', authorId: 'a-yuna', at: now - 2 * DAY, text: '이도현님, 한도 상향은 신청서로 받고 있어요. 예상 호출량과 쓰임새를 알려 주시면 검토해 드릴게요.' },
      ],
    },
    {
      id: '4809',
      subject: '비밀번호 재설정 링크가 만료됐어요',
      customerId: 'c-minjun',
      status: 'solved',
      priority: 'normal',
      assigneeId: ME,
      channel: 'email',
      createdAt: now - 2 * DAY - 4 * HOUR,
      dueAt: now,
      unread: false,
      messages: [
        { id: 'm1', kind: 'customer', authorId: 'c-minjun', at: now - 2 * DAY - 4 * HOUR, text: '메일로 받은 링크를 누르니 만료됐다고 나와요.' },
        { id: 'm2', kind: 'reply', authorId: ME, at: now - 2 * DAY - 3 * HOUR, text: '최민준님, 로그인 화면의 "비밀번호를 잊으셨나요?"에서 새 링크를 받으실 수 있어요. 링크는 30분 동안 쓸 수 있어요.' },
        { id: 'm3', kind: 'customer', authorId: 'c-minjun', at: now - 2 * DAY - 2 * HOUR, text: '됐어요, 감사합니다!' },
        { id: 'm4', kind: 'event', authorId: ME, at: now - 2 * DAY - 2 * HOUR, text: '상태를 해결됨으로 바꿨어요' },
      ],
    },
  ];
}

/** "새 티켓 확인"으로 들어오는 것 */
export function incomingTicket(now: number): Ticket {
  return {
    id: '4822',
    subject: '웹훅이 두 번씩 호출돼요',
    customerId: 'c-dohyun',
    status: 'new',
    priority: 'high',
    assigneeId: null,
    channel: 'chat',
    createdAt: now,
    dueAt: now + SLA_MINUTES.high * MINUTE,
    unread: true,
    messages: [
      { id: 'm1', kind: 'customer', authorId: 'c-dohyun', at: now, text: '주문 완료 웹훅이 같은 주문으로 두 번씩 들어와요. 오늘 오후 2시쯤부터예요.', fresh: true },
    ],
  };
}

/** 상태 · 우선순위 이름 + 조사("…으로/로") — 기록 줄 */
export const STATUS_TO: Record<TicketStatus, string> = {
  new: '새 티켓으로',
  open: '진행 중으로',
  pending: '고객 답변 대기로',
  solved: '해결됨으로',
};
export const PRIORITY_TO: Record<TicketPriority, string> = {
  urgent: '긴급으로',
  high: '높음으로',
  normal: '보통으로',
  low: '낮음으로',
};

/* ---- 순수 함수 ----------------------------------------------------------- */

export function inView(ticket: Ticket, view: TicketView, me = ME): boolean {
  if (view === 'mine') return ticket.assigneeId === me;
  if (view === 'unassigned') return ticket.assigneeId === null;
  return true;
}

export function matches(ticket: Ticket, filter: Filter, customerName: string, me = ME): boolean {
  if (!inView(ticket, filter.view, me)) return false;
  if (filter.status === 'active' ? ticket.status === 'solved' : filter.status !== 'any' && ticket.status !== filter.status)
    return false;
  if (filter.priority !== 'any' && ticket.priority !== filter.priority) return false;
  const query = filter.query.trim().replace(/^#/, '').toLowerCase();
  if (!query) return true;
  return [ticket.id, ticket.subject, customerName].some((text) => text.toLowerCase().includes(query));
}

/** 기한이 흐르는 티켓(새 · 진행 중)이 먼저, 그 안에서 기한이 가까운 순. 멈춘 것은 우선순위 → 최근 순 */
export function sortQueue(tickets: Ticket[]): Ticket[] {
  const running = (ticket: Ticket) => ticket.status === 'new' || ticket.status === 'open';
  return [...tickets].sort((a, b) => {
    if (running(a) !== running(b)) return running(a) ? -1 : 1;
    if (running(a)) return a.dueAt - b.dueAt;
    if (a.status !== b.status) return a.status === 'solved' ? 1 : -1;
    return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.createdAt - a.createdAt;
  });
}

export interface Sla {
  /** "18분 남음" · "25분 지남" · "멈춤" */
  label: string;
  /** 짧은 꼴("18분") — 좁은 줄에 */
  short: string;
  tone: 'error' | 'warning' | undefined;
  /** 기한이 흐르지 않는다(대기 · 해결) */
  paused: boolean;
}

function span(ms: number): string {
  const minutes = Math.max(1, Math.round(Math.abs(ms) / MINUTE));
  if (minutes < 60) return `${minutes}분`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours}시간 ${minutes % 60}분` : `${hours}시간`;
  return `${Math.round(hours / 24)}일`;
}

export function slaOf(ticket: Ticket, now: number): Sla {
  if (ticket.status === 'pending' || ticket.status === 'solved')
    return { label: ticket.status === 'solved' ? '완료' : '멈춤', short: ticket.status === 'solved' ? '완료' : '멈춤', tone: undefined, paused: true };
  const left = ticket.dueAt - now;
  const text = span(left);
  if (left < 0) return { label: `${text} 지남`, short: `-${text}`, tone: 'error', paused: false };
  return { label: `${text} 남음`, short: text, tone: left < HOUR ? 'warning' : undefined, paused: false };
}

/** 마지막 공개 글(고객 · 답변) 한 줄 — 목록 미리보기 */
export function preview(ticket: Ticket): string {
  for (let index = ticket.messages.length - 1; index >= 0; index -= 1) {
    const message = ticket.messages[index];
    if (message.kind === 'customer' || message.kind === 'reply') return message.text;
  }
  return '';
}

export function countBy(tickets: Ticket[], view: TicketView, me = ME): number {
  return tickets.filter((ticket) => ticket.status !== 'solved' && inView(ticket, view, me)).length;
}
