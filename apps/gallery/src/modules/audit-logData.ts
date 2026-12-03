/** 감사 로그 샘플 — 시각은 화면을 연 시점에서 몇 분 전인지로 적어 '오늘·7일·30일' 필터가 늘 맞게 한다. */

export type AuditAction = 'create' | 'update' | 'delete' | 'login' | 'permission' | 'export';

export interface AuditActor {
  name: string;
  role: string;
  /** 사람이 아닌 자동화(SCIM 동기화, 보관 정책 등) */
  system?: boolean;
}

export interface AuditChange {
  field: string;
  /** null이면 값이 없었다(생성) */
  before: string | null;
  /** null이면 값이 없어졌다(삭제) */
  after: string | null;
}

export interface AuditEvent {
  id: string;
  at: number;
  actor: AuditActor;
  action: AuditAction;
  /** 로그인 실패처럼 결과가 실패인 기록 */
  failed?: boolean;
  target: { type: string; name: string };
  summary: string;
  ip: string;
  location: string;
  device: string;
  changes: AuditChange[];
}

export const ACTIONS: { value: AuditAction; label: string }[] = [
  { value: 'create', label: '생성' },
  { value: 'update', label: '수정' },
  { value: 'delete', label: '삭제' },
  { value: 'login', label: '로그인' },
  { value: 'permission', label: '권한 변경' },
  { value: 'export', label: '내보내기' },
];

const people = {
  seojun: { name: '김서준', role: '소유자' },
  hayun: { name: '이하윤', role: '관리자' },
  jiho: { name: '박지호', role: '개발자' },
  yuna: { name: '최유나', role: '보안 담당' },
  minseo: { name: '정민서', role: '편집자' },
  scim: { name: 'SCIM 동기화', role: '자동화', system: true },
  retention: { name: '보관 정책', role: '자동화', system: true },
} satisfies Record<string, AuditActor>;

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

type Seed = Omit<AuditEvent, 'id' | 'at'> & { ago: number };

const seeds: Seed[] = [
  {
    ago: 4 * MIN,
    actor: people.seojun,
    action: 'permission',
    target: { type: '멤버', name: '이하윤' },
    summary: '역할을 편집자에서 관리자로 올림',
    ip: '211.234.18.7',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [
      { field: '역할', before: '편집자', after: '관리자' },
      { field: '결제 관리', before: '거부', after: '허용' },
    ],
  },
  {
    ago: 17 * MIN,
    actor: people.hayun,
    action: 'update',
    target: { type: '프로젝트', name: '2027 브랜드 리뉴얼' },
    summary: '마감일과 담당자 변경',
    ip: '121.165.43.210',
    location: '서울',
    device: 'Edge · Windows',
    changes: [
      { field: '마감일', before: '2027. 1. 15.', after: '2027. 1. 29.' },
      { field: '담당자', before: '정민서', after: '박지호' },
    ],
  },
  {
    ago: 38 * MIN,
    actor: people.jiho,
    action: 'create',
    target: { type: 'API 키', name: '정산 배치 서버' },
    summary: '운영용 API 키 발급',
    ip: '58.229.104.33',
    location: '성남',
    device: 'Firefox · Ubuntu',
    changes: [
      { field: '이름', before: null, after: '정산 배치 서버' },
      { field: '권한 범위', before: null, after: 'billing:read, invoices:write' },
      { field: '만료일', before: null, after: '2027. 6. 4.' },
    ],
  },
  {
    ago: 72 * MIN,
    actor: people.yuna,
    action: 'login',
    target: { type: '세션', name: '웹 콘솔' },
    summary: '2단계 인증으로 로그인',
    ip: '175.223.10.88',
    location: '서울',
    device: 'Safari · iOS',
    changes: [],
  },
  {
    ago: 2 * HOUR + 6 * MIN,
    actor: people.seojun,
    action: 'login',
    failed: true,
    target: { type: '계정', name: 'seojun@neowave.example' },
    summary: '비밀번호 5회 오류로 로그인 차단',
    ip: '185.220.101.47',
    location: '네덜란드',
    device: '알 수 없는 브라우저',
    changes: [{ field: '계정 상태', before: '정상', after: '15분 잠금' }],
  },
  {
    ago: 3 * HOUR + 20 * MIN,
    actor: people.seojun,
    action: 'delete',
    target: { type: '웹훅', name: 'Slack #deploy 알림' },
    summary: '사용하지 않는 웹훅 삭제',
    ip: '211.234.18.7',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [
      { field: 'URL', before: 'hooks.slack.com/services/T0A9…', after: null },
      { field: '이벤트', before: 'deploy.succeeded, deploy.failed', after: null },
    ],
  },
  {
    ago: 5 * HOUR + 2 * MIN,
    actor: people.minseo,
    action: 'export',
    target: { type: '보고서', name: '11월 매출 요약.xlsx' },
    summary: '보고서를 엑셀로 내려받음',
    ip: '121.134.77.5',
    location: '부산',
    device: 'Chrome · Windows',
    changes: [],
  },
  {
    ago: DAY + 2 * HOUR,
    actor: people.hayun,
    action: 'update',
    target: { type: '요금제', name: '팀 플랜' },
    summary: '좌석을 12석에서 15석으로 늘림',
    ip: '121.165.43.210',
    location: '서울',
    device: 'Edge · Windows',
    changes: [
      { field: '좌석 수', before: '12석', after: '15석' },
      { field: '월 결제액', before: '₩348,000', after: '₩435,000' },
    ],
  },
  {
    ago: DAY + 5 * HOUR,
    actor: people.scim,
    action: 'create',
    target: { type: '멤버', name: '한도윤' },
    summary: '인사 시스템에서 새 멤버 동기화',
    ip: '10.0.4.12',
    location: '내부망',
    device: 'SCIM 2.0',
    changes: [
      { field: '이메일', before: null, after: 'doyun@neowave.example' },
      { field: '역할', before: null, after: '뷰어' },
      { field: '그룹', before: null, after: '디자인팀' },
    ],
  },
  {
    ago: DAY + 7 * HOUR,
    actor: people.jiho,
    action: 'update',
    target: { type: '설정', name: '보안 정책' },
    summary: '세션 만료 단축, 2단계 인증 필수',
    ip: '58.229.104.33',
    location: '성남',
    device: 'Firefox · Ubuntu',
    changes: [
      { field: '세션 만료', before: '24시간', after: '8시간' },
      { field: '2단계 인증', before: '선택', after: '필수' },
    ],
  },
  {
    ago: 2 * DAY + 3 * HOUR,
    actor: people.seojun,
    action: 'permission',
    target: { type: '그룹', name: '재무팀' },
    summary: '청구서 열람 권한 부여',
    ip: '211.234.18.7',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [{ field: '청구서 열람', before: '거부', after: '허용' }],
  },
  {
    ago: 2 * DAY + 6 * HOUR,
    actor: people.yuna,
    action: 'delete',
    target: { type: '멤버', name: '오세린' },
    summary: '퇴사자 계정 삭제',
    ip: '175.223.10.88',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [
      { field: '역할', before: '편집자', after: null },
      { field: '상태', before: '활성', after: '삭제됨' },
    ],
  },
  {
    ago: 3 * DAY + HOUR,
    actor: people.minseo,
    action: 'login',
    target: { type: '세션', name: '웹 콘솔' },
    summary: '새 기기에서 로그인',
    ip: '121.134.77.5',
    location: '부산',
    device: 'Chrome · Windows',
    changes: [],
  },
  {
    ago: 3 * DAY + 4 * HOUR,
    actor: people.hayun,
    action: 'create',
    target: { type: '프로젝트', name: '고객 인터뷰 2차' },
    summary: '리서치 템플릿으로 프로젝트 생성',
    ip: '121.165.43.210',
    location: '서울',
    device: 'Edge · Windows',
    changes: [
      { field: '공개 범위', before: null, after: '팀 전체' },
      { field: '템플릿', before: null, after: '리서치' },
    ],
  },
  {
    ago: 4 * DAY + 2 * HOUR,
    actor: people.jiho,
    action: 'update',
    target: { type: '도메인', name: 'app.neowave.example' },
    summary: 'SSL 인증서 갱신',
    ip: '58.229.104.33',
    location: '성남',
    device: 'Firefox · Ubuntu',
    changes: [{ field: '인증서 만료', before: '2026. 12. 20.', after: '2027. 12. 20.' }],
  },
  {
    ago: 5 * DAY + 5 * HOUR,
    actor: people.seojun,
    action: 'export',
    target: { type: '감사 로그', name: '11월 전체 기록.csv' },
    summary: '월간 보안 점검용으로 내보냄',
    ip: '211.234.18.7',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [],
  },
  {
    ago: 6 * DAY + 3 * HOUR,
    actor: people.retention,
    action: 'delete',
    target: { type: '파일', name: '임시 업로드 142개' },
    summary: '보관 기간 30일이 지나 자동 삭제',
    ip: '10.0.4.20',
    location: '내부망',
    device: '예약 작업',
    changes: [
      { field: '파일 수', before: '142개', after: '0개' },
      { field: '용량', before: '3.2GB', after: '0B' },
    ],
  },
  {
    ago: 8 * DAY + 2 * HOUR,
    actor: people.yuna,
    action: 'permission',
    target: { type: '멤버', name: '박지호' },
    summary: '개발자 역할과 API 키 발급 권한 부여',
    ip: '175.223.10.88',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [
      { field: '역할', before: '멤버', after: '개발자' },
      { field: 'API 키 발급', before: '거부', after: '허용' },
    ],
  },
  {
    ago: 9 * DAY + 6 * HOUR,
    actor: people.hayun,
    action: 'update',
    target: { type: '워크스페이스', name: '기본 정보' },
    summary: '워크스페이스 이름 변경',
    ip: '121.165.43.210',
    location: '서울',
    device: 'Edge · Windows',
    changes: [{ field: '이름', before: '네오웨이브', after: '네오웨이브 스튜디오' }],
  },
  {
    ago: 11 * DAY + 4 * HOUR,
    actor: people.minseo,
    action: 'login',
    failed: true,
    target: { type: '계정', name: 'minseo@neowave.example' },
    summary: '2단계 인증 코드 오류',
    ip: '121.134.77.5',
    location: '부산',
    device: 'Safari · macOS',
    changes: [],
  },
  {
    ago: 13 * DAY + 2 * HOUR,
    actor: people.seojun,
    action: 'create',
    target: { type: '웹훅', name: 'Slack #deploy 알림' },
    summary: '배포 알림 웹훅 연결',
    ip: '211.234.18.7',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [
      { field: 'URL', before: null, after: 'hooks.slack.com/services/T0A9…' },
      { field: '이벤트', before: null, after: 'deploy.succeeded, deploy.failed' },
    ],
  },
  {
    ago: 16 * DAY + 5 * HOUR,
    actor: people.jiho,
    action: 'delete',
    target: { type: 'API 키', name: '레거시 동기화' },
    summary: '90일 동안 쓰지 않은 키 폐기',
    ip: '58.229.104.33',
    location: '성남',
    device: 'Firefox · Ubuntu',
    changes: [
      { field: '키', before: 'nw_live_…8c21', after: null },
      { field: '마지막 사용', before: '2026. 8. 30.', after: null },
    ],
  },
  {
    ago: 19 * DAY + 3 * HOUR,
    actor: people.hayun,
    action: 'update',
    target: { type: '결제 수단', name: '법인카드' },
    summary: '결제 카드 교체',
    ip: '121.165.43.210',
    location: '서울',
    device: 'Edge · Windows',
    changes: [{ field: '카드', before: '신한 •••• 4821', after: '국민 •••• 9034' }],
  },
  {
    ago: 23 * DAY + 7 * HOUR,
    actor: people.seojun,
    action: 'permission',
    target: { type: '멤버', name: '정민서' },
    summary: '뷰어에서 편집자로 변경',
    ip: '211.234.18.7',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [{ field: '역할', before: '뷰어', after: '편집자' }],
  },
  {
    ago: 27 * DAY + 2 * HOUR,
    actor: people.yuna,
    action: 'login',
    target: { type: '세션', name: '웹 콘솔' },
    summary: '보안 키로 로그인',
    ip: '175.223.10.88',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [],
  },
  {
    ago: 29 * DAY + 4 * HOUR,
    actor: people.seojun,
    action: 'create',
    target: { type: '정책', name: '감사 로그 보관' },
    summary: '감사 로그 보관 기간 설정',
    ip: '211.234.18.7',
    location: '서울',
    device: 'Chrome · macOS',
    changes: [{ field: '보관 기간', before: null, after: '365일' }],
  },
];

/** 화면을 연 시점 기준으로 시각을 매긴 기록 (최신순) */
export function createAuditEvents(now = Date.now()): AuditEvent[] {
  return seeds.map(({ ago, ...event }, index) => ({ ...event, id: `ev-${index + 1}`, at: now - ago }));
}
