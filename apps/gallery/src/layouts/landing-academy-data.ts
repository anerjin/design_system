import type { IconName } from '@neowave/core';
import type { LandingSiteFooterColumn, LandingSiteLink, LandingStatItem } from './landing-site';
import type { ThumbTone } from './thumb-art';

/*
 * NW-L-LANDING-ACADEMY 데모 데이터 — 개발 교육 브랜드 ‘리얼코드’(가상). 사람 · 회사 · 수치는 모두 지어낸 것이다.
 */

export const ACADEMY_PAGE_ID = 'NW-L-LANDING-ACADEMY';

export const ACADEMY_SECTIONS: LandingSiteLink[] = [
  { id: 'start', label: '시작하기' },
  { id: 'skills', label: '스킬' },
  { id: 'paths', label: '학습 지도' },
  { id: 'cohort', label: '기수 강의' },
];

export const ACADEMY_INSTRUCTOR = '한도윤';

export const HERO_STATS: LandingStatItem[] = [
  { value: 135600, suffix: '+', label: '배우는 개발자' },
  { value: 13500, suffix: '+', label: '기수 과정 수료' },
  { value: 27, label: '무료 스킬' },
];

export const STATEMENT = [
  '많은 사람이 AI가 소프트웨어 개발의 규칙을 새로 쓰고 있다고 생각합니다. 코드는 값싸졌고, 학문으로서의 소프트웨어 엔지니어링은 끝났다고요.',
  '코딩 에이전트는 어떤 사람보다 빨리 코드를 내보냅니다. 하지만 세심한 안내가 없으면 코드베이스를 망가뜨리죠. 코드베이스가 나빠질수록 AI도 더 못해집니다. 악순환이에요.',
  '에이전트가 좋아하는 코드베이스를 설계할 수 있다면 이 새 시대의 보상을 거둘 수 있습니다. 리얼코드는 자기가 내보내는 코드를 아끼는 모든 사람을 위한 곳이에요.',
];

export interface SkillGroup {
  id: string;
  title: string;
  description: string;
  commands: string[];
  /** 처음 써 볼 명령 — 묶음 아래 줄 버튼 */
  start: string;
  /** 대부분 여기서 시작한다 — 아래 줄 버튼을 강조 */
  featured?: boolean;
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'setup',
    title: '시작하기',
    description: '한 번 설정하고, 그다음 길을 찾으세요.',
    commands: ['/setup-realcode', '/ask-doyun'],
    start: '/setup-realcode',
    featured: true,
  },
  {
    id: 'main',
    title: '메인 흐름',
    description: '아이디어에서 배포까지의 척추, 순서대로.',
    commands: ['/interview', '/to-spec', '/to-tickets', '/implement', '/code-review', '/retro'],
    start: '/interview',
  },
  {
    id: 'shaping',
    title: '다듬기',
    description: '열린 질문을 탐색해 흐름에 넣을 결정과 답을 만듭니다.',
    commands: ['/explore', '/prototype', '/research'],
    start: '/explore',
  },
  {
    id: 'engineering',
    title: '엔지니어링',
    description: '코드베이스와 이슈 목록을 건강하게 지키고, 흐름에 넣을 일을 만듭니다.',
    commands: ['/improve-architecture', '/diagnose-bugs', '/triage', '/scaffold', '/implement-spec'],
    start: '/improve-architecture',
  },
  {
    id: 'productivity',
    title: '생산성 스킬',
    description: '코드가 아니라 사람을 위한 흐름이에요.',
    commands: ['/question-me', '/handoff', '/to-survey', '/teach', '/recap', '/write-for-agents'],
    start: '/question-me',
  },
  {
    id: 'reference',
    title: '참고 스킬',
    description: '다른 스킬이 불러 쓰거나 인용하는 재사용 층.',
    commands: ['/pr', '/codebase-design', '/domain-model', '/questioning', '/tdd'],
    start: '/pr',
  },
];

export const SKILL_COUNT = 27;

export type ContentKind = 'article' | 'video';

export const KIND_LABEL: Record<ContentKind, string> = {
  article: '글',
  video: '영상',
};

export interface PathLink {
  kind: ContentKind;
  title: string;
}

export interface LearningPath {
  id: string;
  tag: string;
  question: string;
  more: string;
  links: PathLink[];
}

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'llm',
    tag: 'LLM의 생각 배우기',
    question: '모델에 프롬프트를 넣으면 실제로 무슨 일이 일어날까요?',
    more: 'LLM이 생각하는 방식 더 보기',
    links: [
      { kind: 'article', title: 'LLM이란 무엇인가요?' },
      { kind: 'video', title: '컨텍스트 창이란 무엇인가요?' },
      { kind: 'video', title: '토큰이란 무엇인가요?' },
    ],
  },
  {
    id: 'agent',
    tag: '에이전트 설정',
    question: '내가 일하는 방식대로 움직이게 하려면?',
    more: '에이전트 설정하는 법 더 보기',
    links: [
      { kind: 'article', title: 'AGENTS.md 완전 가이드' },
      { kind: 'article', title: '계획 모드 입문' },
      { kind: 'video', title: '/init은 돌리지 마세요' },
    ],
  },
  {
    id: 'ship',
    tag: '탄탄한 코드 내보내기',
    question: '내 이름을 걸 수 있는 코드를 내보내려면?',
    more: '탄탄한 코드 내보내기 더 보기',
    links: [
      { kind: 'video', title: '에이전트가 TDD를 잘하게 만드는 스킬' },
      { kind: 'article', title: '/improve-architecture 스킬 소개' },
      { kind: 'video', title: '타입스크립트 프로젝트의 AI 코딩 피드백 루프' },
    ],
  },
  {
    id: 'factory',
    tag: '소프트웨어 공장 만들기',
    question: '에이전트를 혼자 얼마나 오래 돌려도 될까요?',
    more: '무인으로 돌리는 에이전트 더 보기',
    links: [
      { kind: 'article', title: '무인 루프 시작하기' },
      { kind: 'article', title: '자리를 비운 사이 에이전트 지켜보기' },
      { kind: 'article', title: '무인 AI 코딩 팁 11가지' },
    ],
  },
];

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
}

export const TESTIMONIALS: Testimonial[] = [
  { quote: '도윤 님은 제가 아는 가장 뛰어난 개발 교육자예요.', name: '정하람', role: '클라우드 플랫폼 CTO' },
  { quote: '회사마다 도윤 님 같은 사람이 한 명씩 있어야 해요.', name: '윤서진', role: '오픈 소스 UI 라이브러리 메인테이너' },
  {
    quote: '지금 이 혼란에 구조를 세워 주는 방식이 정말 좋아요. 진짜 교육자예요.',
    name: '김태오',
    role: '코딩 에이전트 개발자',
  },
];

export interface ClientLogo {
  name: string;
  icon: IconName;
}

export const CLIENT_LOGOS: ClientLogo[] = [
  { name: '누리클라우드', icon: 'layers' },
  { name: '바른디자인', icon: 'pen-tool' },
  { name: '한결커머스', icon: 'shopping-bag' },
  { name: '모아페이', icon: 'credit-card' },
  { name: '새빛통신', icon: 'zap' },
  { name: '다온뱅크', icon: 'landmark' },
  { name: '이음모빌리티', icon: 'car' },
  { name: '소리미디어', icon: 'music' },
  { name: '온길물류', icon: 'truck' },
  { name: '푸른헬스', icon: 'heart-pulse' },
  { name: '초록팜', icon: 'leaf' },
  { name: '길잡이지도', icon: 'compass' },
];

export interface Post {
  id: string;
  kind: ContentKind;
  title: string;
  tone: ThumbTone;
}

export const POSTS: Post[] = [
  { id: 'p1', kind: 'video', title: '스킬 변경 기록: 공통 언어 → /interview', tone: 1 },
  { id: 'p2', kind: 'video', title: '‘질문 폭격’ 스킬이 퍼진 이유', tone: 3 },
  { id: 'p3', kind: 'video', title: '코딩 에이전트로 실제 기능 만들기: 모든 단계 설명', tone: 2 },
  { id: 'p4', kind: 'article', title: '예광탄 개발: AI 군더더기를 잡는 법', tone: 4 },
  { id: 'p5', kind: 'video', title: 'AI 에이전트가 좋아하는 코드베이스 만드는 법', tone: 2 },
  { id: 'p6', kind: 'video', title: '/question-me를 쓸 때 흔히 하는 실수 9가지', tone: 1 },
];

export const ACADEMY_FOOTER: LandingSiteFooterColumn[] = [
  {
    title: '배우기',
    links: ['AI 코딩 집중 과정', 'AI SDK 집중 과정', 'LLM 기초', 'AI 코딩 사전', 'AI 엔지니어 로드맵', 'AI SDK 따라 하기', 'MCP 따라 하기'],
  },
  {
    title: '기수 강의',
    links: [
      '진짜 엔지니어를 위한 소프트웨어 공장',
      '진짜 엔지니어를 위한 AI 코딩',
      '진짜 엔지니어를 위한 코딩 에이전트',
      '타입스크립트로 나만의 AI 비서 만들기',
      '타입스크립트로 딥서치 만들기',
    ],
  },
  { title: '계정', links: ['로그인 / 가입'] },
  { title: '에이전트', links: ['developers', 'api', 'sitemap.md', 'llms.txt', 'skills.md', 'rss.xml'], mono: true },
];

export const FOOTER_LINKS = ['전체 보기', '스킬', '무료 강의', '사전', '자주 묻는 질문', '교육 파트너', '문의', '약관'];
