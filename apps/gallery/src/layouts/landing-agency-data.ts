import type { BadgeCategory, IconName } from '@neowave/core';
import type { TestimonialsModuleProps } from '../modules/TestimonialsModule';
import type { LandingSiteFooterColumn, LandingSiteLink } from './landing-site';

/* 에이전시 랜딩(NW-L-LANDING-AGENCY) 데모 데이터 — 디자인 스튜디오 ‘결’. 고객사는 모두 지어낸 이름이다. */

export const AGENCY_PAGE_ID = 'NW-L-LANDING-AGENCY';

export const AGENCY_SECTIONS: LandingSiteLink[] = [
  { id: 'work', label: '작업' },
  { id: 'voices', label: '후기' },
  { id: 'services', label: '서비스' },
  { id: 'team', label: '팀' },
  { id: 'contact', label: '문의' },
];

/** 작업 분류 = 서비스. 분류색 번호(category)는 칩 · 카드 태그 · 사례 창 · 표지 틴트가 같이 쓴다 — 같은 서비스는 늘 같은 색 */
export const SERVICES = [
  {
    id: 'brand',
    label: '브랜딩',
    category: 1,
    tint: 'var(--nw-cat-1)',
    title: '브랜드 아이덴티티',
    icon: 'pen-tool',
    text: '이름과 이야기부터 로고, 서체, 색, 사진 원칙까지 — 브랜드가 어디서 보여도 같은 사람처럼 말하게 만듭니다.',
    deliverables: ['브랜드 전략 워크숍', '로고·시각 언어', '브랜드 가이드북', '적용 시안 20종'],
    weeks: '8–12주',
    from: '3,000만 원부터',
  },
  {
    id: 'product',
    label: '웹·앱',
    category: 3,
    tint: 'var(--nw-cat-3)',
    title: '웹·앱 제품 디자인',
    icon: 'layout-grid',
    text: '사용자 인터뷰로 문제를 정하고, 프로토타입으로 검증한 뒤 개발팀이 바로 쓸 수 있는 디자인 시스템까지 넘겨 드립니다.',
    deliverables: ['리서치·사용성 테스트', '정보 구조·와이어프레임', 'UI 디자인', '디자인 시스템·핸드오프'],
    weeks: '10–16주',
    from: '5,000만 원부터',
  },
  {
    id: 'motion',
    label: '모션',
    category: 4,
    tint: 'var(--nw-cat-4)',
    title: '모션·영상',
    icon: 'presentation',
    text: '로고 애니메이션부터 제품 소개 영상, 인터페이스 모션 가이드까지 브랜드에 움직임의 규칙을 더합니다.',
    deliverables: ['모션 원칙', '로고·UI 애니메이션', '제품 소개 영상', '소셜 템플릿'],
    weeks: '4–8주',
    from: '1,500만 원부터',
  },
  {
    id: 'space',
    label: '공간',
    category: 2,
    tint: 'var(--nw-cat-2)',
    title: '공간·사인 시스템',
    icon: 'map-pin',
    text: '매장과 전시, 사무실의 안내 체계를 설계합니다. 처음 온 사람도 헤매지 않는 공간을 만듭니다.',
    deliverables: ['동선 분석', '사인 시스템', '그래픽 월·전시물', '시공 감리'],
    weeks: '8–14주',
    from: '4,000만 원부터',
  },
] as const satisfies readonly {
  id: string;
  label: string;
  category: BadgeCategory;
  /** 같은 번호의 분류색 — Badge 밖(표지 틴트)에서 */
  tint: string;
  title: string;
  icon: IconName;
  text: string;
  deliverables: readonly string[];
  weeks: string;
  from: string;
}[];
export type ServiceId = (typeof SERVICES)[number]['id'];

export const INDUSTRIES = [
  { value: 'all', label: '모든 업종' },
  { value: 'finance', label: '금융' },
  { value: 'commerce', label: '커머스' },
  { value: 'public', label: '공공' },
  { value: 'culture', label: '문화' },
] as const;
export type Industry = Exclude<(typeof INDUSTRIES)[number]['value'], 'all'>;

/** 표지 무늬 — CSS가 회색 토큰으로 그린다 */
export const COVERS = ['rings', 'grid', 'stripes', 'arc', 'dots', 'blocks'] as const;
export type Cover = (typeof COVERS)[number];

export type Project = {
  id: string;
  title: string;
  client: string;
  year: number;
  service: ServiceId;
  industry: Industry;
  cover: Cover;
  /** 넓게 놓을 작업 */
  wide?: boolean;
  summary: string;
  challenge: string;
  solution: string;
  results: { value: string; label: string }[];
};

export const PROJECTS: Project[] = [
  {
    id: 'haneul-bank',
    title: '하늘은행 리브랜딩',
    client: '하늘은행',
    year: 2026,
    service: 'brand',
    industry: 'finance',
    cover: 'rings',
    wide: true,
    summary: '60년 된 지역 은행을 젊은 고객도 찾는 은행으로.',
    challenge: '고객의 평균 나이가 매년 올라가고, 앱 리뷰에는 ‘어렵다’는 말이 가장 많았습니다.',
    solution: '둥근 고리 하나로 로고와 아이콘, 지점 사인을 묶고, 말투 가이드로 모든 안내문을 다시 썼습니다.',
    results: [
      { value: '+38%', label: '20–30대 신규 계좌' },
      { value: '4.1 → 4.6', label: '앱 평점' },
    ],
  },
  {
    id: 'mono-market',
    title: '모노마켓 앱',
    client: '모노마켓',
    year: 2026,
    service: 'product',
    industry: 'commerce',
    cover: 'grid',
    summary: '장보기를 3번의 탭으로 줄인 식료품 앱.',
    challenge: '장바구니까지 평균 11번을 눌러야 했고, 절반이 결제 전에 떠났습니다.',
    solution: '지난 주문으로 시작하는 홈, 레시피에서 바로 담기, 한 화면 결제를 만들었습니다.',
    results: [
      { value: '−42%', label: '결제 전 이탈' },
      { value: '3탭', label: '평균 주문까지' },
    ],
  },
  {
    id: 'city-signs',
    title: '시립도서관 안내 체계',
    client: '서해시립도서관',
    year: 2025,
    service: 'space',
    industry: 'public',
    cover: 'stripes',
    summary: '다섯 층, 여든 개의 사인을 하나의 규칙으로.',
    challenge: '층마다 다른 시기에 만든 사인이 섞여 방문객의 문의 절반이 ‘어디예요?’였습니다.',
    solution: '층별 색 대신 숫자와 화살표 하나의 규칙으로 통일하고, 점자·음성 안내를 함께 설계했습니다.',
    results: [
      { value: '−61%', label: '길 찾기 문의' },
      { value: '2025', label: '공공디자인 대상' },
    ],
  },
  {
    id: 'onda-film',
    title: '온다 영화제 모션',
    client: '온다 영화제',
    year: 2025,
    service: 'motion',
    industry: 'culture',
    cover: 'arc',
    wide: true,
    summary: '파도처럼 번지는 타이틀 시퀀스와 트레일러.',
    challenge: '매년 바뀌는 포스터 때문에 영화제가 하나의 얼굴로 기억되지 않았습니다.',
    solution: '물결 곡선 하나를 모든 모션의 시작점으로 정하고, 해마다 속도와 색만 바꾸게 했습니다.',
    results: [
      { value: '2.4M', label: '트레일러 조회' },
      { value: '+27%', label: '예매 첫날' },
    ],
  },
  {
    id: 'pay-flow',
    title: '페이플로 정산 대시보드',
    client: '페이플로',
    year: 2025,
    service: 'product',
    industry: 'finance',
    cover: 'blocks',
    summary: '사장님이 매일 아침 3분 안에 정산을 확인하도록.',
    challenge: '정산 화면이 회계 용어로 가득해 고객센터 전화의 40%가 정산 문의였습니다.',
    solution: '‘오늘 들어올 돈’ 한 숫자로 시작하는 화면과 쉬운 말 사전을 만들었습니다.',
    results: [
      { value: '−35%', label: '정산 문의 전화' },
      { value: '3분', label: '평균 확인 시간' },
    ],
  },
  {
    id: 'gallery-nine',
    title: '갤러리 나인 아이덴티티',
    client: '갤러리 나인',
    year: 2024,
    service: 'brand',
    industry: 'culture',
    cover: 'dots',
    summary: '전시마다 모양이 바뀌는 가변 로고.',
    challenge: '작가마다 다른 전시를 하나의 갤러리 이름 아래 묶어야 했습니다.',
    solution: '아홉 개의 점 격자를 전시마다 다시 배열하는 가변 로고와 템플릿을 만들었습니다.',
    results: [
      { value: '36종', label: '전시별 로고' },
      { value: '+52%', label: '인스타그램 팔로워' },
    ],
  },
  {
    id: 'gyeol-store',
    title: '숲결 플래그십 스토어',
    client: '숲결 코스메틱',
    year: 2024,
    service: 'space',
    industry: 'commerce',
    cover: 'rings',
    summary: '향을 따라 걷게 되는 매장 동선.',
    challenge: '제품이 300개가 넘어 처음 온 손님이 무엇부터 봐야 할지 몰랐습니다.',
    solution: '향의 계열별로 동선을 나누고, 바닥 사인과 시향 테이블을 한 흐름으로 설계했습니다.',
    results: [
      { value: '+24%', label: '객단가' },
      { value: '18분', label: '평균 체류' },
    ],
  },
];

export type Member = { name: string; role: string; line: string };

export const TEAM: Member[] = [
  { name: '윤서하', role: '대표 · 크리에이티브 디렉터', line: '브랜드는 약속이라고 믿어요.' },
  { name: '강태오', role: '브랜드 디자이너', line: '서체 고르는 데 하루를 써요.' },
  { name: '문지안', role: '프로덕트 디자이너', line: '사용성 테스트를 가장 좋아해요.' },
  { name: '서은호', role: '모션 디자이너', line: '1프레임 차이를 봅니다.' },
  { name: '배나래', role: '공간 디자이너', line: '사람이 멈추는 자리를 찾아요.' },
];

export const CLIENTS = ['하늘은행', '모노마켓', '서해시립도서관', '온다 영화제', '페이플로', '갤러리 나인', '숲결'];

/** 고객 후기(TestimonialsModule) — 대표 후기의 성과는 작업 사례의 결과 숫자와 같다 */
export const AGENCY_REVIEWS = {
  featured: [
    {
      name: '정다인',
      role: '브랜드전략팀장',
      company: '하늘은행',
      score: 5,
      result: '20–30대 신규 계좌 38% 증가',
      quote:
        '오래된 은행 이미지를 바꾸는 일이라 걱정이 많았어요. 결은 지점 직원 인터뷰부터 시작했고, 새 로고를 처음 보여 준 날 내부 반대가 한 건도 없었습니다.',
    },
    {
      name: '오승민',
      role: '프로덕트 리드',
      company: '모노마켓',
      score: 5,
      result: '결제 전 이탈 42% 감소',
      quote:
        '매주 사용성 테스트 영상을 함께 봤어요. 화면마다 왜 그렇게 정했는지 근거가 있으니 개발팀을 따로 설득할 일이 없었습니다.',
    },
    {
      name: '김나연',
      role: '시설운영과 주무관',
      company: '서해시립도서관',
      score: 5,
      result: '길 찾기 문의 61% 감소',
      quote:
        '안내 데스크에 "어디로 가요?"라는 질문이 눈에 띄게 줄었어요. 어르신부터 아이까지 표지판만 보고 찾아가세요.',
    },
    {
      name: '류태경',
      role: '프로그래머',
      company: '온다 영화제',
      score: 4.5,
      result: '트레일러 조회 240만 회',
      quote:
        '촬영 일정이 밀렸는데도 개막 2주 전에 영상을 모두 받았어요. 움직임 하나하나가 올해 영화제의 분위기를 정확히 짚었습니다.',
    },
  ],
  voices: [
    { name: '한도윤', role: '재무팀장', company: '페이플로', score: 5, quote: '재무팀이 정산 화면을 먼저 칭찬한 건 처음이에요.' },
    { name: '이수아', role: '관장', company: '갤러리 나인', score: 5, quote: '전시마다 로고가 바뀌어도 하나의 갤러리로 보여요.' },
    { name: '최유진', role: '리테일 디렉터', company: '숲결 코스메틱', score: 4.5, quote: '매장에 머무는 시간이 늘어난 게 숫자로 보였어요.' },
    { name: '장민혁', role: '디지털채널부 차장', company: '하늘은행', score: 5, quote: '디자인 시스템 문서까지 넘겨줘서 내재화가 쉬웠어요.' },
    { name: '백지호', role: '대표', company: '모노마켓', score: 5, quote: '작은 팀인데 큰 에이전시보다 답이 빨랐어요.' },
    { name: '노은채', role: '집행위원장', company: '온다 영화제', score: 5, quote: '내년 영화제도 결과 함께하기로 했어요.' },
  ],
  /** 끝난 프로젝트마다 받는 설문, 5점 → 1점 (86건, 평균 4.9) */
  histogram: [78, 7, 1, 0, 0],
  countNote: '프로젝트 종료 설문',
  awards: [
    { icon: 'award', label: '2025 공공디자인 대상' },
    { icon: 'refresh-cw', label: '재계약률 92%' },
  ],
  source: '2014년부터 끝난 프로젝트의 고객 설문 합산 (2026년 11월 기준)',
} satisfies Omit<TestimonialsModuleProps, 'title' | 'eyebrow'>;

export const BUDGETS = [
  { value: 's', label: '3천만 원 미만' },
  { value: 'm', label: '3천만–7천만 원' },
  { value: 'l', label: '7천만–1.5억 원' },
  { value: 'xl', label: '1.5억 원 이상' },
] as const;

export const TIMINGS = [
  { value: 'now', label: '바로 시작' },
  { value: '1m', label: '1개월 안에' },
  { value: '3m', label: '3개월 안에' },
  { value: 'tbd', label: '아직 미정' },
];

export const STUDIO_EMAIL = 'hello@gyeol.studio';

export const AGENCY_FOOTER: LandingSiteFooterColumn[] = [
  { title: '스튜디오', links: ['소개', '작업', '수상'] },
  { title: '함께하기', links: ['프로젝트 문의', '채용', '인턴십'] },
  { title: '소식', links: ['저널', '뉴스레터', '인스타그램'] },
];
