/*
 * 메뉴 주문(NW-L-FOOD-ORDER) 데이터 — 가게 한 곳의 정보와 메뉴. 메뉴 · 옵션 모양은 modules/menu-item.ts.
 * 가게 · 메뉴 이름은 지어낸 것이다.
 */
import { DEMO_MENU_ITEM, type MenuItem, type MenuOptionGroup } from '../modules/menu-item';

export const FOOD_ORDER_ID = 'NW-L-FOOD-ORDER';

export const STORE = {
  name: '골목 쌀국수',
  category: '아시안 · 쌀국수',
  rating: 4.8,
  reviews: 1284,
  hours: '11:00 – 21:30',
  breakTime: '15:00 – 16:30',
  /** 배달 최소 주문 금액(포장은 없음) */
  minOrder: 15000,
  /** 배달팁 — freeTipFrom부터 무료 */
  tip: 3000,
  freeTipFrom: 30000,
  deliveryTime: '35~45분',
  pickupTime: '15~20분',
  distance: '1.2km',
  address: '서울시 성동구 연무장길 12',
  notice: '육수는 매일 새벽에 새로 끓여요. 고수는 요청하시면 무료로 더 드려요.',
};

export type FoodCategory = 'popular' | 'pho' | 'rice' | 'side' | 'drink';

export const CATEGORIES: { id: FoodCategory; label: string; description: string }[] = [
  { id: 'popular', label: '인기 메뉴', description: '이번 주 가장 많이 담은 메뉴예요.' },
  { id: 'pho', label: '쌀국수', description: '사골 육수 · 쌀면. 맵기를 골라 주세요.' },
  { id: 'rice', label: '밥 · 볶음', description: '센 불에 볶아 바로 담아요.' },
  { id: 'side', label: '곁들임', description: '쌀국수와 함께 드시기 좋아요.' },
  { id: 'drink', label: '음료', description: '' },
];

/* ---- 옵션 틀 ---------------------------------------------------------------- */

const [PHO_SIZE, PHO_SPICE, PHO_TOPPING, PHO_SIDE] = DEMO_MENU_ITEM.groups;

const spice = (defaultChoice?: string): MenuOptionGroup => ({ ...PHO_SPICE, defaultChoice });

const RICE_GROUPS: MenuOptionGroup[] = [
  {
    id: 'size',
    name: '양',
    type: 'one',
    defaultChoice: 'regular',
    choices: [
      { id: 'regular', name: '보통' },
      { id: 'large', name: '곱빼기', price: 1500 },
    ],
  },
  {
    id: 'extra',
    name: '추가',
    type: 'many',
    max: 2,
    choices: [
      { id: 'egg', name: '반숙 달걀', price: 1500 },
      { id: 'coriander', name: '고수', price: 500 },
      { id: 'shrimp', name: '새우 3마리', price: 3000 },
    ],
  },
];

const SAUCE: MenuOptionGroup = {
  id: 'sauce',
  name: '소스',
  type: 'one',
  choices: [
    { id: 'chili', name: '스위트 칠리' },
    { id: 'fish', name: '느억맘(피시 소스)' },
    { id: 'peanut', name: '땅콩 소스', price: 500 },
  ],
};

const DRINK_GROUPS: MenuOptionGroup[] = [
  {
    id: 'ice',
    name: '얼음',
    type: 'one',
    defaultChoice: 'normal',
    choices: [
      { id: 'normal', name: '보통' },
      { id: 'less', name: '적게' },
      { id: 'none', name: '없이' },
    ],
  },
  {
    id: 'cup',
    name: '컵',
    type: 'one',
    defaultChoice: 'regular',
    choices: [
      { id: 'regular', name: '보통' },
      { id: 'large', name: '큰 컵', price: 1000 },
    ],
  },
];

/* ---- 메뉴 ---------------------------------------------------------------------- */

type Entry = MenuItem & { category: Exclude<FoodCategory, 'popular'> };

export const MENU: Entry[] = [
  { ...DEMO_MENU_ITEM, category: 'pho' },
  {
    id: 'brisket-pho',
    category: 'pho',
    name: '양지 쌀국수',
    description: '푹 삶은 양지를 큼직하게 썰었어요. 맑고 깊은 국물.',
    price: 10500,
    icon: 'soup',
    tone: 3,
    groups: [PHO_SIZE, spice('mild'), PHO_TOPPING, PHO_SIDE],
  },
  {
    id: 'seafood-pho',
    category: 'pho',
    name: '매운 해물 쌀국수',
    description: '오징어 · 새우 · 홍합에 고추 기름을 둘렀어요.',
    price: 13000,
    icon: 'flame',
    tone: 1,
    badges: ['매운맛'],
    groups: [PHO_SIZE, spice('hot'), PHO_TOPPING, PHO_SIDE],
  },
  {
    id: 'chicken-pho',
    category: 'pho',
    name: '닭고기 쌀국수',
    description: '닭 육수에 결대로 찢은 닭가슴살. 담백해요.',
    price: 9800,
    icon: 'drumstick',
    tone: 4,
    groups: [PHO_SIZE, spice(), PHO_TOPPING],
  },
  {
    id: 'bun',
    category: 'pho',
    name: '숯불 고기 비빔 쌀국수',
    description: '숯불에 구운 돼지고기와 차가운 쌀면, 새콤한 소스를 비벼 드세요.',
    price: 12000,
    icon: 'salad',
    tone: 2,
    badges: ['신메뉴'],
    groups: [PHO_SIZE, PHO_TOPPING, PHO_SIDE],
  },
  {
    id: 'fried-rice',
    category: 'rice',
    name: '소고기 볶음밥',
    description: '마늘 향을 낸 기름에 소고기와 밥을 볶았어요.',
    price: 9500,
    icon: 'utensils',
    tone: 3,
    groups: RICE_GROUPS,
  },
  {
    id: 'pad-thai',
    category: 'rice',
    name: '새우 팟타이',
    description: '타마린드 소스에 볶은 넓은 쌀면, 땅콩 가루를 뿌려요.',
    price: 11000,
    icon: 'utensils',
    tone: 2,
    badges: ['인기'],
    groups: RICE_GROUPS,
  },
  {
    id: 'pork-rice',
    category: 'rice',
    name: '돼지고기 덮밥',
    description: '달콤 짭짤하게 조린 돼지고기 덮밥.',
    price: 10500,
    icon: 'utensils',
    tone: 4,
    soldOut: true,
    groups: RICE_GROUPS,
  },
  {
    id: 'rolls',
    category: 'side',
    name: '짜조 4개',
    description: '바삭하게 튀긴 고기 스프링롤.',
    price: 5500,
    icon: 'sandwich',
    tone: 3,
    badges: ['인기'],
    groups: [SAUCE],
  },
  {
    id: 'fresh-rolls',
    category: 'side',
    name: '새우 월남쌈 2줄',
    description: '라이스페이퍼에 새우 · 채소 · 쌀면을 말았어요.',
    price: 6500,
    icon: 'salad',
    tone: 4,
    groups: [SAUCE],
  },
  {
    id: 'papaya',
    category: 'side',
    name: '그린 파파야 샐러드',
    description: '채 썬 파파야에 라임 드레싱. 맵기를 고를 수 있어요.',
    price: 7000,
    icon: 'salad',
    tone: 2,
    groups: [spice('medium')],
  },
  {
    id: 'lime-soda',
    category: 'drink',
    name: '라임 소다',
    description: '생라임을 짜 넣었어요.',
    price: 2500,
    icon: 'cup-soda',
    tone: 4,
    groups: DRINK_GROUPS,
  },
  {
    id: 'milk-coffee',
    category: 'drink',
    name: '연유 커피',
    description: '진하게 내린 커피에 연유를 넣었어요.',
    price: 4000,
    icon: 'coffee',
    tone: 1,
    badges: ['사장님 추천'],
    groups: DRINK_GROUPS,
  },
  {
    id: 'cola',
    category: 'drink',
    name: '콜라 355ml',
    description: '',
    price: 2000,
    icon: 'cup-soda',
    tone: 3,
    groups: [],
  },
];

export const menuById = (id: string) => MENU.find((item) => item.id === id);

export const menuIn = (category: FoodCategory) =>
  category === 'popular' ? MENU.filter((item) => item.badges?.includes('인기')) : MENU.filter((item) => item.category === category);

/* ---- 주문 현황 -------------------------------------------------------------- */

export type FoodMode = 'delivery' | 'pickup';

export const TRACK_STEPS: Record<FoodMode, string[]> = {
  delivery: ['주문 접수', '조리 중', '배달 중', '도착'],
  pickup: ['주문 접수', '조리 중', '포장 완료', '받아 감'],
};
