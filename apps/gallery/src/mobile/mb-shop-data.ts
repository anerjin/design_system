/*
 * NEOWAVE 마켓(모바일 쇼핑 앱) 데이터 — 쇼핑 홈 · 상품 상세 · 장바구니·주문(NW-MB-SHOP-*) 세 화면이 같이 쓴다.
 * 상품은 데스크톱 쇼핑몰(NW-L-STOREFRONT)과 같은 StorefrontData. 배너 · 리뷰 · 지난 주문만 여기서 만든다(지어낸 것).
 */
import type { IconName } from '@neowave/core';
import type { TrackingEvent, TrackingShipment, TrackingStage } from '../modules/OrderTrackingModule';
import { CATEGORIES, FREE_SHIPPING, PRODUCTS, SHIPPING_FEE, type Category, type Product } from '../layouts/StorefrontData';

export { CATEGORIES, FREE_SHIPPING, PRODUCTS, SHIPPING_FEE, type Category, type Product };

export const SHOP_NAME = 'NEOWAVE 마켓';
/** 한 줄에 담을 수 있는 수량 */
export const MAX_QTY = 9;

export const productById = (id: string) => PRODUCTS.find((product) => product.id === id);

/** 할인율(%) — 할인이 없으면 0 */
export const saleRate = (product: Product) =>
  product.listPrice && product.listPrice > product.price ? Math.round((1 - product.price / product.listPrice) * 100) : 0;

/** 분류 아이콘 — 그 분류 상품의 그림과 같다 */
export const categoryIcon = (category: Category): IconName =>
  PRODUCTS.find((product) => product.category === category)?.icon ?? 'shopping-bag';

export const categoryLabel = (category: Category) => CATEGORIES.find((item) => item.id === category)?.label ?? '';

/* ---- 홈 배너 --------------------------------------------------------------- */

export interface ShopBanner {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  tone: 1 | 2 | 3 | 4;
  icon: IconName;
  /** 누르면 이 분류로 */
  category: Category;
}

export const BANNERS: ShopBanner[] = [
  { id: 'winter', eyebrow: '겨울 준비', title: '울 코트 · 머플러 최대 20%', text: '이번 주 일요일까지', tone: 3, icon: 'shopping-bag', category: 'apparel' },
  { id: 'desk', eyebrow: '새 학기', title: '책상 위를 가볍게', text: '노트 · 펜 · 플래너 모음', tone: 2, icon: 'pen-tool', category: 'stationery' },
  { id: 'tech', eyebrow: '오늘만', title: '이어폰 · 충전기 특가', text: '5만 원 이상 무료배송', tone: 4, icon: 'smartphone', category: 'tech' },
];

/* ---- 리뷰 ------------------------------------------------------------------ */

export interface ShopReview {
  id: string;
  name: string;
  score: number;
  /** 며칠 전 */
  daysAgo: number;
  option: string;
  text: string;
}

const REVIEW_POOL: Omit<ShopReview, 'id' | 'option'>[] = [
  { name: '박지우', score: 5, daysAgo: 1, text: '사진이랑 거의 같아요. 마감이 깔끔하고 포장도 꼼꼼하게 와서 선물로도 좋겠어요.' },
  { name: '김하은', score: 5, daysAgo: 3, text: '생각보다 가볍고 튼튼해요. 매일 쓰는데 아직 흠집 하나 없네요.' },
  { name: '이준서', score: 4, daysAgo: 6, text: '색이 화면보다 조금 차분한 톤이에요. 그래도 질감이 좋아서 만족합니다.' },
  { name: '최유나', score: 3, daysAgo: 11, text: '품질은 괜찮은데 배송이 하루 늦었어요. 다음에는 빠른 배송으로 받을게요.' },
  { name: '정민재', score: 5, daysAgo: 14, text: '두 번째 사는 거예요. 가격 대비 이만한 게 없어요.' },
];

/** 상품마다 리뷰 네 개(풀에서 돌려 가며) */
export function reviewsFor(product: Product): ShopReview[] {
  const start = Number(product.id.slice(1)) % REVIEW_POOL.length;
  return Array.from({ length: 4 }, (_, i) => {
    const review = REVIEW_POOL[(start + i) % REVIEW_POOL.length];
    return { ...review, id: `${product.id}-r${i}`, option: product.colors[i % product.colors.length] };
  });
}

/** 점수별 개수 [5점 … 1점] — 합이 product.reviews, 평점이 높을수록 5점이 많다 */
export function reviewCounts(product: Product): number[] {
  const five = Math.min(0.92, Math.max(0.3, (product.rating - 3) / 2));
  const shares = [five, (1 - five) * 0.6, (1 - five) * 0.25, (1 - five) * 0.1];
  const counts = shares.map((share) => Math.round(product.reviews * share));
  counts.push(Math.max(0, product.reviews - counts.reduce((sum, n) => sum + n, 0)));
  return counts;
}

/* ---- 장바구니 · 주문 --------------------------------------------------------- */

/** 장바구니 한 줄 — 같은 상품이라도 색이 다르면 다른 줄 */
export interface ShopLine {
  key: string;
  productId: string;
  color: string;
  quantity: number;
}

export const lineKey = (productId: string, color: string) => `${productId}:${color}`;

export const line = (productId: string, color: string, quantity = 1): ShopLine => ({
  key: lineKey(productId, color),
  productId,
  color,
  quantity,
});

/** 장바구니·주문 화면이 처음 열릴 때 담겨 있는 것 */
export const STARTER_CART: ShopLine[] = [line('p2', '차콜', 2), line('p13', '샌드'), line('p17', '화이트')];

export interface ShopOrder {
  id: string;
  at: number;
  /** "코튼 라운드 티셔츠 외 2건" */
  title: string;
  productId: string;
  count: number;
  total: number;
  shipment: TrackingShipment;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const today = (days: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime() + days * DAY + hour * HOUR + minute * 60_000;
};

const PLACES = ['NEOWAVE 마켓 물류센터', '경기 이천 터미널', '대전 허브', '서울 성동 대리점', '받는 분'];
const TEXTS = [
  '판매자가 상품을 보낼 준비를 마쳤어요',
  '택배 기사님이 상품을 받아 갔어요',
  '간선 터미널에서 다음 터미널로 옮기고 있어요',
  '배송 기사님이 상품을 싣고 출발했어요',
  '상품을 전달했어요',
];
const event = (number: string, stage: TrackingStage, at: number): TrackingEvent => ({
  id: `${number}-${stage}-${at}`,
  at,
  stage,
  text: TEXTS[stage],
  place: PLACES[stage],
});

/** 주문 번호에서 송장 번호(숫자 12자리)를 만든다 */
const trackingNumber = (orderId: string) => {
  const digits = orderId.replace(/\D/g, '');
  return `60${digits}`.padEnd(12, '7').slice(0, 12);
};

/** 방금 결제한 주문 — 송장은 '접수'부터 */
export function newOrder(orderId: string, lines: ShopLine[], total: number): ShopOrder {
  const first = productById(lines[0]?.productId ?? '') ?? PRODUCTS[0];
  const count = lines.reduce((sum, row) => sum + row.quantity, 0);
  const title = lines.length > 1 ? `${first.name} 외 ${lines.length - 1}건` : first.name;
  const number = trackingNumber(orderId);
  const now = Date.now();
  return {
    id: orderId,
    at: now,
    title,
    productId: first.id,
    count,
    total,
    shipment: { number, carrier: 'neo', item: title, eta: today(1, 18), events: [event(number, 0, now)] },
  };
}

/** 내 정보 › 주문 내역에 처음부터 있는 지난 주문 두 건 */
export const PAST_ORDERS: ShopOrder[] = [
  {
    id: 'NW-20261203-118',
    at: today(-3, 20, 14),
    title: '나일론 백팩',
    productId: 'p6',
    count: 1,
    total: 89000,
    shipment: {
      number: '601203118777',
      carrier: 'neo',
      item: '나일론 백팩',
      eta: today(1, 18),
      events: [event('601203118777', 0, today(-2, 10)), event('601203118777', 1, today(-1, 15, 30)), event('601203118777', 2, today(0, 4, 10))],
    },
  },
  {
    id: 'NW-20261128-052',
    at: today(-8, 9, 40),
    title: '세라믹 머그 380ml 외 1건',
    productId: 'p13',
    count: 2,
    total: 49000,
    shipment: {
      number: '601128052777',
      carrier: 'neo',
      item: '세라믹 머그 380ml 외 1건',
      eta: today(-5, 18),
      events: [
        event('601128052777', 0, today(-7, 11)),
        event('601128052777', 1, today(-6, 14)),
        event('601128052777', 2, today(-6, 23, 50)),
        event('601128052777', 3, today(-5, 8, 30)),
        event('601128052777', 4, today(-5, 13, 5)),
      ],
    },
  },
];

/** 송장의 지금 단계 */
export const stageOf = (order: ShopOrder) => order.shipment.events[order.shipment.events.length - 1].stage;
