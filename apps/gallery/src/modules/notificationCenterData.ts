import type { IconName } from '@neowave/core';

/** 알림 센터(NotificationCenterModule)의 데이터 모양과 데모 */

export type NoticeKind = 'mention' | 'reply' | 'assign' | 'invite' | 'approval' | 'release' | 'billing' | 'like';

export interface Notice {
  id: string;
  kind: NoticeKind;
  /** 한 사람이 한 일이면 그 사람 — 없으면 시스템 알림 */
  actor?: { name: string; initials: string };
  /** 일어난 일("님이 회원님을 언급했어요") — actor 이름 뒤에 붙는다 */
  text: string;
  /** 무엇에서(문서·작업 이름) */
  target?: string;
  /** 글의 한 줄(언급·답글) */
  quote?: string;
  /** 일어난 시각(ms) */
  at: number;
  read: boolean;
  /** 알림에서 바로 하는 일 */
  action?: 'invite' | 'approval';
  /** 이미 처리했다 */
  resolved?: 'accepted' | 'declined' | 'approved' | 'rejected';
  /** 만료된 초대 — 수락하면 실패한다 */
  expired?: boolean;
  /** 방금 들어온 것 — 떠오르며 들어온다 */
  fresh?: boolean;
}

export const NOTICE_ICON: Record<NoticeKind, IconName> = {
  mention: 'at-sign',
  reply: 'message-circle',
  assign: 'square-check',
  invite: 'users',
  approval: 'calendar',
  release: 'rocket',
  billing: 'credit-card',
  like: 'heart',
};

/** 나 — 언급 강조 */
export const NOTICE_ME = '김서연';
export const NOTICE_NAMES = ['김서연', '김하린', '박서준', '이도윤', '정유나'];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const P = {
  seojun: { name: '박서준', initials: '서준' },
  doyun: { name: '이도윤', initials: '도윤' },
  yuna: { name: '정유나', initials: '유나' },
  harin: { name: '김하린', initials: '하린' },
};

export function demoNotices(now: number): Notice[] {
  return [
    { id: 'n1', kind: 'mention', actor: P.seojun, text: '님이 회원님을 언급했어요', target: '결제 화면 개편안', quote: '@김서연 결제 완료 화면 문구 확인 부탁드려요.', at: now - 8 * MINUTE, read: false },
    { id: 'n2', kind: 'assign', actor: P.doyun, text: '님이 작업을 맡겼어요', target: 'QA 체크리스트 정리', at: now - 35 * MINUTE, read: false },
    { id: 'n3', kind: 'invite', actor: P.yuna, text: '님이 프로젝트에 초대했어요', target: '봄 캠페인 랜딩', at: now - 2 * HOUR, read: false, action: 'invite' },
    { id: 'n4', kind: 'release', text: '배포가 끝났어요', target: 'v2.8.0 · 결제 개편', at: now - 4 * HOUR, read: true },
    { id: 'n5', kind: 'reply', actor: P.harin, text: '님이 댓글에 답글을 달았어요', target: '아이콘 세트 v3', quote: '선 굵기는 1.75로 맞췄어요.', at: now - DAY - 2 * HOUR, read: false },
    { id: 'n6', kind: 'approval', actor: P.doyun, text: '님이 휴가 승인을 요청했어요', target: '12월 22일–24일 · 3일', at: now - DAY - 5 * HOUR, read: false, action: 'approval' },
    { id: 'n7', kind: 'mention', actor: P.yuna, text: '님이 회원님을 언급했어요', target: '뉴스레터 12월호', quote: '@김서연 표지 이미지 골라 주세요.', at: now - DAY - 7 * HOUR, read: true },
    { id: 'n8', kind: 'invite', actor: P.seojun, text: '님이 워크스페이스에 초대했어요', target: '디자인 리서치', at: now - 4 * DAY, read: true, action: 'invite', expired: true },
    { id: 'n9', kind: 'billing', text: '결제 카드가 곧 만료돼요', target: '끝자리 4242 · 1월 만료', at: now - 5 * DAY, read: true },
    { id: 'n10', kind: 'like', actor: P.harin, text: '님 외 3명이 글을 좋아해요', target: '디자인 시스템 회고', at: now - 6 * DAY, read: true },
  ];
}

/** "새 알림 확인"으로 들어오는 것 */
export function incomingNotice(now: number): Notice {
  return {
    id: `n-new-${now}`,
    kind: 'mention',
    actor: P.harin,
    text: '님이 회원님을 언급했어요',
    target: '온보딩 화면 리뷰',
    quote: '@김서연 3단계 그림 바꿔 봤어요. 한번 봐 주세요.',
    at: now,
    read: false,
    fresh: true,
  };
}
