import type { IconName } from '@neowave/core';
import type { ThumbTone } from './thumb-art';
import { courseInfo, initialCourseSections } from './course-data';

/*
 * 온라인 강의 사이트(강의 목록 · 강의 상세) 예제 데이터. 서버로 아무것도 보내지 않는다.
 * 'design-system' 강의는 강의 플레이어(NW-L-COURSE)와 같은 강의다 — 커리큘럼을 그대로 쓴다.
 */

export type CourseField = 'design' | 'dev' | 'data' | 'marketing' | 'business' | 'creative';
export type CourseLevel = 'intro' | 'beginner' | 'intermediate' | 'advanced';

export const COURSE_FIELDS: { id: CourseField; label: string; icon: IconName }[] = [
  { id: 'design', label: '디자인', icon: 'pen-tool' },
  { id: 'dev', label: '개발', icon: 'code-xml' },
  { id: 'data', label: '데이터·AI', icon: 'chart-line' },
  { id: 'marketing', label: '마케팅', icon: 'target' },
  { id: 'business', label: '비즈니스', icon: 'presentation' },
  { id: 'creative', label: '영상·사진', icon: 'camera' },
];

export const COURSE_LEVELS: { id: CourseLevel; label: string }[] = [
  { id: 'intro', label: '입문' },
  { id: 'beginner', label: '초급' },
  { id: 'intermediate', label: '중급' },
  { id: 'advanced', label: '고급' },
];

export const fieldLabel = (id: CourseField) => COURSE_FIELDS.find((field) => field.id === id)!.label;
export const levelLabel = (id: CourseLevel) => COURSE_LEVELS.find((level) => level.id === id)!.label;

export interface CourseInstructor {
  name: string;
  initials: string;
  title: string;
  students: number;
  courses: number;
  bio: string;
}

export interface CatalogCourse {
  id: string;
  title: string;
  subtitle: string;
  field: CourseField;
  level: CourseLevel;
  instructor: CourseInstructor;
  rating: number;
  reviews: number;
  students: number;
  /** 0 = 무료 */
  price: number;
  /** 할인 전 가격 — 있으면 할인 중 */
  listPrice?: number;
  /** 전체 수강 시간(분) */
  minutes: number;
  lessons: number;
  updated: string;
  tone: ThumbTone;
  icon: IconName;
  badge?: 'best' | 'new';
  /** 커리큘럼 단원 제목 — 상세 페이지가 수업을 채운다 */
  outline: string[];
  outcomes: string[];
}

const HANEUL: CourseInstructor = {
  name: courseInfo.instructor.name,
  initials: courseInfo.instructor.initials,
  title: courseInfo.instructor.title,
  students: 18_240,
  courses: 3,
  bio: '제품 팀 세 곳에서 디자인 시스템을 처음부터 만들고 운영했습니다. 토큰 이름 하나가 팀의 대화를 어떻게 바꾸는지 보여 드립니다.',
};
const instructor = (name: string, initials: string, title: string, students: number, courses: number, bio: string): CourseInstructor => ({
  name,
  initials,
  title,
  students,
  courses,
  bio,
});
const JIWOO = instructor('박지우', 'JW', '프런트엔드 리드 · 오픈소스 기여자', 24_310, 4, '대규모 서비스의 프런트엔드를 8년째 만들고 있습니다. 화면보다 화면이 바뀌는 이유를 먼저 설명합니다.');
const SEOYEON = instructor('김서연', 'SY', '데이터 분석가 · 전 커머스 그로스팀', 9_870, 2, '숫자를 보고 다음 행동을 정하는 법을 가르칩니다. 수식보다 질문을 먼저 세웁니다.');
const MINJUN = instructor('정민준', 'MJ', '퍼포먼스 마케터', 6_420, 2, '작은 예산으로 첫 고객 100명을 모은 경험을 정리했습니다.');
const YUNA = instructor('오유나', 'YN', '영상 감독 · 브랜드 필름', 7_150, 3, '스마트폰 하나로 찍고 편집해 브랜드 영상을 만드는 방법을 알려 드립니다.');
const DOHYUN = instructor('최도현', 'DH', '스타트업 COO', 3_980, 1, '세 번의 창업과 두 번의 실패에서 배운 운영의 기본을 나눕니다.');

const course = (c: Omit<CatalogCourse, 'outcomes'> & { outcomes?: string[] }): CatalogCourse => ({
  outcomes: [`${c.outline[0]}부터 차근차근 익힙니다`, `${c.outline[1]}을(를) 직접 해 봅니다`, `${c.outline[c.outline.length - 1]}까지 끝내고 결과물을 남깁니다`, '수업마다 실습 파일과 정리 노트를 받습니다'],
  ...c,
});

export const COURSES: CatalogCourse[] = [
  course({
    id: 'design-system',
    title: courseInfo.title,
    subtitle: '작은 디자인 시스템 하나를 처음부터 끝까지 — 토큰 이름 짓기, 모션, 컴포넌트 API까지.',
    field: 'design',
    level: 'intermediate',
    instructor: HANEUL,
    rating: courseInfo.rating,
    reviews: courseInfo.reviews,
    students: courseInfo.students,
    price: 89_000,
    listPrice: 129_000,
    minutes: Math.round(initialCourseSections.flatMap((s) => s.lessons).reduce((sum, l) => sum + l.duration, 0) / 60),
    lessons: initialCourseSections.flatMap((s) => s.lessons).length,
    updated: courseInfo.updated,
    tone: 1,
    icon: 'layers',
    badge: 'best',
    outline: initialCourseSections.map((s) => s.title),
    outcomes: [
      '색·간격·글자 토큰에 역할 이름을 붙이고 테마마다 바꿉니다',
      'CSS만으로 진입·퇴장·스프링 모션을 만들고 reduced motion을 지킵니다',
      'forwardRef와 룩업 맵으로 검색되는 컴포넌트 API를 설계합니다',
      '접근성 검사를 통과하는 버튼·탭·모달을 직접 만듭니다',
      '스토리와 문서 사이트로 팀에 배포합니다',
      '작게 시작해서 키우는 운영 방식을 익힙니다',
    ],
  }),
  course({ id: 'figma-auto', title: '피그마 오토 레이아웃 완전 정복', subtitle: '반응형 카드부터 변수 모드까지, 손이 기억하는 오토 레이아웃.', field: 'design', level: 'beginner', instructor: HANEUL, rating: 4.7, reviews: 642, students: 4_820, price: 49_000, minutes: 380, lessons: 32, updated: '2026년 10월', tone: 2, icon: 'layout-grid', outline: ['오토 레이아웃 기초', '중첩과 정렬', '변수와 모드', '실전 화면 3개'] }),
  course({ id: 'ux-writing', title: 'UX 라이팅 — 버튼 하나의 문장', subtitle: '오류 문구, 빈 화면, 확인 창. 사용자가 멈추지 않는 문장 쓰기.', field: 'design', level: 'intro', instructor: HANEUL, rating: 4.6, reviews: 210, students: 2_140, price: 0, minutes: 95, lessons: 12, updated: '2026년 9월', tone: 3, icon: 'type', badge: 'new', outline: ['좋은 문장의 조건', '오류와 빈 화면', '확인과 취소'] }),
  course({ id: 'react-19', title: '처음 만나는 React 19', subtitle: '컴포넌트, 상태, 이펙트를 작은 할 일 앱 하나로.', field: 'dev', level: 'intro', instructor: JIWOO, rating: 4.9, reviews: 2_310, students: 21_500, price: 0, minutes: 260, lessons: 28, updated: '2026년 11월', tone: 2, icon: 'atom', badge: 'best', outline: ['JSX와 컴포넌트', '상태와 이벤트', '이펙트와 데이터', '할 일 앱 완성'] }),
  course({ id: 'ts-patterns', title: '실무 타입스크립트 패턴 40', subtitle: '제네릭, 좁히기, 판별 유니온 — 리뷰에서 자주 나오는 40가지.', field: 'dev', level: 'advanced', instructor: JIWOO, rating: 4.8, reviews: 880, students: 6_930, price: 99_000, listPrice: 139_000, minutes: 720, lessons: 48, updated: '2026년 8월', tone: 4, icon: 'braces', outline: ['타입 좁히기', '제네릭 설계', '판별 유니온', '라이브러리 타입 읽기', '리팩터링 실습'] }),
  course({ id: 'web-a11y', title: '웹 접근성 실전 — 키보드부터 스크린 리더까지', subtitle: 'ARIA를 덜 쓰고 HTML을 더 쓰는 법.', field: 'dev', level: 'intermediate', instructor: JIWOO, rating: 4.9, reviews: 415, students: 3_310, price: 69_000, minutes: 420, lessons: 30, updated: '2026년 11월', tone: 1, icon: 'accessibility', badge: 'new', outline: ['키보드로 쓰기', '이름과 역할', '라이브 영역', '대화상자와 포커스'] }),
  course({ id: 'node-api', title: 'Node.js로 만드는 REST API', subtitle: '인증, 검증, 테스트까지 갖춘 서버 하나.', field: 'dev', level: 'beginner', instructor: JIWOO, rating: 4.5, reviews: 530, students: 5_120, price: 59_000, listPrice: 79_000, minutes: 540, lessons: 36, updated: '2026년 6월', tone: 3, icon: 'server', outline: ['라우팅과 미들웨어', '데이터베이스', '인증', '테스트와 배포'] }),
  course({ id: 'sql-first', title: '데이터 분석을 위한 첫 SQL', subtitle: '엑셀에서 넘어오는 사람을 위한 SELECT부터 윈도 함수까지.', field: 'data', level: 'intro', instructor: SEOYEON, rating: 4.8, reviews: 1_120, students: 11_840, price: 39_000, minutes: 300, lessons: 26, updated: '2026년 10월', tone: 2, icon: 'table', badge: 'best', outline: ['SELECT와 WHERE', '묶고 세기', '조인', '윈도 함수'] }),
  course({ id: 'ab-test', title: 'A/B 테스트 설계와 해석', subtitle: '표본 크기, 유의성, 그리고 멈춰야 할 때.', field: 'data', level: 'intermediate', instructor: SEOYEON, rating: 4.7, reviews: 260, students: 1_980, price: 79_000, minutes: 360, lessons: 22, updated: '2026년 7월', tone: 4, icon: 'gauge', outline: ['가설 세우기', '표본과 기간', '결과 읽기', '흔한 실수'] }),
  course({ id: 'prompt-work', title: '업무에 바로 쓰는 AI 프롬프트', subtitle: '요약, 초안, 표 정리 — 반복 업무를 줄이는 프롬프트 30개.', field: 'data', level: 'intro', instructor: SEOYEON, rating: 4.4, reviews: 760, students: 9_300, price: 0, minutes: 120, lessons: 15, updated: '2026년 11월', tone: 1, icon: 'sparkles', badge: 'new', outline: ['좋은 지시의 구조', '문서 작업', '데이터 정리'] }),
  course({ id: 'first-100', title: '첫 고객 100명 모으기', subtitle: '광고비 없이 시작하는 그로스 실험.', field: 'marketing', level: 'beginner', instructor: MINJUN, rating: 4.6, reviews: 330, students: 3_650, price: 55_000, listPrice: 69_000, minutes: 280, lessons: 24, updated: '2026년 9월', tone: 3, icon: 'rocket', outline: ['고객 정의', '첫 채널 고르기', '실험 설계', '숫자로 회고하기'] }),
  course({ id: 'search-ads', title: '검색 광고 운영 실무', subtitle: '키워드 구조부터 입찰, 전환 추적까지.', field: 'marketing', level: 'intermediate', instructor: MINJUN, rating: 4.3, reviews: 140, students: 1_210, price: 69_000, minutes: 330, lessons: 27, updated: '2026년 5월', tone: 2, icon: 'search', outline: ['계정 구조', '키워드와 문안', '입찰 전략', '전환 추적'] }),
  course({ id: 'brand-film', title: '스마트폰으로 찍는 브랜드 영상', subtitle: '기획, 촬영, 편집, 자막까지 하루에 끝내는 60초 영상.', field: 'creative', level: 'beginner', instructor: YUNA, rating: 4.8, reviews: 590, students: 5_480, price: 45_000, minutes: 240, lessons: 20, updated: '2026년 10월', tone: 4, icon: 'film', outline: ['한 장 기획안', '촬영 기본', '컷 편집', '자막과 음악'] }),
  course({ id: 'product-photo', title: '상품 사진 조명 101', subtitle: '창가 빛과 반사판 하나로 쇼핑몰 사진 찍기.', field: 'creative', level: 'intro', instructor: YUNA, rating: 4.5, reviews: 180, students: 2_060, price: 29_000, minutes: 150, lessons: 14, updated: '2026년 4월', tone: 1, icon: 'camera', outline: ['빛 읽기', '배경과 소품', '보정'] }),
  course({ id: 'color-grading', title: '컬러 그레이딩 마스터 클래스', subtitle: '로그 촬영본을 장면의 감정에 맞게 다듬기.', field: 'creative', level: 'advanced', instructor: YUNA, rating: 4.9, reviews: 95, students: 640, price: 149_000, listPrice: 189_000, minutes: 600, lessons: 34, updated: '2026년 11월', tone: 3, icon: 'droplet', badge: 'new', outline: ['색 이론', '보정과 그레이딩', '룩 만들기', '납품 규격'] }),
  course({ id: 'startup-ops', title: '스타트업 운영의 기본기', subtitle: '채용, 회의, 지표 — 열 명 팀이 무너지지 않는 방법.', field: 'business', level: 'beginner', instructor: DOHYUN, rating: 4.5, reviews: 220, students: 2_870, price: 59_000, minutes: 310, lessons: 25, updated: '2026년 8월', tone: 2, icon: 'users', outline: ['첫 채용', '회의와 문서', '지표 정하기', '위기 관리'] }),
  course({ id: 'pitch-deck', title: '투자 유치 피치덱 만들기', subtitle: '열 장으로 설득하는 구조와 문장.', field: 'business', level: 'intermediate', instructor: DOHYUN, rating: 4.2, reviews: 75, students: 860, price: 79_000, minutes: 200, lessons: 16, updated: '2026년 3월', tone: 4, icon: 'presentation', outline: ['이야기 구조', '숫자 보여 주기', '발표 연습'] }),
];

export const findCourse = (id: string | null | undefined) => COURSES.find((c) => c.id === id);

export const isFree = (c: CatalogCourse) => c.price === 0;
export const discountRate = (c: CatalogCourse) => (c.listPrice ? Math.round((1 - c.price / c.listPrice) * 100) : 0);

/** 평균에 맞춘 점수별 개수(5점부터) — 데모용 근사 */
export function ratingCounts(c: CatalogCourse): number[] {
  const five = Math.min(0.92, Math.max(0.35, (c.rating - 3.7) / 1.25));
  const rest = 1 - five;
  const shares = [five, rest * 0.62, rest * 0.22, rest * 0.09, rest * 0.07];
  const counts = shares.map((share) => Math.round(share * c.reviews));
  counts[0] += c.reviews - counts.reduce((sum, n) => sum + n, 0);
  return counts;
}

/* ---- 상세: 커리큘럼 · 수강평 · 자주 묻는 질문 ------------------------------ */

export type CourseLectureKind = 'video' | 'reading' | 'quiz';

export interface CourseLecture {
  id: string;
  title: string;
  kind: CourseLectureKind;
  /** 초 */
  seconds: number;
  /** 수강 신청 전에도 볼 수 있다 */
  preview: boolean;
}

export interface CourseUnit {
  id: string;
  title: string;
  lectures: CourseLecture[];
}

/** 커리큘럼 — design-system은 플레이어와 같은 수업, 나머지는 단원 제목으로 채운다 */
export function courseCurriculum(c: CatalogCourse): CourseUnit[] {
  if (c.id === 'design-system') {
    return initialCourseSections.map((section, s) => ({
      id: section.id,
      title: section.title,
      lectures: section.lessons.map((lesson, l) => ({
        id: lesson.id,
        title: lesson.title,
        kind: lesson.kind,
        seconds: lesson.duration,
        preview: s === 0 && l < 2,
      })),
    }));
  }
  const perUnit = Math.max(2, Math.round(c.lessons / c.outline.length));
  const unitSeconds = (c.minutes * 60) / c.outline.length;
  const parts = ['핵심 개념', '예제로 보기', '따라 하기', '자주 하는 실수', '실습 과제', '정리 퀴즈'];
  return c.outline.map((title, s) => {
    const count = Math.min(perUnit, parts.length);
    return {
      id: `${c.id}-u${s + 1}`,
      title,
      lectures: Array.from({ length: count }, (_, l) => {
        const kind: CourseLectureKind = l === count - 1 ? 'quiz' : l === 1 && s % 2 ? 'reading' : 'video';
        return {
          id: `${c.id}-${s + 1}-${l + 1}`,
          title: `${title} — ${parts[l === count - 1 ? parts.length - 1 : l]}`,
          kind,
          seconds: kind === 'quiz' ? 300 : Math.round(unitSeconds / count / 30) * 30 || 300,
          preview: s === 0 && l === 0,
        };
      }),
    };
  });
}

export interface CourseReview {
  id: string;
  author: string;
  initials: string;
  rating: 1 | 2 | 3 | 4 | 5;
  /** 며칠 전 */
  daysAgo: number;
  progress: number;
  text: string;
  helpful: number;
}

const REVIEW_POOL: Omit<CourseReview, 'id' | 'daysAgo' | 'helpful'>[] = [
  { author: '한지민', initials: 'JM', rating: 5, progress: 100, text: '설명이 군더더기 없이 짧고, 실습 파일이 바로 돌아가서 좋았어요. 회사 프로젝트에 그대로 옮겼습니다.' },
  { author: '이준호', initials: 'JH', rating: 5, progress: 82, text: '왜 그렇게 하는지를 먼저 말해 줘서 외우지 않아도 기억에 남아요. 다음 강의도 기다립니다.' },
  { author: '박소율', initials: 'SY', rating: 4, progress: 64, text: '내용은 아주 좋은데 중반부 실습은 조금 빠릅니다. 일시 정지하면서 따라가면 충분해요.' },
  { author: '최윤서', initials: 'YS', rating: 5, progress: 100, text: '질문에 답이 하루 안에 달려서 막힐 때마다 도움이 됐어요. 수료증도 바로 받았습니다.' },
  { author: '김태현', initials: 'TH', rating: 3, progress: 40, text: '입문자에게는 앞부분이 조금 어렵게 느껴질 수 있어요. 기초 강의를 먼저 듣고 오면 좋겠습니다.' },
  { author: '정하린', initials: 'HR', rating: 5, progress: 91, text: '예제가 실제 서비스에서 가져온 것 같아서 현실감이 있어요. 팀원들에게도 추천했습니다.' },
  { author: '윤도윤', initials: 'DY', rating: 4, progress: 75, text: '정리 노트가 특히 유용합니다. 강의를 다 듣고 나서도 노트만 다시 봐요.' },
  { author: '서지후', initials: 'JH', rating: 2, progress: 22, text: '제가 기대한 것보다 범위가 좁았어요. 소개 영상을 먼저 보고 결정하시길 권합니다.' },
  { author: '임채원', initials: 'CW', rating: 5, progress: 100, text: '두 번째 듣는 중인데 처음에 놓친 부분이 계속 보여요. 오래 두고 볼 강의입니다.' },
  { author: '강민서', initials: 'MS', rating: 4, progress: 58, text: '퀴즈가 생각보다 까다로워서 복습이 됩니다. 영상 화질도 좋아요.' },
];

/** 수강평 — 강의마다 순서를 바꿔 같은 목록처럼 보이지 않게 */
export function courseReviews(c: CatalogCourse): CourseReview[] {
  const seed = [...c.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return REVIEW_POOL.map((_, i) => ({
    ...REVIEW_POOL[(i + seed) % REVIEW_POOL.length],
    id: `${c.id}-r${i}`,
    daysAgo: 2 + ((i * 7 + seed) % 60),
    helpful: (seed * (i + 3)) % 41,
  }));
}

export const COURSE_FAQ_CATEGORIES = [
  { key: 'study', label: '수강' },
  { key: 'pay', label: '결제·환불' },
];

export const COURSE_FAQ: { id: string; category: string; question: string; answer: string }[] = [
  { id: 'access', category: 'study', question: '수강 기간이 있나요?', answer: '한 번 신청하면 기간 제한 없이 볼 수 있어요. 강의가 업데이트되면 새 수업도 그대로 열립니다.' },
  { id: 'refund', category: 'pay', question: '환불은 어떻게 하나요?', answer: '신청 후 7일 안에, 진도율이 20% 미만이면 전액 환불해 드려요. 내 학습 > 주문 내역에서 바로 신청할 수 있습니다.' },
  { id: 'certificate', category: 'study', question: '수료증이 나오나요?', answer: '모든 수업과 퀴즈를 마치면 PDF 수료증을 받을 수 있어요. 이름은 계정 설정의 실명으로 찍힙니다.' },
  { id: 'question', category: 'study', question: '모르는 게 있으면 어디에 묻나요?', answer: '수업마다 질문 탭이 있어요. 강사와 조교가 보통 하루 안에 답합니다.' },
  { id: 'team', category: 'pay', question: '회사에서 여러 명이 들을 수 있나요?', answer: '5명 이상이면 팀 요금으로 신청할 수 있고, 세금계산서를 발행해 드려요.' },
];
