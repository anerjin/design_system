import type { CodeEffort, CodeMode, CodeSession } from './code-start-model';

/** 코드 편집 시작(NW-L-CODE-START) 샘플 데이터 — 메모리에만 있고 서버로 보내지 않는다 */

export const CODE_EDITOR_HREF = '#/layout?layout=NW-L-CODE-EDITOR';

export const MODES: { value: CodeMode; label: string; hint: string }[] = [
  { value: 'interactive', label: '대화형', hint: '계획을 보여 주고 확인을 받은 뒤 만듭니다' },
  { value: 'auto', label: '자동', hint: '끝까지 알아서 만듭니다' },
];

export const MODELS: { value: string; label: string; hint: string }[] = [
  { value: 'wave-mini', label: 'Wave Mini', hint: '빠른 수정' },
  { value: 'wave', label: 'Wave', hint: '일반 작업' },
  { value: 'wave-pro', label: 'Wave Pro', hint: '큰 기능·설계' },
];

export const EFFORTS: { value: CodeEffort; label: string }[] = [
  { value: 'low', label: '낮음' },
  { value: 'medium', label: '보통' },
  { value: 'high', label: '높음' },
];

export const NEW_PROJECT = '새 프로젝트';

export interface CodeSuggestion {
  key: string;
  title: string;
  prompt: string;
  art: 'zones' | 'timer' | 'site';
}

export const SUGGESTIONS: CodeSuggestion[] = [
  {
    key: 'zones',
    title: '시간대별 회의 시간 맞춰 보기',
    prompt: '서울·런던·뉴욕의 회의 가능 시간을 한눈에 보여 주는 시간대 비교 도구를 만들어 주세요.',
    art: 'zones',
  },
  {
    key: 'timer',
    title: '집중을 돕는 타이머 만들기',
    prompt: '25분 집중, 5분 휴식을 반복하는 뽀모도로 타이머를 만들어 주세요.',
    art: 'timer',
  },
  {
    key: 'site',
    title: '다음 아이디어를 소개할 웹사이트 만들기',
    prompt: '새 서비스 아이디어를 소개하는 한 페이지짜리 랜딩 사이트를 만들어 주세요.',
    art: 'site',
  },
];

export const PROMPT_EXAMPLE = '책 추가 버튼과 책 목록이 있는 독서 기록 앱을 만들어 주세요.';

export const CODE_USER = { name: '김지민', initials: '지민', plan: 'NEOWAVE 프로', badge: '개인' };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** 처음 보이는 세션 4개 — 완료 3, 오류 1 */
export function initialSessions(now: number): CodeSession[] {
  const done = (id: string, prompt: string, files: string[]) => ({
    id,
    prompt,
    attachments: [],
    mode: 'auto' as const,
    model: 'wave',
    effort: 'medium' as const,
    done: 4,
    status: 'done' as const,
    approved: true,
    files,
  });
  return [
    {
      id: 'session-test-app',
      title: '테스트 앱',
      project: '테스트 앱',
      updatedAt: now - 2 * HOUR,
      turns: [done('turn-test-1', '버튼 하나와 카운터가 있는 테스트 앱을 만들어 주세요.', ['src/App.tsx', 'src/App.css', 'src/main.tsx', 'README.md'])],
    },
    {
      id: 'session-first',
      title: '첫 프로젝트',
      project: '첫 프로젝트',
      updatedAt: now - DAY - 3 * HOUR,
      turns: [done('turn-first-1', '할 일을 추가하고 완료 표시하는 첫 프로젝트를 만들어 주세요.', ['src/App.tsx', 'src/TodoList.tsx', 'src/todos.ts', 'README.md'])],
    },
    {
      id: 'session-portfolio',
      title: '포트폴리오 사이트',
      project: '포트폴리오 사이트',
      updatedAt: now - 3 * DAY,
      turns: [
        done('turn-portfolio-1', '작업물 6개를 보여 주는 포트폴리오 사이트를 만들어 주세요.', [
          'index.html',
          'src/sections/Hero.tsx',
          'src/sections/Features.tsx',
          'src/site.css',
          'README.md',
        ]),
        done('turn-portfolio-2', '연락처 구역을 추가해 주세요.', ['src/sections/Contact.tsx', 'src/site.css']),
      ],
    },
    {
      id: 'session-weather',
      title: '날씨 앱',
      project: '날씨 앱',
      updatedAt: now - 5 * DAY,
      turns: [
        {
          id: 'turn-weather-1',
          prompt: '현재 위치의 날씨와 5일 예보를 보여 주는 날씨 앱을 만들어 주세요.',
          attachments: [],
          mode: 'interactive',
          model: 'wave',
          effort: 'medium',
          done: 2,
          status: 'error',
          approved: true,
          files: [],
          error: '날씨 API 주소에 연결하지 못했습니다. 네트워크를 확인한 뒤 다시 시도해 주세요.',
        },
      ],
    },
  ];
}
