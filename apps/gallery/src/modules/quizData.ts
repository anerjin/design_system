/*
 * 퀴즈(NW-M-QUIZ) — 문제 정의, 채점, 답 글로 바꾸기. React 없음.
 */

export interface QuizOption {
  id: string;
  text: string;
}

interface Base {
  id: string;
  prompt: string;
  /** 문제 아래 코드 한 줄(선택) */
  code?: string;
  /** 채점 뒤 보이는 해설 */
  explanation: string;
}

export type QuizQuestion =
  | (Base & { type: 'single'; options: QuizOption[]; answer: string })
  | (Base & { type: 'multi'; options: QuizOption[]; answer: string[] })
  | (Base & { type: 'boolean'; answer: boolean })
  | (Base & { type: 'short'; answer: string; accept?: string[]; placeholder?: string });

/** 고른 것: single·boolean = 옵션 id('o'·'x'), multi = id 목록, short = 적은 글 */
export type QuizResponse = string | string[];

export const BOOLEAN_OPTIONS: QuizOption[] = [
  { id: 'o', text: '맞아요' },
  { id: 'x', text: '아니에요' },
];

export const optionsOf = (question: QuizQuestion): QuizOption[] =>
  question.type === 'boolean' ? BOOLEAN_OPTIONS : question.type === 'short' ? [] : question.options;

/** 단답 비교용 — 대소문자·공백·따옴표·꺾쇠를 무시 */
export const normalize = (text: string) => text.trim().toLowerCase().replace(/["'`<>\s]/g, '');

export function isAnswered(response: QuizResponse | undefined): boolean {
  if (response === undefined) return false;
  return Array.isArray(response) ? response.length > 0 : response.trim() !== '';
}

export function isCorrect(question: QuizQuestion, response: QuizResponse | undefined): boolean {
  if (!isAnswered(response)) return false;
  switch (question.type) {
    case 'single':
      return response === question.answer;
    case 'boolean':
      return response === (question.answer ? 'o' : 'x');
    case 'multi': {
      const picked = new Set(response as string[]);
      return picked.size === question.answer.length && question.answer.every((id) => picked.has(id));
    }
    case 'short': {
      const given = normalize(response as string);
      return [question.answer, ...(question.accept ?? [])].some((text) => normalize(text) === given);
    }
  }
}

/** 옵션 하나의 채점 표시 — 정답(고름) · 오답(고름) · 놓친 정답(안 고름) */
export function optionResult(question: QuizQuestion, response: QuizResponse | undefined, optionId: string): 'correct' | 'wrong' | 'missed' | null {
  const picked = Array.isArray(response) ? response.includes(optionId) : response === optionId;
  const right =
    question.type === 'single'
      ? question.answer === optionId
      : question.type === 'multi'
        ? question.answer.includes(optionId)
        : question.type === 'boolean'
          ? (question.answer ? 'o' : 'x') === optionId
          : false;
  if (picked && right) return 'correct';
  if (picked) return 'wrong';
  if (right) return 'missed';
  return null;
}

/** 정답 글 */
export function answerLabel(question: QuizQuestion): string {
  switch (question.type) {
    case 'single':
      return question.options.find((option) => option.id === question.answer)?.text ?? '';
    case 'multi':
      return question.options.filter((option) => question.answer.includes(option.id)).map((option) => option.text).join(', ');
    case 'boolean':
      return question.answer ? 'O 맞아요' : 'X 아니에요';
    case 'short':
      return question.answer;
  }
}

/** 내 답 글 */
export function responseLabel(question: QuizQuestion, response: QuizResponse | undefined): string {
  if (!isAnswered(response)) return '답하지 않음';
  if (question.type === 'short') return (response as string).trim();
  const ids = Array.isArray(response) ? response : [response as string];
  return optionsOf(question)
    .filter((option) => ids.includes(option.id))
    .map((option) => (question.type === 'boolean' ? `${option.id.toUpperCase()} ${option.text}` : option.text))
    .join(', ');
}

/** 걸린 시간 "2분 13초" */
export function duration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes}분 ${seconds % 60}초` : `${seconds}초`;
}

/* ---- 데모: 웹 접근성 기초 ---------------------------------------------------- */

export const DEMO_QUIZ: QuizQuestion[] = [
  {
    id: 'alt',
    type: 'single',
    prompt: '이미지의 대체 텍스트를 적는 HTML 속성은 무엇인가요?',
    options: [
      { id: 'title', text: 'title' },
      { id: 'alt', text: 'alt' },
      { id: 'hidden', text: 'aria-hidden' },
      { id: 'src', text: 'src' },
    ],
    answer: 'alt',
    explanation: '화면 낭독기는 alt를 읽습니다. 장식용 그림은 alt=""로 비워 건너뛰게 합니다.',
  },
  {
    id: 'color',
    type: 'boolean',
    prompt: '입력 오류는 테두리를 빨갛게 바꾸는 것만으로 충분히 알릴 수 있다.',
    answer: false,
    explanation: '색을 구별하기 어려운 사용자도 있어요. 색과 함께 오류 문구나 아이콘으로 알려야 합니다.',
  },
  {
    id: 'keyboard',
    type: 'multi',
    prompt: '키보드만으로 다룰 수 있어야 하는 것을 모두 고르세요.',
    options: [
      { id: 'button', text: '버튼' },
      { id: 'link', text: '링크' },
      { id: 'decor', text: '장식용 배경 그림' },
      { id: 'menu', text: '드롭다운 메뉴' },
      { id: 'field', text: '입력 칸' },
    ],
    answer: ['button', 'link', 'menu', 'field'],
    explanation: '누르거나 입력하는 모든 것은 Tab으로 닿고 Enter·Space로 쓸 수 있어야 합니다. 장식은 포커스를 받지 않습니다.',
  },
  {
    id: 'contrast',
    type: 'single',
    prompt: 'WCAG AA에서 본문 글자와 배경의 명도 대비는 최소 얼마인가요?',
    options: [
      { id: '2', text: '2 : 1' },
      { id: '3', text: '3 : 1' },
      { id: '45', text: '4.5 : 1' },
      { id: '7', text: '7 : 1' },
    ],
    answer: '45',
    explanation: '본문은 4.5 : 1, 큰 글자(약 24px 이상)와 아이콘 같은 UI 요소는 3 : 1이 기준입니다.',
  },
  {
    id: 'role',
    type: 'short',
    prompt: '아래 div를 버튼으로 알리려면 role 값으로 무엇을 써야 하나요?',
    code: '<div role="?" tabindex="0">저장</div>',
    answer: 'button',
    accept: ['role="button"', '버튼'],
    placeholder: '영문 한 단어',
    explanation: 'role="button"이면 버튼으로 읽힙니다. 다만 Enter·Space 처리를 직접 붙여야 하니 처음부터 <button>을 쓰는 편이 낫습니다.',
  },
  {
    id: 'modal',
    type: 'boolean',
    prompt: '모달 창이 열리면 포커스를 모달 안으로 옮겨야 한다.',
    answer: true,
    explanation: '포커스가 뒤에 남으면 키보드 사용자는 모달을 다룰 수 없어요. 닫으면 연 버튼으로 돌려보냅니다.',
  },
];
