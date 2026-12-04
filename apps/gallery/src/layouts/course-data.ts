import type { IconName } from '@neowave/core';

/* 온라인 강의(CourseLayout) 예제 데이터. 진도·노트·질문은 예제가 마운트된 동안만 유지된다. */

export type CourseLessonKind = 'video' | 'reading' | 'quiz';
export type CourseMotif = 'intro' | 'color' | 'spacing' | 'type' | 'motion' | 'component' | 'code';

export interface CourseChapter {
  at: number;
  title: string;
  motif: CourseMotif;
  captions: string[];
}

export interface CourseLesson {
  id: string;
  title: string;
  kind: CourseLessonKind;
  duration: number;
  completed: boolean;
  summary: string;
  goals: string[];
  chapters: CourseChapter[];
  /** 첫 재생에서 불러오기에 실패한다 — 오류 상태 예시 */
  failsOnce?: boolean;
}

export interface CourseSection {
  id: string;
  title: string;
  lessons: CourseLesson[];
}

export interface CourseNote {
  id: string;
  lessonId: string;
  at: number;
  text: string;
  created: number;
}

export interface CourseAnswer {
  id: string;
  author: string;
  initials: string;
  instructor?: boolean;
  text: string;
  at: number;
}

export interface CourseQuestion {
  id: string;
  lessonId: string;
  author: string;
  initials: string;
  title: string;
  body: string;
  at: number;
  votes: number;
  voted: boolean;
  answers: CourseAnswer[];
}

export interface CourseResource {
  id: string;
  name: string;
  kind: 'pdf' | 'fig' | 'zip' | 'link';
  size: string;
  /** 첫 시도에서 실패한다 — 오류 상태 예시 */
  failsOnce?: boolean;
}

export const courseKindIcon: Record<CourseLessonKind, IconName> = {
  video: 'play',
  reading: 'book-open',
  quiz: 'circle-help',
};
export const courseKindLabel: Record<CourseLessonKind, string> = {
  video: '동영상',
  reading: '읽기 자료',
  quiz: '퀴즈',
};

export const courseInfo = {
  title: '실전 디자인 시스템 — 토큰부터 컴포넌트까지',
  instructor: { name: '이하늘', initials: 'HN', title: '시니어 디자인 엔지니어 · NEOWAVE 메인테이너' },
  rating: 4.8,
  reviews: 1_284,
  students: 12_480,
  updated: '2026년 11월',
};

const ch = (at: number, title: string, motif: CourseMotif, captions: string[]): CourseChapter => ({ at, title, motif, captions });
const generic = (title: string, motif: CourseMotif, at: number): CourseChapter =>
  ch(at, title, motif, [
    `이번 장면의 주제는 ‘${title}’입니다.`,
    '먼저 화면에 보이는 예시부터 함께 보죠.',
    '핵심은 값이 아니라 역할로 이름을 붙이는 것입니다.',
    '실습 파일에서 직접 바꿔 보면 차이가 바로 보입니다.',
  ]);
const lesson = (
  id: string,
  title: string,
  kind: CourseLessonKind,
  duration: number,
  completed: boolean,
  motifs: [string, CourseMotif][],
  summary: string,
  goals: string[],
  extra: Partial<CourseLesson> = {},
): CourseLesson => ({
  id,
  title,
  kind,
  duration,
  completed,
  summary,
  goals,
  chapters: motifs.map(([chapterTitle, motif], index) =>
    generic(chapterTitle, motif, Math.round((duration / motifs.length) * index)),
  ),
  ...extra,
});

export const initialCourseSections: CourseSection[] = [
  {
    id: 's1',
    title: '시작하기',
    lessons: [
      lesson('1-1', '강의 소개', 'video', 252, true, [['강의 소개', 'intro'], ['무엇을 만드나', 'component']], '16개의 강의로 작은 디자인 시스템 하나를 처음부터 끝까지 만듭니다.', ['강의 구성 이해하기', '완성본 미리 보기']),
      lesson('1-2', '디자인 시스템이 필요한 순간', 'video', 525, true, [['반복되는 결정', 'intro'], ['비용이 커지는 지점', 'code'], ['작게 시작하기', 'component']], '제품이 자라며 같은 결정을 반복하게 되는 순간을 사례로 살펴봅니다.', ['도입 시점 판단하기', '작게 시작하는 방법']),
      lesson('1-3', '실습 환경 준비', 'reading', 360, true, [['저장소 내려받기', 'code'], ['갤러리 실행하기', 'code']], '실습 저장소를 내려받고 갤러리를 실행합니다.', ['Node 20 설치', '갤러리 실행 확인']),
    ],
  },
  {
    id: 's2',
    title: '디자인 토큰',
    lessons: [
      lesson('2-1', '색을 역할로 나누기', 'video', 680, true, [['값 대신 역할', 'color'], ['바탕과 글자', 'color'], ['다크 테마로 옮기기', 'color']], '색을 값이 아니라 역할 이름으로 다루는 이유와 방법을 배웁니다.', ['역할 기반 색 이름 짓기', '다크 테마 대응']),
      lesson('2-2', '회색조와 상태 4색', 'video', 545, true, [['회색조 단계', 'color'], ['상태색의 쓰임', 'color'], ['대비 점검', 'type']], '회색조 위에 상태 4색만 유채색으로 두는 팔레트를 설계합니다.', ['회색조 10단계', '상태색 대비 확인']),
      {
        id: '2-3',
        title: '간격과 타이포그래피 토큰',
        kind: 'video',
        duration: 760,
        completed: false,
        summary:
          '4px 기준 간격 체계와 타이포그래피 스케일을 토큰으로 정의합니다. 이름을 붙이는 규칙과 컴포넌트에 적용하는 순서까지 함께 다룹니다.',
        goals: ['4px 기준 간격 체계 세우기', '간격 토큰 이름 규칙 정하기', '글자 크기와 줄 높이를 한 쌍으로 묶기', '컴포넌트에 토큰 적용하기'],
        chapters: [
          ch(0, '들어가며', 'intro', ['안녕하세요, 이번 강의에서는 간격과 글자 크기를 다룹니다.', '두 가지 모두 화면의 리듬을 만드는 토큰입니다.']),
          ch(100, '4px 기준 간격', 'spacing', ['간격은 4px을 기준으로 두 배씩 키워 나갑니다.', '4, 8, 12, 16, 24, 32. 이 여섯 단계면 대부분 충분합니다.', '애매한 값이 필요해지면 먼저 디자인을 의심해 보세요.']),
          ch(245, '간격 토큰 이름 짓기', 'spacing', ['이름은 크기가 아니라 쓰임으로 짓습니다.', '예를 들어 space-gutter, space-section처럼요.', '값이 바뀌어도 이름은 그대로 남습니다.']),
          ch(450, '타이포그래피 스케일', 'type', ['글자 크기는 줄 높이와 한 쌍으로 정의합니다.', 'text-sm에는 text-sm-leading이 따라옵니다.', '본문은 16px, 보조 글자는 14px에서 시작합니다.']),
          ch(620, '컴포넌트에 적용하기', 'component', ['이제 버튼에 토큰을 적용해 보겠습니다.', '높이, 안쪽 여백, 글자 크기가 모두 토큰에서 옵니다.', '다음 강의에서는 퀴즈로 정리해 봅니다.']),
        ],
      },
      lesson('2-4', '토큰 퀴즈', 'quiz', 300, false, [['퀴즈 안내', 'type'], ['정답 풀이', 'color']], '디자인 토큰 단원을 5문제로 정리합니다.', ['역할 이름 고르기', '간격 단계 맞히기']),
    ],
  },
  {
    id: 's3',
    title: '모션',
    lessons: [
      lesson('3-1', '진입과 퇴장', 'video', 615, false, [['ease-out의 이유', 'motion'], ['퇴장은 더 짧게', 'motion'], ['@starting-style', 'code']], '진입은 ease-out, 퇴장은 더 빠르게. 상태 변화를 설명하는 모션의 기본을 다룹니다.', ['진입·퇴장 곡선 고르기', '@starting-style로 진입 만들기']),
      lesson('3-2', '스프링은 transform에만', 'video', 510, false, [['스프링 곡선', 'motion'], ['크기에는 ease-out', 'motion']], 'linear()로 만든 스프링을 어디에 써야 하고 어디에 쓰면 안 되는지 봅니다.', ['스프링 토큰 이해', '크기 전환은 ease-out']),
      lesson('3-3', '줄인 모션 대응', 'video', 470, false, [['이동 없음', 'motion'], ['무한 반복 대체', 'motion']], '움직임을 줄여 달라는 설정을 존중하는 방법을 다룹니다.', ['--nw-motion 곱하기', '무한 반복을 펄스로 바꾸기']),
    ],
  },
  {
    id: 's4',
    title: '컴포넌트',
    lessons: [
      lesson('4-1', '버튼의 상태 설계', 'video', 785, false, [['상태 목록', 'component'], ['포커스 링', 'component'], ['누름 스프링', 'motion']], '기본·hover·누름·포커스·비활성·로딩 상태를 하나의 버튼에 담습니다.', ['상태별 토큰 정리', '포커스 링 통일']),
      lesson('4-2', '접근 가능한 다이얼로그', 'video', 940, false, [['포커스 가두기', 'code'], ['ESC와 배경 클릭', 'component'], ['스크린리더 안내', 'code']], '키보드와 스크린리더 모두에서 쓸 수 있는 다이얼로그를 만듭니다.', ['포커스 관리', '역할과 이름 붙이기']),
      lesson('4-3', '폼 검증 패턴', 'video', 670, false, [['언제 검증하나', 'component'], ['오류 문구 쓰기', 'type']], '입력 중이 아니라 떠날 때 검증하고, 고칠 방법을 알려 주는 오류 문구를 씁니다.', ['검증 시점', '오류 문구 원칙']),
    ],
  },
  {
    id: 's5',
    title: '마무리',
    lessons: [
      lesson('5-1', '문서화와 배포', 'video', 570, false, [['문서 구조', 'code'], ['패키지 배포', 'code']], '컴포넌트 문서를 쓰고 패키지로 배포하는 과정을 다룹니다.', ['문서 템플릿', '버전 정책']),
      lesson('5-2', '보너스: 라이브 Q&A 다시보기', 'video', 2520, false, [['질문 모음', 'intro'], ['토큰 질문', 'color'], ['모션 질문', 'motion']], '수강생 질문에 답한 라이브 방송을 다시 봅니다.', ['자주 묻는 질문 정리'], { failsOnce: true }),
      lesson('5-3', '수료 퀴즈', 'quiz', 600, false, [['문제 안내', 'type']], '전체 과정을 10문제로 정리합니다. 7문제 이상 맞히면 수료증을 받습니다.', ['전체 복습']),
    ],
  },
];

const HOUR = 3_600_000;
const now = Date.now();

export const initialCourseNotes: CourseNote[] = [
  { id: 'n1', lessonId: '2-3', at: 118, text: '간격 6단계: 4 · 8 · 12 · 16 · 24 · 32 — 애매한 값이 필요하면 디자인부터 의심하기', created: now - 26 * HOUR },
  { id: 'n2', lessonId: '2-3', at: 262, text: '토큰 이름은 쓰임으로! (space-gutter, space-section)', created: now - 25 * HOUR },
  { id: 'n3', lessonId: '2-1', at: 305, text: '다크 테마는 값만 바꾸고 이름은 그대로 둔다.', created: now - 3 * 24 * HOUR },
];

export const initialCourseQuestions: CourseQuestion[] = [
  {
    id: 'q1',
    lessonId: '2-3',
    author: '박지성',
    initials: 'JS',
    title: '간격 토큰에 2px 단계는 왜 없나요?',
    body: '아이콘과 글자 사이처럼 아주 좁은 간격이 필요할 때가 있는데, 2px 토큰을 따로 두는 게 좋을까요?',
    at: now - 2 * 24 * HOUR,
    votes: 24,
    voted: false,
    answers: [
      {
        id: 'a1',
        author: '이하늘',
        initials: 'HN',
        instructor: true,
        text: '좋은 질문이에요. 2px은 대부분 컴포넌트 안쪽의 미세 조정이라 컴포넌트 CSS의 로컬 값으로 두는 편을 권합니다. 전역 토큰이 늘어날수록 고르기가 어려워집니다.',
        at: now - 40 * HOUR,
      },
      { id: 'a2', author: '김도윤', initials: 'DY', text: '저희 팀도 2px은 로컬 변수로만 써요. 토큰은 4px부터!', at: now - 30 * HOUR },
    ],
  },
  {
    id: 'q2',
    lessonId: '2-3',
    author: '최수아',
    initials: 'SA',
    title: '줄 높이를 단위 없는 값으로 두는 이유가 궁금해요',
    body: '예제에서는 1.5처럼 단위 없이 쓰던데 px로 고정하면 안 되나요?',
    at: now - 9 * HOUR,
    votes: 11,
    voted: true,
    answers: [
      {
        id: 'a3',
        author: '이하늘',
        initials: 'HN',
        instructor: true,
        text: '단위 없는 값은 자식 요소의 글자 크기를 따라 다시 계산돼서, 글자 크기를 바꿔도 리듬이 깨지지 않아요. 7:30부터 자세히 설명합니다.',
        at: now - 7 * HOUR,
      },
    ],
  },
  {
    id: 'q3',
    lessonId: '2-3',
    author: '정하윤',
    initials: 'HY',
    title: '타이포그래피 스케일을 피그마 변수와 맞추는 방법이 있을까요?',
    body: '코드 토큰과 피그마 변수를 따로 관리하다 보니 자꾸 어긋납니다.',
    at: now - 3 * HOUR,
    votes: 4,
    voted: false,
    answers: [],
  },
  {
    id: 'q4',
    lessonId: '2-1',
    author: '오민혁',
    initials: 'MH',
    title: '역할 이름이 너무 많아지면 어떻게 하나요?',
    body: 'card, card-hover, card-muted… 계속 늘어나요.',
    at: now - 5 * 24 * HOUR,
    votes: 17,
    voted: false,
    answers: [
      { id: 'a4', author: '이하늘', initials: 'HN', instructor: true, text: '역할이 아니라 상태를 이름에 넣고 있지 않은지 먼저 보세요. 상태는 컴포넌트 쪽에서 섞어 만드는 편이 깔끔합니다.', at: now - 4 * 24 * HOUR },
    ],
  },
];

export const courseResources: CourseResource[] = [
  { id: 'r1', name: '간격·타이포그래피 토큰 정리표.pdf', kind: 'pdf', size: '820 KB' },
  { id: 'r2', name: '토큰 실습 파일.fig', kind: 'fig', size: '4.6 MB' },
  { id: 'r3', name: '2-3 완성 코드.zip', kind: 'zip', size: '1.1 MB' },
  { id: 'r4', name: '실습 저장소 (GitHub)', kind: 'link', size: '외부 링크', failsOnce: true },
];

export const fmtTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};
