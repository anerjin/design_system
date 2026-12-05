/**
 * 서비스 마켓(NW-L-MARKET-HOME · NW-L-MARKET-SERVICE) 공용 데이터 — 프리랜서 서비스를 사고파는 데모 ‘NEOWAVE 마켓’.
 * 판매자·서비스·후기는 모두 지어낸 것이다. 찜은 두 페이지가 함께 보는 메모리 저장소(새로 고치면 처음으로).
 *
 *   읽기   CATEGORIES · LEVELS · SELLERS · SERVICES · getService(id) · sellerOf(service) · reviewsOf(service)
 *   계산   priceFrom · fastestDays · serviceRating(service) → { counts, average } · won 표시는 shared/format
 *   찜     useWishes() · toggleWish(id) → 켜졌으면 true
 *   주소   marketHref.home({ category, q, view }) · marketHref.service(id, pkg?) · marketHref.order({ service, pkg, options, qty })
 */
import { useSyncExternalStore } from 'react';
import type { IconName } from '@neowave/core';
import { layoutPage } from '../shared/hash';

export const MARKET_NAME = 'NEOWAVE 마켓';
export const MARKET_HOME_ID = 'NW-L-MARKET-HOME';
export const MARKET_SERVICE_ID = 'NW-L-MARKET-SERVICE';
/** 주문 진행(fa) */
export const MARKET_ORDER_ID = 'NW-L-MARKET-ORDER';

/* ---- 분류 ------------------------------------------------------------------------------ */

export type CategoryId = 'design' | 'dev' | 'video' | 'marketing' | 'translation' | 'writing' | 'business' | 'lesson';

export interface MarketCategory {
  id: CategoryId;
  label: string;
  icon: IconName;
  subs: string[];
}

export const CATEGORIES: MarketCategory[] = [
  { id: 'design', label: '디자인', icon: 'pen-tool', subs: ['로고·브랜딩', '상세페이지', '웹·앱 UI', '일러스트'] },
  { id: 'dev', label: 'IT·개발', icon: 'square-code', subs: ['웹사이트', '앱', '자동화·크롤링', '유지보수'] },
  { id: 'video', label: '영상·사진', icon: 'video', subs: ['편집', '모션그래픽', '제품 촬영'] },
  { id: 'marketing', label: '마케팅', icon: 'trending-up', subs: ['SNS 운영', '검색 광고', '블로그 마케팅'] },
  { id: 'translation', label: '번역·통역', icon: 'languages', subs: ['영어', '일본어', '중국어'] },
  { id: 'writing', label: '글쓰기', icon: 'book-open', subs: ['카피라이팅', '보도자료', '교정·교열'] },
  { id: 'business', label: '비즈니스', icon: 'briefcase', subs: ['사업계획서', 'IR 자료', '창업 컨설팅'] },
  { id: 'lesson', label: '레슨', icon: 'graduation-cap', subs: ['디자인 툴', '코딩', '외국어'] },
];

export const categoryOf = (id: CategoryId) => CATEGORIES.find((category) => category.id === id)!;

/* ---- 판매자 ---------------------------------------------------------------------------- */

export type SellerLevel = 1 | 2 | 3 | 4;

/** 판매 실적·만족도로 매기는 단계 — 마켓 자체의 이름 */
export const LEVELS: Record<SellerLevel, { label: string; hint: string }> = {
  1: { label: '새싹', hint: '첫 거래를 시작한 판매자' },
  2: { label: '성장', hint: '거래 20건 이상, 만족도 90% 이상' },
  3: { label: '숙련', hint: '거래 100건 이상, 만족도 95% 이상' },
  4: { label: '장인', hint: '거래 500건 이상, 만족도 98% 이상, 응답 1시간 이내' },
};

export interface Seller {
  id: string;
  name: string;
  level: SellerLevel;
  /** 한 줄 소개 */
  tagline: string;
  /** 평균 응답 시간(분) */
  responseMinutes: number;
  sales: number;
  /** 만족도 % */
  satisfaction: number;
  since: number;
  /** 연락 가능 시간 */
  hours: string;
  skills: string[];
}

export const SELLERS: Seller[] = [
  { id: 's-haneul', name: '하늘디자인', level: 4, tagline: '브랜드가 오래 기억되는 로고를 만들어요', responseMinutes: 18, sales: 2140, satisfaction: 99, since: 2017, hours: '10:00–19:00', skills: ['로고', 'BI', '패키지'] },
  { id: 's-pixel', name: '픽셀공방', level: 3, tagline: '팔리는 상세페이지, 전환율로 말씀드려요', responseMinutes: 42, sales: 680, satisfaction: 97, since: 2019, hours: '09:00–18:00', skills: ['상세페이지', '배너', '쇼핑몰'] },
  { id: 's-ux', name: '모노UX', level: 3, tagline: '사용성 테스트로 검증하는 앱 화면 설계', responseMinutes: 55, sales: 312, satisfaction: 98, since: 2020, hours: '10:00–20:00', skills: ['Figma', '디자인 시스템', 'UX 리서치'] },
  { id: 's-code', name: '코드브릿지', level: 4, tagline: '작은 가게 홈페이지부터 예약 시스템까지', responseMinutes: 25, sales: 980, satisfaction: 98, since: 2016, hours: '09:00–22:00', skills: ['React', 'Next.js', '워드프레스'] },
  { id: 's-auto', name: '자동화연구소', level: 2, tagline: '매일 하던 엑셀 일을 버튼 하나로', responseMinutes: 90, sales: 74, satisfaction: 96, since: 2023, hours: '13:00–22:00', skills: ['파이썬', '크롤링', '구글 시트'] },
  { id: 's-frame', name: '프레임웍스', level: 3, tagline: '유튜브·릴스 편집, 첫 3초에 붙잡아요', responseMinutes: 35, sales: 540, satisfaction: 97, since: 2019, hours: '11:00–21:00', skills: ['프리미어', '애프터이펙트', '숏폼'] },
  { id: 's-grow', name: '그로스랩', level: 2, tagline: '광고비 대비 매출로 보고드려요', responseMinutes: 70, sales: 95, satisfaction: 94, since: 2022, hours: '09:00–18:00', skills: ['검색 광고', '메타 광고', 'GA4'] },
  { id: 's-lingo', name: '링고하우스', level: 4, tagline: '원어민 감수까지 한 번에', responseMinutes: 30, sales: 1630, satisfaction: 99, since: 2015, hours: '08:00–23:00', skills: ['영어', '일본어', 'IT 번역'] },
  { id: 's-word', name: '문장수선', level: 1, tagline: '읽히는 문장으로 다듬어 드려요', responseMinutes: 120, sales: 12, satisfaction: 100, since: 2025, hours: '19:00–24:00', skills: ['교정', '카피', '보도자료'] },
  { id: 's-plan', name: '피치덱스튜디오', level: 3, tagline: '투자자가 끝까지 넘기는 IR 자료', responseMinutes: 48, sales: 260, satisfaction: 97, since: 2018, hours: '10:00–19:00', skills: ['IR', '사업계획서', '재무 모델'] },
];

export const sellerById = (id: string) => SELLERS.find((seller) => seller.id === id)!;

/* ---- 서비스 ---------------------------------------------------------------------------- */

export type PackageKey = 'standard' | 'deluxe' | 'premium';
export const PACKAGE_KEYS: readonly PackageKey[] = ['standard', 'deluxe', 'premium'];
export const PACKAGE_LABEL: Record<PackageKey, string> = { standard: 'STANDARD', deluxe: 'DELUXE', premium: 'PREMIUM' };

export interface ServicePackage {
  key: PackageKey;
  /** 짧은 이름("로고 시안 2종") */
  name: string;
  summary: string;
  price: number;
  /** 작업일 */
  days: number;
  /** 수정 횟수, null이면 무제한 */
  revisions: number | null;
}

/** 비교표 한 줄 — 값이 boolean이면 ✓/–, 글이면 그대로 */
export interface ServiceFeature {
  label: string;
  values: [boolean | string, boolean | string, boolean | string];
}

export interface ServiceOption {
  id: string;
  label: string;
  price: number;
  /** 작업일을 줄이면 음수 */
  days?: number;
}

export interface ServiceFaq {
  id: string;
  q: string;
  a: string;
}

export interface MarketService {
  id: string;
  title: string;
  categoryId: CategoryId;
  sub: string;
  sellerId: string;
  /** 썸네일의 큰 글자(두 줄까지) */
  headline: string;
  /** 썸네일 바탕 단계 1–4 */
  tone: 1 | 2 | 3 | 4;
  icon: IconName;
  /** 후기 수, 평점 분포 단계(0 = 4.9 안팎, 1 = 4.8, 2 = 4.6) */
  reviews: number;
  quality: 0 | 1 | 2;
  sold: number;
  wishes: number;
  /** 메인 큐레이션 줄 */
  pick?: boolean;
  packages: Record<PackageKey, ServicePackage>;
  features: ServiceFeature[];
  options: ServiceOption[];
  intro: string[];
  process: string[];
  faq: ServiceFaq[];
  tags: string[];
}

type Tier = [name: string, summary: string, price: number, days: number, revisions: number | null];

const packs = (standard: Tier, deluxe: Tier, premium: Tier): Record<PackageKey, ServicePackage> => {
  const make = (key: PackageKey, [name, summary, price, days, revisions]: Tier): ServicePackage => ({ key, name, summary, price, days, revisions });
  return { standard: make('standard', standard), deluxe: make('deluxe', deluxe), premium: make('premium', premium) };
};

/** 작업 순서·자주 묻는 질문은 분류마다 같은 틀에서 시작한다 */
const PROCESS: Record<CategoryId, string[]> = {
  design: ['요청서 작성', '레퍼런스·방향 상담', '시안 전달', '수정', '원본 파일 전달'],
  dev: ['요구사항 정리', '화면·기능 확정', '개발·중간 공유', '테스트', '배포·인수인계'],
  video: ['소스 전달', '편집 방향 상담', '1차 편집본', '수정', '최종 파일 전달'],
  marketing: ['현황 진단', '전략·예산 제안', '세팅·집행', '주간 보고', '월말 결과 보고'],
  translation: ['원문 전달', '용어집 확인', '번역', '원어민 감수', '최종본 전달'],
  writing: ['자료 전달', '방향 상담', '초안', '수정', '최종본 전달'],
  business: ['인터뷰', '목차·논리 설계', '초안', '피드백 반영', '최종본·발표 코칭'],
  lesson: ['수준 진단', '커리큘럼 확정', '1:1 수업', '과제 피드백', '마무리 상담'],
};

const FAQ_BASE: ServiceFaq[] = [
  { id: 'refund', q: '작업 시작 뒤에도 환불되나요?', a: '작업 전이면 전액, 작업 중이면 진행한 단계만큼 빼고 돌려드려요. 마켓의 안전 결제로 돈은 작업이 끝날 때까지 보관돼요.' },
  { id: 'revise', q: '수정 횟수를 넘기면 어떻게 되나요?', a: '추가 수정은 옵션으로 구매하시거나, 범위를 말씀해 주시면 견적을 따로 드려요.' },
  { id: 'files', q: '원본 파일도 받을 수 있나요?', a: '패키지 비교표의 ‘원본 파일’ 줄을 확인해 주세요. 포함되지 않은 패키지는 옵션으로 더할 수 있어요.' },
];

const FEATURE = (label: string, values: ServiceFeature['values']): ServiceFeature => ({ label, values });

export const SERVICES: MarketService[] = [
  {
    id: 'logo-signature',
    title: '브랜드가 기억되는 시그니처 로고를 디자인해 드립니다',
    categoryId: 'design', sub: '로고·브랜딩', sellerId: 's-haneul',
    headline: '기억에 남는\n시그니처 로고', tone: 4, icon: 'pen-tool',
    reviews: 1284, quality: 0, sold: 2140, wishes: 3820, pick: true,
    packages: packs(
      ['시안 2종', '방향이 정해진 브랜드에 맞는 로고 시안 두 가지', 120000, 5, 2],
      ['시안 4종 + 명함', '시안 네 가지와 명함 앞뒤 디자인', 240000, 7, 4],
      ['BI 패키지', '로고·색·서체 가이드와 명함·봉투·SNS 프로필까지', 480000, 12, null],
    ),
    features: [
      FEATURE('시안 수', ['2종', '4종', '6종']),
      FEATURE('원본 파일(AI·SVG)', [false, true, true]),
      FEATURE('상업 이용', [true, true, true]),
      FEATURE('명함 디자인', [false, true, true]),
      FEATURE('브랜드 가이드', [false, false, true]),
    ],
    options: [
      { id: 'fast', label: '빠른 작업', price: 50000, days: -2 },
      { id: 'source', label: '원본 파일(AI·SVG)', price: 30000 },
      { id: 'mockup', label: '목업 이미지 5장', price: 20000 },
    ],
    intro: [
      '로고는 브랜드가 처음 건네는 인사예요. 이름의 소리와 뜻, 쓰일 자리(간판·앱 아이콘·명함)를 먼저 여쭙고 그에 맞는 형태를 찾습니다.',
      '시안마다 왜 그렇게 그렸는지 짧은 설명을 붙여 드려요. 고르기 어려우시면 실제 쓰일 자리에 올린 목업으로 비교해 보실 수 있어요.',
    ],
    process: PROCESS.design,
    faq: [{ id: 'trademark', q: '상표 출원을 해도 되나요?', a: '네. 직접 그린 형태만 쓰고 무료 폰트도 상업 이용 가능한 것만 골라요. 출원 전 유사 상표 검색도 도와드려요.' }, ...FAQ_BASE],
    tags: ['로고', '브랜딩', '명함', 'BI'],
  },
  {
    id: 'logo-minimal',
    title: '작은 가게를 위한 미니멀 로고, 3일 안에 받아 보세요',
    categoryId: 'design', sub: '로고·브랜딩', sellerId: 's-haneul',
    headline: '3일 완성\n미니멀 로고', tone: 2, icon: 'sparkles',
    reviews: 412, quality: 1, sold: 690, wishes: 1210,
    packages: packs(
      ['시안 1종', '글자 중심 로고 한 가지', 50000, 3, 1],
      ['시안 2종', '글자·심볼 로고 각 한 가지', 90000, 3, 3],
      ['시안 3종 + 간판', '세 가지 시안과 간판 시뮬레이션', 150000, 5, 5],
    ),
    features: [
      FEATURE('시안 수', ['1종', '2종', '3종']),
      FEATURE('원본 파일(AI·SVG)', [false, true, true]),
      FEATURE('간판 시뮬레이션', [false, false, true]),
    ],
    options: [{ id: 'source', label: '원본 파일(AI·SVG)', price: 20000 }],
    intro: ['카페·공방·작은 식당처럼 간판과 컵, 스티커에 자주 찍히는 로고를 만들어요. 한 가지 색으로도 또렷하게 보이도록 단순하게 다듬습니다.'],
    process: PROCESS.design,
    faq: FAQ_BASE,
    tags: ['로고', '소상공인', '간판'],
  },
  {
    id: 'detail-page',
    title: '전환율을 올리는 쇼핑몰 상세페이지를 기획·디자인합니다',
    categoryId: 'design', sub: '상세페이지', sellerId: 's-pixel',
    headline: '팔리는\n상세페이지', tone: 3, icon: 'shopping-bag',
    reviews: 538, quality: 1, sold: 680, wishes: 2045, pick: true,
    packages: packs(
      ['기본 10컷', '제공 문구·사진으로 10컷 구성', 180000, 6, 2],
      ['기획 포함 15컷', '경쟁 상품 분석과 문구 기획까지', 320000, 9, 3],
      ['기획·촬영 연계 20컷', '촬영 가이드와 GIF 2개 포함', 520000, 14, 5],
    ),
    features: [
      FEATURE('컷 수', ['10컷', '15컷', '20컷']),
      FEATURE('문구 기획', [false, true, true]),
      FEATURE('경쟁 상품 분석', [false, true, true]),
      FEATURE('GIF 움직이는 컷', [false, false, '2개']),
      FEATURE('원본 파일(PSD)', [true, true, true]),
    ],
    options: [
      { id: 'fast', label: '빠른 작업', price: 80000, days: -3 },
      { id: 'mobile', label: '모바일 전용 재배치', price: 60000 },
    ],
    intro: [
      '상세페이지는 스크롤하는 동안 의심을 하나씩 지우는 글이에요. 첫 화면에서 무엇을 약속할지, 어디서 후기를 보여 줄지부터 같이 정합니다.',
      '완성본과 함께 컷마다 ‘왜 이 자리인지’를 적은 기획 메모를 드려요. 다음 상품을 만들 때도 그대로 쓰실 수 있어요.',
    ],
    process: PROCESS.design,
    faq: FAQ_BASE,
    tags: ['상세페이지', '쇼핑몰', '스마트스토어'],
  },
  {
    id: 'app-ui',
    title: 'Figma로 앱 화면 설계부터 디자인 시스템까지 만들어 드립니다',
    categoryId: 'design', sub: '웹·앱 UI', sellerId: 's-ux',
    headline: '앱 UI와\n디자인 시스템', tone: 1, icon: 'smartphone',
    reviews: 186, quality: 0, sold: 312, wishes: 1580, pick: true,
    packages: packs(
      ['화면 5개', '핵심 흐름 다섯 화면', 300000, 7, 2],
      ['화면 15개', '주요 흐름 전부와 컴포넌트 정리', 780000, 14, 3],
      ['화면 30개 + 시스템', '토큰·컴포넌트 라이브러리와 개발 인수인계', 1500000, 25, 5],
    ),
    features: [
      FEATURE('화면 수', ['5개', '15개', '30개']),
      FEATURE('프로토타입', [false, true, true]),
      FEATURE('컴포넌트 라이브러리', [false, '기본', '전체 + 토큰']),
      FEATURE('사용성 테스트', [false, false, '5명']),
    ],
    options: [{ id: 'dark', label: '다크 모드 화면', price: 150000, days: 3 }],
    intro: ['화면을 그리기 전에 사용자가 가장 자주 하는 일 세 가지를 정해요. 그 흐름이 가장 짧아지도록 설계하고, 반복되는 모양은 컴포넌트로 묶어 개발팀이 바로 쓸 수 있게 넘겨 드립니다.'],
    process: ['요구사항 정리', '흐름도', '와이어프레임', '디자인', '프로토타입·인수인계'],
    faq: FAQ_BASE,
    tags: ['앱 디자인', 'Figma', 'UI', '디자인 시스템'],
  },
  {
    id: 'homepage',
    title: '반응형 회사 홈페이지를 기획부터 배포까지 만들어 드립니다',
    categoryId: 'dev', sub: '웹사이트', sellerId: 's-code',
    headline: '반응형\n홈페이지 제작', tone: 4, icon: 'monitor',
    reviews: 742, quality: 1, sold: 980, wishes: 2760, pick: true,
    packages: packs(
      ['원페이지', '한 페이지 소개 사이트', 400000, 10, 2],
      ['5페이지 + 관리자', '게시판·문의 폼과 관리자 화면', 1100000, 21, 3],
      ['10페이지 + 예약', '예약·결제 연동과 다국어', 2400000, 35, 5],
    ),
    features: [
      FEATURE('페이지 수', ['1', '5', '10']),
      FEATURE('반응형', [true, true, true]),
      FEATURE('관리자 화면', [false, true, true]),
      FEATURE('예약·결제', [false, false, true]),
      FEATURE('검색 최적화 기본 설정', [true, true, true]),
    ],
    options: [
      { id: 'domain', label: '도메인·호스팅 1년 대행', price: 90000 },
      { id: 'care', label: '3개월 유지보수', price: 150000 },
    ],
    intro: ['홈페이지는 회사가 쉬는 날에도 일하는 영업 사원이에요. 방문자가 가장 많이 묻는 질문을 먼저 정리하고, 그 답이 세 번 안에 닿도록 메뉴를 짭니다.'],
    process: PROCESS.dev,
    faq: [{ id: 'cms', q: '직접 글을 고칠 수 있나요?', a: 'DELUXE부터 관리자 화면에서 글·사진·공지를 직접 바꾸실 수 있어요. 사용 영상도 함께 드려요.' }, ...FAQ_BASE],
    tags: ['홈페이지', '반응형', 'Next.js'],
  },
  {
    id: 'app-mvp',
    title: '아이디어를 검증할 수 있는 앱 MVP를 개발해 드립니다',
    categoryId: 'dev', sub: '앱', sellerId: 's-code',
    headline: '4주 만에\n앱 MVP', tone: 2, icon: 'rocket',
    reviews: 128, quality: 1, sold: 140, wishes: 980,
    packages: packs(
      ['화면 5개', '로그인과 핵심 기능 하나', 1500000, 21, 2],
      ['화면 12개', '핵심 기능 셋과 푸시 알림', 3200000, 35, 3],
      ['화면 20개 + 관리자', '결제·관리자와 스토어 등록 대행', 5800000, 50, 5],
    ),
    features: [
      FEATURE('화면 수', ['5', '12', '20']),
      FEATURE('iOS·Android', [true, true, true]),
      FEATURE('푸시 알림', [false, true, true]),
      FEATURE('결제', [false, false, true]),
      FEATURE('스토어 등록 대행', [false, false, true]),
    ],
    options: [{ id: 'care', label: '출시 후 1개월 버그 수정', price: 300000 }],
    intro: ['처음부터 모든 기능을 만들지 않아요. 가설 하나를 확인할 수 있는 가장 작은 앱을 먼저 내고, 쓰는 사람의 반응으로 다음을 정합니다.'],
    process: PROCESS.dev,
    faq: FAQ_BASE,
    tags: ['앱 개발', 'MVP', '스타트업'],
  },
  {
    id: 'sheet-auto',
    title: '반복하는 엑셀·구글 시트 업무를 자동화해 드립니다',
    categoryId: 'dev', sub: '자동화·크롤링', sellerId: 's-auto',
    headline: '엑셀 반복 업무\n자동화', tone: 3, icon: 'zap',
    reviews: 41, quality: 2, sold: 74, wishes: 640,
    packages: packs(
      ['간단 자동화', '함수·매크로 하나', 60000, 2, 2],
      ['업무 흐름 자동화', '여러 시트를 잇는 스크립트', 150000, 5, 3],
      ['자동화 + 알림', '메일·메신저 알림과 사용 설명서', 300000, 7, null],
    ),
    features: [
      FEATURE('스크립트 수', ['1', '3', '무제한']),
      FEATURE('알림 연동', [false, false, true]),
      FEATURE('사용 설명서', [false, true, true]),
    ],
    options: [{ id: 'fast', label: '빠른 작업', price: 30000, days: -1 }],
    intro: ['매일 같은 복사·붙여넣기를 하고 계신다면 화면을 녹화해 보내 주세요. 그 과정이 버튼 하나가 되도록 만들어 드려요.'],
    process: PROCESS.dev,
    faq: FAQ_BASE,
    tags: ['엑셀', '구글 시트', '자동화', '파이썬'],
  },
  {
    id: 'site-care',
    title: '워드프레스·쇼핑몰 사이트 오류 수정과 유지보수를 맡아 드립니다',
    categoryId: 'dev', sub: '유지보수', sellerId: 's-code',
    headline: '사이트 오류\n바로 고쳐요', tone: 1, icon: 'wrench',
    reviews: 305, quality: 0, sold: 450, wishes: 520,
    packages: packs(
      ['오류 1건', '원인 파악과 수정', 40000, 1, 1],
      ['오류 5건', '한 달 안에 다섯 건', 160000, 7, 3],
      ['월 유지보수', '한 달 무제한 수정과 백업', 350000, 30, null],
    ),
    features: [
      FEATURE('수정 건수', ['1건', '5건', '무제한']),
      FEATURE('백업', [false, false, true]),
      FEATURE('속도 점검', [false, true, true]),
    ],
    options: [{ id: 'urgent', label: '당일 긴급 처리', price: 50000 }],
    intro: ['어디가 왜 안 되는지부터 쉬운 말로 알려 드려요. 고친 뒤에는 같은 문제가 다시 생기지 않게 원인과 예방법을 남겨 드립니다.'],
    process: PROCESS.dev,
    faq: FAQ_BASE,
    tags: ['워드프레스', '유지보수', '오류 수정'],
  },
  {
    id: 'shorts-edit',
    title: '유튜브 쇼츠·릴스, 첫 3초에 붙잡는 숏폼 편집',
    categoryId: 'video', sub: '편집', sellerId: 's-frame',
    headline: '첫 3초가 다른\n숏폼 편집', tone: 4, icon: 'video',
    reviews: 466, quality: 0, sold: 540, wishes: 2210, pick: true,
    packages: packs(
      ['1편', '60초 이내 한 편', 40000, 2, 2],
      ['5편', '자막·효과음 포함 다섯 편', 180000, 5, 2],
      ['10편 + 썸네일', '열 편과 썸네일·제목 제안', 340000, 9, 3],
    ),
    features: [
      FEATURE('편수', ['1', '5', '10']),
      FEATURE('자막', [true, true, true]),
      FEATURE('효과음·BGM', [false, true, true]),
      FEATURE('썸네일', [false, false, true]),
    ],
    options: [
      { id: 'fast', label: '빠른 작업', price: 20000, days: -1 },
      { id: 'source', label: '프로젝트 원본 파일', price: 30000 },
    ],
    intro: ['같은 영상이라도 처음 3초에 무엇을 보여 주느냐에 따라 끝까지 보는 사람이 두 배로 달라져요. 원본을 보고 가장 강한 장면을 맨 앞으로 끌어옵니다.'],
    process: PROCESS.video,
    faq: FAQ_BASE,
    tags: ['쇼츠', '릴스', '영상 편집'],
  },
  {
    id: 'motion-intro',
    title: '브랜드 모션 로고·인트로 영상을 만들어 드립니다',
    categoryId: 'video', sub: '모션그래픽', sellerId: 's-frame',
    headline: '움직이는\n브랜드 로고', tone: 2, icon: 'clapperboard',
    reviews: 97, quality: 1, sold: 130, wishes: 760,
    packages: packs(
      ['5초 로고', '로고 등장 모션 하나', 90000, 4, 2],
      ['10초 인트로', '로고와 문구가 있는 인트로', 200000, 7, 3],
      ['15초 + 세로형', '가로·세로 두 가지 비율', 350000, 10, 4],
    ),
    features: [
      FEATURE('길이', ['5초', '10초', '15초']),
      FEATURE('세로형(9:16)', [false, false, true]),
      FEATURE('효과음', [false, true, true]),
    ],
    options: [{ id: 'alpha', label: '투명 배경 파일', price: 30000 }],
    intro: ['로고가 가진 선과 면을 그대로 살려 움직임을 만들어요. 영상 맨 앞·끝, 발표 화면, 매장 화면에 쓰기 좋게 여러 길이로 드립니다.'],
    process: PROCESS.video,
    faq: FAQ_BASE,
    tags: ['모션그래픽', '인트로', '로고'],
  },
  {
    id: 'product-photo',
    title: '스튜디오에서 제품 사진을 깔끔하게 찍어 드립니다',
    categoryId: 'video', sub: '제품 촬영', sellerId: 's-pixel',
    headline: '누끼부터 연출까지\n제품 촬영', tone: 3, icon: 'camera',
    reviews: 233, quality: 1, sold: 310, wishes: 890,
    packages: packs(
      ['누끼 10컷', '흰 배경 제품 사진', 100000, 5, 1],
      ['누끼 + 연출 20컷', '소품 연출 사진 포함', 250000, 7, 2],
      ['연출 40컷 + 영상', '연출 사진과 15초 영상', 480000, 10, 2],
    ),
    features: [
      FEATURE('컷 수', ['10', '20', '40']),
      FEATURE('연출 사진', [false, true, true]),
      FEATURE('짧은 영상', [false, false, true]),
      FEATURE('보정', [true, true, true]),
    ],
    options: [{ id: 'model', label: '손 모델', price: 80000 }],
    intro: ['택배로 제품을 보내 주시면 촬영 후 안전하게 돌려드려요. 상세페이지에 바로 쓰도록 비율과 여백을 맞춰 보정합니다.'],
    process: ['제품 발송', '연출 상담', '촬영', '보정', '파일 전달·반송'],
    faq: FAQ_BASE,
    tags: ['제품 사진', '누끼', '촬영'],
  },
  {
    id: 'insta-ops',
    title: '인스타그램 계정을 한 달 동안 운영해 드립니다',
    categoryId: 'marketing', sub: 'SNS 운영', sellerId: 's-grow',
    headline: '인스타그램\n한 달 운영', tone: 1, icon: 'heart',
    reviews: 88, quality: 2, sold: 95, wishes: 700,
    packages: packs(
      ['게시물 8개', '주 2회 게시물 제작·업로드', 300000, 30, 2],
      ['게시물 12개 + 릴스', '릴스 4편 포함', 550000, 30, 3],
      ['게시물 20개 + 광고', '광고 세팅과 주간 보고', 900000, 30, 4],
    ),
    features: [
      FEATURE('게시물', ['8개', '12개', '20개']),
      FEATURE('릴스', [false, '4편', '8편']),
      FEATURE('광고 세팅', [false, false, true]),
      FEATURE('월말 보고서', [true, true, true]),
    ],
    options: [{ id: 'extra', label: '게시물 4개 더', price: 120000 }],
    intro: ['팔로워 수보다 저장·공유가 늘어나는 게시물을 만들어요. 한 달 뒤 어떤 글이 반응이 좋았는지 숫자로 정리해 드립니다.'],
    process: PROCESS.marketing,
    faq: FAQ_BASE,
    tags: ['인스타그램', 'SNS', '마케팅'],
  },
  {
    id: 'search-ads',
    title: '검색 광고 세팅과 키워드 최적화를 해 드립니다',
    categoryId: 'marketing', sub: '검색 광고', sellerId: 's-grow',
    headline: '광고비는 줄이고\n전환은 늘리고', tone: 4, icon: 'search',
    reviews: 54, quality: 1, sold: 70, wishes: 410,
    packages: packs(
      ['진단', '지금 계정 점검과 개선안', 90000, 3, 1],
      ['세팅 + 2주 관리', '키워드·소재 세팅과 두 주 운영', 330000, 14, 2],
      ['세팅 + 한 달 관리', '한 달 운영과 주간 보고', 590000, 30, 3],
    ),
    features: [
      FEATURE('계정 진단', [true, true, true]),
      FEATURE('키워드 세팅', [false, true, true]),
      FEATURE('운영 기간', [false, '2주', '1달']),
      FEATURE('주간 보고', [false, false, true]),
    ],
    options: [{ id: 'ga', label: 'GA4 전환 설정', price: 70000 }],
    intro: ['클릭은 많은데 문의가 없다면 키워드가 넓은 경우가 많아요. 사는 사람이 쓰는 말로 키워드를 좁히고, 필요 없는 검색어는 막아 드립니다.'],
    process: PROCESS.marketing,
    faq: FAQ_BASE,
    tags: ['검색 광고', '키워드', '퍼포먼스'],
  },
  {
    id: 'blog-marketing',
    title: '검색에 걸리는 블로그 글을 대신 써 드립니다',
    categoryId: 'marketing', sub: '블로그 마케팅', sellerId: 's-word',
    headline: '검색에 걸리는\n블로그 글', tone: 2, icon: 'file-text',
    reviews: 9, quality: 0, sold: 12, wishes: 95,
    packages: packs(
      ['1편', '2,000자 글 한 편', 30000, 2, 1],
      ['4편', '한 달 주 1회', 110000, 30, 2],
      ['8편 + 키워드 분석', '키워드 리포트 포함', 200000, 30, 3],
    ),
    features: [
      FEATURE('편수', ['1', '4', '8']),
      FEATURE('키워드 분석', [false, false, true]),
      FEATURE('사진 편집', [false, true, true]),
    ],
    options: [],
    intro: ['광고처럼 보이지 않는 글을 써요. 독자가 실제로 궁금해하는 질문에 먼저 답하고, 제품 이야기는 그 답 안에 자연스럽게 넣습니다.'],
    process: PROCESS.writing,
    faq: FAQ_BASE,
    tags: ['블로그', '콘텐츠', '검색 최적화'],
  },
  {
    id: 'en-translate',
    title: '영문 IT·마케팅 문서를 원어민 감수까지 번역해 드립니다',
    categoryId: 'translation', sub: '영어', sellerId: 's-lingo',
    headline: '원어민 감수\n영문 번역', tone: 3, icon: 'languages',
    reviews: 1012, quality: 0, sold: 1630, wishes: 2980, pick: true,
    packages: packs(
      ['1,000자', '한→영 1,000자', 50000, 2, 1],
      ['5,000자 + 감수', '원어민 감수 포함', 230000, 4, 2],
      ['10,000자 + 용어집', '감수와 용어집 정리', 420000, 7, 3],
    ),
    features: [
      FEATURE('글자 수', ['1,000자', '5,000자', '10,000자']),
      FEATURE('원어민 감수', [false, true, true]),
      FEATURE('용어집', [false, false, true]),
    ],
    options: [{ id: 'fast', label: '빠른 작업', price: 40000, days: -1 }],
    intro: ['앱 화면 문구, 보도자료, 투자 자료처럼 ‘읽히는’ 번역이 필요한 글을 맡아요. 직역이 어색한 문장은 같은 뜻의 영어 관용 표현으로 바꿉니다.'],
    process: PROCESS.translation,
    faq: FAQ_BASE,
    tags: ['영어 번역', 'IT 번역', '감수'],
  },
  {
    id: 'jp-translate',
    title: '일본어 쇼핑몰·앱 현지화 번역',
    categoryId: 'translation', sub: '일본어', sellerId: 's-lingo',
    headline: '일본어\n현지화 번역', tone: 1, icon: 'globe',
    reviews: 274, quality: 0, sold: 380, wishes: 760,
    packages: packs(
      ['1,000자', '한→일 1,000자', 55000, 2, 1],
      ['5,000자 + 감수', '원어민 감수 포함', 250000, 5, 2],
      ['10,000자 + 현지화 검수', '화면 캡처 검수 포함', 460000, 8, 3],
    ),
    features: [
      FEATURE('글자 수', ['1,000자', '5,000자', '10,000자']),
      FEATURE('원어민 감수', [false, true, true]),
      FEATURE('화면 검수', [false, false, true]),
    ],
    options: [],
    intro: ['일본 고객이 어색함 없이 쓰도록 존댓말 단계와 화면 문구 길이까지 맞춰요.'],
    process: PROCESS.translation,
    faq: FAQ_BASE,
    tags: ['일본어', '현지화', '쇼핑몰'],
  },
  {
    id: 'cn-interpret',
    title: '중국어 비즈니스 화상 통역',
    categoryId: 'translation', sub: '중국어', sellerId: 's-lingo',
    headline: '중국어\n화상 통역', tone: 2, icon: 'mic',
    reviews: 63, quality: 1, sold: 90, wishes: 230,
    packages: packs(
      ['1시간', '화상 회의 한 시간', 120000, 1, 0],
      ['3시간', '사전 자료 검토 포함', 320000, 1, 0],
      ['하루(6시간)', '회의록 요약 포함', 600000, 1, 0],
    ),
    features: [
      FEATURE('시간', ['1시간', '3시간', '6시간']),
      FEATURE('자료 사전 검토', [false, true, true]),
      FEATURE('회의록 요약', [false, false, true]),
    ],
    options: [],
    intro: ['계약·납기처럼 숫자가 오가는 회의를 주로 맡아요. 자료를 미리 주시면 전문 용어를 맞춰 두고 들어갑니다.'],
    process: ['일정 확정', '자료 검토', '통역', '요약 전달'],
    faq: FAQ_BASE,
    tags: ['중국어', '통역', '화상 회의'],
  },
  {
    id: 'copywriting',
    title: '브랜드 슬로건과 광고 카피를 써 드립니다',
    categoryId: 'writing', sub: '카피라이팅', sellerId: 's-word',
    headline: '한 줄로\n기억되는 카피', tone: 4, icon: 'quote',
    reviews: 6, quality: 0, sold: 9, wishes: 120,
    packages: packs(
      ['슬로건 5안', '설명과 함께 다섯 안', 70000, 3, 2],
      ['슬로건 + 광고 카피 10안', '배너·SNS용 카피 포함', 150000, 5, 3],
      ['카피 시스템', '말투 가이드와 상황별 카피 30안', 300000, 8, 4],
    ),
    features: [
      FEATURE('안 수', ['5', '10', '30']),
      FEATURE('말투 가이드', [false, false, true]),
    ],
    options: [],
    intro: ['브랜드가 가장 자주 듣는 칭찬 한마디를 찾아 그 말로 슬로건을 만들어요.'],
    process: PROCESS.writing,
    faq: FAQ_BASE,
    tags: ['카피라이팅', '슬로건', '광고'],
  },
  {
    id: 'press-release',
    title: '기자가 다시 쓰고 싶어지는 보도자료 작성',
    categoryId: 'writing', sub: '보도자료', sellerId: 's-plan',
    headline: '기사가 되는\n보도자료', tone: 3, icon: 'newspaper',
    reviews: 71, quality: 1, sold: 120, wishes: 260,
    packages: packs(
      ['보도자료 1건', 'A4 한 장 분량', 90000, 3, 2],
      ['보도자료 + 배포 목록', '분야별 기자 목록 정리', 180000, 4, 2],
      ['보도자료 3건', '세 번의 발표용', 240000, 10, 3],
    ),
    features: [
      FEATURE('건수', ['1', '1', '3']),
      FEATURE('기자 목록', [false, true, true]),
    ],
    options: [],
    intro: ['기자는 첫 문단만 읽고 판단해요. 숫자와 새로운 점을 첫 문단에 모읍니다.'],
    process: PROCESS.writing,
    faq: FAQ_BASE,
    tags: ['보도자료', 'PR', '홍보'],
  },
  {
    id: 'proofread',
    title: '자기소개서·논문·원고 교정과 교열',
    categoryId: 'writing', sub: '교정·교열', sellerId: 's-word',
    headline: '읽히는 문장으로\n교정·교열', tone: 1, icon: 'spell-check',
    reviews: 3, quality: 0, sold: 5, wishes: 40,
    packages: packs(
      ['5,000자', '맞춤법·띄어쓰기', 20000, 1, 1],
      ['15,000자', '문장 다듬기 포함', 55000, 2, 1],
      ['40,000자', '구성 조언 포함', 130000, 5, 2],
    ),
    features: [
      FEATURE('글자 수', ['5,000자', '15,000자', '40,000자']),
      FEATURE('문장 다듬기', [false, true, true]),
      FEATURE('구성 조언', [false, false, true]),
    ],
    options: [],
    intro: ['고친 곳마다 이유를 달아 드려 다음 글에서도 쓰실 수 있어요.'],
    process: PROCESS.writing,
    faq: FAQ_BASE,
    tags: ['교정', '교열', '맞춤법'],
  },
  {
    id: 'ir-deck',
    title: '투자자가 끝까지 넘기는 IR 피치덱을 만들어 드립니다',
    categoryId: 'business', sub: 'IR 자료', sellerId: 's-plan',
    headline: '끝까지 넘기는\nIR 피치덱', tone: 2, icon: 'presentation',
    reviews: 152, quality: 0, sold: 260, wishes: 1340, pick: true,
    packages: packs(
      ['디자인만 15장', '내용이 있는 자료를 다듬기', 450000, 7, 2],
      ['기획 + 디자인 20장', '인터뷰로 논리부터 설계', 1200000, 14, 3],
      ['기획·디자인·발표 코칭', '발표 리허설 2회 포함', 2000000, 21, null],
    ),
    features: [
      FEATURE('장수', ['15', '20', '25']),
      FEATURE('스토리 기획', [false, true, true]),
      FEATURE('재무 장표', [false, true, true]),
      FEATURE('발표 코칭', [false, false, '2회']),
    ],
    options: [{ id: 'en', label: '영문 버전', price: 400000, days: 5 }],
    intro: ['투자자가 묻는 순서대로 장표를 놓아요. 문제 → 시장 → 해결 → 숫자 → 팀, 각 장에는 한 문장만 남깁니다.'],
    process: PROCESS.business,
    faq: FAQ_BASE,
    tags: ['IR', '피치덱', '투자'],
  },
  {
    id: 'biz-plan',
    title: '정부지원사업 사업계획서 작성을 도와드립니다',
    categoryId: 'business', sub: '사업계획서', sellerId: 's-plan',
    headline: '정부지원사업\n사업계획서', tone: 4, icon: 'file-text',
    reviews: 118, quality: 1, sold: 200, wishes: 1720,
    packages: packs(
      ['검토·피드백', '쓰신 계획서 첨삭', 150000, 3, 1],
      ['공동 작성', '인터뷰 후 함께 작성', 600000, 10, 3],
      ['작성 + 발표 자료', '발표 장표와 예상 질문', 950000, 14, 4],
    ),
    features: [
      FEATURE('첨삭', [true, true, true]),
      FEATURE('공동 작성', [false, true, true]),
      FEATURE('발표 자료', [false, false, true]),
    ],
    options: [],
    intro: ['심사위원이 채점표를 들고 읽는다고 생각하고 써요. 평가 항목마다 답이 바로 보이게 목차를 맞춥니다.'],
    process: PROCESS.business,
    faq: FAQ_BASE,
    tags: ['사업계획서', '정부지원사업', '창업'],
  },
  {
    id: 'figma-lesson',
    title: '현업 디자이너에게 1:1로 배우는 Figma',
    categoryId: 'lesson', sub: '디자인 툴', sellerId: 's-ux',
    headline: '1:1로 배우는\nFigma', tone: 3, icon: 'graduation-cap',
    reviews: 204, quality: 0, sold: 300, wishes: 1190,
    packages: packs(
      ['1회 60분', '궁금한 기능 해결', 50000, 1, 0],
      ['4회', '오토레이아웃·컴포넌트까지', 180000, 28, 0],
      ['8회 + 포트폴리오', '포트폴리오 한 편 완성', 340000, 56, 0],
    ),
    features: [
      FEATURE('수업 횟수', ['1', '4', '8']),
      FEATURE('과제 피드백', [false, true, true]),
      FEATURE('포트폴리오 코칭', [false, false, true]),
    ],
    options: [{ id: 'record', label: '수업 녹화본', price: 20000 }],
    intro: ['화면 공유로 직접 만지면서 배워요. 수업마다 실무에서 바로 쓰는 단축키와 파일 정리법을 하나씩 챙겨 드립니다.'],
    process: PROCESS.lesson,
    faq: FAQ_BASE,
    tags: ['Figma', '디자인 레슨', '포트폴리오'],
  },
  {
    id: 'python-lesson',
    title: '업무에 바로 쓰는 파이썬 기초 과외',
    categoryId: 'lesson', sub: '코딩', sellerId: 's-auto',
    headline: '업무에 쓰는\n파이썬 기초', tone: 1, icon: 'terminal',
    reviews: 22, quality: 2, sold: 30, wishes: 310,
    packages: packs(
      ['1회 90분', '설치와 첫 스크립트', 45000, 1, 0],
      ['4회', '엑셀 다루기까지', 160000, 28, 0],
      ['8회 + 내 업무 자동화', '내 업무 하나를 자동화', 300000, 56, 0],
    ),
    features: [
      FEATURE('수업 횟수', ['1', '4', '8']),
      FEATURE('내 업무 자동화', [false, false, true]),
    ],
    options: [],
    intro: ['문법보다 결과부터 봐요. 첫 수업에서 내 컴퓨터의 파일 이름 백 개를 한 번에 바꿔 봅니다.'],
    process: PROCESS.lesson,
    faq: FAQ_BASE,
    tags: ['파이썬', '코딩 과외', '자동화'],
  },
];

export const getService = (id: string | null | undefined) => SERVICES.find((service) => service.id === id);
export const sellerOf = (service: MarketService) => sellerById(service.sellerId);
export const priceFrom = (service: MarketService) => service.packages.standard.price;
export const fastestDays = (service: MarketService) => Math.min(...PACKAGE_KEYS.map((key) => service.packages[key].days));
export const servicesOf = (sellerId: string) => SERVICES.filter((service) => service.sellerId === sellerId);

/* ---- 후기 ------------------------------------------------------------------------------ */

const SHARE: Record<MarketService['quality'], number[]> = {
  0: [0.93, 0.05, 0.012, 0.005, 0.003],
  1: [0.85, 0.11, 0.028, 0.008, 0.004],
  2: [0.74, 0.17, 0.06, 0.02, 0.01],
};

/** 5점 → 1점 개수. 합이 후기 수와 같게 마지막 남는 수는 5점에 */
export function ratingCounts(service: MarketService): number[] {
  const rest = SHARE[service.quality].slice(1).map((share) => Math.round(service.reviews * share));
  return [service.reviews - rest.reduce((sum, n) => sum + n, 0), ...rest];
}

export function averageOf(counts: readonly number[]): number {
  const total = counts.reduce((sum, n) => sum + n, 0);
  return total ? counts.reduce((sum, n, index) => sum + n * (counts.length - index), 0) / total : 0;
}

const RATING = new Map<string, { counts: number[]; average: number }>();

/** 점수별 개수(5 → 1)와 평균 — 데이터가 바뀌지 않으니 서비스마다 한 번 계산한다 */
export function serviceRating(service: MarketService) {
  let rating = RATING.get(service.id);
  if (!rating) {
    const counts = ratingCounts(service);
    rating = { counts, average: averageOf(counts) };
    RATING.set(service.id, rating);
  }
  return rating;
}

export interface MarketReview {
  id: string;
  /** 가린 구매자 이름 */
  buyer: string;
  rating: number;
  /** 산 패키지 */
  pkg: PackageKey;
  date: string;
  text: string;
  /** 판매자 답글 */
  reply?: string;
}

const REVIEW_TEXT: Record<number, string[]> = {
  5: [
    '처음 요청드린 방향을 정확히 이해해 주셔서 수정이 거의 필요 없었어요. 다음 일도 맡기고 싶어요.',
    '응답이 정말 빨라요. 밤에 물어봐도 아침에 정리된 답이 와 있었습니다.',
    '결과물 설명을 꼼꼼히 써 주셔서 팀에 공유하기 편했어요.',
    '일정보다 하루 먼저 받았고 완성도도 기대 이상이었어요.',
    '가격 대비 만족도가 아주 높아요. 주변에도 추천했습니다.',
    '원하는 걸 말로 잘 못 했는데 질문을 하나씩 해 주셔서 정리가 됐어요.',
  ],
  4: [
    '결과는 좋았어요. 중간 공유가 한 번 더 있었으면 더 좋았을 것 같아요.',
    '전체적으로 만족해요. 수정 요청 반영이 조금 늦었던 점만 아쉬워요.',
  ],
  3: ['기본은 충분했지만 제가 원한 느낌과는 조금 달랐어요.'],
  2: ['소통이 느려서 일정이 밀렸어요.'],
  1: ['요청한 내용과 많이 달랐습니다.'],
};

const BUYERS = ['하늘**', 'moon***', '김**', 'sunny**', '박**', 'devj***', '이**', 'cafe_***', '정**', 'hello**', '최**', 'brand***'];
const REPLY = '소중한 후기 감사합니다. 다음에도 기대 이상으로 보답할게요!';

const SAMPLE = 12;
const LAST_REVIEW = new Date(2026, 11, 4);
const reviewDate = (daysAgo: number) => {
  const date = new Date(LAST_REVIEW.getFullYear(), LAST_REVIEW.getMonth(), LAST_REVIEW.getDate() - daysAgo);
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
};

/**
 * 서비스마다 같은 후기 — 최근 것부터 최대 12개. 점수는 분포를 따르고(1% 넘는 점수만 낮은 후기가 섞인다),
 * 구매자 이름·패키지·날짜는 서비스 id에서 정해진다.
 */
export function reviewsOf(service: MarketService): MarketReview[] {
  const counts = ratingCounts(service);
  const total = Math.max(1, service.reviews);
  let seed = [...service.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };

  // 점수 칸 채우기 — 5점이 나머지를 받는다
  const low = counts.slice(1).map((count) => (count / total >= 0.01 ? Math.max(1, Math.round((count / total) * SAMPLE)) : 0));
  const size = Math.min(SAMPLE, service.reviews);
  const ratings = [...low.flatMap((n, index) => Array<number>(n).fill(4 - index))].slice(0, size);
  while (ratings.length < size) ratings.unshift(5);
  // 섞기(Fisher–Yates) — 낮은 후기가 맨 뒤에 몰리지 않게
  for (let i = ratings.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [ratings[i], ratings[j]] = [ratings[j], ratings[i]];
  }

  const offset = Math.floor(random() * BUYERS.length);
  let daysAgo = 0;
  return ratings.map((rating, k) => {
    daysAgo += 1 + Math.floor(random() * 6);
    const pool = REVIEW_TEXT[rating];
    return {
      id: `${service.id}-r${k}`,
      // 5는 12와 서로소 — 12명이 겹치지 않는다
      buyer: BUYERS[(offset + k * 5) % BUYERS.length],
      rating,
      pkg: PACKAGE_KEYS[Math.floor(random() * 3)],
      date: reviewDate(daysAgo),
      text: pool[Math.floor(random() * pool.length)],
      reply: rating <= 3 ? '불편을 드려 죄송합니다. 말씀해 주신 부분은 바로 고쳐 다시 보내 드렸어요.' : k % 3 === 1 ? REPLY : undefined,
    };
  });
}

/* ---- 찜(두 페이지가 함께 본다) ---------------------------------------------------------- */

let wishes: readonly string[] = ['app-ui'];
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useWishes(): readonly string[] {
  return useSyncExternalStore(subscribe, () => wishes, () => wishes);
}

/** 찜 켜고 끄기 → 켜졌으면 true */
export function toggleWish(id: string): boolean {
  const on = !wishes.includes(id);
  wishes = on ? [...wishes, id] : wishes.filter((value) => value !== id);
  listeners.forEach((listener) => listener());
  return on;
}

/* ---- 주소 ------------------------------------------------------------------------------ */

export const marketHref = {
  home: (params: { category?: CategoryId; q?: string; view?: 'wish' } = {}) => layoutPage(MARKET_HOME_ID, params),
  service: (id: string, pkg?: PackageKey) => layoutPage(MARKET_SERVICE_ID, { service: id, package: pkg }),
  /** 결제를 마친 주문 — &service=id&package=deluxe&options=fast,source&qty=2 (옵션이 없으면 options를 뺀다).
   *  인자 없이는 주문 관리(첫 납품이 도착한 데모 주문) */
  order: (order?: { service: string; pkg: PackageKey; options?: readonly string[]; qty?: number }) =>
    layoutPage(
      MARKET_ORDER_ID,
      order
        ? {
            service: order.service,
            package: order.pkg,
            options: order.options?.length ? order.options.join(',') : undefined,
            qty: order.qty && order.qty > 1 ? order.qty : undefined,
          }
        : {},
    ),
};
