/* 자동화 워크플로 — 단계 종류(이름 · 설정 칸 · 내놓는 값 · 시험 실행에서 하는 일). React 없이(workflow-model.test.mjs).
 *
 * 단계를 더하려면 STEPS에 한 항목. 설정 폼 · 검사 · 단계 목록 · 실행이 모두 이 표를 읽는다.
 * 글 칸의 {{이름}}은 앞 단계 값으로 바뀐다. 아무것도 실제로 보내지 않는다 — exec가 결과를 흉내 낸다.
 */
import type { IconName } from '@neowave/core';
import { josa } from '../shared/josa.ts';
import { isEmail } from '../shared/validate.ts';
import { checkScript, runScript, scriptOutputs, show, type Payload } from './workflow-script.ts';

export type { Payload, Value } from './workflow-script.ts';

export type Category = 'trigger' | 'action' | 'condition' | 'wait' | 'code';
export type StepType =
  | 'form'
  | 'schedule'
  | 'mail-in'
  | 'webhook'
  | 'mail'
  | 'message'
  | 'sheet'
  | 'task'
  | 'classify'
  | 'fetch'
  | 'if'
  | 'delay'
  | 'approval'
  | 'code';
export type Port = 'out' | 'yes' | 'no';
export type Config = Readonly<Record<string, string>>;

/** 분류 이름과 분류색 번호 — 화면 어디서나 같은 번호 */
export const CATEGORIES: Record<Category, { label: string; cat: 1 | 2 | 3 | 4 | 5 }> = {
  trigger: { label: '트리거', cat: 1 },
  action: { label: '동작', cat: 3 },
  condition: { label: '조건', cat: 4 },
  wait: { label: '대기', cat: 2 },
  code: { label: '코드', cat: 5 },
};
export const CATEGORY_ORDER: readonly Category[] = ['trigger', 'action', 'condition', 'wait', 'code'];

export interface Option {
  value: string;
  label: string;
}

export interface Field {
  key: string;
  label: string;
  /** name: 앞 단계 값 하나를 고르는 칸 · code: 수식 */
  kind: 'text' | 'textarea' | 'email' | 'url' | 'number' | 'time' | 'select' | 'name' | 'code';
  required?: boolean;
  /** {{이름}}을 넣을 수 있다 */
  vars?: boolean;
  placeholder?: string;
  hint?: string;
  options?: readonly Option[];
  min?: number;
  max?: number;
  unit?: string;
  when?: (config: Config) => boolean;
}

export interface Sample {
  id: string;
  label: string;
  payload: Payload;
}

export type Outcome = { ok: true; added: Payload; note: string; branch?: Port } | { ok: false; error: string };

export interface StepDef {
  type: StepType;
  category: Category;
  label: string;
  hint: string;
  icon: IconName;
  keywords: string;
  fields: readonly Field[];
  initial: Config;
  /** 시험 실행에서 걸리는 시간(ms) */
  ms: number;
  ports: readonly { id: Port; label: string }[];
  /** 카드에 한 줄로 보이는 설정. 비었으면 '' */
  summary: (config: Config) => string;
  /** 뒤 단계가 쓸 수 있게 되는 값 이름 */
  outputs: (config: Config) => string[];
  samples?: (config: Config) => readonly Sample[];
  /** 트리거가 아니면 — 칸은 이미 값으로 바뀐 글(text)로 온다 */
  exec?: (text: Config, payload: Payload, config: Config) => Outcome;
}

const OUT = [{ id: 'out', label: '' }] as const;
const options = (...labels: string[]): Option[] => labels.map((label) => ({ value: label, label }));
export const PEOPLE = options('김서준', '이도윤', '박하은', '강지유');

/* ---- {{이름}} ---------------------------------------------------------------------- */

const VAR = /\{\{\s*([^{}]+?)\s*\}\}/g;
export const varsIn = (text: string): string[] => [...text.matchAll(VAR)].map((match) => match[1]);
export const fillVars = (text: string, payload: Payload): string => text.replace(VAR, (_, name: string) => show(payload[name]));

/* ---- 시험 데이터 -------------------------------------------------------------------- */

const FORMS: Record<string, readonly Sample[]> = {
  '고객 문의': [
    {
      id: 'refund',
      label: '환불 요청(급함)',
      payload: { 이름: '김하늘', 이메일: 'haneul@example.com', 제목: '환불이 아직 안 보여요', 내용: '어제 취소한 의자 환불이 안 보여요. 급해서 오늘 안에 확인 부탁드려요.' },
    },
    {
      id: 'howto',
      label: '사용 방법 문의',
      payload: { 이름: '박도현', 이메일: 'dohyun@example.com', 제목: '내보내기 방법', 내용: '주문 목록을 표로 내보내는 방법이 궁금해요.' },
    },
    {
      id: 'no-mail',
      label: '메일 주소가 빈 문의',
      payload: { 이름: '최유진', 이메일: '', 제목: '로그인 오류', 내용: '로그인하면 오류 화면만 나와요.' },
    },
  ],
  '휴가 신청': [
    { id: 'two-days', label: '연차 2일', payload: { 이름: '이도윤', 이메일: 'doyun@example.com', 시작일: '12월 22일', 일수: 2, 사유: '가족 여행' } },
    { id: 'long', label: '연차 8일', payload: { 이름: '박하은', 이메일: 'haeun@example.com', 시작일: '1월 5일', 일수: 8, 사유: '해외 방문' } },
  ],
  '행사 신청': [{ id: 'team', label: '세 명 신청', payload: { 이름: '정민재', 이메일: 'minjae@example.com', 인원: 3 } }],
};

/* ---- 단계 표 ------------------------------------------------------------------------ */

const num = (text: string) => Number(text.replace(/,/g, ''));

const compare = (a: string, b: string, test: (a: number, b: number) => boolean) =>
  a.trim() && b.trim() && !Number.isNaN(num(a)) && !Number.isNaN(num(b)) ? test(num(a), num(b)) : null;

/** 조건 연산 — phrase는 카드에 보이는 말, 값이 필요 없는 것은 unary. test가 null이면 비교할 수 없는 값 */
export const OPERATORS: readonly (Option & { unary?: boolean; phrase: (right: string) => string; test: (a: string, b: string) => boolean | null })[] = [
  { value: 'is', label: '같으면', phrase: (right) => `${josa(right, '과/와')} 같으면`, test: (a, b) => a === b },
  { value: 'not', label: '다르면', phrase: (right) => `${josa(right, '과/와')} 다르면`, test: (a, b) => a !== b },
  { value: 'has', label: '포함하면', phrase: (right) => `${josa(right, '을/를')} 포함하면`, test: (a, b) => a.includes(b) },
  { value: 'gt', label: '더 크면', phrase: (right) => `${right}보다 크면`, test: (a, b) => compare(a, b, (x, y) => x > y) },
  { value: 'lt', label: '더 작으면', phrase: (right) => `${right}보다 작으면`, test: (a, b) => compare(a, b, (x, y) => x < y) },
  { value: 'empty', label: '비어 있으면', unary: true, phrase: () => '비어 있으면', test: (a) => a.trim() === '' },
];
const operatorOf = (config: Config) => OPERATORS.find((item) => item.value === config.op) ?? OPERATORS[0];

/** '내용 분류하기'가 보는 낱말 — 이름에 없는 말도 잡는다 */
const HINTS: Record<string, RegExp> = { 환불: /환불|취소|결제/, 오류: /오류|안 돼|안 되|로그인|멈/, 배송: /배송|도착|택배/ };

export const STEPS: readonly StepDef[] = [
  {
    type: 'form',
    category: 'trigger',
    label: '폼 제출',
    hint: '누가 폼을 보내면 시작',
    icon: 'clipboard-list',
    keywords: '문의 신청 설문 form 시작',
    ms: 350,
    ports: OUT,
    fields: [{ key: 'form', label: '어떤 폼', kind: 'select', required: true, options: options(...Object.keys(FORMS)) }],
    initial: { form: '' },
    summary: (config) => config.form && `‘${config.form}’ 폼`,
    outputs: (config) => Object.keys(FORMS[config.form]?.[0].payload ?? {}),
    samples: (config) => FORMS[config.form] ?? [],
  },
  {
    type: 'schedule',
    category: 'trigger',
    label: '정해진 시간',
    hint: '날마다 · 주마다 시작',
    icon: 'calendar',
    keywords: '예약 반복 매일 매주 아침 schedule 시작',
    ms: 300,
    ports: OUT,
    fields: [
      { key: 'repeat', label: '반복', kind: 'select', required: true, options: options('매일', '평일마다', '월요일마다', '매달 1일') },
      { key: 'time', label: '시각', kind: 'time', required: true },
    ],
    initial: { repeat: '평일마다', time: '09:00' },
    summary: (config) => [config.repeat, config.time].filter(Boolean).join(' '),
    outputs: () => ['날짜', '요일'],
    samples: () => [
      { id: 'weekday', label: '목요일 아침', payload: { 날짜: '12월 10일', 요일: '목' } },
      { id: 'monday', label: '월요일 아침', payload: { 날짜: '12월 14일', 요일: '월' } },
    ],
  },
  {
    type: 'mail-in',
    category: 'trigger',
    label: '메일 받음',
    hint: '새 메일이 오면 시작',
    icon: 'mail-check',
    keywords: '이메일 수신 mail 시작',
    ms: 350,
    ports: OUT,
    fields: [
      { key: 'inbox', label: '받는 주소', kind: 'email', required: true, placeholder: 'help@example.com' },
      { key: 'match', label: '제목에 들어간 말', kind: 'text', placeholder: '비우면 모든 메일' },
    ],
    initial: { inbox: '', match: '' },
    summary: (config) => config.inbox,
    outputs: () => ['이름', '이메일', '제목', '내용'],
    samples: () => [
      { id: 'invoice', label: '세금계산서 메일', payload: { 이름: '오세라', 이메일: 'sera@example.com', 제목: '12월 세금계산서', 내용: '12월 세금계산서를 보내 드려요. 확인 부탁드립니다.' } },
    ],
  },
  {
    type: 'webhook',
    category: 'trigger',
    label: '웹훅 받기',
    hint: '다른 시스템이 주소를 부르면 시작',
    icon: 'globe',
    keywords: 'webhook api 주문 시작',
    ms: 300,
    ports: OUT,
    fields: [{ key: 'path', label: '주소 끝', kind: 'text', required: true, placeholder: 'orders', hint: 'https://flow.example.com/in/ 뒤에 붙어요.' }],
    initial: { path: '' },
    summary: (config) => config.path && `/in/${config.path}`,
    outputs: () => ['주문번호', '금액', '이메일'],
    samples: () => [
      { id: 'big', label: '큰 주문', payload: { 주문번호: 'A-2041', 금액: 480000, 이메일: 'order@example.com' } },
      { id: 'small', label: '작은 주문', payload: { 주문번호: 'A-2042', 금액: 12000, 이메일: 'order@example.com' } },
    ],
  },

  {
    type: 'mail',
    category: 'action',
    label: '메일 보내기',
    hint: '정한 주소로 메일',
    icon: 'mail',
    keywords: '이메일 답장 발송 mail',
    ms: 900,
    ports: OUT,
    fields: [
      { key: 'to', label: '받는 사람', kind: 'email', required: true, vars: true, placeholder: 'name@example.com' },
      { key: 'subject', label: '제목', kind: 'text', required: true, vars: true },
      { key: 'body', label: '내용', kind: 'textarea', required: true, vars: true },
    ],
    initial: { to: '', subject: '', body: '' },
    summary: (config) => config.to && `${config.to}에게`,
    outputs: () => ['보낸메일'],
    exec: (text) => {
      if (!isEmail(text.to)) return { ok: false, error: `받는 사람 주소가 올바르지 않아요: ${text.to}` };
      return { ok: true, added: { 보낸메일: text.subject }, note: `${text.to}에게 메일을 보냈어요.` };
    },
  },
  {
    type: 'message',
    category: 'action',
    label: '메신저 알림',
    hint: '채널에 글 남기기',
    icon: 'message-circle',
    keywords: '채팅 채널 메시지 알림 message',
    ms: 600,
    ports: OUT,
    fields: [
      { key: 'channel', label: '채널', kind: 'select', required: true, options: options('#문의-긴급', '#문의', '#지표', '#휴가', '#전체') },
      { key: 'text', label: '보낼 글', kind: 'textarea', required: true, vars: true },
    ],
    initial: { channel: '', text: '' },
    summary: (config) => config.channel && `${config.channel} 채널`,
    outputs: () => ['보낸알림'],
    exec: (text) => ({ ok: true, added: { 보낸알림: text.text }, note: `${text.channel} 채널에 알렸어요.` }),
  },
  {
    type: 'sheet',
    category: 'action',
    label: '시트에 줄 추가',
    hint: '표 맨 아래에 기록',
    icon: 'table',
    keywords: '스프레드시트 엑셀 기록 표 sheet',
    ms: 750,
    ports: OUT,
    fields: [
      { key: 'sheet', label: '시트', kind: 'select', required: true, options: options('문의 기록', '지표 기록', '휴가 대장') },
      { key: 'row', label: '한 줄에 넣을 값', kind: 'text', required: true, vars: true, hint: '쉼표로 칸을 나눠요.' },
    ],
    initial: { sheet: '', row: '' },
    summary: (config) => config.sheet && `‘${config.sheet}’ 시트`,
    outputs: () => ['줄번호'],
    exec: (text) => ({ ok: true, added: { 줄번호: 129 }, note: `‘${text.sheet}’ 129번째 줄에 ${text.row.split(',').length}칸을 적었어요.` }),
  },
  {
    type: 'task',
    category: 'action',
    label: '할 일 만들기',
    hint: '담당자에게 할 일',
    icon: 'square-check',
    keywords: '업무 담당 태스크 티켓 task',
    ms: 700,
    ports: OUT,
    fields: [
      { key: 'title', label: '할 일', kind: 'text', required: true, vars: true },
      { key: 'who', label: '담당자', kind: 'select', required: true, options: PEOPLE },
      { key: 'days', label: '마감', kind: 'number', required: true, min: 0, max: 60, unit: '일 뒤' },
    ],
    initial: { title: '', who: '', days: '1' },
    summary: (config) => config.who && `${config.who} · ${config.days === '0' ? '오늘' : `${config.days}일 뒤`}까지`,
    outputs: () => ['할일번호'],
    exec: (text) => ({ ok: true, added: { 할일번호: 'T-318' }, note: `${text.who} 님에게 할 일 T-318을 만들었어요.` }),
  },
  {
    type: 'classify',
    category: 'action',
    label: '내용 분류하기',
    hint: '글을 읽고 종류 · 급함 판단',
    icon: 'sparkles',
    keywords: '자동 분류 라벨 긴급 classify ai',
    ms: 1200,
    ports: OUT,
    fields: [
      { key: 'source', label: '읽을 글', kind: 'text', required: true, vars: true },
      { key: 'labels', label: '나눌 종류', kind: 'text', required: true, placeholder: '환불, 오류, 기타', hint: '쉼표로 나눠요. 맞는 것이 없으면 맨 끝 종류가 돼요.' },
    ],
    initial: { source: '', labels: '' },
    summary: (config) => config.labels,
    outputs: () => ['분류', '긴급'],
    exec: (text) => {
      const labels = text.labels.split(',').map((label) => label.trim()).filter(Boolean);
      const found = labels.find((label) => text.source.includes(label) || HINTS[label]?.test(text.source)) ?? labels[labels.length - 1];
      const urgent = /급|바로|오늘 안|빨리/.test(text.source);
      return { ok: true, added: { 분류: found, 긴급: urgent }, note: urgent ? `‘${found}’ · 급한 글로 나눴어요.` : `${josa(`‘${found}’`, '으로/로')} 나눴어요.` };
    },
  },
  {
    type: 'fetch',
    category: 'action',
    label: '데이터 가져오기',
    hint: '주소에서 숫자 읽기',
    icon: 'server',
    keywords: '요청 http api 지표 fetch',
    ms: 1000,
    ports: OUT,
    fields: [{ key: 'url', label: '주소', kind: 'url', required: true, vars: true, placeholder: 'https://api.example.com/stats' }],
    initial: { url: '' },
    summary: (config) => config.url.replace(/^https?:\/\//, ''),
    outputs: () => ['방문자', '어제방문자', '가입'],
    exec: (text) =>
      /\/(404|missing)\b/.test(text.url)
        ? { ok: false, error: '404 — 그 주소에 데이터가 없어요. 주소를 확인해 주세요.' }
        : { ok: true, added: { 방문자: 1284, 어제방문자: 1612, 가입: 37 }, note: '숫자 3개를 가져왔어요.' },
  },

  {
    type: 'if',
    category: 'condition',
    label: '조건으로 나누기',
    hint: '맞으면 예, 아니면 아니요',
    icon: 'git-branch',
    keywords: '분기 만약 갈래 if',
    ms: 300,
    ports: [
      { id: 'yes', label: '예' },
      { id: 'no', label: '아니요' },
    ],
    fields: [
      { key: 'left', label: '볼 값', kind: 'name', required: true },
      { key: 'op', label: '비교', kind: 'select', required: true, options: OPERATORS.map(({ value, label }) => ({ value, label })) },
      { key: 'right', label: '비교할 값', kind: 'text', required: true, vars: true, when: (config) => !operatorOf(config).unary },
    ],
    initial: { left: '', op: 'is', right: '' },
    summary: (config) => config.left && `${josa(config.left, '이/가')} ${operatorOf(config).phrase(`‘${config.right}’`)}`,
    outputs: () => [],
    exec: (text, payload, config) => {
      const operator = operatorOf(config);
      const value = show(payload[config.left]);
      const result = operator.test(value, text.right);
      if (result === null) return { ok: false, error: `크기를 비교하려면 숫자여야 해요: ‘${value}’ · ‘${text.right}’` };
      return { ok: true, added: {}, branch: result ? 'yes' : 'no', note: `${config.left} 값이 ‘${value}’ — ${result ? '예' : '아니요'}로 갔어요.` };
    },
  },

  {
    type: 'delay',
    category: 'wait',
    label: '기다리기',
    hint: '정한 시간 뒤에 이어서',
    icon: 'hourglass',
    keywords: '지연 시간 대기 delay',
    ms: 800,
    ports: OUT,
    fields: [
      { key: 'amount', label: '얼마나', kind: 'number', required: true, min: 1, max: 999 },
      { key: 'unit', label: '단위', kind: 'select', required: true, options: options('분', '시간', '일') },
    ],
    initial: { amount: '10', unit: '분' },
    summary: (config) => config.amount && `${config.amount}${config.unit}`,
    outputs: () => [],
    exec: (text) => ({ ok: true, added: {}, note: `시험 실행이라 ${josa(`${text.amount}${text.unit}`, '을/를')} 건너뛰었어요.` }),
  },
  {
    type: 'approval',
    category: 'wait',
    label: '승인 기다리기',
    hint: '사람이 승인 · 거절하면 이어서',
    icon: 'shield-check',
    keywords: '결재 허락 확인 approval',
    ms: 500,
    ports: [
      { id: 'yes', label: '승인' },
      { id: 'no', label: '거절' },
    ],
    fields: [
      { key: 'who', label: '승인할 사람', kind: 'select', required: true, options: PEOPLE },
      { key: 'text', label: '물어볼 글', kind: 'textarea', required: true, vars: true },
    ],
    initial: { who: '', text: '' },
    summary: (config) => config.who && `${config.who} 승인`,
    outputs: () => ['승인자'],
    exec: (text) => ({ ok: true, added: { 승인자: text.who }, note: `${text.who} 님이 답했어요.` }),
  },

  {
    type: 'code',
    category: 'code',
    label: '값 계산하기',
    hint: '앞 값으로 새 값 만들기',
    icon: 'square-code',
    keywords: '수식 계산 스크립트 변환 code',
    ms: 400,
    ports: OUT,
    fields: [{ key: 'code', label: '계산', kind: 'code', required: true, placeholder: '증감 = 방문자 - 어제방문자', hint: '한 줄에 하나씩 ‘이름 = 식’. #로 시작하는 줄은 메모예요.' }],
    initial: { code: '' },
    summary: (config) => scriptOutputs(config.code).join(' · '),
    outputs: (config) => scriptOutputs(config.code),
    exec: (_text, payload, config) => {
      const { values, error } = runScript(config.code, payload);
      if (error) return { ok: false, error: `${error.line}번째 줄: ${error.message}` };
      return { ok: true, added: values, note: `값 ${Object.keys(values).length}개를 만들었어요.` };
    },
  },
];

const BY_TYPE = new Map(STEPS.map((step) => [step.type, step]));
export const stepDef = (type: StepType): StepDef => BY_TYPE.get(type)!;
export const portsOf = (type: StepType) => stepDef(type).ports;
export const isTrigger = (type: StepType) => stepDef(type).category === 'trigger';

/** 검색어로 거른 단계 목록 — 빈 분류는 뺀다 */
export function searchSteps(query: string): { category: Category; steps: StepDef[] }[] {
  const needle = query.trim().toLowerCase();
  return CATEGORY_ORDER.map((category) => ({
    category,
    steps: STEPS.filter(
      (step) => step.category === category && `${step.label} ${step.hint} ${step.keywords} ${CATEGORIES[category].label}`.toLowerCase().includes(needle),
    ),
  })).filter((group) => group.steps.length);
}

/* ---- 설정 칸 검사 ------------------------------------------------------------------- */

export const shownFields = (type: StepType, config: Config): Field[] => stepDef(type).fields.filter((field) => field.when?.(config) ?? true);

/** 이 칸의 문제 한 문장(없으면 null). known = 앞 단계에서 오는 값 이름 */
export function fieldProblem(field: Field, config: Config, known: ReadonlySet<string>): string | null {
  const value = (config[field.key] ?? '').trim();
  if (!value) {
    if (!field.required) return null;
    return field.kind === 'select' || field.kind === 'name' ? `${josa(field.label, '을/를')} 골라 주세요.` : `${josa(field.label, '을/를')} 적어 주세요.`;
  }
  if (field.vars) {
    const missing = varsIn(value).find((name) => !known.has(name));
    if (missing) return `앞 단계에 ‘${missing}’ 값이 없어요.`;
  }
  const plain = varsIn(value).length === 0;
  switch (field.kind) {
    case 'name':
      return known.has(value) ? null : `앞 단계에 ‘${value}’ 값이 없어요.`;
    case 'email':
      return plain && !isEmail(value) ? '메일 주소 모양이 아니에요.' : null;
    case 'url':
      return plain && !/^https?:\/\/[^\s/]+\.[^\s]+$/.test(value) ? 'https://로 시작하는 주소를 적어 주세요.' : null;
    case 'number': {
      const n = Number(value);
      const { min = -Infinity, max = Infinity } = field;
      return Number.isNaN(n) || n < min || n > max ? `${min}~${max} 사이 숫자를 적어 주세요.` : null;
    }
    case 'code': {
      const error = checkScript(value, known);
      return error && `${error.line}번째 줄: ${error.message}`;
    }
    default:
      return null;
  }
}

/** 시험 실행에서 한 단계가 하는 일. 빈 칸이 있으면 실패 — 값이 안 들어온 것과 설정을 안 한 것을 나눠 알린다 */
export function execStep(type: StepType, config: Config, payload: Payload): Outcome {
  const def = stepDef(type);
  const text: Record<string, string> = { ...config };
  for (const field of shownFields(type, config)) {
    const raw = config[field.key] ?? '';
    text[field.key] = (field.vars ? fillVars(raw, payload) : raw).trim();
    if (!field.required || text[field.key]) continue;
    const names = varsIn(raw);
    return {
      ok: false,
      error: names.length ? `${josa(field.label, '이/가')} 비었어요. ${names.map((name) => `{{${name}}}`).join(' · ')}에 들어온 값이 없어요.` : `${josa(field.label, '이/가')} 비어 있어요. 설정에서 채워 주세요.`,
    };
  }
  return def.exec ? def.exec(text, payload, config) : { ok: true, added: {}, note: '' };
}
