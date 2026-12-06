/*
 * 배달 주문(NW-MB-FOOD-DELIVERY) 데이터 — 동네 가게 여섯 곳과 메뉴, 배달 주소, 지난 주문.
 * 골목 쌀국수는 메뉴 주문 레이아웃(NW-L-FOOD-ORDER)의 가게 · 메뉴를 그대로 쓴다. 가게 · 메뉴 · 사람 이름은 지어낸 것이다.
 */
import type { IconName } from '@neowave/core';
import { CATEGORIES, MENU, STORE, TRACK_STEPS, menuIn, type FoodMode } from '../layouts/food-order-data';
import { cartLine, defaultSelection, type MenuCartLine, type MenuItem, type MenuOptionGroup } from '../modules/menu-item';

export { TRACK_STEPS, type FoodMode };

export type StoreKind = 'asian' | 'chicken' | 'pizza' | 'lunch' | 'salad' | 'cafe';

export const KINDS: { id: StoreKind | 'all'; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'asian', label: '아시안' },
  { id: 'chicken', label: '치킨' },
  { id: 'pizza', label: '피자' },
  { id: 'lunch', label: '도시락' },
  { id: 'salad', label: '샐러드' },
  { id: 'cafe', label: '카페' },
];

export interface MenuSection {
  id: string;
  label: string;
  description?: string;
  items: MenuItem[];
}

export interface FoodStore {
  id: string;
  name: string;
  kind: StoreKind;
  /** '아시안 · 쌀국수' */
  category: string;
  rating: number;
  reviews: number;
  /** 배달 최소 주문 금액(포장은 없음) */
  minOrder: number;
  /** 배달팁 — freeTipFrom부터 무료. 0이면 늘 무료배달 */
  tip: number;
  freeTipFrom: number;
  deliveryTime: string;
  /** 빠른 순 정렬 — deliveryTime의 앞 숫자 */
  deliveryMinutes: number;
  /** 없으면 포장 안 됨 */
  pickupTime?: string;
  distance: string;
  address: string;
  icon: IconName;
  tone: 1 | 2 | 3 | 4;
  /** 지금 주문을 받는가 — false면 opensAt에 다시 연다 */
  open: boolean;
  opensAt?: string;
  notice?: string;
  isNew?: boolean;
  sections: MenuSection[];
}

/* ---- 메뉴 만들기 ------------------------------------------------------------- */

type Choice = [name: string, price?: number];

const one = (id: string, name: string, choices: Choice[]): MenuOptionGroup => ({
  id,
  name,
  type: 'one',
  defaultChoice: `${id}-0`,
  choices: choices.map(([label, price], i) => ({ id: `${id}-${i}`, name: label, price })),
});
const many = (id: string, name: string, max: number, choices: Choice[]): MenuOptionGroup => ({
  id,
  name,
  type: 'many',
  max,
  choices: choices.map(([label, price], i) => ({ id: `${id}-${i}`, name: label, price })),
});
const item = (id: string, name: string, price: number, icon: IconName, extra: Partial<MenuItem> = {}): MenuItem => ({
  id,
  name,
  price,
  icon,
  description: '',
  groups: [],
  ...extra,
});

const COLA = item('cola', '콜라 1.25L', 2500, 'cup-soda', { tone: 1 });

/* ---- 가게 ------------------------------------------------------------------- */

const PHO: FoodStore = {
  id: 'pho',
  name: STORE.name,
  kind: 'asian',
  category: STORE.category,
  rating: STORE.rating,
  reviews: STORE.reviews,
  minOrder: STORE.minOrder,
  tip: STORE.tip,
  freeTipFrom: STORE.freeTipFrom,
  deliveryTime: STORE.deliveryTime,
  deliveryMinutes: 35,
  pickupTime: STORE.pickupTime,
  distance: STORE.distance,
  address: STORE.address,
  icon: 'soup',
  tone: 2,
  open: true,
  notice: STORE.notice,
  sections: CATEGORIES.map((category) => ({ id: category.id, label: category.label, description: category.description || undefined, items: menuIn(category.id) })),
};

const CHICKEN_GROUPS = [
  one('part', '부위', [['한 마리'], ['순살', 2000]]),
  many('sauce', '소스 추가', 2, [
    ['양념 소스', 500],
    ['허니 머스터드', 500],
    ['갈릭 디핑', 700],
  ]),
];

const CHICKEN: FoodStore = {
  id: 'chicken',
  name: '바삭 치킨 연구소',
  kind: 'chicken',
  category: '치킨 · 후라이드',
  rating: 4.7,
  reviews: 2310,
  minOrder: 18000,
  tip: 2000,
  freeTipFrom: 35000,
  deliveryTime: '40~50분',
  deliveryMinutes: 40,
  distance: '2.1km',
  address: '서울시 성동구 성수일로 8',
  icon: 'drumstick',
  tone: 3,
  open: true,
  notice: '배달만 해요. 저녁 7~8시는 주문이 몰려 10분쯤 늦을 수 있어요.',
  sections: [
    {
      id: 'chicken',
      label: '치킨',
      items: [
        item('ck-half', '반반 치킨', 20000, 'drumstick', { tone: 3, badges: ['인기'], description: '후라이드 반 · 양념 반. 제일 많이 찾는 메뉴예요.', groups: CHICKEN_GROUPS }),
        item('ck-fried', '후라이드 치킨', 19000, 'drumstick', { tone: 2, description: '두 번 튀겨 겉은 바삭, 속은 촉촉해요.', groups: CHICKEN_GROUPS }),
        item('ck-spicy', '매운 양념 치킨', 20000, 'flame', { tone: 4, badges: ['매운맛'], description: '청양고추를 갈아 넣은 양념. 맵기 3단계 중 2단계예요.', groups: CHICKEN_GROUPS }),
      ],
    },
    {
      id: 'side',
      label: '곁들임',
      items: [
        item('ck-cheese', '치즈볼 5개', 4500, 'circle', { tone: 1, description: '모차렐라가 늘어나는 찹쌀 치즈볼.' }),
        item('ck-fries', '웨지 감자', 3500, 'utensils', { tone: 2, soldOut: true, description: '오늘 준비한 감자를 다 썼어요.' }),
        COLA,
      ],
    },
  ],
};

const PIZZA_SIZE = one('size', '크기', [['레귤러 (25cm)'], ['라지 (32cm)', 5000]]);
const PIZZA_DOUGH = one('dough', '도우', [['화덕 기본'], ['씬'], ['치즈 크러스트', 3000]]);

const PIZZA: FoodStore = {
  id: 'pizza',
  name: '화덕 피자 공방',
  kind: 'pizza',
  category: '피자 · 화덕',
  rating: 4.6,
  reviews: 864,
  minOrder: 20000,
  tip: 3000,
  freeTipFrom: 40000,
  deliveryTime: '45~55분',
  deliveryMinutes: 45,
  pickupTime: '20~25분',
  distance: '1.8km',
  address: '서울시 성동구 아차산로 17',
  icon: 'pizza',
  tone: 4,
  open: true,
  sections: [
    {
      id: 'pizza',
      label: '피자',
      items: [
        item('pz-pepperoni', '페퍼로니 피자', 19900, 'pizza', { tone: 4, badges: ['인기'], description: '페퍼로니를 두 겹 올려 구웠어요.', groups: [PIZZA_SIZE, PIZZA_DOUGH] }),
        item('pz-margherita', '마르게리타', 17900, 'pizza', { tone: 3, description: '토마토 · 생 모차렐라 · 바질.', groups: [PIZZA_SIZE, PIZZA_DOUGH] }),
        item('pz-gorgonzola', '고르곤졸라', 18900, 'pizza', { tone: 1, badges: ['사장님 추천'], description: '꿀을 곁들여 드세요. 꿀은 따로 담아 드려요.', groups: [PIZZA_SIZE, PIZZA_DOUGH] }),
      ],
    },
    {
      id: 'side',
      label: '곁들임 · 음료',
      items: [item('pz-fries', '감자튀김', 4900, 'utensils', { tone: 2 }), { ...COLA, id: 'pz-cola' }],
    },
  ],
};

const LUNCH: FoodStore = {
  id: 'lunch',
  name: '오늘 도시락',
  kind: 'lunch',
  category: '도시락 · 한식',
  rating: 4.5,
  reviews: 412,
  minOrder: 12000,
  tip: 0,
  freeTipFrom: 0,
  deliveryTime: '25~35분',
  deliveryMinutes: 25,
  pickupTime: '10~15분',
  distance: '0.6km',
  address: '서울시 성동구 연무장길 40',
  icon: 'sandwich',
  tone: 1,
  open: true,
  isNew: true,
  sections: [
    {
      id: 'box',
      label: '도시락',
      items: [
        item('lb-bulgogi', '불고기 도시락', 9500, 'utensils', { tone: 3, badges: ['인기'], description: '불고기 · 계란말이 · 나물 셋 · 흑미밥.', groups: [one('rice', '밥', [['흑미밥'], ['곤약밥', 1000]])] }),
        item('lb-pork', '제육 도시락', 9000, 'flame', { tone: 4, badges: ['매운맛'], description: '센 불에 볶은 제육 · 쌈채소.', groups: [one('rice', '밥', [['흑미밥'], ['곤약밥', 1000]])] }),
        item('lb-sand', '닭가슴살 샌드위치', 7500, 'sandwich', { tone: 2, badges: ['신메뉴'] }),
      ],
    },
    { id: 'soup', label: '국', items: [item('lb-miso', '미소 된장국', 2000, 'soup', { tone: 1 })] },
  ],
};

const SALAD: FoodStore = {
  id: 'salad',
  name: '초록 샐러드 바',
  kind: 'salad',
  category: '샐러드 · 포케',
  rating: 4.8,
  reviews: 655,
  minOrder: 13000,
  tip: 2500,
  freeTipFrom: 25000,
  deliveryTime: '30~40분',
  deliveryMinutes: 30,
  pickupTime: '10~15분',
  distance: '1.1km',
  address: '서울시 성동구 서울숲길 3',
  icon: 'salad',
  tone: 2,
  open: false,
  opensAt: '17:00',
  sections: [
    {
      id: 'bowl',
      label: '샐러드 · 포케',
      items: [
        item('sl-salmon', '연어 포케', 12900, 'salad', { tone: 3, badges: ['인기'], description: '생연어 · 현미밥 · 아보카도 · 와사비 마요.' }),
        item('sl-chicken', '닭가슴살 샐러드', 10900, 'salad', { tone: 2, description: '수비드 닭가슴살 · 제철 채소 · 발사믹.' }),
        item('sl-yogurt', '그릭 요거트 볼', 6900, 'circle', { tone: 1 }),
      ],
    },
  ],
};

const COFFEE_TEMP = one('temp', '온도', [['차갑게'], ['따뜻하게']]);

const CAFE: FoodStore = {
  id: 'cafe',
  name: '모닝 베이글',
  kind: 'cafe',
  category: '카페 · 베이글',
  rating: 4.9,
  reviews: 1902,
  minOrder: 10000,
  tip: 1500,
  freeTipFrom: 20000,
  deliveryTime: '20~30분',
  deliveryMinutes: 20,
  pickupTime: '5~10분',
  distance: '0.4km',
  address: '서울시 성동구 연무장길 7',
  icon: 'coffee',
  tone: 3,
  open: true,
  sections: [
    {
      id: 'bagel',
      label: '베이글',
      items: [
        item('cf-plain', '플레인 베이글', 3500, 'circle', { tone: 2, badges: ['인기'], groups: [one('cream', '크림치즈', [['없이'], ['플레인', 1500], ['쪽파', 1800], ['블루베리', 1800]])] }),
        item('cf-salt', '소금 베이글', 4000, 'circle', { tone: 1, groups: [one('cream', '크림치즈', [['없이'], ['플레인', 1500], ['쪽파', 1800]])] }),
      ],
    },
    {
      id: 'drink',
      label: '커피',
      items: [
        item('cf-americano', '아메리카노', 4000, 'coffee', { tone: 3, groups: [COFFEE_TEMP, many('shot', '추가', 2, [['샷 추가', 500], ['디카페인', 500]])] }),
        item('cf-latte', '바닐라 라떼', 5000, 'coffee', { tone: 2, badges: ['사장님 추천'], groups: [COFFEE_TEMP] }),
      ],
    },
  ],
};

export const STORES: FoodStore[] = [PHO, CHICKEN, LUNCH, PIZZA, SALAD, CAFE];

export const storeById = (id: string | null | undefined) => STORES.find((store) => store.id === id);

/** 가게의 메뉴 전부(인기 묶음처럼 겹치는 것은 한 번만) */
export function storeMenu(store: FoodStore): MenuItem[] {
  const seen = new Map<string, MenuItem>();
  store.sections.forEach((section) => section.items.forEach((entry) => seen.set(entry.id, entry)));
  return [...seen.values()];
}

export const menuOf = (store: FoodStore | undefined, id: string) => (store ? storeMenu(store).find((entry) => entry.id === id) : undefined);

/** 지금 받는 방법에서 붙는 배달팁 */
export const tipFor = (store: FoodStore, subtotal: number, mode: FoodMode) =>
  mode === 'pickup' || subtotal <= 0 || store.tip === 0 || subtotal >= store.freeTipFrom ? 0 : store.tip;

/* ---- 배달 주소 ---------------------------------------------------------------- */

export interface DeliveryAddress {
  id: string;
  label: string;
  line: string;
  icon: IconName;
}

export const ADDRESSES: DeliveryAddress[] = [
  { id: 'home', label: '집', line: '서울시 성동구 연무장길 12, 302호', icon: 'house' },
  { id: 'work', label: '회사', line: '서울시 성동구 성수이로 113, 7층', icon: 'store' },
];

/* ---- 주문 ------------------------------------------------------------------- */

export interface FoodOrder {
  id: string;
  storeId: string;
  at: number;
  mode: FoodMode;
  lines: MenuCartLine[];
  subtotal: number;
  /** 쿠폰 할인 */
  discount?: number;
  tip: number;
  total: number;
  /** TRACK_STEPS 자리 */
  stage: number;
  cancelled?: boolean;
  reviewed?: boolean;
}

export const orderCount = (order: FoodOrder) => order.lines.reduce((sum, line) => sum + line.quantity, 0);
export const isDone = (order: FoodOrder) => !!order.cancelled || order.stage >= TRACK_STEPS[order.mode].length - 1;

export function orderTitle(order: FoodOrder) {
  const [first, ...rest] = order.lines;
  if (!first) return '주문';
  return rest.length ? `${first.name} 외 ${rest.length}개` : `${first.name}${first.quantity > 1 ? ` ${first.quantity}개` : ''}`;
}

const DAY = 86_400_000;

function pastOrder(id: string, store: FoodStore, daysAgo: number, picks: [itemId: string, quantity: number][], extra: Partial<FoodOrder> = {}): FoodOrder {
  const lines = picks.map(([itemId, quantity]) => {
    const entry = menuOf(store, itemId)!;
    return { ...cartLine(entry, { ...defaultSelection(entry), quantity }) };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const tip = tipFor(store, subtotal, 'delivery');
  return { id, storeId: store.id, at: Date.now() - daysAgo * DAY, mode: 'delivery', lines, subtotal, tip, total: subtotal + tip, stage: 3, ...extra };
}

export const PAST_ORDERS: FoodOrder[] = [
  pastOrder('HK-24117', CHICKEN, 3, [
    ['ck-half', 1],
    ['ck-cheese', 1],
  ]),
  pastOrder('HK-23980', CAFE, 8, [
    ['cf-plain', 2],
    ['cf-latte', 1],
  ], { reviewed: true }),
];

/** 처음 장바구니 — 쌀국수 한 그릇(최소 주문 금액까지 남은 돈이 보인다) */
export const STARTER_LINES: MenuCartLine[] = [cartLine(MENU[0], defaultSelection(MENU[0]))];
export const STARTER_STORE = PHO.id;

/** 라이더(데모) */
export const RIDER = { name: '박도윤', vehicle: '오토바이' };
