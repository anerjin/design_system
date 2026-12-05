import { isEmail } from '../shared/validate';

/*
 * 설문(NW-M-SURVEY) — 문항 정의, 조건(보일 때), 검사, 답 글로 바꾸기, 데모 집계. React 없음.
 */

export interface SurveyOption {
  value: string;
  label: string;
  /** 고르면 직접 입력 칸이 열린다("기타") */
  other?: boolean;
}

interface Base {
  id: string;
  title: string;
  /** 제목 아래 한 줄 도움말 */
  hint?: string;
  required?: boolean;
  /** 이 문항을 보일지 — 앞 답에 따라(없으면 늘 보인다) */
  when?: (answers: SurveyAnswers) => boolean;
}

export type SurveyQuestion =
  | (Base & { type: 'single'; options: SurveyOption[] })
  | (Base & { type: 'multi'; options: SurveyOption[]; max?: number })
  | (Base & { type: 'matrix'; rows: { id: string; label: string }[]; scale: string[] })
  | (Base & { type: 'scale'; min: number; max: number; low: string; high: string })
  | (Base & { type: 'text'; multiline?: boolean; format?: 'email'; minLength?: number; maxLength?: number; placeholder?: string });

export type SurveyAnswer = string | string[] | number | Record<string, number>;
export type SurveyAnswers = Record<string, SurveyAnswer | undefined>;
/** "기타" 직접 입력 — 문항 id별 */
export type SurveyOthers = Record<string, string>;

export const visibleQuestions = (questions: SurveyQuestion[], answers: SurveyAnswers) =>
  questions.filter((question) => !question.when || question.when(answers));

/** 답이 비었나 */
export function isBlank(question: SurveyQuestion, answer: SurveyAnswer | undefined): boolean {
  if (answer === undefined) return true;
  switch (question.type) {
    case 'single':
      return !answer;
    case 'multi':
      return !(answer as string[]).length;
    case 'matrix':
      return !Object.keys(answer as Record<string, number>).length;
    case 'scale':
      return typeof answer !== 'number';
    case 'text':
      return !String(answer).trim();
  }
}

/** 문제(오류 문구) — 없으면 null */
export function problem(question: SurveyQuestion, answer: SurveyAnswer | undefined, other = ''): string | null {
  const blank = isBlank(question, answer);
  if (blank) return question.required ? requiredMessage(question) : null;
  switch (question.type) {
    case 'single': {
      const option = question.options.find((item) => item.value === answer);
      return option?.other && !other.trim() ? '직접 입력 칸을 채워 주세요.' : null;
    }
    case 'multi': {
      const picked = answer as string[];
      if (question.max && picked.length > question.max) return `${question.max}개까지 고를 수 있어요.`;
      const needsOther = question.options.some((item) => item.other && picked.includes(item.value));
      return needsOther && !other.trim() ? '직접 입력 칸을 채워 주세요.' : null;
    }
    case 'matrix': {
      const rows = answer as Record<string, number>;
      const missing = question.rows.filter((row) => rows[row.id] === undefined);
      return missing.length && question.required ? `${missing.map((row) => row.label).join(', ')}에 답해 주세요.` : null;
    }
    case 'scale':
      return null;
    case 'text': {
      const text = String(answer).trim();
      if (question.format === 'email' && !isEmail(text)) return '이메일 주소를 확인해 주세요. 예: name@example.com';
      if (question.minLength && text.length < question.minLength) return `${question.minLength}자 이상 적어 주세요(지금 ${text.length}자).`;
      return null;
    }
  }
}

function requiredMessage(question: SurveyQuestion) {
  switch (question.type) {
    case 'single':
    case 'scale':
      return '하나를 골라 주세요.';
    case 'multi':
      return '하나 이상 골라 주세요.';
    case 'matrix':
      return '모든 항목에 답해 주세요.';
    case 'text':
      return question.format === 'email' ? '이메일 주소를 적어 주세요.' : '답을 적어 주세요.';
  }
}

/** 검토 화면에 보일 답 */
export function answerText(question: SurveyQuestion, answer: SurveyAnswer | undefined, other = ''): string {
  if (isBlank(question, answer)) return '답하지 않음';
  const label = (options: SurveyOption[], value: string) => {
    const option = options.find((item) => item.value === value);
    return option?.other ? `${option.label}: ${other.trim()}` : (option?.label ?? value);
  };
  switch (question.type) {
    case 'single':
      return label(question.options, answer as string);
    case 'multi':
      return (answer as string[]).map((value) => label(question.options, value)).join(', ');
    case 'matrix': {
      const rows = answer as Record<string, number>;
      return question.rows
        .filter((row) => rows[row.id] !== undefined)
        .map((row) => `${row.label} ${question.scale[rows[row.id]]}`)
        .join(' · ');
    }
    case 'scale':
      return `${answer}점`;
    case 'text':
      return String(answer).trim();
  }
}

/* ---- 데모 설문 ----------------------------------------------------------- */

export const NPS_ID = 'nps';

export const DEMO_SURVEY: SurveyQuestion[] = [
  {
    id: 'role',
    type: 'single',
    title: '주로 어떤 일을 하세요?',
    required: true,
    options: [
      { value: 'design', label: '디자인' },
      { value: 'frontend', label: '프론트엔드 개발' },
      { value: 'pm', label: '기획 · PM' },
      { value: 'other', label: '기타', other: true },
    ],
  },
  {
    id: 'frequency',
    type: 'single',
    title: '네오웨이브를 얼마나 자주 쓰세요?',
    required: true,
    options: [
      { value: 'daily', label: '거의 매일' },
      { value: 'weekly', label: '일주일에 몇 번' },
      { value: 'monthly', label: '한 달에 몇 번' },
      { value: 'rarely', label: '거의 안 써요' },
    ],
  },
  {
    id: 'features',
    type: 'multi',
    title: '가장 도움이 되는 것을 골라 주세요.',
    hint: '최대 3개',
    required: true,
    max: 3,
    options: [
      { value: 'components', label: '컴포넌트' },
      { value: 'modules', label: '모듈' },
      { value: 'layouts', label: '레이아웃' },
      { value: 'themes', label: '테마' },
      { value: 'motion', label: '모션' },
      { value: 'docs', label: '문서' },
      { value: 'other', label: '기타', other: true },
    ],
  },
  {
    id: 'satisfaction',
    type: 'matrix',
    title: '항목별로 얼마나 만족하세요?',
    required: true,
    rows: [
      { id: 'quality', label: '디자인 품질' },
      { id: 'docs', label: '문서' },
      { id: 'a11y', label: '접근성' },
      { id: 'speed', label: '성능' },
    ],
    scale: ['매우 불만족', '불만족', '보통', '만족', '매우 만족'],
  },
  {
    id: NPS_ID,
    type: 'scale',
    title: '동료에게 네오웨이브를 추천할 가능성은 얼마나 되나요?',
    required: true,
    min: 0,
    max: 10,
    low: '전혀 추천하지 않음',
    high: '꼭 추천함',
  },
  {
    id: 'improve',
    type: 'text',
    title: '어떤 점이 가장 아쉬웠나요?',
    hint: '추천 점수가 낮은 이유를 알려 주시면 먼저 고치겠습니다.',
    required: true,
    multiline: true,
    minLength: 10,
    maxLength: 500,
    placeholder: '예: 다크 모드에서 표의 줄 구분이 잘 안 보여요.',
    when: (answers) => typeof answers[NPS_ID] === 'number' && (answers[NPS_ID] as number) <= 6,
  },
  {
    id: 'love',
    type: 'text',
    title: '가장 좋았던 점은 무엇인가요?',
    multiline: true,
    maxLength: 500,
    placeholder: '예: 모듈을 그대로 가져다 페이지를 금방 만들었어요.',
    when: (answers) => typeof answers[NPS_ID] === 'number' && (answers[NPS_ID] as number) >= 7,
  },
  {
    id: 'interview',
    type: 'single',
    title: '30분 화상 인터뷰에 참여하실래요?',
    hint: '참여하신 분께 커피 쿠폰을 보내 드려요.',
    required: true,
    options: [
      { value: 'yes', label: '네, 참여할게요' },
      { value: 'no', label: '이번에는 괜찮아요' },
    ],
  },
  {
    id: 'email',
    type: 'text',
    format: 'email',
    title: '연락받을 이메일을 알려 주세요.',
    hint: '인터뷰 일정 안내에만 쓰고, 끝나면 지웁니다.',
    required: true,
    maxLength: 80,
    placeholder: 'name@example.com',
    when: (answers) => answers.interview === 'yes',
  },
];

/* ---- 데모 집계(응답 128개 + 내 응답) -------------------------------------------- */

/** 0–10점별 응답 수 */
export const DEMO_NPS_COUNTS = [1, 0, 2, 3, 2, 6, 9, 14, 27, 31, 33];

/** 순 추천 지수 = 추천(9–10) 비율 − 비추천(0–6) 비율, -100 ~ 100 */
export function netPromoter(counts: number[]) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (!total) return { score: 0, total, promoters: 0, passives: 0, detractors: 0 };
  const detractors = counts.slice(0, 7).reduce((sum, count) => sum + count, 0);
  const passives = counts.slice(7, 9).reduce((sum, count) => sum + count, 0);
  const promoters = counts.slice(9).reduce((sum, count) => sum + count, 0);
  return { score: Math.round(((promoters - detractors) / total) * 100), total, promoters, passives, detractors };
}

export const npsGroup = (score: number) => (score >= 9 ? '추천' : score >= 7 ? '중립' : '비추천');

/** 기능별 고른 수(응답 128개 중) */
export const DEMO_FEATURE_COUNTS: Record<string, number> = {
  components: 96,
  modules: 71,
  layouts: 64,
  themes: 38,
  motion: 45,
  docs: 29,
  other: 6,
};
