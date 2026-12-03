// 쇼핑몰 레이아웃 샘플 데이터 — owner: b5. 화면에만 쓰는 데모 상품이다(주문·결제 없음).
import type { IconName } from '@neowave/core';

export type Category = 'apparel' | 'bags' | 'stationery' | 'home' | 'tech';

export interface Product {
  id: string;
  name: string;
  category: Category;
  price: number;
  /** 할인 전 가격 — 있으면 할인 중 */
  listPrice?: number;
  rating: number;
  reviews: number;
  freeShipping: boolean;
  inStock: boolean;
  isNew: boolean;
  /** 카드 그림의 회색 톤(1~4)과 아이콘 */
  tone: 1 | 2 | 3 | 4;
  icon: IconName;
  colors: string[];
  description: string;
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'apparel', label: '의류' },
  { id: 'bags', label: '가방' },
  { id: 'stationery', label: '문구' },
  { id: 'home', label: '홈' },
  { id: 'tech', label: '테크' },
];

const ICONS: Record<Category, IconName> = {
  apparel: 'shopping-bag',
  bags: 'package',
  stationery: 'pen-tool',
  home: 'house',
  tech: 'smartphone',
};

const RAW: [string, Category, number, number | undefined, string][] = [
  ['오버핏 울 코트', 'apparel', 189000, 239000, '두께감 있는 울 혼방 원단으로 겨울 내내 입기 좋은 오버핏 코트입니다.'],
  ['코튼 라운드 티셔츠', 'apparel', 29000, undefined, '도톰한 20수 코튼으로 목이 늘어나지 않는 기본 티셔츠입니다.'],
  ['니트 머플러', 'apparel', 39000, 49000, '부드러운 램스울 니트 머플러. 길이 180cm.'],
  ['데님 와이드 팬츠', 'apparel', 69000, undefined, '허리 밴딩이 들어간 편안한 와이드 핏 데님입니다.'],
  ['캔버스 토트백', 'bags', 45000, undefined, '노트북 15인치가 들어가는 넉넉한 캔버스 토트백입니다.'],
  ['나일론 백팩', 'bags', 89000, 109000, '생활 방수 나일론과 쿠션 등판의 데일리 백팩.'],
  ['미니 크로스백', 'bags', 52000, undefined, '휴대폰과 지갑이 쏙 들어가는 가벼운 크로스백.'],
  ['레더 카드지갑', 'bags', 34000, undefined, '식물성 가죽으로 만든 슬림한 카드지갑입니다.'],
  ['그리드 노트 A5', 'stationery', 9000, undefined, '5mm 모눈 내지 120쪽, 펼침이 좋은 사철 제본.'],
  ['젤 펜 세트 (5색)', 'stationery', 12000, 15000, '번짐 없이 빠르게 마르는 0.5mm 젤 펜 다섯 자루.'],
  ['데스크 플래너', 'stationery', 18000, undefined, '날짜 없는 주간 플래너. 52주 분량.'],
  ['황동 볼펜', 'stationery', 42000, undefined, '쓸수록 멋이 나는 황동 바디의 볼펜입니다.'],
  ['세라믹 머그 380ml', 'home', 19000, undefined, '무광 유약을 바른 두툼한 머그. 식기세척기 사용 가능.'],
  ['리넨 쿠션 커버', 'home', 27000, 32000, '워싱 리넨 쿠션 커버 45×45cm.'],
  ['아로마 캔들', 'home', 33000, undefined, '소이 왁스로 만든 우디 향 캔들. 약 40시간.'],
  ['원목 트레이', 'home', 48000, undefined, '월넛 원목을 통으로 깎아 만든 트레이입니다.'],
  ['무선 충전 패드', 'tech', 39000, 45000, '15W 고속 충전을 지원하는 패브릭 충전 패드.'],
  ['노이즈 캔슬링 이어폰', 'tech', 159000, 189000, '하이브리드 ANC와 최대 30시간 재생.'],
  ['미니 블루투스 스피커', 'tech', 69000, undefined, '손바닥만 한 크기에 IP67 방수.'],
  ['USB-C 멀티 허브', 'tech', 58000, undefined, 'HDMI·USB-A·SD 카드를 하나로. 알루미늄 바디.'],
  ['기모 후드 집업', 'apparel', 79000, undefined, '안쪽 기모가 따뜻한 후드 집업.'],
  ['데스크 램프', 'home', 59000, 69000, '밝기 5단계와 색온도 조절이 되는 LED 램프.'],
  ['펠트 노트북 파우치', 'bags', 29000, undefined, '13·14인치 노트북용 울 펠트 파우치.'],
  ['마스킹 테이프 세트', 'stationery', 8000, undefined, '회색조 다섯 가지 마스킹 테이프.'],
];

export const PRODUCTS: Product[] = RAW.map(([name, category, price, listPrice, description], i) => ({
  id: `p${i + 1}`,
  name,
  category,
  price,
  listPrice,
  rating: Math.round((3.6 + ((i * 7) % 14) / 10) * 10) / 10,
  reviews: 12 + ((i * 37) % 340),
  freeShipping: price >= 50000 || i % 4 === 0,
  inStock: i % 9 !== 5,
  isNew: i % 6 === 2,
  tone: ((i % 4) + 1) as Product['tone'],
  icon: ICONS[category],
  colors: category === 'tech' ? ['블랙', '화이트'] : ['차콜', '샌드', '아이보리'],
  description,
}));

export const FREE_SHIPPING = 50000;
export const SHIPPING_FEE = 3000;

export const won = (value: number) => `₩${value.toLocaleString('ko-KR')}`;
