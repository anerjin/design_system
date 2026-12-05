import type { IconName } from '@neowave/core';
import type { ThumbTone } from './thumb-art';

/*
 * 숙소 데이터 — 숙소 찾기(NW-L-STAY-SEARCH)와 숙소 상세(NW-L-STAY-DETAIL)가 같이 쓴다. 지어낸 숙소·호스트다.
 *   지역 4곳 × 숙소 5곳. 예약된 날은 숙소 id로 정해진다(오늘부터 센 날 수) — 열 때마다 같다.
 *   1박 요금은 금·토요일 밤에 20% 오른다. 청소비는 유형별, 서비스 수수료는 숙박 요금의 10%.
 */

export type StayRegion = 'jeju' | 'gangneung' | 'busan' | 'gyeongju';
export type StayType = 'hotel' | 'house' | 'apartment' | 'hanok' | 'camp';
export type StayAmenity = 'wifi' | 'parking' | 'kitchen' | 'pool' | 'washer' | 'aircon' | 'tv' | 'pet' | 'bath' | 'bbq' | 'view';
export type StayPolicy = 'flexible' | 'moderate' | 'strict';

export interface StayRoom {
  id: string;
  name: string;
  detail: string;
  guests: number;
  price: number;
}

export interface Stay {
  id: string;
  region: StayRegion;
  title: string;
  area: string;
  type: StayType;
  /** 평일 1박 */
  price: number;
  /** 할인 전 평일 1박 */
  listPrice?: number;
  rating: number;
  reviews: number;
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  amenities: StayAmenity[];
  /** 가짜 지도 위 자리(%) */
  x: number;
  y: number;
  tone: ThumbTone;
  host: { name: string; years: number; trusted: boolean };
  policy: StayPolicy;
}

export const REGIONS: { id: StayRegion; label: string; lead: string }[] = [
  { id: 'jeju', label: '제주', lead: '돌담길과 바다 사이' },
  { id: 'gangneung', label: '강릉', lead: '호수와 커피, 솔숲' },
  { id: 'busan', label: '부산', lead: '바다를 낀 도시' },
  { id: 'gyeongju', label: '경주', lead: '천년 고도의 밤' },
];

export const STAY_TYPES: { id: StayType; label: string; icon: IconName }[] = [
  { id: 'hotel', label: '호텔', icon: 'hotel' },
  { id: 'house', label: '독채', icon: 'house' },
  { id: 'apartment', label: '레지던스', icon: 'building-2' },
  { id: 'hanok', label: '한옥', icon: 'door-open' },
  { id: 'camp', label: '글램핑', icon: 'tent' },
];

export const AMENITIES: { id: StayAmenity; label: string; icon: IconName }[] = [
  { id: 'wifi', label: '와이파이', icon: 'wifi' },
  { id: 'parking', label: '무료 주차', icon: 'car' },
  { id: 'kitchen', label: '주방', icon: 'utensils' },
  { id: 'pool', label: '수영장', icon: 'waves-ladder' },
  { id: 'washer', label: '세탁기', icon: 'washing-machine' },
  { id: 'aircon', label: '에어컨', icon: 'snowflake' },
  { id: 'tv', label: 'TV', icon: 'tv' },
  { id: 'pet', label: '반려동물 동반', icon: 'dog' },
  { id: 'bath', label: '욕조', icon: 'bath' },
  { id: 'bbq', label: '바비큐', icon: 'flame' },
  { id: 'view', label: '전망', icon: 'mountain' },
];

export const POLICIES: Record<StayPolicy, { label: string; days: number; text: string }> = {
  flexible: { label: '유연', days: 1, text: '체크인 하루 전까지 취소하면 전액 돌려 드려요. 그 뒤에는 첫 1박 요금을 빼고 돌려 드려요.' },
  moderate: { label: '보통', days: 5, text: '체크인 5일 전까지 취소하면 전액, 그 뒤에는 50%를 돌려 드려요.' },
  strict: { label: '엄격', days: 14, text: '체크인 14일 전까지 취소하면 전액, 7일 전까지는 50%를 돌려 드려요. 그 뒤에는 환불이 없어요.' },
};

type Row = [id: string, region: StayRegion, title: string, area: string, type: StayType, price: number, listPrice: number | 0, rating: number, reviews: number, guests: number, bedrooms: number, beds: number, baths: number, amenities: StayAmenity[], x: number, y: number, host: string, policy: StayPolicy];

const ROWS: Row[] = [
  ['aewol-stone', 'jeju', '애월 돌담 독채', '애월읍', 'house', 189000, 0, 4.92, 214, 4, 2, 2, 1, ['wifi', 'parking', 'kitchen', 'washer', 'aircon', 'bbq'], 30, 34, '한결', 'moderate'],
  ['hyeopjae-ocean', 'jeju', '협재 바다 앞 객실', '한림읍', 'hotel', 142000, 168000, 4.78, 532, 2, 1, 1, 1, ['wifi', 'parking', 'aircon', 'tv', 'pool', 'view'], 14, 44, '바다정원', 'flexible'],
  ['namwon-forest', 'jeju', '남원 숲속 글램핑', '남원읍', 'camp', 98000, 0, 4.61, 187, 3, 1, 2, 1, ['parking', 'bbq', 'pet', 'aircon'], 68, 70, '숲지기', 'moderate'],
  ['jungmun-suite', 'jeju', '중문 스위트 레지던스', '중문동', 'apartment', 236000, 0, 4.85, 341, 6, 3, 3, 2, ['wifi', 'parking', 'kitchen', 'washer', 'pool', 'tv', 'aircon'], 44, 76, '윤슬', 'strict'],
  ['seongsan-sunrise', 'jeju', '성산 해돋이 스테이', '성산읍', 'house', 164000, 0, 4.88, 98, 2, 1, 1, 1, ['wifi', 'kitchen', 'bath', 'view', 'pet'], 86, 36, '새벽', 'flexible'],

  ['gyeongpo-lake', 'gangneung', '경포 호숫가 호텔', '경포동', 'hotel', 128000, 0, 4.55, 802, 2, 1, 1, 1, ['wifi', 'parking', 'aircon', 'tv', 'pool'], 50, 30, '호수빛', 'flexible'],
  ['anmok-roof', 'gangneung', '안목 루프탑 하우스', '견소동', 'house', 176000, 0, 4.81, 156, 4, 2, 2, 1, ['wifi', 'kitchen', 'washer', 'view', 'bbq'], 72, 48, '로스터', 'moderate'],
  ['jumunjin-pine', 'gangneung', '주문진 솔숲 캠핑', '주문진읍', 'camp', 76000, 89000, 4.42, 264, 4, 1, 2, 1, ['parking', 'bbq', 'pet'], 36, 14, '솔바람', 'flexible'],
  ['bamboo-hanok', 'gangneung', '대숲 마당 한옥', '죽헌동', 'hanok', 158000, 0, 4.94, 121, 3, 1, 2, 1, ['wifi', 'parking', 'aircon', 'bath'], 28, 50, '죽림', 'strict'],
  ['jeongdongjin-dawn', 'gangneung', '정동진 새벽 레지던스', '강동면', 'apartment', 139000, 0, 4.67, 377, 4, 2, 2, 1, ['wifi', 'parking', 'kitchen', 'washer', 'tv', 'view'], 76, 80, '첫차', 'moderate'],

  ['haeundae-tower', 'busan', '해운대 오션 타워', '우동', 'hotel', 214000, 248000, 4.73, 1204, 2, 1, 1, 1, ['wifi', 'pool', 'aircon', 'tv', 'view'], 74, 42, '파도소리', 'moderate'],
  ['gwangan-loft', 'busan', '광안 다리뷰 로프트', '민락동', 'apartment', 168000, 0, 4.86, 448, 4, 1, 2, 1, ['wifi', 'kitchen', 'washer', 'aircon', 'tv', 'view'], 58, 58, '불빛', 'moderate'],
  ['hill-alley', 'busan', '언덕 골목 작은 집', '감천동', 'house', 92000, 0, 4.58, 233, 3, 1, 2, 1, ['wifi', 'kitchen', 'aircon', 'washer'], 22, 66, '골목대장', 'flexible'],
  ['gijang-tide', 'busan', '기장 바닷가 글램핑', '기장읍', 'camp', 118000, 0, 4.64, 175, 4, 1, 2, 1, ['parking', 'bbq', 'pet', 'aircon'], 88, 18, '물때', 'strict'],
  ['seomyeon-city', 'busan', '서면 시티 스테이', '부전동', 'hotel', 69000, 0, 4.39, 912, 2, 1, 1, 1, ['wifi', 'aircon', 'tv'], 40, 38, '시티', 'flexible'],

  ['yard-hanok', 'gyeongju', '골목 마당 한옥', '황남동', 'hanok', 172000, 0, 4.91, 287, 4, 2, 2, 1, ['wifi', 'aircon', 'bath', 'kitchen'], 44, 52, '기와', 'moderate'],
  ['lake-resort', 'gyeongju', '호숫가 리조트 객실', '신평동', 'hotel', 154000, 180000, 4.62, 668, 4, 1, 2, 1, ['wifi', 'parking', 'pool', 'aircon', 'tv'], 72, 34, '물결', 'flexible'],
  ['old-house', 'gyeongju', '양반 마을 고택', '강동면', 'hanok', 132000, 0, 4.83, 94, 2, 1, 1, 1, ['parking', 'bath', 'aircon'], 24, 18, '고택지기', 'strict'],
  ['gampo-sea', 'gyeongju', '감포 바다 독채', '감포읍', 'house', 198000, 0, 4.76, 142, 6, 3, 3, 2, ['wifi', 'parking', 'kitchen', 'washer', 'bbq', 'pet', 'view'], 88, 64, '등대', 'moderate'],
  ['star-walk', 'gyeongju', '별 보는 산책길 스테이', '인왕동', 'house', 84000, 0, 4.51, 356, 2, 1, 1, 1, ['wifi', 'aircon', 'kitchen'], 52, 72, '별지기', 'flexible'],
];

/** 숙소 id → 늘 같은 수 */
const seedOf = (id: string) => [...id].reduce((sum, ch, i) => (sum + ch.charCodeAt(0) * (i + 7)) % 9973, 0);

export const STAYS: Stay[] = ROWS.map(([id, region, title, area, type, price, listPrice, rating, reviews, guests, bedrooms, beds, baths, amenities, x, y, host, policy]) => {
  const seed = seedOf(id);
  return {
    id,
    region,
    title,
    area,
    type,
    price,
    listPrice: listPrice || undefined,
    rating,
    reviews,
    guests,
    bedrooms,
    beds,
    baths,
    amenities,
    x,
    y,
    tone: ((seed % 4) + 1) as ThumbTone,
    host: { name: host, years: (seed % 7) + 2, trusted: rating >= 4.8 },
    policy,
  };
});

export const stayById = (id: string | null) => STAYS.find((stay) => stay.id === id);
export const regionLabel = (region: StayRegion) => REGIONS.find((r) => r.id === region)!.label;
export const typeOf = (type: StayType) => STAY_TYPES.find((t) => t.id === type)!;
export const isRegion = (value: string | null): value is StayRegion => REGIONS.some((r) => r.id === value);

/* ---- 날짜 ---------------------------------------------------------------- */

export const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');
export const startOfDay = (d: Date | number) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (value: string | null): Date | null => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 ? date : null;
};
export const nightsBetween = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);
/** 12월 19일 (토) */
export const dayText = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
/** 12. 19. */
export const dayShort = (d: Date) => `${d.getMonth() + 1}. ${d.getDate()}.`;

/** 예약이 찬 밤(오늘부터 센 날 수). 2~4박짜리 덩어리 네 개 */
const bookedCache = new Map<string, Set<number>>();
const bookedOffsets = (stay: Stay) => {
  let set = bookedCache.get(stay.id);
  if (!set) {
    set = new Set<number>();
    const seed = seedOf(stay.id);
    for (let k = 0; k < 4; k += 1) {
      const start = ((seed * (k + 3) + k * 17) % 58) + 1;
      const length = 2 + ((seed + k) % 3);
      for (let i = 0; i < length; i += 1) set.add(start + i);
    }
    bookedCache.set(stay.id, set);
  }
  return set;
};
/** 그 날 밤이 이미 예약됐다(지난 날은 예약 불가로 본다) */
export const isBooked = (stay: Stay, date: Date, today = startOfDay(Date.now())) => {
  const offset = nightsBetween(today, date);
  return offset < 0 || bookedOffsets(stay).has(offset);
};
/** 체크인 ~ 체크아웃 전날 밤이 모두 비었다 */
export const isAvailable = (stay: Stay, start: Date, end: Date) => {
  for (let d = startOfDay(start); d < end; d = addDays(d, 1)) if (isBooked(stay, d)) return false;
  return true;
};

/* ---- 요금 ---------------------------------------------------------------- */

const weekend = (d: Date) => d.getDay() === 5 || d.getDay() === 6;
export const nightPrice = (base: number, date: Date) => (weekend(date) ? Math.round((base * 1.2) / 1000) * 1000 : base);
export const CLEANING: Record<StayType, number> = { hotel: 0, house: 35000, apartment: 30000, hanok: 40000, camp: 15000 };
export const SERVICE_RATE = 0.1;

export interface StayQuote {
  nights: number;
  /** 같은 요금의 밤끼리 — ₩120,000 × 3박(평일) */
  lines: { price: number; nights: number; weekend: boolean }[];
  subtotal: number;
  cleaning: number;
  service: number;
  total: number;
}
export function quote(stay: Stay, start: Date, end: Date, base = stay.price): StayQuote {
  const lines: StayQuote['lines'] = [];
  let subtotal = 0;
  for (let d = startOfDay(start); d < end; d = addDays(d, 1)) {
    const price = nightPrice(base, d);
    subtotal += price;
    const line = lines.find((l) => l.price === price);
    if (line) line.nights += 1;
    else lines.push({ price, nights: 1, weekend: weekend(d) });
  }
  const nights = nightsBetween(start, end);
  const cleaning = nights ? CLEANING[stay.type] : 0;
  const service = Math.round((subtotal * SERVICE_RATE) / 100) * 100;
  return { nights, lines, subtotal, cleaning, service, total: subtotal + cleaning + service };
}
/** 지도 핀 — ₩12.3만 */
export const shortWon = (value: number) => `₩${(value / 10000).toFixed(value % 10000 ? 1 : 0)}만`;

/* ---- 상세에서 쓰는 것 ---------------------------------------------------- */

/** guests 0 = 숙소 최대 인원, plus = 그보다 더 */
const ROOM_TEMPLATES: Record<StayType, { name: string; detail: string; guests: number; plus?: number; rate: number }[]> = {
  hotel: [
    { name: '스탠다드 더블', detail: '더블 침대 1 · 18㎡', guests: 2, rate: 1 },
    { name: '디럭스 트윈', detail: '싱글 침대 2 · 24㎡ · 높은 층', guests: 2, rate: 1.25 },
    { name: '패밀리 스위트', detail: '퀸 침대 1 · 싱글 침대 2 · 42㎡', guests: 4, rate: 1.8 },
  ],
  house: [
    { name: '독채 전체', detail: '집 전체를 혼자 써요', guests: 0, rate: 1 },
    { name: '독채 + 별채', detail: '별채 침실 1 · 욕실 1 더', guests: 0, plus: 2, rate: 1.45 },
  ],
  apartment: [
    { name: '스튜디오', detail: '퀸 침대 1 · 간이 주방', guests: 2, rate: 0.8 },
    { name: '레지던스 전체', detail: '거실 · 주방 · 세탁실 포함', guests: 0, rate: 1 },
  ],
  hanok: [
    { name: '안채', detail: '온돌 · 요 이불 · 마당 쪽 툇마루', guests: 0, rate: 1 },
    { name: '안채 + 사랑채', detail: '사랑채 온돌방 1 더', guests: 0, plus: 2, rate: 1.5 },
  ],
  camp: [
    { name: '벨 텐트', detail: '퀸 매트리스 1 · 개별 데크', guests: 2, rate: 0.85 },
    { name: '패밀리 캐빈', detail: '퀸 1 · 이층 침대 1 · 개별 화장실', guests: 0, rate: 1 },
  ],
};
export const roomsOf = (stay: Stay): StayRoom[] =>
  ROOM_TEMPLATES[stay.type].map((room, i) => ({
    id: `${stay.id}-r${i}`,
    name: room.name,
    detail: room.detail,
    guests: room.guests || stay.guests + (room.plus ?? 0),
    price: Math.round((stay.price * room.rate) / 1000) * 1000,
  }));

export const SCORE_ASPECTS = [
  { id: 'clean', label: '청결' },
  { id: 'accuracy', label: '정확도' },
  { id: 'checkin', label: '체크인' },
  { id: 'talk', label: '소통' },
  { id: 'location', label: '위치' },
  { id: 'value', label: '가격 대비' },
] as const;
export const scoresOf = (stay: Stay) => {
  const seed = seedOf(stay.id);
  return SCORE_ASPECTS.map((aspect, i) => ({
    ...aspect,
    value: Math.min(5, Math.max(3.8, Math.round((stay.rating + (((seed >> i) % 5) - 2) * 0.06) * 10) / 10)),
  }));
};
/** 별점 5 → 1 후기 수 — 평점에 맞춰 위쪽이 두껍고, 합은 후기 수와 같다 */
export const distributionOf = (stay: Stay) => {
  const five = Math.round((stay.rating - 4) * 80 + 10);
  const rest = [100 - five - 6, 4, 1, 1].map((share) => Math.round((share * stay.reviews) / 100));
  return [stay.reviews - rest.reduce((sum, n) => sum + n, 0), ...rest];
};

export const PHOTO_SET: Record<StayType, { label: string; icon: IconName }[]> = {
  hotel: [
    { label: '객실', icon: 'bed-double' },
    { label: '창밖 풍경', icon: 'mountain' },
    { label: '욕실', icon: 'bath' },
    { label: '라운지', icon: 'coffee' },
    { label: '수영장', icon: 'waves-ladder' },
  ],
  house: [
    { label: '거실', icon: 'house' },
    { label: '침실', icon: 'bed-double' },
    { label: '주방', icon: 'utensils' },
    { label: '마당', icon: 'tree-pine' },
    { label: '욕실', icon: 'bath' },
  ],
  apartment: [
    { label: '거실', icon: 'tv' },
    { label: '침실', icon: 'bed-double' },
    { label: '주방', icon: 'utensils' },
    { label: '전망', icon: 'building-2' },
    { label: '욕실', icon: 'bath' },
  ],
  hanok: [
    { label: '마당', icon: 'tree-pine' },
    { label: '안채 온돌방', icon: 'bed-double' },
    { label: '툇마루', icon: 'door-open' },
    { label: '욕실', icon: 'bath' },
    { label: '대문', icon: 'key-round' },
  ],
  camp: [
    { label: '텐트', icon: 'tent' },
    { label: '데크', icon: 'tree-pine' },
    { label: '불멍 자리', icon: 'flame' },
    { label: '잠자리', icon: 'bed-double' },
    { label: '밤하늘', icon: 'sparkles' },
  ],
};

export const describe = (stay: Stay) =>
  `${regionLabel(stay.region)} ${stay.area}에 있는 ${typeOf(stay.type).label}이에요. 최대 ${stay.guests}명까지 묵을 수 있고, 침실 ${stay.bedrooms}개 · 침대 ${stay.beds}개 · 욕실 ${stay.baths}개가 있어요. ` +
  (stay.amenities.includes('view') ? '창 너머로 탁 트인 풍경이 보여요. ' : '') +
  (stay.amenities.includes('kitchen') ? '주방에서 간단한 요리를 해 먹을 수 있어요. ' : '') +
  '체크인은 오후 3시, 체크아웃은 오전 11시예요.';

/* ---- 가짜 지도(회색 그림) -------------------------------------------------- */

export interface StayMapArt {
  /** 바다 — viewBox 0 0 100 100 */
  sea: string;
  roads: string[];
  parks: { cx: number; cy: number; rx: number; ry: number }[];
  labels: { x: number; y: number; text: string }[];
}
export const MAP_ART: Record<StayRegion, StayMapArt> = {
  jeju: {
    sea: 'M0 0 H100 V100 H0 Z M8 52 C10 30 30 18 52 20 C74 20 94 28 96 44 C98 62 86 82 62 88 C40 92 16 84 10 70 C8 64 7 58 8 52 Z',
    roads: ['M10 54 C30 46 60 40 94 42', 'M30 30 C40 50 44 70 46 88', 'M62 22 C60 44 66 66 70 86'],
    parks: [{ cx: 52, cy: 52, rx: 14, ry: 9 }],
    labels: [
      { x: 52, y: 52, text: '한라산' },
      { x: 4, y: 12, text: '바다' },
    ],
  },
  gangneung: {
    sea: 'M100 0 H66 C60 20 70 36 64 54 C58 72 68 88 62 100 H100 Z',
    roads: ['M0 30 C20 32 40 28 62 34', 'M10 0 C20 30 30 60 40 100', 'M0 70 C24 64 44 70 64 66'],
    parks: [
      { cx: 48, cy: 28, rx: 8, ry: 6 },
      { cx: 22, cy: 82, rx: 14, ry: 10 },
    ],
    labels: [
      { x: 48, y: 28, text: '호수' },
      { x: 84, y: 10, text: '바다' },
    ],
  },
  busan: {
    sea: 'M0 100 V80 C20 74 34 86 50 76 C62 68 70 76 80 66 C88 58 94 50 100 48 V100 Z',
    roads: ['M0 40 C30 36 60 44 100 34', 'M40 0 C42 30 46 50 52 74', 'M70 10 C72 30 76 48 82 62'],
    parks: [
      { cx: 24, cy: 34, rx: 12, ry: 9 },
      { cx: 60, cy: 22, rx: 7, ry: 6 },
    ],
    labels: [
      { x: 24, y: 34, text: '산복도로' },
      { x: 86, y: 86, text: '바다' },
    ],
  },
  gyeongju: {
    sea: 'M100 0 H92 C86 24 94 46 88 66 C84 82 90 92 86 100 H100 Z',
    roads: ['M0 52 C30 48 60 56 88 50', 'M44 0 C46 30 42 60 48 100', 'M10 20 C30 26 50 30 70 30'],
    parks: [
      { cx: 72, cy: 34, rx: 10, ry: 7 },
      { cx: 40, cy: 64, rx: 12, ry: 8 },
    ],
    labels: [
      { x: 72, y: 34, text: '호수' },
      { x: 40, y: 64, text: '고분 공원' },
    ],
  },
};

/* ---- 후기 · 주변 ------------------------------------------------------------ */

export interface StayReview {
  id: string;
  name: string;
  initials: string;
  /** 2026년 11월 */
  when: string;
  trip: string;
  rating: number;
  text: string;
}

const GUEST_NAMES = ['김하늘', '박서준', '이수아', '정민호', '최유나', '한지우', '오세린', '윤도현', '장예린', '신우진'];
const TRIPS = ['2박 · 가족', '1박 · 친구', '3박 · 연인', '2박 · 혼자', '4박 · 가족'];
const REVIEW_LINES: Record<StayType, string[]> = {
  hotel: [
    '체크인이 빨랐고 객실이 사진보다 넓었어요. 창밖 풍경 덕분에 아침마다 기분이 좋았습니다.',
    '침구가 깨끗하고 방음이 잘 돼서 푹 잤어요. 조식 시간이 조금 더 길면 좋겠어요.',
    '직원분들이 친절했고 주차도 편했어요. 다음에도 여기로 올게요.',
    '수건과 어메니티가 넉넉했어요. 엘리베이터 대기만 조금 길었습니다.',
  ],
  house: [
    '집 전체를 쓰니 아이들과 편하게 지냈어요. 마당에서 저녁 먹은 게 제일 기억에 남아요.',
    '주방 도구가 다 갖춰져 있어서 장 봐 와서 해 먹었어요. 호스트 답장이 정말 빨랐어요.',
    '조용하고 아늑했어요. 밤에는 별이 잘 보여요. 길이 좁아서 운전은 조심하세요.',
    '사진 그대로예요. 체크아웃 안내도 꼼꼼했고 다시 오고 싶은 집이에요.',
  ],
  apartment: [
    '거실이 넓고 세탁기가 있어서 긴 여행에 딱이었어요.',
    '위치가 좋아서 걸어서 다니기 편했어요. 밤 풍경이 예뻐요.',
    '깔끔하고 필요한 게 다 있었어요. 주차 자리가 좁은 편이에요.',
    '체크인 방법이 간단했고 침대가 편했어요. 재방문 의사 있어요.',
  ],
  hanok: [
    '온돌이 따뜻해서 겨울에도 포근했어요. 마당에 앉아 차 마시는 시간이 좋았어요.',
    '한옥인데 욕실은 새로 고쳐서 편했어요. 아침 햇살이 툇마루에 드는 게 예뻐요.',
    '조용하고 정갈해요. 요 이불이 처음엔 낯설었지만 금방 익숙해졌어요.',
    '호스트분이 동네 맛집을 알려 주셔서 여행이 훨씬 즐거웠어요.',
  ],
  camp: [
    '텐트 안이 생각보다 따뜻했고 불멍 자리가 최고였어요.',
    '아이들이 너무 좋아했어요. 개별 화장실이 있어서 편했습니다.',
    '바비큐 도구가 다 준비돼 있어서 몸만 가면 돼요. 밤에는 조금 추우니 겉옷 챙기세요.',
    '자연 속에서 푹 쉬었어요. 데크가 넓어서 좋았어요.',
  ],
};

export const reviewsOf = (stay: Stay): StayReview[] => {
  const seed = seedOf(stay.id);
  const now = new Date();
  return REVIEW_LINES[stay.type].map((text, i) => {
    const name = GUEST_NAMES[(seed + i * 3) % GUEST_NAMES.length];
    const at = new Date(now.getFullYear(), now.getMonth() - (i * 2 + (seed % 2)), 1);
    return {
      id: `${stay.id}-review-${i}`,
      name,
      initials: name.slice(1),
      when: `${at.getFullYear()}년 ${at.getMonth() + 1}월`,
      trip: TRIPS[(seed + i) % TRIPS.length],
      rating: i === 3 && stay.rating < 4.7 ? 4 : 5,
      text,
    };
  });
};

export const nearbyOf = (stay: Stay): { icon: IconName; text: string }[] => {
  const seed = seedOf(stay.id);
  return [
    stay.amenities.includes('view') || stay.region !== 'gyeongju'
      ? { icon: 'map-pin', text: `바다까지 걸어서 ${5 + (seed % 10)}분` }
      : { icon: 'map-pin', text: `유적지까지 걸어서 ${5 + (seed % 10)}분` },
    { icon: 'coffee', text: `카페 · 식당 ${3 + (seed % 6)}곳이 10분 안` },
    { icon: 'car', text: `버스 정류장까지 ${2 + (seed % 5)}분 · 터미널까지 차로 ${12 + (seed % 20)}분` },
  ];
};
