import { MY_PROFILE } from '../modules/socialData';

/* 모바일 피드(NW-MB-FEED)의 알림 데모 — 내 게시물(MY_PROFILE.posts)에 달린 좋아요 · 댓글 · 언급과 새 팔로워. */

export type FeedActivityKind = 'like' | 'comment' | 'mention' | 'follow';

export interface FeedActivity {
  id: string;
  kind: FeedActivityKind;
  personId: string;
  /** 내 게시물 칸(MY_PROFILE.posts의 id) — 팔로우 알림에는 없다 */
  tileId?: string;
  /** 댓글 · 언급 본문 */
  text?: string;
  at: number;
  read: boolean;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function demoActivity(now: number): FeedActivity[] {
  const tile = (index: number) => MY_PROFILE.posts[index % MY_PROFILE.posts.length].id;
  return [
    { id: 'a1', kind: 'like', personId: 'hayoon', tileId: tile(3), at: now - 4 * MINUTE, read: false },
    { id: 'a2', kind: 'comment', personId: 'minjun', tileId: tile(0), text: '여기 아침 공기 좋죠. 다음엔 같이 걸어요!', at: now - 22 * MINUTE, read: false },
    { id: 'a3', kind: 'follow', personId: 'serin', at: now - 50 * MINUTE, read: false },
    { id: 'a4', kind: 'mention', personId: 'jieun', tileId: tile(1), text: '@woojin.jung 이 창문 사진 배경화면으로 써도 돼요?', at: now - 3 * HOUR, read: true },
    { id: 'a5', kind: 'like', personId: 'doyun', tileId: tile(4), at: now - 9 * HOUR, read: true },
    { id: 'a6', kind: 'follow', personId: 'jiho', at: now - DAY - 2 * HOUR, read: true },
    { id: 'a7', kind: 'like', personId: 'yuna', tileId: tile(2), at: now - 2 * DAY, read: true },
  ];
}

/** 알림 한 줄의 문장(이름 뒤) */
export const ACTIVITY_TEXT: Record<FeedActivityKind, string> = {
  like: '님이 회원님의 게시물을 좋아합니다.',
  comment: '님이 댓글을 남겼습니다:',
  mention: '님이 회원님을 언급했습니다:',
  follow: '님이 회원님을 팔로우하기 시작했습니다.',
};
