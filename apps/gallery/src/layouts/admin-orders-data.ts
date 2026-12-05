import type { IconName } from '@neowave/core';

/** NW-L-ADMIN-ORDERS — 주문 데이터와 순수 함수(거르기·합계·다음 단계). React 없이 쓴다. */

export type OrderStatus = 'paid' | 'preparing' | 'shipping' | 'delivered' | 'canceled' | 'refunded';
export type Payment = 'card' | 'kakaopay' | 'naverpay' | 'transfer';
export type StatusTab = 'all' | 'paid' | 'preparing' | 'shipping' | 'delivered' | 'closed';
export type Period = 'all' | 'today' | '7d' | '30d';

export interface OrderLine {
  sku: string;
  name: string;
  option: string;
  price: number;
  qty: number;
  icon: IconName;
}

export interface OrderEvent {
  id: string;
  at: number;
  text: string;
}

export interface Order {
  id: string;
  placedAt: number;
  customer: { name: string; email: string; phone: string; vip: boolean };
  address: string;
  lines: OrderLine[];
  shipping: number;
  discount: number;
  payment: Payment;
  status: OrderStatus;
  tracking?: { carrier: string; number: string };
  /** 환불한 금액(부분 환불이면 결제 금액보다 작다) */
  refunded: number;
  history: OrderEvent[];
}

export const STATUS: Record<OrderStatus, { label: string; color?: 'info' | 'success' | 'warning' | 'error' }> = {
  paid: { label: '결제 완료', color: 'info' },
  preparing: { label: '배송 준비', color: 'warning' },
  shipping: { label: '배송 중' },
  delivered: { label: '배송 완료', color: 'success' },
  canceled: { label: '취소' },
  refunded: { label: '환불', color: 'error' },
};

export const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'paid', label: '신규' },
  { key: 'preparing', label: '배송 준비' },
  { key: 'shipping', label: '배송 중' },
  { key: 'delivered', label: '배송 완료' },
  { key: 'closed', label: '취소·환불' },
];

export const PAYMENT: Record<Payment, string> = {
  card: '신용카드',
  kakaopay: '카카오페이',
  naverpay: '네이버페이',
  transfer: '계좌이체',
};

export const PERIODS: { value: Period; label: string }[] = [
  { value: 'all', label: '전체 기간' },
  { value: 'today', label: '오늘' },
  { value: '7d', label: '최근 7일' },
  { value: '30d', label: '최근 30일' },
];

export const CARRIERS = ['CJ대한통운', '한진택배', '롯데택배', '우체국택배'];

export const REFUND_REASONS = [
  { value: 'change', label: '단순 변심' },
  { value: 'defect', label: '상품 불량·파손' },
  { value: 'delay', label: '배송 지연' },
  { value: 'wrong', label: '다른 상품 배송' },
];

/** 진행 단계(Steps) — 취소·환불은 단계 밖 */
export const FLOW: OrderStatus[] = ['paid', 'preparing', 'shipping', 'delivered'];

/** 지금 단계에서 누를 다음 처리. 배송 중으로 넘길 때는 송장이 필요하다 */
export const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string; icon: IconName }>> = {
  paid: { to: 'preparing', label: '배송 준비 시작', icon: 'package' },
  preparing: { to: 'shipping', label: '송장 등록·발송', icon: 'truck' },
  shipping: { to: 'delivered', label: '배송 완료 처리', icon: 'circle-check' },
};

export const canCancel = (order: Order) => order.status === 'paid' || order.status === 'preparing';
export const canRefund = (order: Order) =>
  (order.status === 'shipping' || order.status === 'delivered' || order.status === 'refunded') && refundable(order) > 0;

export const subtotal = (order: Order) => order.lines.reduce((sum, line) => sum + line.price * line.qty, 0);
export const total = (order: Order) => subtotal(order) + order.shipping - order.discount;
export const refundable = (order: Order) => total(order) - order.refunded;
export const itemCount = (order: Order) => order.lines.reduce((sum, line) => sum + line.qty, 0);
export const itemSummary = (order: Order) =>
  order.lines.length > 1 ? `${order.lines[0].name} 외 ${order.lines.length - 1}건` : order.lines[0].name;

export const inTab = (order: Order, tab: StatusTab) =>
  tab === 'all' ||
  (tab === 'closed' ? order.status === 'canceled' || order.status === 'refunded' : order.status === tab);

const DAY = 86_400_000;

export const inPeriod = (order: Order, period: Period, now: number) => {
  if (period === 'all') return true;
  if (period === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return order.placedAt >= start.getTime();
  }
  return order.placedAt >= now - (period === '7d' ? 7 : 30) * DAY;
};

export const matchesQuery = (order: Order, query: string) => {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  return [order.id, order.customer.name, order.customer.email, order.customer.phone, ...order.lines.map((line) => line.name)]
    .join(' ')
    .toLowerCase()
    .includes(term);
};

/** 송장 번호: 숫자 10~14자리(하이픈·공백은 무시) */
export const trackingError = (value: string) => {
  const digits = value.replace(/[\s-]/g, '');
  if (!digits) return '송장 번호를 입력해 주세요.';
  if (!/^\d+$/.test(digits)) return '숫자만 입력해 주세요.';
  if (digits.length < 10 || digits.length > 14) return '송장 번호는 10~14자리입니다.';
  return '';
};

/* ---- 샘플 데이터(시드 고정) ------------------------------------------- */

const PRODUCTS: Omit<OrderLine, 'qty'>[] = [
  { sku: 'TOTE-NV', name: '캔버스 데일리 토트백', option: '네이비 · 미디엄', price: 59_000, icon: 'shopping-bag' },
  { sku: 'TOTE-CH', name: '캔버스 데일리 토트백', option: '차콜 · 라지', price: 64_000, icon: 'shopping-bag' },
  { sku: 'MUG-WH', name: '스톤웨어 머그 350ml', option: '화이트', price: 18_000, icon: 'coffee' },
  { sku: 'MUG-GR', name: '스톤웨어 머그 350ml', option: '그레이 · 2개 세트', price: 32_000, icon: 'coffee' },
  { sku: 'NOTE-DT', name: '도트 노트 3권 세트', option: 'A5', price: 15_000, icon: 'book-open' },
  { sku: 'GIFT-BX', name: '선물 포장', option: '리본 · 메시지 카드', price: 3_000, icon: 'package' },
];

const PEOPLE = [
  ['김서연', 'seoyeon'], ['이준호', 'junho'], ['박지우', 'jiwoo'], ['최민서', 'minseo'], ['정하준', 'hajun'],
  ['강예린', 'yerin'], ['조현우', 'hyunwoo'], ['윤채원', 'chaewon'], ['장도윤', 'doyun'], ['임서아', 'seoa'],
  ['한지민', 'jimin'], ['오태양', 'taeyang'], ['서유나', 'yuna'], ['신동현', 'donghyun'],
] as const;

const STREETS = [
  '서울특별시 성동구 성수이로 113, 4층',
  '서울특별시 마포구 양화로 45, 1203호',
  '경기도 성남시 분당구 판교역로 166',
  '부산광역시 해운대구 센텀중앙로 79',
  '대구광역시 수성구 동대구로 300',
  '인천광역시 연수구 송도과학로 32',
];

/** 시드 고정 난수 — 다시 그려도 같은 데이터 */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function createOrders(now: number): Order[] {
  const rand = random(20261205);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const orders: Order[] = [];
  let minutesAgo = 7;
  for (let index = 0; index < 38; index += 1) {
    const placedAt = now - minutesAgo * 60_000;
    minutesAgo += Math.round(25 + rand() * (index < 8 ? 60 : 900));
    const ageDays = (now - placedAt) / DAY;
    const [name, handle] = pick(PEOPLE);
    const lineCount = 1 + Math.floor(rand() * 2.4);
    const lines: OrderLine[] = [];
    for (let n = 0; n < lineCount; n += 1) {
      const product = pick(PRODUCTS);
      if (lines.some((line) => line.sku === product.sku)) continue;
      lines.push({ ...product, qty: product.sku === 'GIFT-BX' ? 1 : 1 + Math.floor(rand() * 2) });
    }
    const status: OrderStatus =
      ageDays < 0.15 ? 'paid'
      : ageDays < 0.8 ? (rand() < 0.5 ? 'paid' : 'preparing')
      : ageDays < 2.5 ? (rand() < 0.75 ? 'shipping' : 'preparing')
      : rand() < 0.1 ? 'canceled'
      : rand() < 0.08 ? 'refunded'
      : 'delivered';
    const sum = lines.reduce((acc, line) => acc + line.price * line.qty, 0);
    const order: Order = {
      id: `NW-${(26_120_500 - index * 7).toString()}`,
      placedAt,
      customer: {
        name,
        email: `${handle}${index % 3 ? '' : index}@example.com`,
        phone: `010-${String(2000 + Math.floor(rand() * 7000))}-${String(1000 + Math.floor(rand() * 8999))}`,
        vip: rand() < 0.18,
      },
      address: pick(STREETS),
      lines,
      shipping: sum >= 50_000 ? 0 : 3_000,
      discount: rand() < 0.3 ? 5_000 : 0,
      payment: pick(['card', 'card', 'kakaopay', 'naverpay', 'transfer'] as const),
      status,
      refunded: 0,
      history: [],
    };
    const steps: [number, string][] = [[placedAt, `${PAYMENT[order.payment]}로 결제 완료`]];
    if (status !== 'paid' && status !== 'canceled') steps.push([placedAt + 2 * 3_600_000, '배송 준비 시작']);
    if (status === 'shipping' || status === 'delivered' || status === 'refunded') {
      order.tracking = { carrier: pick(CARRIERS), number: String(6_000_000_000_00 + Math.floor(rand() * 9_000_000_000_0)) };
      steps.push([placedAt + 20 * 3_600_000, `${order.tracking.carrier} 송장 등록·발송`]);
    }
    if (status === 'delivered' || status === 'refunded') steps.push([placedAt + 2 * DAY, '배송 완료']);
    if (status === 'canceled') {
      order.refunded = total(order);
      steps.push([placedAt + 3_600_000, '고객 요청으로 주문 취소 · 전액 환불']);
    }
    if (status === 'refunded') {
      order.refunded = total(order);
      steps.push([placedAt + 3 * DAY, '상품 불량·파손으로 전액 환불']);
    }
    order.history = steps.map(([at, text], step) => ({ id: `${order.id}-${step}`, at, text })).reverse();
    orders.push(order);
  }
  return orders;
}
