import type { BadgeCategory, IconName } from '@neowave/core';
import type { ThreadComment } from '../modules/commentsData';

/** 고객 관리(CrmLayout)의 데이터 모양 · 데모 · 순수 함수(합계 · 가중 합계 · 거르기). React 없음 */

export type StageId = 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';

export interface Stage {
  id: StageId;
  label: string;
  /** 성사 가능성(%) — 가중 합계에 쓴다 */
  chance: number;
  /** 끝난 단계(성사 · 무산) */
  closed?: boolean;
}

export const STAGES: Stage[] = [
  { id: 'lead', label: '리드', chance: 10 },
  { id: 'qualified', label: '요구 확인', chance: 30 },
  { id: 'proposal', label: '제안', chance: 55 },
  { id: 'negotiation', label: '협상', chance: 80 },
  { id: 'won', label: '성사', chance: 100, closed: true },
  { id: 'lost', label: '무산', chance: 0, closed: true },
];
export const STAGE = Object.fromEntries(STAGES.map((stage) => [stage.id, stage])) as Record<StageId, Stage>;
/** 이름 + 조사 */
export const STAGE_TO: Record<StageId, string> = {
  lead: '리드로',
  qualified: '요구 확인으로',
  proposal: '제안으로',
  negotiation: '협상으로',
  won: '성사로',
  lost: '무산으로',
};

export const LOST_REASONS = [
  { value: 'price', label: '가격' },
  { value: 'competitor', label: '다른 곳을 골랐어요' },
  { value: 'timing', label: '시기가 안 맞아요' },
  { value: 'no-budget', label: '예산이 없어졌어요' },
  { value: 'etc', label: '기타' },
];

export interface Rep {
  id: string;
  name: string;
  initials: string;
}

export const ME = 'r-me';
export const REPS: Rep[] = [
  { id: ME, name: '김서연', initials: '서연' },
  { id: 'r-seojun', name: '박서준', initials: '서준' },
  { id: 'r-yuna', name: '정유나', initials: '유나' },
];

export interface Contact {
  name: string;
  initials: string;
  role: string;
  email: string;
  phone: string;
}

export type ActivityKind = 'call' | 'email' | 'meeting' | 'stage' | 'task';
/** 활동 종류 — 분류색 번호(category)는 타임라인의 종류 배지가 쓴다 */
export const ACTIVITY: Record<ActivityKind, { label: string; icon: IconName; category: BadgeCategory }> = {
  meeting: { label: '미팅', icon: 'users', category: 1 },
  call: { label: '통화', icon: 'phone', category: 2 },
  email: { label: '메일', icon: 'mail', category: 3 },
  task: { label: '할 일', icon: 'circle-check', category: 4 },
  stage: { label: '단계', icon: 'circle-dot', category: 5 },
};

export interface Activity {
  id: string;
  kind: ActivityKind;
  at: number;
  text: string;
  repId: string;
  fresh?: boolean;
}

export interface NextAction {
  text: string;
  /** 기한(ms) */
  due: number;
}

export interface Deal {
  id: string;
  company: string;
  title: string;
  amount: number;
  stage: StageId;
  ownerId: string;
  contact: Contact;
  /** 이 단계에 들어온 때 */
  stageSince: number;
  /** 예상 계약일 */
  closeDate: number;
  next: NextAction | null;
  activities: Activity[];
  notes: ThreadComment[];
  lostReason?: string;
  /** 방금 만들었다 */
  fresh?: boolean;
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** 데모 메모 작성자(댓글 모듈의 사람 모양) */
export const NOTE_PEOPLE = [
  { id: 'p-seojun', name: '박서준', initials: '서준', title: '영업' },
  { id: 'p-yuna', name: '정유나', initials: '유나', title: '영업' },
  { id: 'p-doyun', name: '이도윤', initials: '도윤', title: '솔루션 엔지니어' },
];
export const NOTE_ME = { id: 'me', name: '김서연', initials: '서연', title: '영업' };

const contact = (name: string, initials: string, role: string, email: string, phone: string): Contact => ({ name, initials, role, email, phone });

export function demoDeals(now: number): Deal[] {
  const day = (n: number) => now + n * DAY;
  return [
    {
      id: 'd1',
      company: '누리물류',
      title: '물류 센터 3곳 확장',
      amount: 48_000_000,
      stage: 'negotiation',
      ownerId: ME,
      contact: contact('정하은', '하은', '운영 총괄', 'haeun.jung@nuri.example', '02-6205-7710'),
      stageSince: day(-6),
      closeDate: day(12),
      next: { text: '할인 조건 최종안 보내기', due: day(-1) },
      activities: [
        { id: 'a1', kind: 'meeting', at: day(-6), text: '견적 검토 미팅 — 3년 약정이면 8% 할인 요청', repId: ME },
        { id: 'a2', kind: 'stage', at: day(-6), text: '제안에서 협상으로 옮겼어요', repId: ME },
        { id: 'a3', kind: 'email', at: day(-3), text: '법무팀 계약서 초안 전달', repId: ME },
      ],
      notes: [
        { id: 'n1', authorId: 'p-doyun', at: day(-2), text: '@김서연 SSO 연동은 기존 계약 범위로 처리 가능해요. 추가 비용 없음.', likes: 1 },
      ],
    },
    {
      id: 'd2',
      company: '바람컴퍼니',
      title: '팀 요금제 50석 추가',
      amount: 18_600_000,
      stage: 'proposal',
      ownerId: ME,
      contact: contact('한지우', '지우', '팀 관리자', 'jiwoo@baram.example', '010-7714-2203'),
      stageSince: day(-3),
      closeDate: day(20),
      next: { text: '좌석 단가 비교표 공유', due: day(1) },
      activities: [
        { id: 'a1', kind: 'call', at: day(-9), text: '좌석 추가 문의 — 상반기 입사자 40명 예정', repId: ME },
        { id: 'a2', kind: 'stage', at: day(-3), text: '요구 확인에서 제안으로 옮겼어요', repId: ME },
      ],
      notes: [],
    },
    {
      id: 'd3',
      company: '도현랩',
      title: 'API 한도 상향 · 연간 전환',
      amount: 9_600_000,
      stage: 'qualified',
      ownerId: 'r-yuna',
      contact: contact('이도현', '도현', '대표', 'dohyun@lab.example', '010-4471-9025'),
      stageSince: day(-2),
      closeDate: day(30),
      next: { text: '예상 호출량 받기', due: day(2) },
      activities: [{ id: 'a1', kind: 'email', at: day(-2), text: '한도 상향 신청서 안내', repId: 'r-yuna' }],
      notes: [],
    },
    {
      id: 'd4',
      company: '윤 디자인 스튜디오',
      title: '프로 연간 5석',
      amount: 2_280_000,
      stage: 'lead',
      ownerId: ME,
      contact: contact('윤채원', '채원', '대표', 'chaewon.yoon@example.com', '010-3390-1182'),
      stageSince: day(-1),
      closeDate: day(40),
      next: { text: '첫 통화 일정 잡기', due: day(0) + 3 * HOUR },
      activities: [{ id: 'a1', kind: 'email', at: day(-1), text: '웹 문의로 들어온 리드', repId: ME }],
      notes: [],
    },
    {
      id: 'd5',
      company: '한빛병원',
      title: '진료 예약 알림 도입',
      amount: 36_000_000,
      stage: 'proposal',
      ownerId: 'r-seojun',
      contact: contact('오민서', '민서', '전산팀장', 'minseo.oh@hanbit.example', '031-880-2290'),
      stageSince: day(-11),
      closeDate: day(25),
      next: { text: '보안 심사 서류 제출', due: day(-3) },
      activities: [
        { id: 'a1', kind: 'meeting', at: day(-14), text: '현장 시연', repId: 'r-seojun' },
        { id: 'a2', kind: 'stage', at: day(-11), text: '요구 확인에서 제안으로 옮겼어요', repId: 'r-seojun' },
      ],
      notes: [],
    },
    {
      id: 'd6',
      company: '새봄교육',
      title: '강사 계정 120개',
      amount: 14_400_000,
      stage: 'lead',
      ownerId: 'r-yuna',
      contact: contact('서지아', '지아', '교육 운영', 'jia.seo@saebom.example', '010-8812-4470'),
      stageSince: day(-4),
      closeDate: day(45),
      next: null,
      activities: [{ id: 'a1', kind: 'call', at: day(-4), text: '박람회에서 받은 명함 — 관심 있음', repId: 'r-yuna' }],
      notes: [],
    },
    {
      id: 'd7',
      company: '그린마켓',
      title: '매장 POS 연동',
      amount: 22_000_000,
      stage: 'qualified',
      ownerId: ME,
      contact: contact('최민준', '민준', 'IT 매니저', 'minjun.choi@green.example', '010-2841-0937'),
      stageSince: day(-5),
      closeDate: day(28),
      next: { text: '연동 범위 미팅', due: day(3) },
      activities: [{ id: 'a1', kind: 'meeting', at: day(-5), text: '요구 사항 정리 — 매장 42곳', repId: ME }],
      notes: [],
    },
    {
      id: 'd8',
      company: '라온테크',
      title: '엔터프라이즈 전환',
      amount: 60_000_000,
      stage: 'won',
      ownerId: 'r-seojun',
      contact: contact('강태윤', '태윤', 'CTO', 'taeyun@raon.example', '02-555-0183'),
      stageSince: day(-2),
      closeDate: day(-2),
      next: null,
      activities: [{ id: 'a1', kind: 'stage', at: day(-2), text: '협상에서 성사로 옮겼어요', repId: 'r-seojun' }],
      notes: [],
    },
    {
      id: 'd9',
      company: '모아카페',
      title: '프로 월간 3석',
      amount: 1_140_000,
      stage: 'lost',
      ownerId: ME,
      contact: contact('김태현', '태현', '점주', 'taehyun@moa.example', '010-1207-3358'),
      stageSince: day(-8),
      closeDate: day(-8),
      next: null,
      lostReason: '가격',
      activities: [{ id: 'a1', kind: 'stage', at: day(-8), text: '무산 — 가격', repId: ME }],
      notes: [],
    },
  ];
}

/* ---- 순수 함수 ----------------------------------------------------------- */

export interface CrmFilter {
  owner: 'mine' | 'all';
  query: string;
}

export function dealMatches(deal: Deal, filter: CrmFilter, me = ME): boolean {
  if (filter.owner === 'mine' && deal.ownerId !== me) return false;
  const query = filter.query.trim().toLowerCase();
  if (!query) return true;
  return [deal.company, deal.title, deal.contact.name].some((text) => text.toLowerCase().includes(query));
}

export function stageTotal(deals: readonly Deal[], stage: StageId): number {
  return deals.filter((deal) => deal.stage === stage).reduce((sum, deal) => sum + deal.amount, 0);
}

/** 열린 거래(성사 · 무산 아닌 것)의 합계와 성사 가능성을 곱한 합계 */
export function pipelineSummary(deals: readonly Deal[]) {
  const open = deals.filter((deal) => !STAGE[deal.stage].closed);
  return {
    open: open.length,
    total: open.reduce((sum, deal) => sum + deal.amount, 0),
    weighted: Math.round(open.reduce((sum, deal) => sum + (deal.amount * STAGE[deal.stage].chance) / 100, 0)),
    won: deals.filter((deal) => deal.stage === 'won').reduce((sum, deal) => sum + deal.amount, 0),
  };
}

/** 다음 할 일의 기한 상태 */
export function dueState(next: NextAction | null, now: number): 'overdue' | 'today' | 'later' | 'none' {
  if (!next) return 'none';
  if (next.due < now) return 'overdue';
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return next.due <= end.getTime() ? 'today' : 'later';
}

export function daysIn(deal: Deal, now: number): number {
  return Math.max(0, Math.floor((now - deal.stageSince) / DAY));
}
