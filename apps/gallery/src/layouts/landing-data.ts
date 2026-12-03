import type { IconName } from '@neowave/core';

/* Sample content for the 랜딩 페이지 layout (NW-L-LANDING). "릴레이" is a fictional Korean SaaS. */

export type LandingSectionId = 'features' | 'pricing' | 'customers' | 'faq';

export const landingSections: { id: LandingSectionId; label: string }[] = [
  { id: 'features', label: '기능' },
  { id: 'pricing', label: '요금제' },
  { id: 'customers', label: '고객 사례' },
  { id: 'faq', label: '자주 묻는 질문' },
];

export const landingHeadlineWords = ['한곳에서', '끊김 없이', 'AI와 함께'];

/** Text logos for the marquee — each has its own glyph shape and type treatment. */
export const landingLogos: { name: string; shape: 'circle' | 'triangle' | 'square' | 'diamond' | 'half' | 'dots' | 'ring' | 'bars'; style: 'sans' | 'caps' | 'mono' | 'light' }[] = [
  { name: '한빛랩스', shape: 'circle', style: 'sans' },
  { name: 'NORTHPEAK', shape: 'triangle', style: 'caps' },
  { name: '도담페이', shape: 'square', style: 'sans' },
  { name: 'kite&co', shape: 'diamond', style: 'mono' },
  { name: '새벽배송', shape: 'half', style: 'light' },
  { name: 'PIXELHAUS', shape: 'dots', style: 'caps' },
  { name: '온결헬스', shape: 'ring', style: 'sans' },
  { name: 'maple.ai', shape: 'bars', style: 'mono' },
];

export const landingFeatureHighlights: {
  id: string;
  icon: IconName;
  title: string;
  body: string;
  visual: 'summary' | 'chart';
}[] = [
  {
    id: 'summary',
    icon: 'sparkles',
    title: 'AI 회의 요약',
    body: '녹음 파일이나 메모를 올리면 결정 사항·담당자·마감일을 골라 정리해요. 한국어 회의에 맞춰 학습했어요.',
    visual: 'summary',
  },
  {
    id: 'report',
    icon: 'chart-line',
    title: '주간 보고 자동 작성',
    body: '이번 주에 끝낸 일과 막힌 일을 모아 금요일 아침마다 보고서 초안을 만들어 둡니다.',
    visual: 'chart',
  },
];

export const landingFeatureCards: { id: string; icon: IconName; title: string; body: string }[] = [
  {
    id: 'assign',
    icon: 'square-check',
    title: '결정이 바로 할 일로',
    body: '요약에서 한 번 눌러 할 일을 만들고, 회의에 있던 사람에게 자동으로 배정해요.',
  },
  {
    id: 'together',
    icon: 'layers',
    title: '문서·보드·일정을 한곳에',
    body: '기획 문서와 스프린트 보드, 팀 일정이 서로 연결돼 맥락을 잃지 않아요.',
  },
];

export const landingFeatureExtras: { icon: IconName; title: string; body: string }[] = [
  { icon: 'puzzle', title: '40여 개 도구 연동', body: '메신저·캘린더·이슈 트래커와 2분 만에 연결' },
  { icon: 'lock', title: '엔터프라이즈 보안', body: 'SSO, 감사 로그, 국내 리전 데이터 보관' },
  { icon: 'monitor-smartphone', title: '어디서나 같은 화면', body: '웹·데스크톱·모바일 앱이 실시간 동기화' },
  { icon: 'globe', title: '한국어 우선 AI', body: '존댓말·업계 용어까지 자연스럽게 정리' },
];

/** Weekly throughput for the report card's mini chart (0–100). */
export const landingReportBars = [38, 52, 46, 64, 58, 76, 88];

export type LandingPlanId = 'starter' | 'team' | 'business';

export const landingPlans: {
  id: LandingPlanId;
  name: string;
  summary: string;
  monthly: number;
  unit: string;
  cta: string;
  featured?: boolean;
  features: string[];
}[] = [
  {
    id: 'starter',
    name: '스타터',
    summary: '작은 팀이 가볍게 시작할 때',
    monthly: 0,
    unit: '/ 영구 무료',
    cta: '무료로 시작',
    features: ['멤버 5명까지', '프로젝트 3개', 'AI 회의 요약 월 10회', '기본 연동 5개'],
  },
  {
    id: 'team',
    name: '팀',
    summary: '성장하는 팀의 모든 협업',
    monthly: 12000,
    unit: '/ 멤버·월',
    cta: '14일 무료 체험',
    featured: true,
    features: ['멤버·프로젝트 무제한', 'AI 회의 요약 무제한', '주간 보고 자동 작성', '모든 연동 40여 개', '게스트 10명 무료'],
  },
  {
    id: 'business',
    name: '비즈니스',
    summary: '보안과 관리가 중요한 조직',
    monthly: 22000,
    unit: '/ 멤버·월',
    cta: '도입 상담 신청',
    features: ['팀 요금제의 모든 기능', 'SSO·SCIM 계정 관리', '감사 로그 1년 보관', '국내 리전 전용 저장소', '전담 매니저 배정'],
  },
];

/** Yearly billing discount (20%). */
export const LANDING_YEARLY_RATE = 0.8;

export const landingStats: { value: number; suffix: string; label: string; fraction?: boolean }[] = [
  { value: 4200, suffix: '+', label: '릴레이로 일하는 팀' },
  { value: 6.5, suffix: '시간', label: '팀원 한 명이 매주 아끼는 시간', fraction: true },
  { value: 98, suffix: '%', label: '1년 뒤에도 계속 쓰는 팀' },
];

export const landingTestimonials: {
  quote: string;
  name: string;
  role: string;
  company: string;
  result: string;
}[] = [
  {
    quote: '월요일 회의가 끝나면 할 일이 이미 보드에 올라가 있어요. 회의록 정리하던 시간이 통째로 사라졌습니다.',
    name: '김하린',
    role: '프로덕트 매니저',
    company: '도담페이',
    result: '회의록 정리 시간 80% 감소',
  },
  {
    quote: '주간 보고를 쓰느라 금요일 오후를 날리던 리드들이 가장 먼저 반겼어요. 이제는 초안을 고치기만 합니다.',
    name: '박준호',
    role: '운영 리드',
    company: '새벽배송',
    result: '주간 보고 3시간 → 20분',
  },
  {
    quote: '도입 첫 주에 40명이 전부 넘어왔어요. 따로 교육을 하지 않아도 될 만큼 익숙한 화면이라 가능했죠.',
    name: '이서윤',
    role: 'CTO',
    company: '한빛랩스',
    result: '40명 전환까지 1주',
  },
];

export const landingFaq: { id: string; title: string; content: string }[] = [
  {
    id: 'trial',
    title: '무료 체험이 끝나면 자동으로 결제되나요?',
    content:
      '아니요. 체험이 끝나기 3일 전에 메일로 알려 드리고, 결제 수단을 직접 등록한 경우에만 유료 요금제로 바뀝니다. 등록하지 않으면 스타터 요금제로 계속 쓸 수 있어요.',
  },
  {
    id: 'seats',
    title: '요금은 멤버 수대로 계산되나요?',
    content:
      '팀·비즈니스 요금제는 그달에 활동한 멤버 수만큼만 청구합니다. 외부 협력사 같은 게스트는 10명까지 무료로 초대할 수 있어요.',
  },
  {
    id: 'data',
    title: '회의 녹음과 문서는 어디에 저장되나요?',
    content:
      '모든 데이터는 국내 리전에 암호화해 보관하고, 고객 데이터를 AI 학습에 쓰지 않습니다. 비즈니스 요금제는 전용 저장소와 감사 로그를 제공해요.',
  },
  {
    id: 'migration',
    title: '지금 쓰는 도구에서 데이터를 옮길 수 있나요?',
    content:
      'CSV·마크다운 파일과 주요 이슈 트래커에서 바로 가져올 수 있어요. 비즈니스 요금제는 전담 매니저가 이전 작업을 함께 진행합니다.',
  },
  {
    id: 'yearly',
    title: '연간 결제 중에 멤버가 늘어나면 어떻게 되나요?',
    content: '늘어난 멤버만큼 남은 기간에 비례해 다음 달에 정산합니다. 멤버가 줄면 남은 금액은 크레딧으로 돌려 드려요.',
  },
  {
    id: 'invoice',
    title: '세금계산서를 발행할 수 있나요?',
    content: '네. 결제 설정에서 사업자 정보를 등록하면 결제할 때마다 전자세금계산서가 자동으로 발행됩니다.',
  },
];

/** Footer link columns. `section` links jump inside the page; the rest are not part of the demo. */
export const landingFooterColumns: { title: string; links: { label: string; section?: LandingSectionId }[] }[] = [
  {
    title: '제품',
    links: [
      { label: '기능', section: 'features' },
      { label: '요금제', section: 'pricing' },
      { label: '고객 사례', section: 'customers' },
      { label: '업데이트 소식' },
    ],
  },
  {
    title: '회사',
    links: [{ label: '회사 소개' }, { label: '채용' }, { label: '블로그' }, { label: '보도 자료' }],
  },
  {
    title: '지원',
    links: [{ label: '도움말 센터' }, { label: '자주 묻는 질문', section: 'faq' }, { label: 'API 문서' }, { label: '서비스 상태' }],
  },
];
