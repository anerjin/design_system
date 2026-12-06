/** 모바일 종류(탭). 모바일 페이지 위 탭(core Tabs)과 사이드바가 이 순서를 따른다. */
export const mobileTabs = [
  { id: 'commerce', label: '커머스', description: '쇼핑·배달처럼 고르고 사는 앱' },
  { id: 'finance', label: '금융', description: '계좌·송금·카드 지출을 다루는 앱' },
  { id: 'social', label: '소셜', description: '피드·채팅·프로필로 사람을 잇는 앱' },
  { id: 'life', label: '생활', description: '할 일·음악·운동처럼 매일 쓰는 앱' },
  { id: 'common', label: '공통', description: '온보딩·로그인·설정·알림처럼 어느 앱에나 있는 화면' },
] as const;

export type MobileTab = (typeof mobileTabs)[number]['id'];

export interface MobileEntry {
  /** 화면 지도(screens.ts)의 키이자 CSS 접두사 `mb-<id>-` */
  id: string;
  pageId: string;
  title: string;
  tab: MobileTab;
  group: string;
  /** 한 줄 소개 — 휴대폰 틀 위에 보인다 */
  description: string;
  source: string;
}

/**
 * 모든 모바일 화면. 같은 탭의 항목은 붙여 두고, 탭 안의 묶음(group) 순서는 여기 처음 나온 순서다.
 * 목록의 첫 항목이 `#/mobile`(ID 없음)의 기본 화면이다.
 */
export const mobileCatalog: MobileEntry[] = [
  {
    id: 'shop-home',
    pageId: 'NW-MB-SHOP-HOME',
    title: '쇼핑 홈',
    tab: 'commerce',
    group: '쇼핑',
    description: '배너, 카테고리, 추천 상품과 검색이 있는 쇼핑 앱 첫 화면',
    source: 'ShopHomeScreen.tsx',
  },
  {
    id: 'shop-product',
    pageId: 'NW-MB-SHOP-PRODUCT',
    title: '상품 상세',
    tab: 'commerce',
    group: '쇼핑',
    description: '사진 넘기기, 옵션 고르기, 리뷰, 아래에 붙은 구매 버튼',
    source: 'ShopProductScreen.tsx',
  },
  {
    id: 'shop-cart',
    pageId: 'NW-MB-SHOP-CART',
    title: '장바구니·주문',
    tab: 'commerce',
    group: '쇼핑',
    description: '수량 바꾸기, 쿠폰, 배송지, 결제까지 이어지는 주문 흐름',
    source: 'ShopCartScreen.tsx',
  },
  {
    id: 'food-delivery',
    pageId: 'NW-MB-FOOD-DELIVERY',
    title: '배달 주문',
    tab: 'commerce',
    group: '배달',
    description: '가게 고르기, 메뉴 옵션, 장바구니, 배달 현황',
    source: 'FoodDeliveryScreen.tsx',
  },
  {
    id: 'bank-home',
    pageId: 'NW-MB-BANK-HOME',
    title: '뱅킹 홈',
    tab: 'finance',
    group: '은행',
    description: '계좌 잔액, 최근 거래, 자주 쓰는 메뉴',
    source: 'BankHomeScreen.tsx',
  },
  {
    id: 'transfer',
    pageId: 'NW-MB-TRANSFER',
    title: '송금',
    tab: 'finance',
    group: '은행',
    description: '받는 사람, 금액 키패드, 확인과 완료',
    source: 'TransferScreen.tsx',
  },
  {
    id: 'spending',
    pageId: 'NW-MB-SPENDING',
    title: '카드 지출',
    tab: 'finance',
    group: '카드',
    description: '이번 달 지출, 분류별 비율, 결제 내역',
    source: 'SpendingScreen.tsx',
  },
  {
    id: 'feed',
    pageId: 'NW-MB-FEED',
    title: '피드',
    tab: 'social',
    group: '피드',
    description: '글과 사진, 좋아요, 댓글, 새 글 쓰기',
    source: 'FeedScreen.tsx',
  },
  {
    id: 'profile',
    pageId: 'NW-MB-PROFILE',
    title: '프로필',
    tab: 'social',
    group: '피드',
    description: '소개, 팔로우, 게시물 격자와 편집',
    source: 'ProfileScreen.tsx',
  },
  {
    id: 'chat',
    pageId: 'NW-MB-CHAT',
    title: '채팅',
    tab: 'social',
    group: '메시지',
    description: '대화 목록과 대화방, 보내기, 읽음 표시',
    source: 'ChatScreen.tsx',
  },
  {
    id: 'todo',
    pageId: 'NW-MB-TODO',
    title: '할 일',
    tab: 'life',
    group: '생산성',
    description: '오늘 할 일, 완료 체크, 밀어서 삭제, 새 할 일',
    source: 'TodoScreen.tsx',
  },
  {
    id: 'music',
    pageId: 'NW-MB-MUSIC',
    title: '음악 플레이어',
    tab: 'life',
    group: '미디어',
    description: '재생 목록, 미니 플레이어, 전체 화면 재생',
    source: 'MusicScreen.tsx',
  },
  {
    id: 'workout',
    pageId: 'NW-MB-WORKOUT',
    title: '운동 기록',
    tab: 'life',
    group: '건강',
    description: '오늘 목표, 주간 기록, 운동 시작과 타이머',
    source: 'WorkoutScreen.tsx',
  },
  {
    id: 'onboarding',
    pageId: 'NW-MB-ONBOARDING',
    title: '온보딩',
    tab: 'common',
    group: '시작',
    description: '넘겨 보는 소개, 권한 요청, 관심사 고르기',
    source: 'OnboardingScreen.tsx',
  },
  {
    id: 'login',
    pageId: 'NW-MB-LOGIN',
    title: '로그인',
    tab: 'common',
    group: '시작',
    description: '이메일·소셜 로그인, 인증 코드, 오류',
    source: 'LoginScreen.tsx',
  },
  {
    id: 'settings',
    pageId: 'NW-MB-SETTINGS',
    title: '설정',
    tab: 'common',
    group: '계정',
    description: '설정 목록, 하위 화면, 토글과 선택',
    source: 'SettingsScreen.tsx',
  },
  {
    id: 'notifications',
    pageId: 'NW-MB-NOTIFICATIONS',
    title: '알림',
    tab: 'common',
    group: '계정',
    description: '읽음·안 읽음, 종류별 보기, 밀어서 지우기',
    source: 'NotificationsScreen.tsx',
  },
];

/** ID가 없거나 모르는 ID면 첫 화면 */
export function findMobile(pageId?: string): MobileEntry {
  return mobileCatalog.find((entry) => entry.pageId === pageId) ?? mobileCatalog[0];
}

export function mobileInTab(tab: MobileTab): MobileEntry[] {
  return mobileCatalog.filter((entry) => entry.tab === tab);
}

export function mobileGroupsIn(tab: MobileTab): string[] {
  return [...new Set(mobileInTab(tab).map((entry) => entry.group))];
}
