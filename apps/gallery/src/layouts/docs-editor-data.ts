import type { BadgeCategory, Color, IconName } from '@neowave/core';

/* 문서 편집기(DocsEditorLayout) 예제 데이터. 편집 내용은 예제가 마운트된 동안만 유지된다. */

export type DocsBlockType = 'h1' | 'h2' | 'h3' | 'p' | 'todo' | 'bullet' | 'quote' | 'code' | 'callout' | 'divider';
export type DocsCover = 'waves' | 'grid' | 'dots' | 'stripes';

export interface DocsBlock {
  id: string;
  type: DocsBlockType;
  text: string;
  checked?: boolean;
}

export interface DocsPage {
  id: string;
  title: string;
  icon: IconName;
  parentId: string | null;
  favorite: boolean;
  cover: DocsCover | null;
  author: string;
  createdAt: string;
  updatedAt: number;
  blocks: DocsBlock[];
}

export interface DocsMember {
  id: string;
  name: string;
  initials: string;
  color: Color;
  /** 함께 편집하는 사람의 표시 색(블록 옆 '보고 있음' 테두리) — 분류색 번호 */
  category: BadgeCategory;
  role: string;
  online: boolean;
}

export interface DocsReply {
  id: string;
  author: string;
  text: string;
  at: number;
}

export interface DocsThread {
  id: string;
  pageId: string;
  blockId: string | null;
  quote: string;
  author: string;
  text: string;
  at: number;
  replies: DocsReply[];
}

export const DOCS_ME = 'jiwoo';

export const docsMembers: DocsMember[] = [
  { id: 'jiwoo', name: '김지우', initials: 'JW', color: 'primary', category: 1, role: '디자인 시스템 리드', online: true },
  { id: 'seojun', name: '이서준', initials: 'SJ', color: 'neutral', category: 3, role: '프론트엔드 엔지니어', online: true },
  { id: 'harin', name: '박하린', initials: 'HR', color: 'secondary', category: 4, role: 'UX 리서처', online: true },
  { id: 'yuna', name: '최유나', initials: 'YN', color: 'accent', category: 5, role: '접근성 담당', online: false },
];

export const docsMember = (id: string) => docsMembers.find((member) => member.id === id) ?? docsMembers[0];

export const docsBlockLabels: Record<DocsBlockType, string> = {
  h1: '제목 1',
  h2: '제목 2',
  h3: '제목 3',
  p: '텍스트',
  todo: '할 일 목록',
  bullet: '글머리 기호 목록',
  quote: '인용',
  code: '코드',
  callout: '콜아웃',
  divider: '구분선',
};

export const docsBlockIcons: Record<DocsBlockType, IconName> = {
  h1: 'heading',
  h2: 'heading',
  h3: 'heading',
  p: 'type',
  todo: 'square-check',
  bullet: 'list',
  quote: 'quote',
  code: 'code-xml',
  callout: 'lightbulb',
  divider: 'minus',
};

export const docsCovers: { id: DocsCover; label: string }[] = [
  { id: 'waves', label: '물결' },
  { id: 'grid', label: '격자' },
  { id: 'dots', label: '점' },
  { id: 'stripes', label: '사선' },
];

const MINUTE = 60_000;
const now = Date.now();
let seed = 0;
const b = (type: DocsBlockType, text = '', checked?: boolean): DocsBlock => ({
  id: `seed-${++seed}`,
  type,
  text,
  ...(type === 'todo' ? { checked: Boolean(checked) } : {}),
});

const motionBlocks: DocsBlock[] = [
  b('callout', '이 문서는 NEOWAVE 3.2 기준입니다. 새 컴포넌트를 만들기 전에 먼저 읽어 주세요.'),
  b('h1', '원칙'),
  b(
    'p',
    '움직임은 장식이 아니라 상태 변화를 설명하는 도구입니다. 무엇이 바뀌었는지, 어디에서 왔는지 사용자가 알 수 있을 때만 움직입니다.',
  ),
  b('bullet', '진입은 ease-out, 퇴장은 진입보다 짧게'),
  b('bullet', '스프링은 transform(scale·rotate·translate)에만'),
  b('bullet', '이동 거리와 시작 scale에는 항상 --nw-motion을 곱한다'),
  b('h2', '지속 시간'),
  b(
    'p',
    '자주 일어나는 상호작용일수록 짧게 둡니다. hover와 누름은 0.2초, 팝오버와 체크는 0.3초, 모달과 서랍은 0.45초입니다.',
  ),
  b('code', '.nw-popover {\n  transition:\n    opacity var(--nw-transition-fast),\n    scale var(--nw-spring-pop);\n}'),
  b('h2', '줄인 모션'),
  b(
    'quote',
    '움직임을 줄여 달라는 설정은 “움직임 없음”이 아니라 “이동 없음”입니다. 색과 투명도의 변화는 그대로 남깁니다.',
  ),
  b(
    'p',
    '무한 반복 애니메이션은 느린 투명도 펄스로 바꿉니다. 스피너가 멈춰 보이면 사용자는 앱이 멈췄다고 생각합니다.',
  ),
  b('divider'),
  b('h2', '출시 전 점검'),
  b('todo', '모든 진입 애니메이션에 @starting-style 적용', true),
  b('todo', 'reduced motion에서 이동 거리 0 확인', true),
  b('todo', '다크 테마에서 그림자 대비 확인'),
  b('todo', '스크린리더로 상태 변화 안내 확인'),
  b('h3', '참고 자료'),
  b('p', 'Animate UI의 수치와 관례를 참고했습니다. 코드는 가져오지 않습니다.'),
];

export const initialDocsPages: DocsPage[] = [
  {
    id: 'home',
    title: '팀 홈',
    icon: 'house',
    parentId: null,
    favorite: true,
    cover: 'grid',
    author: 'jiwoo',
    createdAt: '2026년 3월 2일',
    updatedAt: now - 3 * 24 * 60 * MINUTE,
    blocks: [
      b('callout', '제품팀 위키에 오신 것을 환영합니다. 왼쪽 목록에서 문서를 고르거나 새 페이지를 만들어 보세요.'),
      b('h1', '이번 주 우선순위'),
      b('todo', '3.2 출시 체크리스트 마무리', true),
      b('todo', '모션 가이드라인 리뷰 반영'),
      b('todo', '접근성 점검 일정 확정'),
      b('h2', '자주 찾는 문서'),
      b('bullet', '디자인 시스템 › 모션 가이드라인'),
      b('bullet', '2027 제품 로드맵 › 1분기 목표'),
      b('bullet', '회의록 › 12월 1주 주간 회의'),
    ],
  },
  {
    id: 'roadmap',
    title: '2027 제품 로드맵',
    icon: 'flag',
    parentId: null,
    favorite: false,
    cover: 'stripes',
    author: 'harin',
    createdAt: '2026년 10월 14일',
    updatedAt: now - 26 * 60 * MINUTE,
    blocks: [
      b('p', '2027년에는 협업 기능과 접근성을 가장 먼저 다룹니다. 분기별 목표는 하위 페이지에 정리합니다.'),
      b('h1', '세 가지 방향'),
      b('bullet', '실시간 공동 편집과 댓글'),
      b('bullet', '모든 컴포넌트의 WCAG 2.2 AA 충족'),
      b('bullet', '디자인 토큰 자동 배포'),
    ],
  },
  {
    id: 'q1',
    title: '1분기 목표',
    icon: 'trending-up',
    parentId: 'roadmap',
    favorite: false,
    cover: null,
    author: 'harin',
    createdAt: '2026년 11월 3일',
    updatedAt: now - 2 * 24 * 60 * MINUTE,
    blocks: [
      b('h2', '핵심 지표'),
      b('bullet', '주간 활성 편집자 1,200명'),
      b('bullet', '문서 첫 저장까지 30초 이내'),
      b('todo', '지표 대시보드 연결'),
    ],
  },
  {
    id: 'launch',
    title: '3.2 출시 체크리스트',
    icon: 'rocket',
    parentId: 'roadmap',
    favorite: true,
    cover: null,
    author: 'seojun',
    createdAt: '2026년 11월 20일',
    updatedAt: now - 48 * MINUTE,
    blocks: [
      b('todo', '변경 로그 작성', true),
      b('todo', 'Storybook 배포', true),
      b('todo', '갤러리 레이아웃 11종 검수'),
      b('todo', '패키지 3.2.0 배포'),
      b('callout', '배포는 12월 9일 화요일 오전 10시입니다.'),
    ],
  },
  {
    id: 'system',
    title: '디자인 시스템',
    icon: 'palette',
    parentId: null,
    favorite: false,
    cover: 'dots',
    author: 'jiwoo',
    createdAt: '2026년 1월 8일',
    updatedAt: now - 5 * 24 * 60 * MINUTE,
    blocks: [
      b('p', 'NEOWAVE의 토큰, 컴포넌트, 모션 규칙을 정리한 공간입니다.'),
      b('h2', '구성'),
      b('bullet', '컬러 토큰 — 회색조와 상태 4색'),
      b('bullet', '모션 가이드라인 — 지속 시간, 스프링, 줄인 모션'),
    ],
  },
  {
    id: 'tokens',
    title: '컬러 토큰',
    icon: 'layers',
    parentId: 'system',
    favorite: false,
    cover: null,
    author: 'jiwoo',
    createdAt: '2026년 1월 9일',
    updatedAt: now - 9 * 24 * 60 * MINUTE,
    blocks: [
      b('p', '색은 역할 이름으로 씁니다. 값이 아니라 의미를 고릅니다.'),
      b('code', 'color: var(--nw-ink-muted);\nbackground: var(--nw-elevated);'),
      b('quote', '유채색은 상태 4색뿐입니다. 나머지는 모두 회색조입니다.'),
    ],
  },
  {
    id: 'motion',
    title: '모션 가이드라인',
    icon: 'sparkles',
    parentId: 'system',
    favorite: true,
    cover: 'waves',
    author: 'jiwoo',
    createdAt: '2026년 9월 18일',
    updatedAt: now - 12 * MINUTE,
    blocks: motionBlocks,
  },
  {
    id: 'meetings',
    title: '회의록',
    icon: 'calendar',
    parentId: null,
    favorite: false,
    cover: null,
    author: 'yuna',
    createdAt: '2026년 2월 1일',
    updatedAt: now - 4 * 24 * 60 * MINUTE,
    blocks: [b('p', '주간 회의와 회고 기록을 모읍니다.')],
  },
  {
    id: 'weekly',
    title: '12월 1주 주간 회의',
    icon: 'users',
    parentId: 'meetings',
    favorite: false,
    cover: null,
    author: 'yuna',
    createdAt: '2026년 12월 1일',
    updatedAt: now - 3 * 24 * 60 * MINUTE,
    blocks: [
      b('h2', '결정 사항'),
      b('bullet', '모달 진입 시간은 사용성 테스트 후 확정'),
      b('bullet', '다크 테마 그림자 토큰 재검토'),
      b('h2', '다음 할 일'),
      b('todo', '테스트 참가자 8명 모집'),
    ],
  },
  {
    id: 'retro',
    title: '11월 회고',
    icon: 'message-circle',
    parentId: 'meetings',
    favorite: false,
    cover: null,
    author: 'harin',
    createdAt: '2026년 11월 28일',
    updatedAt: now - 6 * 24 * 60 * MINUTE,
    blocks: [b('quote', '리뷰가 빨라졌다는 의견이 가장 많았습니다.'), b('p', '다음 달에는 문서 템플릿을 정리합니다.')],
  },
  {
    id: 'onboarding',
    title: '온보딩 가이드',
    icon: 'book-open',
    parentId: null,
    favorite: false,
    cover: null,
    author: 'seojun',
    createdAt: '2026년 4월 12일',
    updatedAt: now - 20 * 24 * 60 * MINUTE,
    blocks: [
      b('h2', '첫 주에 할 일'),
      b('todo', '저장소 권한 요청'),
      b('todo', '갤러리 실행해 보기'),
      b('todo', '모션 가이드라인 읽기'),
    ],
  },
];

const motionBlock = (index: number) => motionBlocks[index].id;

export const initialDocsThreads: DocsThread[] = [
  {
    id: 'thread-1',
    pageId: 'motion',
    blockId: motionBlock(7),
    quote: '모달과 서랍은 0.45초입니다.',
    author: 'seojun',
    text: '모달 0.45초는 조금 길게 느껴져요. 0.35초로 한 번 테스트해 볼까요?',
    at: now - 95 * MINUTE,
    replies: [
      {
        id: 'reply-1',
        author: 'harin',
        text: '다음 주 사용성 테스트에 두 값을 같이 넣어 보겠습니다.',
        at: now - 70 * MINUTE,
      },
    ],
  },
  {
    id: 'thread-2',
    pageId: 'motion',
    blockId: motionBlock(10),
    quote: '“움직임 없음”이 아니라 “이동 없음”',
    author: 'yuna',
    text: '이 문장 좋네요. 접근성 가이드에도 그대로 옮겨도 될까요?',
    at: now - 32 * MINUTE,
    replies: [],
  },
  {
    id: 'thread-3',
    pageId: 'launch',
    blockId: null,
    quote: '',
    author: 'jiwoo',
    text: '레이아웃 검수는 목요일까지 끝내 주세요.',
    at: now - 3 * 60 * MINUTE,
    replies: [],
  },
];

/** 다른 사람이 보고 있는 블록 (실시간 공동 편집 흉내) */
export const initialDocsPresence: Record<string, string> = { [motionBlock(8)]: 'seojun' };
