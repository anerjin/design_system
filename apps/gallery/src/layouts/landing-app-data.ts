import type { BadgeCategory, IconName } from '@neowave/core';
import type { FaqCategory, FaqItem } from '../modules/FaqModule';
import type { LandingSiteFooterColumn, LandingSiteLink } from './landing-site';

/* 앱 소개 랜딩(NW-L-LANDING-APP) 데모 데이터 — 습관 기록 앱 ‘루티’. 서버로 보내는 것은 없다. */

export const APP_PAGE_ID = 'NW-L-LANDING-APP';

export const APP_SECTIONS: LandingSiteLink[] = [
  { id: 'features', label: '기능' },
  { id: 'how', label: '사용법' },
  { id: 'reviews', label: '후기' },
  { id: 'faq', label: '자주 묻는 질문' },
];

/*
 * 색 — UI(버튼 · 메뉴 · 제목 · 기능 아이콘 · 스토어 버튼)는 회색이고, 휴대폰 화면 속 콘텐츠만 분류색을 쓴다.
 * 습관 종류마다 번호 하나(어느 화면에서나 같은 색), 연속 기록 · 오늘 달성은 성취라는 종류 하나, 주간 리포트는 한 계열.
 * 후기 별점만 상태색(warning)이다.
 */
export type HabitKind = 'health' | 'move' | 'learn' | 'record';
export const HABIT_KINDS: Record<HabitKind, { label: string; category: BadgeCategory }> = {
  health: { label: '건강', category: 3 },
  move: { label: '운동', category: 4 },
  learn: { label: '학습', category: 1 },
  record: { label: '기록', category: 5 },
};
/** 연속 기록 · 오늘 루틴 달성 */
export const STREAK_CATEGORY: BadgeCategory = 2;
/** 주간 리포트 막대(한 계열) */
export const REPORT_CATEGORY: BadgeCategory = 1;

export type Habit = { id: string; kind: HabitKind; icon: IconName; label: string; detail: string };

/** 휴대폰 첫 화면의 오늘 루틴 — 눌러서 완료를 표시한다 */
export const HABITS: Habit[] = [
  { id: 'water', kind: 'health', icon: 'droplet', label: '물 2L 마시기', detail: '8잔 중 6잔' },
  { id: 'stretch', kind: 'move', icon: 'dumbbell', label: '아침 스트레칭', detail: '10분' },
  { id: 'read', kind: 'learn', icon: 'book-open', label: '책 20쪽 읽기', detail: '저녁 9시' },
  { id: 'walk', kind: 'move', icon: 'leaf', label: '점심 산책', detail: '15분' },
  { id: 'journal', kind: 'record', icon: 'pen-tool', label: '하루 세 줄 일기', detail: '자기 전' },
];

export const STORES = [
  { id: 'ios', label: 'App Store', caption: 'iPhone에서 받기', icon: 'smartphone' },
  { id: 'android', label: 'Google Play', caption: 'Android에서 받기', icon: 'download' },
] as const satisfies readonly { id: string; label: string; caption: string; icon: IconName }[];
export type StoreId = (typeof STORES)[number]['id'];

export const APP_FEATURES = [
  {
    icon: 'layout-grid',
    title: '홈 화면 위젯',
    text: '앱을 열지 않아도 위젯에서 바로 체크해요. 잠금 화면 위젯도 지원합니다.',
    href: '#features-widget',
  },
  {
    icon: 'users',
    title: '친구와 함께',
    text: '최대 6명이 같은 루틴을 하고 서로의 기록에 응원을 보낼 수 있어요.',
    href: '#features-together',
  },
  {
    icon: 'chart-column',
    title: '주간·월간 리포트',
    text: '가장 잘 지킨 요일과 자주 놓친 시간대를 그래프로 알려 드려요.',
    href: '#features-report',
  },
  {
    icon: 'bell',
    title: '똑똑한 알림',
    text: '자주 체크하는 시간을 배워 알림 시각을 스스로 맞춥니다.',
    href: '#features-reminder',
  },
  {
    icon: 'flame',
    title: '연속 기록',
    text: '하루를 놓쳐도 ‘쉬는 날’을 쓰면 연속 기록이 이어져요.',
    href: '#features-streak',
  },
  {
    icon: 'lock',
    title: '내 기기에만 저장',
    text: '기록은 기기에 저장되고, 백업은 원할 때만 암호화해서 올립니다.',
    href: '#features-privacy',
  },
] as const satisfies readonly { icon: IconName; title: string; text: string; href: string }[];

export const HOW_STEPS = [
  {
    key: 'pick',
    label: '루틴 고르기',
    title: '하고 싶은 습관을 고르세요',
    text: '물 마시기, 독서, 스트레칭 같은 120가지 템플릿에서 고르거나 직접 만들어요. 횟수와 요일도 정할 수 있어요.',
  },
  {
    key: 'remind',
    label: '알림 맞추기',
    title: '잊지 않게 알려 드려요',
    text: '시간을 정하거나 ‘출근 후’ ‘점심 뒤’처럼 상황으로 정하세요. 바쁜 날에는 한 번 미룰 수 있어요.',
  },
  {
    key: 'report',
    label: '기록 돌아보기',
    title: '쌓인 기록이 동기가 됩니다',
    text: '한 주를 마치면 리포트가 도착해요. 잘한 날은 더 잘, 놓친 날은 이유를 찾을 수 있어요.',
  },
] as const;
export type HowStep = (typeof HOW_STEPS)[number]['key'];

export const TEMPLATES: { kind: HabitKind; icon: IconName; label: string }[] = [
  { kind: 'health', icon: 'droplet', label: '물 마시기' },
  { kind: 'learn', icon: 'book-open', label: '독서' },
  { kind: 'move', icon: 'dumbbell', label: '운동' },
  { kind: 'move', icon: 'leaf', label: '산책' },
  { kind: 'health', icon: 'coffee', label: '커피 줄이기' },
  { kind: 'health', icon: 'moon', label: '일찍 자기' },
];

/** 주간 리포트 막대(완료율 %) */
export const WEEK = [
  { day: '월', value: 80 },
  { day: '화', value: 100 },
  { day: '수', value: 60 },
  { day: '목', value: 100 },
  { day: '금', value: 40 },
  { day: '토', value: 90 },
  { day: '일', value: 70 },
];

export type Review = { id: string; name: string; rating: 1 | 2 | 3 | 4 | 5; date: string; text: string; helpful: number };

export const REVIEWS: Review[] = [
  {
    id: 'r1',
    name: '김하린',
    rating: 5,
    date: '2026.11.28',
    text: '여러 습관 앱을 써 봤는데 위젯에서 바로 체크되는 게 제일 편해요. 100일째 쓰고 있어요.',
    helpful: 128,
  },
  {
    id: 'r2',
    name: '박도윤',
    rating: 5,
    date: '2026.11.21',
    text: '친구랑 같이 물 마시기 하는데 응원이 오면 괜히 한 잔 더 마시게 돼요.',
    helpful: 74,
  },
  {
    id: 'r3',
    name: '이서진',
    rating: 4,
    date: '2026.11.17',
    text: '주간 리포트가 생각보다 정확해요. 금요일마다 무너지는 걸 알게 됐네요. 아이패드 앱도 나오면 좋겠어요.',
    helpful: 52,
  },
  {
    id: 'r4',
    name: '최윤아',
    rating: 5,
    date: '2026.11.09',
    text: '쉬는 날 기능 덕분에 연속 기록이 끊겨도 포기하지 않게 돼요.',
    helpful: 41,
  },
  {
    id: 'r5',
    name: '정민재',
    rating: 3,
    date: '2026.10.30',
    text: '기능은 좋은데 알림 소리를 더 고를 수 있으면 좋겠어요.',
    helpful: 18,
  },
  {
    id: 'r6',
    name: '한지우',
    rating: 4,
    date: '2026.10.22',
    text: '다크 모드가 눈이 편해요. 위젯 크기가 하나 더 있으면 완벽할 듯.',
    helpful: 23,
  },
  {
    id: 'r7',
    name: '오세린',
    rating: 2,
    date: '2026.10.11',
    text: '백업을 켜는 메뉴를 찾기가 어려웠어요. 설정 안쪽에 숨어 있네요.',
    helpful: 9,
  },
];

/** 스토어 전체 평점 분포(리뷰 수) — 카드는 위 REVIEWS만 보여 준다 */
export const RATING_COUNTS: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 10900, 4: 1000, 3: 300, 2: 120, 1: 80 };

export const APP_FAQ_CATEGORIES: FaqCategory[] = [
  { key: 'start', label: '시작하기' },
  { key: 'price', label: '요금' },
  { key: 'data', label: '데이터' },
];

export const APP_FAQS: FaqItem[] = [
  {
    id: 'devices',
    category: 'start',
    question: '어떤 기기에서 쓸 수 있나요?',
    answer: 'iOS 16, Android 10 이상에서 쓸 수 있어요. 태블릿 전용 화면은 2027년 상반기에 나옵니다.',
  },
  {
    id: 'account',
    category: 'start',
    question: '회원 가입을 해야 하나요?',
    answer: '아니요. 가입 없이 바로 시작할 수 있고, 친구와 함께하기나 백업을 켤 때만 계정을 만들어요.',
  },
  {
    id: 'free',
    category: 'price',
    question: '무료로 어디까지 쓸 수 있나요?',
    answer: '루틴 5개, 위젯, 연속 기록은 평생 무료예요. 루틴 무제한과 리포트는 루티 플러스(월 2,900원)에서 쓸 수 있어요.',
  },
  {
    id: 'refund',
    category: 'price',
    question: '플러스를 해지하면 환불되나요?',
    answer: '결제 후 7일 안에 해지하면 스토어를 통해 전액 환불돼요. 그 뒤에는 남은 기간까지 쓸 수 있어요.',
  },
  {
    id: 'backup',
    category: 'data',
    question: '휴대폰을 바꾸면 기록이 사라지나요?',
    answer: '설정 › 백업에서 암호화 백업을 켜 두면 새 기기에서 그대로 불러올 수 있어요.',
  },
  {
    id: 'export',
    category: 'data',
    question: '기록을 내보낼 수 있나요?',
    answer: '설정 › 데이터 내보내기에서 CSV 파일로 받을 수 있어요. 다른 앱의 기록을 가져오는 것도 돼요.',
  },
];

export const APP_FOOTER: LandingSiteFooterColumn[] = [
  { title: '제품', links: ['기능', '루티 플러스', '위젯 갤러리', '업데이트 소식'] },
  { title: '도움', links: ['고객센터', '사용 가이드', '문의하기'] },
  { title: '회사', links: ['소개', '채용', '보도 자료'] },
];
