import type { FaqCategory, FaqItem } from '../modules/FaqModule';
import type { LandingSiteFooterColumn, LandingSiteLink } from './landing-site';

/* 행사 랜딩(NW-L-LANDING-EVENT) 데모 데이터 — 디자인 시스템 컨퍼런스 ‘FORM 27’. 사람·회사는 지어낸 이름이다. */

export const EVENT_PAGE_ID = 'NW-L-LANDING-EVENT';
/** 개막 — 2027년 3월 18일 오전 9시 30분(한국 시각) */
export const OPENING = new Date('2027-03-18T09:30:00+09:00');

export const EVENT_SECTIONS: LandingSiteLink[] = [
  { id: 'speakers', label: '연사' },
  { id: 'schedule', label: '일정' },
  { id: 'venue', label: '장소' },
  { id: 'tickets', label: '티켓' },
  { id: 'faq', label: '자주 묻는 질문' },
];

export type Speaker = { id: string; name: string; role: string; company: string; bio: string };

export const SPEAKERS: Speaker[] = [
  {
    id: 'jung',
    name: '정다온',
    role: '디자인 시스템 리드',
    company: '모노마켓',
    bio: '네 개의 앱과 웹을 하나의 시스템으로 묶었습니다. 토큰과 컴포넌트를 제품 팀이 함께 소유하게 만든 이야기를 합니다.',
  },
  {
    id: 'han',
    name: '한유진',
    role: '접근성 엔지니어',
    company: '하늘은행',
    bio: '화면 낭독기 사용자와 매주 테스트합니다. 접근성을 리뷰 단계가 아니라 컴포넌트 안에 넣는 방법을 다룹니다.',
  },
  {
    id: 'lee',
    name: '이준서',
    role: '프런트엔드 개발자',
    company: '페이플로',
    bio: 'CSS만으로 모션 시스템을 만들었습니다. 스프링, 줄인 모션, View Transition까지 실전 사례를 보여 드립니다.',
  },
  {
    id: 'park',
    name: '박소율',
    role: '프로덕트 디자이너',
    company: '결 스튜디오',
    bio: '브랜드 디자인과 제품 디자인 사이의 언어를 맞추는 일을 합니다. 테마 다섯 개를 하나의 토큰으로 운영합니다.',
  },
  {
    id: 'kim',
    name: '김태린',
    role: '디자인 엔지니어',
    company: '온다',
    bio: '디자인 파일과 코드가 같은 날 바뀌도록 파이프라인을 만들었습니다. 토큰 자동화 워크숍을 진행합니다.',
  },
  {
    id: 'choi',
    name: '최민호',
    role: 'CTO',
    company: '루티',
    bio: '작은 팀이 디자인 시스템을 시작할 때 무엇을 먼저 만들고 무엇을 미뤄야 하는지 이야기합니다.',
  },
];

export const DAYS = [
  { key: 'day1', label: 'Day 1', date: '3월 18일 목' },
  { key: 'day2', label: 'Day 2', date: '3월 19일 금' },
] as const;
export type DayKey = (typeof DAYS)[number]['key'];

/** 장소(트랙) — 분류색 번호(category)는 일정 줄 · 고르기 칩의 점 · 연사 세션 목록이 같이 쓴다 */
export const TRACKS = [
  { key: 'main', label: '메인홀', category: 1, tint: 'var(--nw-cat-1)' },
  { key: 'lab', label: '워크숍', category: 3, tint: 'var(--nw-cat-3)' },
] as const;
export type TrackKey = (typeof TRACKS)[number]['key'];
export const trackOf = (key: TrackKey) => TRACKS.find((track) => track.key === key)!;

export type Session = {
  id: string;
  day: DayKey;
  /** 24시간 ‘09:30’ — 같은 날 겹침 계산에 쓴다 */
  start: string;
  end: string;
  track: TrackKey;
  title: string;
  speaker?: string;
  level?: '입문' | '중급' | '심화';
  /** 쉬는 시간·등록처럼 담을 수 없는 칸 */
  break?: boolean;
};

export const SESSIONS: Session[] = [
  { id: 'd1-reg', day: 'day1', start: '09:00', end: '09:30', track: 'main', title: '등록 · 커피', break: true },
  { id: 'd1-key', day: 'day1', start: '09:30', end: '10:20', track: 'main', title: '기조 강연 — 시스템은 팀이다', speaker: 'jung', level: '입문' },
  { id: 'd1-a11y', day: 'day1', start: '10:40', end: '11:30', track: 'main', title: '접근성을 컴포넌트 안으로', speaker: 'han', level: '중급' },
  { id: 'd1-token-lab', day: 'day1', start: '10:40', end: '12:10', track: 'lab', title: '워크숍: 토큰 자동화 90분', speaker: 'kim', level: '심화' },
  { id: 'd1-lunch', day: 'day1', start: '12:10', end: '13:30', track: 'main', title: '점심', break: true },
  { id: 'd1-motion', day: 'day1', start: '13:30', end: '14:20', track: 'main', title: 'CSS만으로 만드는 모션 시스템', speaker: 'lee', level: '심화' },
  { id: 'd1-theme', day: 'day1', start: '14:40', end: '15:30', track: 'main', title: '테마 다섯 개, 토큰 하나', speaker: 'park', level: '중급' },
  { id: 'd1-review-lab', day: 'day1', start: '14:40', end: '16:10', track: 'lab', title: '워크숍: 컴포넌트 접근성 리뷰', speaker: 'han', level: '중급' },
  { id: 'd1-party', day: 'day1', start: '18:00', end: '20:00', track: 'main', title: '네트워킹 파티', break: true },
  { id: 'd2-start', day: 'day2', start: '10:00', end: '10:50', track: 'main', title: '작은 팀의 첫 디자인 시스템', speaker: 'choi', level: '입문' },
  { id: 'd2-figma-lab', day: 'day2', start: '10:00', end: '11:30', track: 'lab', title: '워크숍: 디자인–코드 같은 날 배포', speaker: 'kim', level: '심화' },
  { id: 'd2-panel', day: 'day2', start: '11:10', end: '12:00', track: 'main', title: '패널: 시스템 팀은 어디에 있어야 하나', speaker: 'jung', level: '입문' },
  { id: 'd2-lunch', day: 'day2', start: '12:00', end: '13:20', track: 'main', title: '점심', break: true },
  { id: 'd2-transition', day: 'day2', start: '13:20', end: '14:10', track: 'main', title: 'View Transition 실전', speaker: 'lee', level: '중급' },
  { id: 'd2-brand', day: 'day2', start: '14:30', end: '15:20', track: 'main', title: '브랜드와 제품 사이의 언어', speaker: 'park', level: '입문' },
  { id: 'd2-close', day: 'day2', start: '15:40', end: '16:20', track: 'main', title: '폐막 · 경품 추첨', break: true },
];

export type Tier = {
  id: string;
  name: string;
  price: number;
  /** 사람 수 하한(단체) */
  min?: number;
  /** 남은 좌석. 0이면 매진 */
  seats: number;
  total: number;
  perks: string[];
  note?: string;
};

export const TIERS: Tier[] = [
  {
    id: 'early',
    name: '얼리버드',
    price: 180000,
    seats: 38,
    total: 300,
    perks: ['이틀 전체 세션', '점심·커피', '발표 영상 다시 보기'],
    note: '1월 31일까지',
  },
  {
    id: 'regular',
    name: '일반',
    price: 240000,
    seats: 412,
    total: 600,
    perks: ['이틀 전체 세션', '점심·커피', '발표 영상 다시 보기'],
  },
  {
    id: 'team',
    name: '단체 (5명부터)',
    price: 200000,
    min: 5,
    seats: 120,
    total: 150,
    perks: ['일반 티켓 혜택 모두', '1인당 4만 원 할인', '팀 좌석 지정'],
  },
  {
    id: 'lab',
    name: '워크숍 패스',
    price: 320000,
    seats: 0,
    total: 80,
    perks: ['이틀 전체 세션', '워크숍 3개 좌석 보장', '연사와 점심'],
  },
];

export const EVENT_FAQ_CATEGORIES: FaqCategory[] = [
  { key: 'ticket', label: '티켓' },
  { key: 'venue', label: '현장' },
];

export const EVENT_FAQS: FaqItem[] = [
  {
    id: 'refund',
    category: 'ticket',
    question: '티켓을 환불할 수 있나요?',
    answer: '행사 14일 전(3월 4일)까지는 전액, 7일 전까지는 50% 환불돼요. 그 뒤에는 다른 분께 양도할 수 있어요.',
  },
  {
    id: 'invoice',
    category: 'ticket',
    question: '세금계산서를 받을 수 있나요?',
    answer: '구매 완료 메일의 링크에서 사업자 정보를 입력하면 3일 안에 발행해 드려요.',
  },
  {
    id: 'video',
    category: 'ticket',
    question: '발표 영상은 언제 볼 수 있나요?',
    answer: '행사 2주 뒤에 티켓 구매자에게 먼저 공개하고, 한 달 뒤에 모두에게 공개해요.',
  },
  {
    id: 'parking',
    category: 'venue',
    question: '주차할 수 있나요?',
    answer: '행사장 주차장이 좁아 주차 지원이 없어요. 성수역에서 걸어서 5분이니 대중교통을 이용해 주세요.',
  },
  {
    id: 'access',
    category: 'venue',
    question: '휠체어로 이동하기 편한가요?',
    answer: '모든 홀에 경사로와 엘리베이터가 있고, 메인홀 앞줄에 휠체어석 8석을 마련해요. 실시간 문자 통역도 제공해요.',
  },
];

export const EVENT_FOOTER: LandingSiteFooterColumn[] = [
  { title: 'FORM 27', links: ['행사 소개', '지난 행사', '행동 강령'] },
  { title: '참여하기', links: ['연사 지원', '후원 안내', '자원봉사'] },
  { title: '소식', links: ['뉴스레터', '블로그', '보도 자료'] },
];
