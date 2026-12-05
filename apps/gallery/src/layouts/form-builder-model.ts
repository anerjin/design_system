/*
 * 폼 빌더 (NW-L-FORM-BUILDER) — 편집하는 문항(초안)의 모양, 설문 문항(NW-M-SURVEY)으로 바꾸기, 게시 전 검사. React 없음.
 *
 * 초안은 저장 · 비교할 수 있게 함수 없이 데이터만 둔다. 보일 조건도 함수(`when`) 대신 규칙(rule)으로 두고,
 * 미리보기 · 게시할 때 toSurvey가 SurveyQuestion으로 바꾼다. 종류를 바꿔도 제목 · 선택지 같은 값은 남는다. owner: 54
 */
import type { SurveyAnswers, SurveyQuestion } from '../modules/surveyData.ts';

export type QuestionType = 'single' | 'multi' | 'matrix' | 'scale' | 'short' | 'long' | 'email';

export interface DraftOption {
  id: string;
  label: string;
  /** 고르면 직접 입력 칸("기타") */
  other?: boolean;
}

/** 이 문항을 보일 조건 — 앞 문항(source)의 답으로 */
export interface Rule {
  source: string;
  /** is · not: 하나 고르기, includes: 여러 개 고르기, gte · lte: 점수 */
  op: 'is' | 'not' | 'includes' | 'gte' | 'lte';
  /** 선택지 id 또는 점수 */
  value: string;
}

export interface DraftQuestion {
  id: string;
  type: QuestionType;
  title: string;
  hint: string;
  required: boolean;
  /** 하나 · 여러 개 고르기 */
  options: DraftOption[];
  /** 여러 개 고르기 — 최대 개수(null이면 제한 없음) */
  max: number | null;
  /** 표로 평가 — 행과 단계 이름 */
  rows: DraftOption[];
  scale: string[];
  /** 점수 */
  from: number;
  to: number;
  low: string;
  high: string;
  /** 글 */
  placeholder: string;
  minLength: number | null;
  maxLength: number | null;
  rule: Rule | null;
}

export interface DraftForm {
  title: string;
  description: string;
  questions: DraftQuestion[];
}

export interface Problem {
  /** 문항 id — 폼 전체면 null */
  id: string | null;
  /** 고칠 칸(속성 패널의 data-field) */
  field: 'form-title' | 'title' | 'options' | 'max' | 'rows' | 'scale' | 'range' | 'length' | 'rule';
  message: string;
}

export const TYPES: { type: QuestionType; label: string; icon: string; hint: string }[] = [
  { type: 'single', label: '하나 고르기', icon: 'circle-dot', hint: '선택지 중 하나' },
  { type: 'multi', label: '여러 개 고르기', icon: 'square-check', hint: '최대 개수를 정할 수 있어요' },
  { type: 'short', label: '짧은 글', icon: 'type', hint: '이름 · 한 줄 답' },
  { type: 'long', label: '긴 글', icon: 'text-align-start', hint: '의견 · 자유롭게' },
  { type: 'email', label: '이메일', icon: 'mail', hint: '주소 형식을 검사해요' },
  { type: 'scale', label: '점수', icon: 'star', hint: '1–5, 0–10 같은 척도' },
  { type: 'matrix', label: '표로 평가', icon: 'grid-2x2', hint: '항목마다 같은 단계로' },
];
export const typeLabel = (type: QuestionType) => TYPES.find((item) => item.type === type)!.label;
export const typeIcon = (type: QuestionType) => TYPES.find((item) => item.type === type)!.icon;

let seq = 0;
/** 화면에서 newId를 넘기지 않을 때(테스트) 쓰는 id */
const localId = (prefix: string) => `${prefix}${(++seq).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** 새 문항 — 종류마다 바로 미리볼 수 있는 기본값 */
export function newQuestion(type: QuestionType, makeId: (prefix: string) => string = localId): DraftQuestion {
  const option = (label: string): DraftOption => ({ id: makeId('o'), label });
  return {
    id: makeId('q'),
    type,
    title: '',
    hint: '',
    required: false,
    options: type === 'single' || type === 'multi' ? [option('선택지 1'), option('선택지 2')] : [],
    max: null,
    rows: type === 'matrix' ? [option('항목 1'), option('항목 2')] : [],
    scale: type === 'matrix' ? ['낮음', '보통', '높음'] : [],
    from: 1,
    to: 5,
    low: type === 'scale' ? '아쉬워요' : '',
    high: type === 'scale' ? '아주 좋아요' : '',
    placeholder: '',
    minLength: null,
    maxLength: null,
    rule: null,
  };
}

/** 종류 바꾸기 — 제목 · 도움말 · 필수 · 조건은 그대로, 선택지는 고르기끼리 옮긴다 */
export function changeType(question: DraftQuestion, type: QuestionType, makeId: (prefix: string) => string = localId): DraftQuestion {
  if (question.type === type) return question;
  const fresh = newQuestion(type, makeId);
  const choice = (t: QuestionType) => t === 'single' || t === 'multi';
  return {
    ...fresh,
    id: question.id,
    title: question.title,
    hint: question.hint,
    required: question.required,
    rule: question.rule,
    options: choice(type) && choice(question.type) ? question.options : fresh.options,
    rows: type === 'matrix' && question.rows.length ? question.rows : fresh.rows,
    scale: type === 'matrix' && question.scale.length ? question.scale : fresh.scale,
    placeholder: question.placeholder,
  };
}

/** 복제 — 새 id(선택지 id도 새로) */
export function duplicate(question: DraftQuestion, makeId: (prefix: string) => string = localId): DraftQuestion {
  return {
    ...question,
    id: makeId('q'),
    title: question.title ? `${question.title} (사본)` : '',
    options: question.options.map((option) => ({ ...option, id: makeId('o') })),
    rows: question.rows.map((row) => ({ ...row, id: makeId('o') })),
  };
}

/* ---- 조건 ------------------------------------------------------------------------------ */

/** 조건에 쓸 수 있는 앞 문항(고르기 · 점수) */
export const ruleSources = (questions: readonly DraftQuestion[], id: string) => {
  const index = questions.findIndex((question) => question.id === id);
  return questions.slice(0, Math.max(0, index)).filter((question) => question.type === 'single' || question.type === 'multi' || question.type === 'scale');
};

/** 고른 앞 문항에 맞는 첫 규칙 */
export function defaultRule(source: DraftQuestion): Rule {
  if (source.type === 'scale') return { source: source.id, op: 'lte', value: String(Math.floor((source.from + source.to) / 2)) };
  return { source: source.id, op: source.type === 'multi' ? 'includes' : 'is', value: source.options[0]?.id ?? '' };
}

export const OPS: Record<Rule['op'], string> = {
  is: '을(를) 고르면',
  not: '을(를) 고르지 않으면',
  includes: '을(를) 하나로 고르면',
  gte: '점 이상이면',
  lte: '점 이하면',
};

/** 문항 번호 붙인 짧은 이름 — "Q3 참가 방식" */
export const questionName = (questions: readonly DraftQuestion[], id: string) => {
  const index = questions.findIndex((question) => question.id === id);
  if (index < 0) return '지운 문항';
  const title = questions[index].title.trim() || '(제목 없음)';
  return `Q${index + 1} ${title.length > 18 ? `${title.slice(0, 18)}…` : title}`;
};

/** "Q3 참가 방식에서 ‘현장 참석’을(를) 고르면" — 조건 배지 · 요약 */
export function ruleText(questions: readonly DraftQuestion[], rule: Rule): string {
  const source = questions.find((question) => question.id === rule.source);
  const name = questionName(questions, rule.source);
  if (!source) return `${name}의 답에 따라`;
  if (rule.op === 'gte' || rule.op === 'lte') return `${name}이(가) ${rule.value}${OPS[rule.op]}`;
  const option = source.options.find((item) => item.id === rule.value);
  return `${name}에서 ‘${option?.label || '없는 선택지'}’${OPS[rule.op]}`;
}

/** 규칙 → 설문의 when */
function whenOf(rule: Rule): (answers: SurveyAnswers) => boolean {
  return (answers) => {
    const answer = answers[rule.source];
    switch (rule.op) {
      case 'is':
        return answer === rule.value;
      case 'not':
        return answer !== undefined && answer !== rule.value;
      case 'includes':
        return Array.isArray(answer) && answer.includes(rule.value);
      case 'gte':
        return typeof answer === 'number' && answer >= Number(rule.value);
      case 'lte':
        return typeof answer === 'number' && answer <= Number(rule.value);
    }
  };
}

/* ---- 설문으로 ---------------------------------------------------------------------------- */

/** 초안 → NW-M-SURVEY 문항. 선택지 값은 선택지 id */
export function toSurvey(questions: readonly DraftQuestion[]): SurveyQuestion[] {
  return questions.map((question): SurveyQuestion => {
    const base = {
      id: question.id,
      title: question.title.trim() || '(제목 없음)',
      hint: question.hint.trim() || undefined,
      required: question.required,
      when: question.rule ? whenOf(question.rule) : undefined,
    };
    const options = question.options.map((option) => ({ value: option.id, label: option.label.trim() || '(빈 선택지)', other: option.other }));
    switch (question.type) {
      case 'single':
        return { ...base, type: 'single', options };
      case 'multi':
        return { ...base, type: 'multi', options, max: question.max ?? undefined };
      case 'matrix':
        return { ...base, type: 'matrix', rows: question.rows.map((row) => ({ id: row.id, label: row.label.trim() || '(빈 항목)' })), scale: question.scale };
      case 'scale':
        return { ...base, type: 'scale', min: question.from, max: question.to, low: question.low, high: question.high };
      case 'short':
      case 'long':
      case 'email':
        return {
          ...base,
          type: 'text',
          multiline: question.type === 'long' || undefined,
          format: question.type === 'email' ? 'email' : undefined,
          minLength: question.minLength ?? undefined,
          maxLength: question.maxLength ?? undefined,
          placeholder: question.placeholder.trim() || (question.type === 'email' ? 'name@example.com' : undefined),
        };
    }
  });
}

/* ---- 검사 ------------------------------------------------------------------------------- */

function duplicates(list: readonly DraftOption[]) {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const item of list) {
    const label = item.label.trim();
    if (!label) continue;
    if (seen.has(label)) twice.add(label);
    seen.add(label);
  }
  return [...twice];
}

/** 게시를 막는 문제 — 폼 머리부터 문항 순서대로 */
export function problems(form: DraftForm): Problem[] {
  const list: Problem[] = [];
  if (!form.title.trim()) list.push({ id: null, field: 'form-title', message: '폼 제목을 적어 주세요.' });
  if (!form.questions.length) list.push({ id: null, field: 'form-title', message: '문항을 하나 이상 넣어 주세요.' });
  form.questions.forEach((question, index) => {
    const add = (field: Problem['field'], message: string) => list.push({ id: question.id, field, message });
    if (!question.title.trim()) add('title', '질문을 적어 주세요.');
    if (question.type === 'single' || question.type === 'multi') {
      if (question.options.length < 2) add('options', '선택지를 두 개 이상 두세요.');
      else if (question.options.some((option) => !option.label.trim())) add('options', '비어 있는 선택지가 있어요.');
      const twice = duplicates(question.options);
      if (twice.length) add('options', `같은 선택지가 두 번 있어요: ${twice.join(', ')}`);
      if (question.type === 'multi' && question.max !== null && (question.max < 1 || question.max > question.options.length))
        add('max', `최대 개수는 1–${question.options.length} 사이여야 해요.`);
    }
    if (question.type === 'matrix') {
      if (!question.rows.length) add('rows', '평가할 항목을 하나 이상 두세요.');
      else if (question.rows.some((row) => !row.label.trim())) add('rows', '비어 있는 항목이 있어요.');
      if (question.scale.filter((step) => step.trim()).length < 2) add('scale', '단계를 두 개 이상 두세요.');
    }
    if (question.type === 'scale') {
      if (question.from >= question.to) add('range', '끝 점수가 시작 점수보다 커야 해요.');
      else if (question.to - question.from > 10) add('range', '점수 칸은 11개(0–10)까지예요.');
    }
    if ((question.type === 'short' || question.type === 'long') && question.minLength !== null && question.maxLength !== null && question.minLength > question.maxLength)
      add('length', '최소 글자 수가 최대보다 커요.');
    const rule = question.rule;
    if (rule) {
      const at = form.questions.findIndex((item) => item.id === rule.source);
      const source = form.questions[at];
      if (!source) add('rule', '조건에 쓴 문항이 지워졌어요. 조건을 다시 고르세요.');
      else if (at > index) add('rule', `조건에 쓴 ${questionName(form.questions, source.id)}이(가) 이 문항보다 뒤에 있어요.`);
      else if ((rule.op === 'gte' || rule.op === 'lte') !== (source.type === 'scale') || (rule.op === 'includes') !== (source.type === 'multi'))
        add('rule', '조건에 쓴 문항의 종류가 바뀌었어요. 조건을 다시 고르세요.');
      else if (source.type !== 'scale' && !source.options.some((option) => option.id === rule.value)) add('rule', '조건에 쓴 선택지가 없어요.');
      else if (source.type === 'scale' && !(Number(rule.value) >= source.from && Number(rule.value) <= source.to))
        add('rule', `조건 점수는 ${source.from}–${source.to} 사이여야 해요.`);
    }
  });
  return list;
}

/** 게시본과 비교할 서명 */
export const signature = (form: DraftForm) => JSON.stringify(form);

/* ---- 데모 ------------------------------------------------------------------------------- */

export function demoForm(makeId: (prefix: string) => string = localId): DraftForm {
  const q = (type: QuestionType, patch: Partial<DraftQuestion>): DraftQuestion => ({ ...newQuestion(type, makeId), ...patch });
  const opts = (...labels: string[]) => labels.map((label) => ({ id: makeId('o'), label }));
  const how = q('single', { title: '어떻게 참가하세요?', required: true, options: opts('현장 참석', '온라인으로', '아직 정하지 못했어요') });
  const score = q('scale', { title: '지난 모임은 어떠셨어요?', hint: '처음 오시면 건너뛰어도 돼요.', from: 1, to: 5, low: '아쉬워요', high: '아주 좋아요' });
  return {
    title: '12월 디자인 시스템 모임 참가 신청',
    description: '12월 19일(토) 오후 2시, 성수 · 온라인 동시 진행이에요. 3분이면 끝나요.',
    questions: [
      q('short', { title: '이름', required: true, placeholder: '홍길동', maxLength: 20 }),
      q('email', { title: '안내를 받을 이메일', required: true, hint: '입장 링크와 자료를 보내 드려요.' }),
      how,
      q('single', {
        title: '식사는 어떻게 할까요?',
        options: opts('일반식', '채식', '필요 없어요'),
        rule: { source: how.id, op: 'is', value: how.options[0].id },
      }),
      { ...q('multi', { title: '듣고 싶은 주제를 골라 주세요', hint: '두 개까지', max: 2 }), options: [...opts('토큰 · 테마', '접근성', '모션'), { id: makeId('o'), label: '기타', other: true }] },
      score,
      q('long', {
        title: '어떤 점이 아쉬웠나요?',
        placeholder: '다음 모임에서 고칠게요.',
        maxLength: 300,
        rule: { source: score.id, op: 'lte', value: '3' },
      }),
      q('matrix', { title: '세션마다 기대하는 정도', rows: opts('발표', '실습', '네트워킹'), scale: ['낮음', '보통', '높음'] }),
    ],
  };
}
