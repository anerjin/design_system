/** 아티클 레이아웃(NW-L-ARTICLE) 샘플 데이터 — 글 정보, 목차, 관련 글, 댓글. 편집은 예제가 마운트된 동안만 유지된다. */

import type { BadgeCategory } from '@neowave/core';

/** 글 분류(섹션)마다 분류색 번호 하나 — 글 머리 배지와 관련 글 카드가 같이 쓴다 */
export const ARTICLE_SECTIONS = { '디자인 시스템': 1, 접근성: 2, 엔지니어링: 3 } as const satisfies Record<string, BadgeCategory>;
export type ArticleSection = keyof typeof ARTICLE_SECTIONS;

export const ARTICLE = {
  section: '디자인 시스템',
  title: '움직임에도 문법이 있다',
  dek: '지속 시간 네 단계, 거리 변수 하나, 스프링을 허락하는 자리. 컴포넌트 72종에 같은 모션 언어를 입히면서 NEOWAVE 팀이 정한 규칙과 그 이유를 정리했습니다.',
  author: {
    name: '이서연',
    initials: '서연',
    role: '디자인 엔지니어 · 코어 팀',
    bio: '컴포넌트가 손에 닿는 느낌을 만드는 일을 합니다. 요즘은 CSS만으로 어디까지 움직일 수 있는지 시험하고 있습니다.',
  },
  date: '2026-11-28',
  dateLabel: '2026년 11월 28일',
  readMinutes: 8,
  likes: 128,
  tags: ['디자인 시스템', '모션', '접근성', 'CSS'],
} as const;

export interface TocEntry {
  key: string;
  title: string;
  level: 2 | 3;
}

/** 본문 제목 순서 그대로. key는 본문 제목의 data-toc 값이다 */
export const ARTICLE_TOC: TocEntry[] = [
  { key: 'intro', title: '움직임에도 문법이 필요하다', level: 2 },
  { key: 'timing', title: '시간은 네 단계면 충분하다', level: 2 },
  { key: 'timing-duration', title: '지속 시간 토큰', level: 3 },
  { key: 'timing-easing', title: '들어올 때와 나갈 때', level: 3 },
  { key: 'distance', title: '거리는 변수 하나로 곱한다', level: 2 },
  { key: 'spring', title: '스프링은 transform에만', level: 2 },
  { key: 'reduced', title: '동작 줄이기는 ‘끄기’가 아니다', level: 2 },
  { key: 'adopt', title: '팀에 들이는 순서', level: 2 },
];

export interface DurationRow {
  token: string;
  value: string;
  usage: string;
}

export const DURATION_ROWS: DurationRow[] = [
  { token: '--nw-duration-instant', value: '0.12s', usage: '퇴장, 툴팁 닫힘' },
  { token: '--nw-duration-fast', value: '0.2s', usage: 'hover·press, 메뉴 진입' },
  { token: '--nw-duration-base', value: '0.3s', usage: '팝오버, 체크, 높이 변화' },
  { token: '--nw-duration-slow', value: '0.45s', usage: '모달·드로어·토스트 진입' },
];

export const CODE_SAMPLE = {
  file: 'popover.css',
  language: 'CSS',
  source: `.nw-popover {
  /* 닫힌 상태: 투명하고, 조금 작고, 조금 아래 */
  opacity: 0;
  scale: calc(1 - var(--nw-motion) * 0.1);
  translate: 0 calc(var(--nw-motion) * var(--nw-shift-sm));
  transition:
    opacity var(--nw-transition-instant),
    scale var(--nw-transition-instant),
    translate var(--nw-transition-instant);
}

.nw-popover:popover-open {
  opacity: 1;
  scale: 1;
  translate: 0;
  transition:
    opacity var(--nw-transition-base),
    scale var(--nw-spring-pop),
    translate var(--nw-spring-pop);
}`,
};

export type RelatedArt = 'ring' | 'grid' | 'tones';

export interface RelatedPost {
  id: string;
  section: ArticleSection;
  title: string;
  minutes: number;
  date: string;
  art: RelatedArt;
}

export const RELATED_POSTS: RelatedPost[] = [
  { id: 'focus-ring', section: '접근성', title: '포커스 링은 왜 사라지면 안 될까', minutes: 6, date: '11월 14일', art: 'ring' },
  { id: 'container-query', section: '엔지니어링', title: '컨테이너 쿼리로 어디서나 맞는 카드 만들기', minutes: 11, date: '10월 30일', art: 'grid' },
  { id: 'gray-scale', section: '디자인 시스템', title: '회색 네 단계로 다크 모드 설계하기', minutes: 7, date: '10월 9일', art: 'tones' },
];

export interface ArticleComment {
  id: string;
  name: string;
  initials: string;
  time: string;
  text: string;
  likes: number;
  liked: boolean;
  author?: boolean;
  mine?: boolean;
  /** 방금 단 댓글 — 들어오는 애니메이션을 한 번 보여 준다 */
  fresh?: boolean;
}

export const ME = { name: '정하린', initials: '하린' } as const;

export const COMMENT_MAX = 500;

export const INITIAL_COMMENTS: ArticleComment[] = [
  {
    id: 'c-1',
    name: '박지훈',
    initials: '지훈',
    time: '2시간 전',
    text: '퇴장을 instant로 통일한 부분이 특히 와닿네요. 저희 팀도 모달 닫힘이 늘 굼떠 보였는데, 진입과 같은 시간을 쓰고 있었던 게 이유였습니다.',
    likes: 12,
    liked: false,
  },
  {
    id: 'c-2',
    name: '이서연',
    initials: '서연',
    time: '4시간 전',
    text: '@최수빈 지원하지 않는 브라우저에서는 scroll 이벤트와 requestAnimationFrame으로 같은 값을 계산해 넣습니다. 다음 글에서 자세히 다뤄 볼게요!',
    likes: 5,
    liked: false,
    author: true,
  },
  {
    id: 'c-3',
    name: '최수빈',
    initials: '수빈',
    time: '5시간 전',
    text: '--nw-motion 하나로 줄어든 모션을 처리하는 방식이 깔끔합니다. 스크롤 연동 애니메이션은 지원하지 않는 브라우저에서 어떻게 대체하셨는지도 궁금해요.',
    likes: 8,
    liked: true,
  },
  {
    id: 'c-4',
    name: '김도윤',
    initials: '도윤',
    time: '어제',
    text: '표 1을 팀 위키에 그대로 옮겨 두었습니다. 작은 요소일수록 짧게, 큰 면일수록 길게 — 기준이 분명해서 리뷰가 훨씬 빨라졌어요.',
    likes: 3,
    liked: false,
  },
];
