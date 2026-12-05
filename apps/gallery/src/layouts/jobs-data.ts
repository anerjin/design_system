import type { IconName } from '@neowave/core';
import type { ThumbTone } from './thumb-art';

/*
 * 채용(NW-L-JOBS) 데모 데이터 — 가상의 회사 8곳 · 공고 16개 · 내 지원 3건.
 * 날짜는 모두 오늘 기준 상대값(올린 지 n일, 마감까지 n일)이라 언제 열어도 마감 임박 · 새 공고가 섞여 보인다.
 */

export const JOBS_ID = 'NW-L-JOBS';

export type JobRole = 'dev' | 'design' | 'product' | 'data' | 'marketing' | 'sales';
export type JobType = 'full' | 'contract' | 'intern';
export type JobRegion = 'seoul' | 'gyeonggi' | 'busan' | 'remote';
export type JobRemote = 'office' | 'hybrid' | 'full';
export type CareerBand = 'new' | 'junior' | 'mid' | 'senior';

export const ROLES: { id: JobRole; label: string }[] = [
  { id: 'dev', label: '개발' },
  { id: 'design', label: '디자인' },
  { id: 'product', label: '기획 · PM' },
  { id: 'data', label: '데이터 · AI' },
  { id: 'marketing', label: '마케팅' },
  { id: 'sales', label: '영업' },
];
export const JOB_TYPES: { id: JobType; label: string }[] = [
  { id: 'full', label: '정규직' },
  { id: 'contract', label: '계약직' },
  { id: 'intern', label: '인턴' },
];
export const REGIONS: { id: JobRegion; label: string }[] = [
  { id: 'seoul', label: '서울' },
  { id: 'gyeonggi', label: '경기' },
  { id: 'busan', label: '부산' },
  { id: 'remote', label: '원격' },
];
export const CAREER_BANDS: { id: CareerBand; label: string; min: number; max: number }[] = [
  { id: 'new', label: '신입', min: 0, max: 0 },
  { id: 'junior', label: '1–3년', min: 1, max: 3 },
  { id: 'mid', label: '4–7년', min: 4, max: 7 },
  { id: 'senior', label: '8년 이상', min: 8, max: 99 },
];
export const REMOTE_LABEL: Record<JobRemote, string> = { office: '사무실 출근', hybrid: '주 2일 재택', full: '전면 원격' };

export interface Company {
  id: string;
  name: string;
  industry: string;
  people: number;
  tone: ThumbTone;
  icon: IconName;
  about: string;
  benefits: string[];
}

export interface Job {
  id: string;
  company: string;
  title: string;
  role: JobRole;
  type: JobType;
  region: JobRegion;
  /** 구 · 시 */
  area: string;
  remote: JobRemote;
  /** 경력 연수 [최소, 최대] — [0, 0]은 신입 */
  career: [number, number];
  /** 연봉(만 원) [최소, 최대] — null은 회사 내규 */
  salary: [number, number] | null;
  postedAgo: number;
  /** 마감까지 남은 날 — null은 상시 채용 */
  deadlineIn: number | null;
  applicants: number;
  skills: string[];
  summary: string;
  duties: string[];
  requirements: string[];
  preferred: string[];
}

export const COMPANIES: Company[] = [
  {
    id: 'sky',
    name: '하늘결제',
    industry: '핀테크',
    people: 280,
    tone: 1,
    icon: 'credit-card',
    about: '온라인 가게 4만 곳이 쓰는 결제 · 정산 서비스를 만듭니다. 돈이 오가는 길을 짧고 안전하게 만드는 것이 목표입니다.',
    benefits: ['연 200만 원 자기계발비', '점심 · 저녁 식대', '최신 장비', '주 4.5일 근무(금요일 오후 휴무)'],
  },
  {
    id: 'wind',
    name: '바람모빌리티',
    industry: '모빌리티',
    people: 410,
    tone: 2,
    icon: 'car',
    about: '공유 전기 자전거와 셔틀로 출퇴근 길을 줄입니다. 수도권 12개 도시에서 하루 9만 번 달립니다.',
    benefits: ['통근 지원금', '모빌리티 이용권 월 10만 원', '사내 어린이집', '건강검진(가족 포함)'],
  },
  {
    id: 'forest',
    name: '숲랩스',
    industry: 'AI',
    people: 95,
    tone: 3,
    icon: 'sparkles',
    about: '문서를 읽고 요약하는 기업용 AI를 연구하고 만듭니다. 논문과 제품을 같이 내는 작은 팀입니다.',
    benefits: ['GPU 자유 사용', '학회 참가비 전액', '스톡옵션', '자율 출퇴근'],
  },
  {
    id: 'field',
    name: '들판커머스',
    industry: '커머스',
    people: 520,
    tone: 4,
    icon: 'shopping-bag',
    about: '산지에서 바로 오는 식재료를 다음 날 아침 문 앞에 둡니다. 신선함을 지키는 물류와 화면을 같이 만듭니다.',
    benefits: ['임직원 할인 30%', '점심 식대', '연 1회 리프레시 휴가 5일', '사내 동호회 지원'],
  },
  {
    id: 'star',
    name: '별빛게임즈',
    industry: '게임',
    people: 330,
    tone: 1,
    icon: 'rocket',
    about: '세 편의 모바일 게임을 서비스하고 새 PC 게임을 만들고 있습니다. 함께 놀고 싶은 게임을 만듭니다.',
    benefits: ['게임 구매비 지원', '야근 택시비', '장기 근속 휴가', '사내 카페'],
  },
  {
    id: 'wave',
    name: '물결헬스케어',
    industry: '헬스케어',
    people: 160,
    tone: 2,
    icon: 'heart',
    about: '병원 예약과 진료 기록을 잇는 앱을 만듭니다. 부산에서 시작해 전국 병원 2천 곳과 함께합니다.',
    benefits: ['본인 · 가족 진료비 지원', '부산 이주 정착금', '주 2일 재택', '점심 식대'],
  },
  {
    id: 'sunset',
    name: '노을미디어',
    industry: '미디어',
    people: 140,
    tone: 3,
    icon: 'film',
    about: '짧은 다큐와 인터뷰 영상을 만들어 주 3편씩 내보냅니다. 구독자 80만 명과 이야기를 나눕니다.',
    benefits: ['콘텐츠 구독료 지원', '촬영 장비 대여', '자율 출퇴근', '반기 성과급'],
  },
  {
    id: 'cloud',
    name: '구름인프라',
    industry: '클라우드',
    people: 210,
    tone: 4,
    icon: 'server',
    about: '중소 기업이 쓰는 클라우드 서버와 백업을 운영합니다. 모든 직원이 원격으로 일합니다.',
    benefits: ['전면 원격 근무', '홈 오피스 장비 200만 원', '분기별 오프라인 모임', '연차 무제한(최소 15일 권장)'],
  },
];

const DEV_REQ = ['관련 경력이 있거나 그만한 결과물이 있는 분', '코드 리뷰로 함께 배우는 문화를 좋아하는 분'];

export const JOBS: Job[] = [
  {
    id: 'sky-fe',
    company: 'sky',
    title: '프론트엔드 개발자 (결제)',
    role: 'dev',
    type: 'full',
    region: 'seoul',
    area: '강남구',
    remote: 'hybrid',
    career: [3, 7],
    salary: [6000, 8500],
    postedAgo: 2,
    deadlineIn: 12,
    applicants: 48,
    skills: ['React', 'TypeScript', '접근성'],
    summary: '가게 주인과 손님이 보는 결제 화면을 만듭니다. 결제 한 번이 끝까지 막힘없이 이어지게 하는 일입니다.',
    duties: ['결제창 · 영수증 · 환불 화면 개발', '결제 실패율을 줄이는 실험 설계와 분석', '디자인 시스템 컴포넌트 함께 관리'],
    requirements: ['React와 TypeScript로 3년 넘게 서비스를 만든 분', '웹 접근성과 성능을 챙겨 본 분', ...DEV_REQ],
    preferred: ['결제 · 금융 도메인 경험', '테스트 자동화 경험', '디자인 시스템을 만들어 본 경험'],
  },
  {
    id: 'sky-be',
    company: 'sky',
    title: '백엔드 개발자 (정산)',
    role: 'dev',
    type: 'full',
    region: 'seoul',
    area: '강남구',
    remote: 'hybrid',
    career: [5, 10],
    salary: [7000, 10000],
    postedAgo: 6,
    deadlineIn: 4,
    applicants: 61,
    skills: ['Kotlin', 'Spring', 'MySQL'],
    summary: '하루 수백만 건의 거래를 가게별로 나눠 정산합니다. 한 원도 틀리지 않는 계산이 우리 일입니다.',
    duties: ['정산 배치 · API 설계와 개발', '대사(거래 맞추기) 자동화', '장애 대응과 모니터링 개선'],
    requirements: ['JVM 언어로 5년 넘게 서버를 만든 분', '대용량 데이터 처리 경험', ...DEV_REQ],
    preferred: ['정산 · 회계 도메인 경험', '이벤트 기반 설계 경험'],
  },
  {
    id: 'sky-sales',
    company: 'sky',
    title: 'B2B 영업 매니저',
    role: 'sales',
    type: 'full',
    region: 'seoul',
    area: '강남구',
    remote: 'office',
    career: [4, 9],
    salary: [6000, 8000],
    postedAgo: 20,
    deadlineIn: null,
    applicants: 22,
    skills: ['B2B 영업', '제안서', 'CRM'],
    summary: '중대형 쇼핑몰이 하늘결제로 옮겨 오도록 제안하고 계약까지 이끕니다.',
    duties: ['신규 가맹점 발굴과 제안', '계약 조건 협상', '도입 이후 관계 관리'],
    requirements: ['B2B 영업 4년 이상', '숫자로 성과를 설명할 수 있는 분'],
    preferred: ['결제 · IT 서비스 영업 경험', '영어 가능'],
  },
  {
    id: 'wind-pd',
    company: 'wind',
    title: '서비스 기획자 (셔틀)',
    role: 'product',
    type: 'full',
    region: 'gyeonggi',
    area: '성남시 분당구',
    remote: 'hybrid',
    career: [2, 5],
    salary: [5000, 7000],
    postedAgo: 1,
    deadlineIn: 20,
    applicants: 17,
    skills: ['서비스 기획', 'SQL', '사용자 인터뷰'],
    summary: '출퇴근 셔틀 예약부터 탑승까지의 흐름을 기획합니다.',
    duties: ['예약 · 탑승 · 환불 흐름 기획', '노선 데이터를 보고 개선점 찾기', '기사님 앱 기획'],
    requirements: ['앱 서비스 기획 2년 이상', '데이터로 우선순위를 정해 본 분'],
    preferred: ['오프라인 운영이 섞인 서비스 경험', 'SQL 사용 가능'],
  },
  {
    id: 'wind-data',
    company: 'wind',
    title: '데이터 분석가',
    role: 'data',
    type: 'full',
    region: 'gyeonggi',
    area: '성남시 분당구',
    remote: 'hybrid',
    career: [1, 4],
    salary: null,
    postedAgo: 9,
    deadlineIn: null,
    applicants: 39,
    skills: ['SQL', 'Python', '대시보드'],
    summary: '자전거와 셔틀이 어디에 얼마나 있어야 하는지 데이터로 답합니다.',
    duties: ['수요 예측 지표 만들기', '운영팀 대시보드 관리', '실험 결과 분석'],
    requirements: ['SQL로 원하는 데이터를 꺼낼 수 있는 분', 'Python 분석 경험'],
    preferred: ['지도 · 위치 데이터 경험', 'A/B 테스트 설계 경험'],
  },
  {
    id: 'forest-ml',
    company: 'forest',
    title: '머신러닝 엔지니어',
    role: 'data',
    type: 'full',
    region: 'remote',
    area: '전면 원격',
    remote: 'full',
    career: [4, 8],
    salary: [8000, 12000],
    postedAgo: 3,
    deadlineIn: 25,
    applicants: 54,
    skills: ['PyTorch', 'LLM', 'MLOps'],
    summary: '긴 문서를 읽고 답하는 모델을 학습시키고 서비스에 올립니다.',
    duties: ['문서 이해 모델 학습과 평가', '추론 비용 줄이기', '학습 파이프라인 관리'],
    requirements: ['딥러닝 모델을 서비스에 올려 본 분', 'PyTorch 능숙'],
    preferred: ['자연어 처리 논문 · 오픈소스 기여', '분산 학습 경험'],
  },
  {
    id: 'forest-intern',
    company: 'forest',
    title: 'AI 연구 인턴 (6개월)',
    role: 'data',
    type: 'intern',
    region: 'seoul',
    area: '성동구',
    remote: 'office',
    career: [0, 0],
    salary: [3600, 3600],
    postedAgo: 4,
    deadlineIn: 2,
    applicants: 126,
    skills: ['Python', '논문 읽기', '실험'],
    summary: '연구원과 짝을 이뤄 6개월 동안 한 주제를 실험하고 결과를 냅니다.',
    duties: ['논문 재현 실험', '평가 데이터 만들기', '주간 연구 발표'],
    requirements: ['학사 졸업 또는 졸업 예정', 'Python으로 실험을 돌려 본 분'],
    preferred: ['머신러닝 수업 · 프로젝트 경험', '영어 논문 읽기에 익숙한 분'],
  },
  {
    id: 'field-design',
    company: 'field',
    title: '프로덕트 디자이너',
    role: 'design',
    type: 'full',
    region: 'seoul',
    area: '송파구',
    remote: 'hybrid',
    career: [3, 6],
    salary: [5500, 7500],
    postedAgo: 5,
    deadlineIn: 9,
    applicants: 72,
    skills: ['Figma', '프로토타입', '디자인 시스템'],
    summary: '장보기 앱의 상품 찾기와 장바구니를 디자인합니다.',
    duties: ['장보기 흐름 디자인과 검증', '디자인 시스템 관리', '개발자와 함께 출시까지'],
    requirements: ['앱 프로덕트 디자인 3년 이상', '포트폴리오로 문제 해결 과정을 보여 줄 수 있는 분'],
    preferred: ['커머스 경험', '간단한 프로토타입 코딩'],
  },
  {
    id: 'field-mkt',
    company: 'field',
    title: '퍼포먼스 마케터',
    role: 'marketing',
    type: 'full',
    region: 'seoul',
    area: '송파구',
    remote: 'office',
    career: [2, 5],
    salary: [4500, 6000],
    postedAgo: 11,
    deadlineIn: null,
    applicants: 35,
    skills: ['광고 운영', 'GA', '리포트'],
    summary: '처음 장보는 손님을 데려오고 다시 오게 만듭니다.',
    duties: ['광고 채널 운영과 예산 관리', '가입 · 첫 주문 전환 분석', '프로모션 기획'],
    requirements: ['퍼포먼스 마케팅 2년 이상', '숫자로 성과를 보고해 본 분'],
    preferred: ['앱 마케팅 경험', 'SQL 사용 가능'],
  },
  {
    id: 'star-client',
    company: 'star',
    title: '게임 클라이언트 개발자',
    role: 'dev',
    type: 'full',
    region: 'gyeonggi',
    area: '성남시 분당구',
    remote: 'office',
    career: [3, 8],
    salary: [6000, 9000],
    postedAgo: 7,
    deadlineIn: 15,
    applicants: 44,
    skills: ['C#', 'Unity', '그래픽스'],
    summary: '새 PC 게임의 전투와 화면을 만듭니다.',
    duties: ['전투 · 연출 기능 개발', '렌더링 성능 개선', '툴 개발'],
    requirements: ['Unity로 게임을 출시해 본 분', 'C# 능숙', ...DEV_REQ],
    preferred: ['PC · 콘솔 게임 경험', '셰이더 작성 경험'],
  },
  {
    id: 'star-ux',
    company: 'star',
    title: 'UX 디자이너 (게임, 1년 계약)',
    role: 'design',
    type: 'contract',
    region: 'gyeonggi',
    area: '성남시 분당구',
    remote: 'office',
    career: [2, 5],
    salary: [4800, 6000],
    postedAgo: 13,
    deadlineIn: 1,
    applicants: 58,
    skills: ['게임 UI', 'Figma', '사용성 테스트'],
    summary: '처음 게임을 켠 사람이 길을 잃지 않게 메뉴와 안내를 설계합니다.',
    duties: ['메뉴 · 상점 · 튜토리얼 UX', '사용성 테스트 진행', '아트팀과 화면 다듬기'],
    requirements: ['게임 또는 앱 UX 2년 이상', '포트폴리오 필수'],
    preferred: ['게임을 즐겨 하는 분', '모션 디자인 경험'],
  },
  {
    id: 'wave-ios',
    company: 'wave',
    title: 'iOS 개발자',
    role: 'dev',
    type: 'full',
    region: 'busan',
    area: '해운대구',
    remote: 'hybrid',
    career: [2, 6],
    salary: [5000, 7500],
    postedAgo: 2,
    deadlineIn: 30,
    applicants: 12,
    skills: ['Swift', 'SwiftUI', '접근성'],
    summary: '병원 예약과 진료 기록을 보는 앱을 만듭니다. 어르신도 쓰기 쉬운 앱이 목표입니다.',
    duties: ['예약 · 진료 기록 화면 개발', '접근성(VoiceOver) 개선', '앱 출시 · 배포 관리'],
    requirements: ['Swift로 2년 넘게 앱을 만든 분', ...DEV_REQ],
    preferred: ['SwiftUI 경험', '의료 · 개인정보 도메인 경험'],
  },
  {
    id: 'wave-sales',
    company: 'wave',
    title: '병원 제휴 영업',
    role: 'sales',
    type: 'full',
    region: 'busan',
    area: '해운대구',
    remote: 'office',
    career: [1, 5],
    salary: [4000, 5500],
    postedAgo: 8,
    deadlineIn: 6,
    applicants: 9,
    skills: ['제휴 영업', '병원', '운전 가능'],
    summary: '부산 · 경남 병원을 찾아가 예약 서비스를 소개하고 도입을 돕습니다.',
    duties: ['병원 방문 영업', '도입 교육', '제휴 병원 관리'],
    requirements: ['영업 경력 1년 이상', '운전 가능'],
    preferred: ['의료 · 제약 영업 경험'],
  },
  {
    id: 'sunset-pm',
    company: 'sunset',
    title: '콘텐츠 PM (1년 계약)',
    role: 'product',
    type: 'contract',
    region: 'seoul',
    area: '마포구',
    remote: 'hybrid',
    career: [3, 7],
    salary: null,
    postedAgo: 14,
    deadlineIn: 3,
    applicants: 27,
    skills: ['일정 관리', '영상 제작', '협업'],
    summary: '다큐 시리즈 하나의 기획부터 공개까지 일정과 사람을 챙깁니다.',
    duties: ['제작 일정 · 예산 관리', '출연자 · 외주 조율', '공개 뒤 반응 정리'],
    requirements: ['영상 · 콘텐츠 PM 3년 이상'],
    preferred: ['다큐 · 인터뷰 제작 경험'],
  },
  {
    id: 'cloud-sre',
    company: 'cloud',
    title: '사이트 신뢰성 엔지니어 (SRE)',
    role: 'dev',
    type: 'full',
    region: 'remote',
    area: '전면 원격',
    remote: 'full',
    career: [5, 12],
    salary: [8000, 11000],
    postedAgo: 0,
    deadlineIn: 28,
    applicants: 6,
    skills: ['Kubernetes', 'Terraform', '모니터링'],
    summary: '고객 서버가 멈추지 않게 지키고, 멈추면 가장 빨리 살립니다.',
    duties: ['클러스터 운영과 자동화', '장애 대응 · 회고', '비용 줄이기'],
    requirements: ['서버 운영 5년 이상', 'Kubernetes 운영 경험', ...DEV_REQ],
    preferred: ['온콜 체계를 만들어 본 경험', 'Go 사용 가능'],
  },
  {
    id: 'cloud-design-intern',
    company: 'cloud',
    title: '디자인 인턴 (3개월)',
    role: 'design',
    type: 'intern',
    region: 'remote',
    area: '전면 원격',
    remote: 'full',
    career: [0, 0],
    salary: [3000, 3000],
    postedAgo: 1,
    deadlineIn: 10,
    applicants: 88,
    skills: ['Figma', '아이콘', '문서'],
    summary: '관리 화면과 도움말 그림을 디자이너와 함께 만듭니다.',
    duties: ['관리 화면 디자인 보조', '도움말 그림 · 아이콘 제작', '디자인 리뷰 참여'],
    requirements: ['졸업 예정 또는 졸업 1년 이내', '포트폴리오 필수'],
    preferred: ['개발 도구를 써 본 분'],
  },
];

export const companyOf = (job: Job): Company => COMPANIES.find((company) => company.id === job.company)!;
export const jobById = (id: string | null): Job | undefined => JOBS.find((job) => job.id === id);

/** 채용 절차 — 개발 직군은 과제, 인턴은 면접 한 번 */
export function processOf(job: Job): string[] {
  if (job.type === 'intern') return ['서류 검토', '면접', '최종 합격'];
  if (job.role === 'dev' || job.role === 'design') return ['서류 검토', '과제', '1차 면접', '2차 면접', '최종 합격'];
  return ['서류 검토', '1차 면접', '2차 면접', '최종 합격'];
}

export function careerText([min, max]: [number, number]): string {
  if (max === 0) return '신입';
  if (min === 0) return `신입 · 경력 ${max}년까지`;
  return `경력 ${min}–${max}년`;
}

export function salaryText(job: Job): string {
  if (!job.salary) return '회사 내규';
  const [min, max] = job.salary;
  const man = (value: number) => `${value.toLocaleString('ko-KR')}만 원`;
  if (job.type === 'intern') return `월 ${Math.round(min / 12).toLocaleString('ko-KR')}만 원`;
  return min === max ? `연 ${man(min)}` : `연 ${man(min)} – ${man(max)}`;
}

/** D-3 · 오늘 마감 · 상시 */
export function ddayText(deadlineIn: number | null): string {
  if (deadlineIn === null) return '상시';
  return deadlineIn === 0 ? '오늘 마감' : `D-${deadlineIn}`;
}

export const postedText = (ago: number) => (ago === 0 ? '오늘 올림' : ago === 1 ? '어제 올림' : `${ago}일 전 올림`);

export const inBand = (job: Job, band: CareerBand) => {
  const { min, max } = CAREER_BANDS.find((b) => b.id === band)!;
  return job.career[0] <= max && job.career[1] >= min;
};

export function matchesQuery(job: Job, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const company = companyOf(job);
  return [job.title, company.name, company.industry, job.area, ...job.skills].some((text) => text.toLowerCase().includes(q));
}

/* ---- 내 지원 ------------------------------------------------------------- */

export type ApplicationResult = 'progress' | 'passed' | 'rejected' | 'withdrawn';

export interface Application {
  id: string;
  jobId: string;
  /** 지원한 지 n일 */
  appliedAgo: number;
  /** processOf(job)의 지금 단계 */
  stage: number;
  result: ApplicationResult;
  /** 다음 일정 — 며칠 뒤, 무엇 */
  next?: { inDays: number; label: string };
}

export const DEMO_APPLICATIONS: Application[] = [
  {
    id: 'app-1',
    jobId: 'wind-data',
    appliedAgo: 12,
    stage: 1,
    result: 'progress',
    next: { inDays: 3, label: '1차 면접 · 오후 2시 · 화상' },
  },
  { id: 'app-2', jobId: 'star-client', appliedAgo: 6, stage: 1, result: 'progress', next: { inDays: 4, label: '과제 제출 마감' } },
  { id: 'app-3', jobId: 'field-mkt', appliedAgo: 21, stage: 0, result: 'rejected' },
];

export const RESULT_LABEL: Record<ApplicationResult, string> = {
  progress: '진행 중',
  passed: '최종 합격',
  rejected: '불합격',
  withdrawn: '지원 취소',
};
