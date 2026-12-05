import type { IconName } from '@neowave/core';
import { NOTIFICATION_DEFAULTS, type NotificationMatrix } from '../modules/NotificationsModule';
import type { ProfileValue } from '../modules/ProfileModule';

/* 설정(NW-L-SETTINGS) — 섹션, 저장 바가 다루는 값, 검색 목록. React 없이 쓰는 순수 데이터와 함수. */

export type SettingsSectionId =
  | 'profile'
  | 'appearance'
  | 'notifications'
  | 'security'
  | 'general'
  | 'members'
  | 'billing'
  | 'api'
  | 'danger';

export type SettingsGroupId = 'personal' | 'workspace';

export interface SettingsSection {
  id: SettingsSectionId;
  group: SettingsGroupId;
  label: string;
  icon: IconName;
  description: string;
}

export const SETTINGS_GROUPS: { id: SettingsGroupId; label: string }[] = [
  { id: 'personal', label: '개인' },
  { id: 'workspace', label: '워크스페이스' },
];

export const SETTINGS_SECTIONS: SettingsSection[] = [
  { id: 'profile', group: 'personal', label: '프로필', icon: 'user-round', description: '팀원에게 보이는 이름과 사진, 언어와 지역입니다.' },
  { id: 'appearance', group: 'personal', label: '화면', icon: 'palette', description: '모드, 스타일, 강조 색과 글자 크기를 고릅니다. 고르는 즉시 미리보기에 보입니다.' },
  { id: 'notifications', group: 'personal', label: '알림', icon: 'bell', description: '어떤 일을 어디로 알릴지, 언제는 조용히 할지 정합니다.' },
  { id: 'security', group: 'personal', label: '보안', icon: 'lock', description: '비밀번호, 2단계 인증, 로그인한 기기입니다.' },
  { id: 'general', group: 'workspace', label: '일반', icon: 'settings', description: '워크스페이스 이름과 주소, 새 멤버가 들어오는 방식입니다.' },
  { id: 'members', group: 'workspace', label: '멤버', icon: 'users', description: '멤버를 초대하고 역할을 바꾸며, 역할마다 할 수 있는 일을 정합니다.' },
  { id: 'billing', group: 'workspace', label: '결제·사용량', icon: 'credit-card', description: '이번 달 사용량과 한도, 결제 수단과 청구서입니다.' },
  { id: 'api', group: 'workspace', label: 'API 키', icon: 'code-xml', description: '외부 서비스와 스크립트가 워크스페이스에 접근할 때 쓰는 키입니다.' },
  { id: 'danger', group: 'workspace', label: '위험 구역', icon: 'triangle-alert', description: '소유권 이전과 워크스페이스 삭제처럼 되돌리기 어려운 작업입니다.' },
];

export const DEFAULT_SECTION: SettingsSectionId = 'profile';

export const isSettingsSection = (value: unknown): value is SettingsSectionId =>
  SETTINGS_SECTIONS.some((section) => section.id === value);

export const sectionOf = (id: SettingsSectionId) => SETTINGS_SECTIONS.find((section) => section.id === id)!;

/** 주소의 `&section=` — 없거나 모르는 값이면 null(넓으면 기본 섹션, 좁으면 섹션 목록) */
export function readSectionParam(hash: string): SettingsSectionId | null {
  const value = new URLSearchParams(hash.split('?')[1] ?? '').get('section');
  return isSettingsSection(value) ? value : null;
}

/** 지금 주소에서 `section`만 바꾼(null이면 뺀) 해시 */
export function withSectionParam(hash: string, section: SettingsSectionId | null): string {
  const [path, query = ''] = hash.split('?');
  const params = new URLSearchParams(query);
  if (section) params.set('section', section);
  else params.delete('section');
  const next = params.toString();
  return next ? `${path}?${next}` : path;
}

/* ---- 저장 바가 다루는 값 ---------------------------------------------- */

export interface SettingsValues {
  profile: ProfileValue;
  language: string;
  timezone: string;
  dateFormat: string;
  weekStart: 'sun' | 'mon';
  publicProfile: boolean;
  showStatus: boolean;
  notices: NotificationMatrix;
  digest: string;
  quietFrom: string;
  quietTo: string;
  quietWeekend: boolean;
  loginAlert: boolean;
  sessionTimeout: string;
  workspaceName: string;
  workspaceSlug: string;
  defaultRole: string;
  inviteLinks: boolean;
  domainJoin: boolean;
  domain: string;
  billingEmail: string;
}

export type SettingsKey = keyof SettingsValues;

export const SETTINGS_INITIAL: SettingsValues = {
  profile: { name: '김서준', email: 'seojun@neowave.example', photo: null },
  language: 'ko',
  timezone: 'Asia/Seoul',
  dateFormat: 'ymd',
  weekStart: 'mon',
  publicProfile: true,
  showStatus: true,
  notices: NOTIFICATION_DEFAULTS,
  digest: 'daily',
  quietFrom: '22',
  quietTo: '08',
  quietWeekend: false,
  loginAlert: true,
  sessionTimeout: '7d',
  workspaceName: '네오웨이브 디자인',
  workspaceSlug: 'neowave-design',
  defaultRole: 'member',
  inviteLinks: true,
  domainJoin: true,
  domain: 'neowave.example',
  billingEmail: 'billing@neowave.example',
};

export const KEY_SECTION: Record<SettingsKey, SettingsSectionId> = {
  profile: 'profile',
  language: 'profile',
  timezone: 'profile',
  dateFormat: 'profile',
  weekStart: 'profile',
  publicProfile: 'profile',
  showStatus: 'profile',
  notices: 'notifications',
  digest: 'notifications',
  quietFrom: 'notifications',
  quietTo: 'notifications',
  quietWeekend: 'notifications',
  loginAlert: 'security',
  sessionTimeout: 'security',
  workspaceName: 'general',
  workspaceSlug: 'general',
  defaultRole: 'general',
  inviteLinks: 'general',
  domainJoin: 'general',
  domain: 'general',
  billingEmail: 'billing',
};

const channels = (matrix: NotificationMatrix, id: string) => [...(matrix[id] ?? [])].sort().join();

/** 저장한 값과 다른 설정 — 키마다 바뀐 칸 수(프로필은 칸마다, 알림 표는 줄마다) */
export function settingsChanges(saved: SettingsValues, values: SettingsValues): { key: SettingsKey; count: number }[] {
  return (Object.keys(values) as SettingsKey[]).flatMap((key) => {
    let count = 0;
    if (key === 'profile') {
      count = (['name', 'email', 'photo'] as const).filter((field) => saved.profile[field] !== values.profile[field]).length;
    } else if (key === 'notices') {
      const ids = new Set([...Object.keys(saved.notices), ...Object.keys(values.notices)]);
      count = [...ids].filter((id) => channels(saved.notices, id) !== channels(values.notices, id)).length;
    } else {
      count = saved[key] === values[key] ? 0 : 1;
    }
    return count ? [{ key, count }] : [];
  });
}

/** 워크스페이스 주소에 쓸 수 있는 글자 — 영문 소문자·숫자·하이픈, 3~32자 */
export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,30})[a-z0-9]$/;

/* ---- 검색 ---------------------------------------------------------------- */

export interface SettingsSearchItem {
  id: string;
  label: string;
  section: SettingsSectionId;
  /** 찾아갈 요소 id의 뒷부분 — 화면은 `<base>-<target>`을 찾는다 */
  target: string;
  keywords?: string;
}

export const SETTINGS_SEARCH: SettingsSearchItem[] = [
  { id: 'name', label: '이름', section: 'profile', target: 'profile-name', keywords: 'name 프로필' },
  { id: 'email', label: '이메일 주소', section: 'profile', target: 'profile-email', keywords: 'email 메일' },
  { id: 'photo', label: '프로필 사진', section: 'profile', target: 'card-profile', keywords: 'photo avatar 아바타 이미지' },
  { id: 'language', label: '언어', section: 'profile', target: 'language', keywords: 'language 한국어 english' },
  { id: 'timezone', label: '시간대', section: 'profile', target: 'timezone', keywords: 'timezone 시간' },
  { id: 'dateFormat', label: '날짜 형식', section: 'profile', target: 'dateFormat', keywords: 'date' },
  { id: 'weekStart', label: '한 주의 시작', section: 'profile', target: 'weekStart', keywords: '요일 week 월요일 일요일' },
  { id: 'publicProfile', label: '프로필 공개', section: 'profile', target: 'publicProfile', keywords: '공개 privacy' },
  { id: 'showStatus', label: '활동 상태 표시', section: 'profile', target: 'showStatus', keywords: '온라인 status 접속' },
  { id: 'theme', label: '모드(라이트·다크)', section: 'appearance', target: 'card-appearance', keywords: 'theme dark light 다크 라이트 테마' },
  { id: 'style', label: '스타일과 강조 색', section: 'appearance', target: 'card-appearance', keywords: 'style brand color 색 브랜드 테마' },
  { id: 'fontSize', label: '글자 크기와 밀도', section: 'appearance', target: 'card-appearance', keywords: 'font size density 애니메이션' },
  { id: 'mention', label: '멘션 알림', section: 'notifications', target: 'notice-mention-email', keywords: 'mention' },
  { id: 'comment', label: '댓글 알림', section: 'notifications', target: 'notice-comment-email', keywords: 'comment' },
  { id: 'due', label: '마감 임박 알림', section: 'notifications', target: 'notice-due-email', keywords: 'deadline 마감' },
  { id: 'weekly', label: '주간 리포트', section: 'notifications', target: 'notice-weekly-email', keywords: 'weekly report' },
  { id: 'digest', label: '이메일 요약 주기', section: 'notifications', target: 'digest', keywords: 'digest 이메일' },
  { id: 'quiet', label: '방해 금지 시간', section: 'notifications', target: 'quietFrom', keywords: 'dnd 조용 밤 주말' },
  { id: 'password', label: '비밀번호 변경', section: 'security', target: 'password-current', keywords: 'password 암호' },
  { id: 'twoFactor', label: '2단계 인증', section: 'security', target: 'two-factor', keywords: '2fa otp mfa 인증 앱' },
  { id: 'sessions', label: '로그인한 기기', section: 'security', target: 'card-sessions', keywords: 'session 세션 기기 로그아웃' },
  { id: 'loginAlert', label: '새 기기 로그인 알림', section: 'security', target: 'loginAlert', keywords: 'login alert' },
  { id: 'sessionTimeout', label: '자동 로그아웃', section: 'security', target: 'sessionTimeout', keywords: 'timeout 세션' },
  { id: 'workspaceName', label: '워크스페이스 이름', section: 'general', target: 'workspaceName', keywords: 'workspace name' },
  { id: 'workspaceSlug', label: '워크스페이스 주소', section: 'general', target: 'workspaceSlug', keywords: 'url slug 주소 링크' },
  { id: 'defaultRole', label: '기본 역할', section: 'general', target: 'defaultRole', keywords: 'role 권한' },
  { id: 'inviteLinks', label: '초대 링크', section: 'general', target: 'inviteLinks', keywords: 'invite' },
  { id: 'domain', label: '도메인 자동 가입', section: 'general', target: 'domainJoin', keywords: 'domain 도메인' },
  { id: 'members', label: '멤버 목록과 초대', section: 'members', target: 'card-members', keywords: 'member user 사용자 초대 invite' },
  { id: 'roles', label: '역할별 권한', section: 'members', target: 'card-roles', keywords: 'role permission 권한 관리자' },
  { id: 'usage', label: '사용량과 한도', section: 'billing', target: 'card-usage', keywords: 'usage quota 한도 요금제 plan 업그레이드' },
  { id: 'payment', label: '결제 수단', section: 'billing', target: 'card-invoices', keywords: 'card 카드 payment' },
  { id: 'invoices', label: '청구서', section: 'billing', target: 'card-invoices', keywords: 'invoice 영수증 receipt' },
  { id: 'billingEmail', label: '청구서 받을 이메일', section: 'billing', target: 'billingEmail', keywords: 'invoice email' },
  { id: 'apiKeys', label: 'API 키', section: 'api', target: 'card-api', keywords: 'api key token 토큰' },
  { id: 'transfer', label: '소유권 이전', section: 'danger', target: 'transfer', keywords: 'owner transfer 소유자' },
  { id: 'export', label: '워크스페이스 데이터 내보내기', section: 'danger', target: 'card-danger', keywords: 'export zip 백업' },
  { id: 'deleteWorkspace', label: '워크스페이스 삭제', section: 'danger', target: 'card-danger', keywords: 'delete 삭제' },
];

/** 이름·다른 이름·섹션 이름으로 찾는다(대소문자 무시) */
export function searchSettings(query: string): SettingsSearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return SETTINGS_SEARCH.filter((item) =>
    `${item.label} ${item.keywords ?? ''} ${sectionOf(item.section).label}`.toLowerCase().includes(q),
  );
}
