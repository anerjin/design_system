/*
 * 커뮤니티 메인 · 서브 · 게시판이 같이 보는 메모리 저장소 — 메인에서 누른 공감 · 투표 · 새 글이 다른 화면에도 그대로 있다.
 * 새로 고치면 데모로 돌아간다. 서버로 아무것도 보내지 않는다.
 */
import { createContext, useContext, useSyncExternalStore } from 'react';
import { layoutPage } from '../shared/hash';
import type { Poll } from '../modules/PollModule';
import type { ThreadComment } from '../modules/commentsData';
import { DAY, ME, demoPosts, type BoardId, type CommunityPost, type CommunityScope } from './community-data';

const linksTo = (pageId: string) => ({
  main: () => layoutPage('NW-L-COMMUNITY-MAIN'),
  /** 게시판 · 모아 보기. 'all'은 주소에 쓰지 않는다 */
  list: (scope: CommunityScope = 'all', q?: string) => layoutPage(pageId, { board: scope === 'all' ? null : scope, q }),
  /** 글 — 어느 목록 · 검색에서 왔는지 함께(목록으로 돌아갈 때 그대로) */
  post: (id: number, scope: CommunityScope = 'all', q?: string) => layoutPage(pageId, { board: scope === 'all' ? null : scope, q, post: id }),
});
export type CommunityLinks = ReturnType<typeof linksTo>;
/** 메인에서 이어지는 목록 화면 — 커뮤니티 서브 */
export const communityHref = linksTo('NW-L-COMMUNITY-SUB');
/** 표로 보는 목록 화면 — 커뮤니티 게시판 */
export const communityBoardHref = linksTo('NW-L-COMMUNITY-BOARD');

/** 공용 부품의 링크가 지금 화면에 머물게 — CommunitySite의 links가 정한다 */
export const CommunityLinksContext = createContext<CommunityLinks>(communityHref);
export const useCommunityLinks = () => useContext(CommunityLinksContext);

/** 글쓰기 대화상자 — editId가 있으면 고치기 */
export interface CommunityWriting {
  /** 열 때마다 새 값 — 폼을 처음부터 */
  key: number;
  boardId: BoardId;
  editId?: number;
}

interface CommunityState {
  posts: CommunityPost[];
  liked: number[];
  saved: number[];
  joined: BoardId[];
  /** 이번 방문에 읽은 글 — 조회수는 한 번만 센다 */
  seen: number[];
  attended: boolean;
  vote: string | null;
  writing: CommunityWriting | null;
}

const posts = demoPosts();
const idOf = (title: string) => posts.find((post) => post.title.startsWith(title))!.id;

let state: CommunityState = {
  posts,
  liked: [idOf('성산에서')],
  saved: [idOf('겨울 캠핑'), idOf('실패 없는 식빵')],
  joined: ['cook', 'trip'],
  seen: [],
  attended: false,
  vote: null,
  writing: null,
};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const set = (next: Partial<CommunityState>) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};
export const useCommunity = () => useSyncExternalStore(subscribe, () => state, () => state);

const flip = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
const patch = (id: number, change: (post: CommunityPost) => Partial<CommunityPost>) =>
  state.posts.map((post) => (post.id === id ? { ...post, ...change(post) } : post));

/* ---- 글 -------------------------------------------------------------------------------- */

export type CommunityPostInput = Pick<CommunityPost, 'boardId' | 'head' | 'title' | 'body'>;

// 지운 글의 번호는 다시 쓰지 않는다 — 그 주소가 다른 글을 열지 않게
let lastId = Math.max(...posts.map((post) => post.id));

export function createPost(input: CommunityPostInput): number {
  lastId += 1;
  const id = lastId;
  const post: CommunityPost = {
    ...input,
    id,
    authorId: ME.id,
    createdAt: Date.now(),
    views: 0,
    likes: 0,
    solved: input.boardId === 'ask' ? false : undefined,
    thread: [],
  };
  set({ posts: [post, ...state.posts] });
  return id;
}

export function updatePost(id: number, input: CommunityPostInput) {
  set({ posts: patch(id, (post) => ({ ...input, solved: input.boardId === 'ask' ? (post.solved ?? false) : undefined, updatedAt: Date.now() })) });
}

export function deletePost(id: number) {
  set({ posts: state.posts.filter((post) => post.id !== id), saved: state.saved.filter((x) => x !== id), liked: state.liked.filter((x) => x !== id) });
}

export function seePost(id: number) {
  if (state.seen.includes(id)) return;
  set({ seen: [...state.seen, id], posts: patch(id, (post) => ({ views: post.views + 1 })) });
}

/** @returns 공감했으면 true, 취소했으면 false */
export function toggleLike(id: number): boolean {
  const on = !state.liked.includes(id);
  set({ liked: flip(state.liked, id), posts: patch(id, (post) => ({ likes: post.likes + (on ? 1 : -1) })) });
  return on;
}

export const toggleSave = (id: number) => set({ saved: flip(state.saved, id) });
export const toggleSolved = (id: number) => set({ posts: patch(id, (post) => ({ solved: !post.solved })) });
export const setThread = (id: number, thread: ThreadComment[]) => set({ posts: patch(id, () => ({ thread })) });

/* ---- 나 -------------------------------------------------------------------------------- */

export const toggleJoin = (boardId: BoardId) => set({ joined: flip(state.joined, boardId) });
export const attend = () => set({ attended: true });
export const setVote = (vote: string | null) => set({ vote });

let opened = 0;
export function openWrite(boardId: BoardId = 'free', editId?: number) {
  opened += 1;
  set({ writing: { key: opened, boardId, editId } });
}
export const closeWrite = () => set({ writing: null });

/* ---- 투표 ------------------------------------------------------------------------------ */

export const POLL: Poll = {
  question: '겨울 저녁, 가장 먼저 생각나는 국물은?',
  options: [
    { id: 'kalguksu', label: '칼국수', votes: 284 },
    { id: 'eomuk', label: '어묵탕', votes: 347 },
    { id: 'doenjang', label: '된장찌개', votes: 412 },
    { id: 'tteokguk', label: '떡만둣국', votes: 196 },
  ],
  closesAt: Date.now() + 3 * DAY,
};
