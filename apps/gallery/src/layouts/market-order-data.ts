import type { IconName } from '@neowave/core';
import { newId } from '../shared/ids';
import { PACKAGE_KEYS, getService, type CategoryId, type MarketService, type PackageKey } from './market-data';
import { MAX_QTY, orderDays, type MarketOrder } from './market-service-buy';

/*
 * 주문 진행(NW-L-MARKET-ORDER)의 데이터 — 단계, 요구사항 질문, 데모 주문, 주문을 바꾸는 순수 함수(orderReducer).
 * 서비스·패키지·판매자는 마켓 데이터(market-data)를 읽기만 한다. 시각은 동작이 넘겨준다(at) — 함수는 순수하다.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** 이 데모의 구매자 */
export const BUYER = { name: '김서준', initials: '서준' };

/** 납품 뒤 구매자가 아무것도 하지 않으면 이 날 수 뒤에 저절로 구매 확정 */
export const AUTO_CONFIRM_DAYS = 3;

export type OrderStage = 'brief' | 'working' | 'delivered' | 'confirmed' | 'cancelled';
export type OrderView = 'buyer' | 'seller';

export const ORDER_STEPS: { id: 'paid' | Exclude<OrderStage, 'cancelled'>; label: string; icon: IconName }[] = [
  { id: 'paid', label: '결제 완료', icon: 'credit-card' },
  { id: 'brief', label: '요구사항 제출', icon: 'file-text' },
  { id: 'working', label: '작업 중', icon: 'pen-tool' },
  { id: 'delivered', label: '납품 확인', icon: 'package' },
  { id: 'confirmed', label: '구매 확정', icon: 'badge-check' },
];

const STEP_INDEX: Record<Exclude<OrderStage, 'cancelled'>, number> = { brief: 1, working: 2, delivered: 3, confirmed: 4 };

/** Steps의 currentStep — 취소된 주문은 취소한 단계에 멈춘다 */
export const stepIndex = (state: OrderState) => STEP_INDEX[state.stage === 'cancelled' ? (state.cancelledFrom ?? 'brief') : state.stage];

/* ---- 주문 ---------------------------------------------------------------------------- */

export interface OrderFile {
  id: string;
  name: string;
  size: number;
}

export interface OrderMessage {
  id: string;
  /** system = 주문에 일어난 일(납품·수정 요청·연장…)을 대화 사이에 한 줄로 */
  from: 'buyer' | 'seller' | 'system';
  text: string;
  at: number;
  icon?: IconName;
}

export interface OrderDelivery {
  id: string;
  /** 몇 번째 납품 */
  round: number;
  at: number;
  note: string;
  files: OrderFile[];
}

export interface OrderEvent {
  id: string;
  at: number;
  text: string;
  icon: IconName;
}

export interface OrderState {
  number: string;
  serviceId: string;
  order: MarketOrder;
  paidAt: number;
  stage: OrderStage;
  /** 납품 마감 — 요구사항을 받은 때부터 작업일. 받기 전에는 null */
  dueAt: number | null;
  brief: { answers: Record<string, string>; files: OrderFile[]; at: number } | null;
  deliveries: OrderDelivery[];
  revisionsUsed: number;
  /** 지금 반영 중인 수정 요청 */
  revision: string | null;
  /** 납품한 뒤 저절로 확정되는 때 */
  autoConfirmAt: number | null;
  /** 판매자가 보낸 마감 연장 요청(구매자 응답 대기) */
  extension: { days: number; reason: string } | null;
  /** 구매자가 보낸 취소 요청 — 판매자가 거절하면 마켓 중재(disputed) */
  cancel: { reason: string; detail: string; status: 'pending' | 'disputed' } | null;
  cancelledFrom: Exclude<OrderStage, 'cancelled'> | null;
  review: { rating: number; text: string; at: number } | null;
  messages: OrderMessage[];
  log: OrderEvent[];
}

/** 남은 수정 횟수 — 무제한이면 null */
export function revisionsLeft(service: MarketService, state: OrderState): number | null {
  const limit = service.packages[state.order.pkg].revisions;
  return limit === null ? null : Math.max(0, limit - state.revisionsUsed);
}

/* ---- 요구사항 질문 --------------------------------------------------------------------- */

export interface BriefQuestion {
  id: string;
  label: string;
  kind: 'input' | 'textarea' | 'select';
  options?: string[];
  required?: boolean;
  placeholder?: string;
}

const BRIEF: Record<CategoryId, BriefQuestion[]> = {
  design: [
    { id: 'name', label: '브랜드·상호 이름', kind: 'input', required: true, placeholder: '예: 오늘의 빵집 (영문 표기도 함께)' },
    { id: 'mood', label: '원하는 느낌', kind: 'select', required: true, options: ['따뜻하고 친근한', '단정하고 고급스러운', '경쾌하고 젊은', '믿음직하고 전문적인', '잘 모르겠어요 — 추천해 주세요'] },
    { id: 'purpose', label: '쓰일 자리와 꼭 반영할 점', kind: 'textarea', required: true, placeholder: '간판·앱 아이콘·명함처럼 쓰일 곳과, 피하고 싶은 색이나 형태를 적어 주세요' },
  ],
  dev: [
    { id: 'site', label: '만들 서비스·사이트', kind: 'input', required: true, placeholder: '예: 동네 필라테스 예약 사이트' },
    { id: 'stack', label: '기술·호스팅', kind: 'select', options: ['정해진 것 없음 — 추천해 주세요', 'React / Next.js', '워드프레스', '기존 코드에 이어서'] },
    { id: 'purpose', label: '꼭 필요한 기능', kind: 'textarea', required: true, placeholder: '로그인, 결제, 관리자 화면처럼 빠지면 안 되는 기능을 적어 주세요' },
  ],
  video: [
    { id: 'channel', label: '올릴 곳', kind: 'select', required: true, options: ['유튜브', '인스타그램 릴스', '틱톡', '사내·행사용'] },
    { id: 'length', label: '원하는 길이', kind: 'input', placeholder: '예: 8–10분' },
    { id: 'purpose', label: '편집 방향과 참고 영상', kind: 'textarea', required: true, placeholder: '자막 스타일, 컷 속도, 참고할 채널 주소를 적어 주세요' },
  ],
  marketing: [
    { id: 'product', label: '알릴 상품·서비스', kind: 'input', required: true },
    { id: 'budget', label: '한 달 광고 예산', kind: 'select', options: ['100만 원 미만', '100–300만 원', '300–1,000만 원', '1,000만 원 이상'] },
    { id: 'purpose', label: '목표와 지금 상황', kind: 'textarea', required: true, placeholder: '늘리고 싶은 숫자(매출, 문의, 가입)와 지금까지 해 본 광고를 적어 주세요' },
  ],
  translation: [
    { id: 'pair', label: '언어', kind: 'select', required: true, options: ['한국어 → 영어', '영어 → 한국어', '한국어 → 일본어', '일본어 → 한국어'] },
    { id: 'field', label: '분야', kind: 'input', placeholder: '예: IT 매뉴얼, 계약서' },
    { id: 'purpose', label: '용도와 지켜야 할 용어', kind: 'textarea', required: true },
  ],
  writing: [
    { id: 'kind', label: '글 종류', kind: 'select', required: true, options: ['보도자료', '상세페이지 문구', '블로그 글', '자기소개서'] },
    { id: 'tone', label: '말투', kind: 'input', placeholder: '예: 친근한 존댓말' },
    { id: 'purpose', label: '꼭 들어갈 내용', kind: 'textarea', required: true },
  ],
  business: [
    { id: 'stage', label: '회사 단계', kind: 'select', required: true, options: ['예비 창업', '시드', '시리즈 A', '그 이후'] },
    { id: 'deadline', label: '발표·제출일', kind: 'input', placeholder: '예: 12월 20일 데모데이' },
    { id: 'purpose', label: '사업 요약과 강조할 점', kind: 'textarea', required: true },
  ],
  lesson: [
    { id: 'level', label: '지금 수준', kind: 'select', required: true, options: ['처음 배워요', '기초는 알아요', '실무에서 써요'] },
    { id: 'time', label: '수업할 수 있는 시간', kind: 'input', placeholder: '예: 평일 저녁 8시 이후' },
    { id: 'purpose', label: '배우고 싶은 것', kind: 'textarea', required: true },
  ],
};

export const briefQuestions = (service: MarketService) => BRIEF[service.categoryId];

/** 취소·분쟁 사유 */
export const CANCEL_REASONS = ['작업이 늦어지고 있어요', '요구사항과 다른 결과물이에요', '판매자와 연락이 안 돼요', '단순 변심이에요', '그 밖의 이유'];

/* ---- 주소 → 주문 ------------------------------------------------------------------------- */

export interface OrderParams {
  service: string | null;
  package: string | null;
  options: string | null;
  qty: string | null;
}

/** 서비스 상세의 결제가 넘긴 주문(&service=&package=&options=&qty=). 서비스가 없으면 null(데모 주문) */
export function orderFromParams(params: OrderParams): { service: MarketService; order: MarketOrder } | null {
  const service = getService(params.service);
  if (!service) return null;
  const pkg = PACKAGE_KEYS.includes(params.package as PackageKey) ? (params.package as PackageKey) : 'standard';
  const picked = (params.options ?? '').split(',');
  const options = service.options.filter((option) => picked.includes(option.id)).map((option) => option.id);
  const qty = Math.min(MAX_QTY, Math.max(1, Math.round(Number(params.qty) || 1)));
  return { service, order: { pkg, options, qty } };
}

const DATE_CODE = (at: number) => {
  const date = new Date(at);
  return `${String(date.getFullYear()).slice(2)}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
};

function orderNumber(serviceId: string, at: number): string {
  let hash = 0;
  for (const char of serviceId) hash = (hash * 31 + char.charCodeAt(0)) % 9000;
  return `MK-${DATE_CODE(at)}-${1000 + hash}`;
}

const file = (name: string, mb: number): OrderFile => ({ id: newId('file'), name, size: Math.round(mb * 1024 * 1024) });

function base(service: MarketService, order: MarketOrder, paidAt: number): OrderState {
  return {
    number: orderNumber(service.id, paidAt),
    serviceId: service.id,
    order,
    paidAt,
    stage: 'brief',
    dueAt: null,
    brief: null,
    deliveries: [],
    revisionsUsed: 0,
    revision: null,
    autoConfirmAt: null,
    extension: null,
    cancel: null,
    cancelledFrom: null,
    review: null,
    messages: [
      { id: newId('msg'), from: 'system', icon: 'credit-card', text: '결제를 마쳤어요. 요구사항을 보내 주시면 작업을 시작해요.', at: paidAt },
      {
        id: newId('msg'),
        from: 'seller',
        text: '안녕하세요, 주문 감사드려요! 요구사항을 보내 주시면 확인하고 바로 연락드릴게요.',
        at: paidAt + 2 * MINUTE,
      },
    ],
    log: [{ id: newId('log'), at: paidAt, text: '결제 완료', icon: 'credit-card' }],
  };
}

/** 방금 결제한 주문 — 요구사항부터 */
export function freshOrder(service: MarketService, order: MarketOrder, now = Date.now()): OrderState {
  return base(service, order, now);
}

/** 주소에 서비스가 없을 때 — 1차 납품을 받아 확인할 차례인 주문 */
export function demoOrder(now = Date.now()): { service: MarketService; state: OrderState } {
  const service = getService('logo-signature')!;
  const order: MarketOrder = { pkg: 'deluxe', options: ['source'], qty: 1 };
  const paidAt = now - 6 * DAY - 3 * HOUR;
  const briefAt = paidAt + 2 * HOUR;
  const deliveredAt = now - 5 * HOUR;
  const state = base(service, order, paidAt);
  return {
    service,
    state: {
      ...state,
      stage: 'delivered',
      dueAt: briefAt + orderDays(service, order) * DAY,
      brief: {
        at: briefAt,
        answers: {
          name: '오늘의 빵집 (Today Bakery)',
          mood: '따뜻하고 친근한',
          purpose: '간판과 포장 스티커, 인스타그램 프로필에 써요. 밀 이삭이나 빵 모양을 넣되 너무 귀엽지는 않았으면 해요. 갈색·베이지 계열이 좋아요.',
        },
        files: [file('매장 사진.jpg', 2.4), file('참고 로고 모음.pdf', 5.1)],
      },
      deliveries: [
        {
          id: newId('delivery'),
          round: 1,
          at: deliveredAt,
          note: '시안 네 가지와 명함 앞뒤를 보내 드려요. A안은 밀 이삭을 이니셜 T에 녹였고, C안은 오븐 아치를 모티프로 했어요. 간판과 스티커에 올린 목업도 함께 넣었어요.',
          files: [
            file('시안 A — 밀 이삭.png', 1.8),
            file('시안 B — 원형 엠블럼.png', 1.6),
            file('시안 C — 오븐 아치.png', 1.7),
            file('시안 D — 손글씨.png', 1.5),
            file('명함 앞뒤.pdf', 3.2),
            file('목업 모음.zip', 18.4),
          ],
        },
      ],
      autoConfirmAt: deliveredAt + AUTO_CONFIRM_DAYS * DAY,
      messages: [
        ...state.messages,
        { id: newId('msg'), from: 'system', icon: 'file-text', text: '요구사항을 보냈어요.', at: briefAt },
        { id: newId('msg'), from: 'buyer', text: '매장 사진이랑 참고 자료 같이 올렸어요. 잘 부탁드려요!', at: briefAt + MINUTE },
        { id: newId('msg'), from: 'seller', text: '확인했어요. 따뜻한 느낌으로 네 가지 방향을 잡아 볼게요. 영문 표기는 첫 글자만 대문자가 좋으세요?', at: briefAt + 40 * MINUTE },
        { id: newId('msg'), from: 'buyer', text: '네, 첫 글자만 대문자로 부탁드려요.', at: briefAt + 3 * HOUR },
        { id: newId('msg'), from: 'system', icon: 'package', text: '1차 납품이 도착했어요 · 파일 6개', at: deliveredAt },
        { id: newId('msg'), from: 'seller', text: '보내 드렸어요. 편하게 보시고 고칠 점 말씀 주세요!', at: deliveredAt + MINUTE },
      ],
      log: [
        ...state.log,
        { id: newId('log'), at: briefAt, text: '요구사항 제출', icon: 'file-text' },
        { id: newId('log'), at: deliveredAt, text: '1차 납품', icon: 'package' },
      ],
    },
  };
}

/* ---- 주문을 바꾸는 일 --------------------------------------------------------------------- */

export type OrderAction =
  | { type: 'brief'; at: number; answers: Record<string, string>; files: OrderFile[]; days: number }
  | { type: 'message'; at: number; from: 'buyer' | 'seller'; text: string }
  | { type: 'deliver'; at: number; note: string; files: OrderFile[] }
  | { type: 'revise'; at: number; text: string }
  | { type: 'confirm'; at: number; auto?: boolean }
  | { type: 'review'; at: number; rating: number; text: string }
  | { type: 'extend'; at: number; days: number; reason: string }
  | { type: 'extend-answer'; at: number; accept: boolean }
  | { type: 'extend-withdraw'; at: number }
  | { type: 'cancel'; at: number; reason: string; detail: string }
  | { type: 'cancel-answer'; at: number; accept: boolean }
  | { type: 'cancel-withdraw'; at: number };

/** 화면이 보내는 동작 — 시각(at)은 보내는 쪽이 붙인다 */
export type OrderIntent = { [K in OrderAction['type']]: Omit<Extract<OrderAction, { type: K }>, 'at'> }[OrderAction['type']];

/** 대화에 한 줄 + 주문 기록에 한 줄 */
function note(state: OrderState, at: number, icon: IconName, text: string, logText = text): OrderState {
  return {
    ...state,
    messages: [...state.messages, { id: newId('msg'), from: 'system', icon, text, at }],
    log: [...state.log, { id: newId('log'), at, text: logText, icon }],
  };
}

const ROUND = (round: number) => `${round}차`;

export function orderReducer(state: OrderState, action: OrderAction): OrderState {
  const { at } = action;
  switch (action.type) {
    case 'brief':
      if (state.stage !== 'brief') return state;
      return note(
        { ...state, stage: 'working', brief: { answers: action.answers, files: action.files, at }, dueAt: at + action.days * DAY },
        at,
        'file-text',
        action.files.length ? `요구사항을 보냈어요 · 파일 ${action.files.length}개` : '요구사항을 보냈어요.',
        '요구사항 제출',
      );
    case 'message':
      return { ...state, messages: [...state.messages, { id: newId('msg'), from: action.from, text: action.text, at }] };
    case 'deliver': {
      if (state.stage !== 'working') return state;
      const round = state.deliveries.length + 1;
      return note(
        {
          ...state,
          stage: 'delivered',
          revision: null,
          extension: null,
          autoConfirmAt: at + AUTO_CONFIRM_DAYS * DAY,
          deliveries: [...state.deliveries, { id: newId('delivery'), round, at, note: action.note, files: action.files }],
        },
        at,
        'package',
        `${ROUND(round)} 납품이 도착했어요 · 파일 ${action.files.length}개`,
        `${ROUND(round)} 납품`,
      );
    }
    case 'revise':
      if (state.stage !== 'delivered') return state;
      return note(
        { ...state, stage: 'working', revision: action.text, revisionsUsed: state.revisionsUsed + 1, autoConfirmAt: null },
        at,
        'repeat',
        `수정을 요청했어요 — “${action.text}”`,
        `수정 요청 ${state.revisionsUsed + 1}회`,
      );
    case 'confirm':
      if (state.stage !== 'delivered') return state;
      return note(
        { ...state, stage: 'confirmed', autoConfirmAt: null, cancel: null },
        at,
        'badge-check',
        action.auto ? `납품 뒤 ${AUTO_CONFIRM_DAYS}일이 지나 구매가 저절로 확정됐어요.` : '구매를 확정했어요. 대금이 판매자에게 전달돼요.',
        action.auto ? '자동 구매 확정' : '구매 확정',
      );
    case 'review':
      if (state.stage !== 'confirmed') return state;
      return note({ ...state, review: { rating: action.rating, text: action.text, at } }, at, 'star', `후기를 남겼어요 · 별 ${action.rating}개`, '후기 작성');
    case 'extend':
      if (state.stage !== 'working') return state;
      return note({ ...state, extension: { days: action.days, reason: action.reason } }, at, 'calendar', `판매자가 마감을 ${action.days}일 미루자고 요청했어요 — “${action.reason}”`, `마감 연장 요청 ${action.days}일`);
    case 'extend-answer': {
      if (!state.extension) return state;
      const days = state.extension.days;
      return action.accept
        ? note({ ...state, extension: null, dueAt: (state.dueAt ?? at) + days * DAY }, at, 'calendar', `마감을 ${days}일 미뤘어요.`, `마감 ${days}일 연장`)
        : note({ ...state, extension: null }, at, 'calendar', '마감 연장 요청을 거절했어요.', '연장 거절');
    }
    case 'extend-withdraw':
      return state.extension ? note({ ...state, extension: null }, at, 'calendar', '판매자가 마감 연장 요청을 거뒀어요.', '연장 요청 취소') : state;
    case 'cancel': {
      if (state.stage === 'confirmed' || state.stage === 'cancelled') return state;
      // 작업 전이면 바로 취소(전액 환불), 그 뒤는 판매자 응답을 기다린다
      if (state.stage === 'brief') {
        return note({ ...state, stage: 'cancelled', cancelledFrom: 'brief', cancel: null }, at, 'circle-x', '주문을 취소했어요. 결제 금액은 전액 환불돼요.', '주문 취소');
      }
      return note({ ...state, cancel: { reason: action.reason, detail: action.detail, status: 'pending' } }, at, 'flag', `취소를 요청했어요 — ${action.reason}`, '취소 요청');
    }
    case 'cancel-answer':
      if (state.cancel?.status !== 'pending' || state.stage === 'cancelled' || state.stage === 'confirmed') return state;
      return action.accept
        ? note({ ...state, stage: 'cancelled', cancelledFrom: state.stage, cancel: null, autoConfirmAt: null, extension: null }, at, 'circle-x', '판매자가 취소를 받아들였어요. 결제 금액은 3영업일 안에 환불돼요.', '주문 취소')
        : note({ ...state, cancel: { ...state.cancel, status: 'disputed' } }, at, 'flag', '판매자가 취소를 거절해 마켓이 중재해요. 2영업일 안에 연락드려요.', '분쟁 중재');
    case 'cancel-withdraw':
      return state.cancel ? note({ ...state, cancel: null }, at, 'undo-2', '취소 요청을 거뒀어요.', '취소 요청 철회') : state;
  }
}
