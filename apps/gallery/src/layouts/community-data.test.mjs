// 커뮤니티 목록 · 순위 계산 — node --test apps/gallery/src/layouts/community-data.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOARDS, DAY, HOT_LIKES, activePeople, asBoardPost, commentsIn, demoPosts, excerptOf, queryPosts, rankPosts, scopeFrom } from './community-data.ts';

const NOW = Date.UTC(2026, 11, 11, 3);
const posts = demoPosts(NOW);

test('데모 글 — 번호가 겹치지 않고, 말머리는 그 게시판의 것이다', () => {
  assert.equal(new Set(posts.map((post) => post.id)).size, posts.length);
  for (const post of posts) assert.ok(BOARDS.find((board) => board.id === post.boardId).heads.includes(post.head), post.title);
});

test('댓글 수 — 답글을 세고 지운 댓글은 뺀다', () => {
  const comment = (id, extra) => ({ id, authorId: 'a', at: 0, text: '', likes: 0, ...extra });
  assert.equal(commentsIn([comment('1', { deleted: true, replies: [comment('2'), comment('3')] }), comment('4')]), 3);
});

test('순위 — 기간 안의 글만, 공지는 빼고', () => {
  const day = rankPosts(posts, DAY, NOW);
  assert.ok(day.length >= 10);
  assert.ok(day.every((post) => !post.notice && NOW - post.createdAt <= DAY));
  assert.equal(day[0].title, '성산에서 새벽 다섯 시, 해가 뜨기까지 40분');
  assert.ok(rankPosts(posts, 30 * DAY, NOW).length > day.length);
});

test('목록 — 게시판 · 모아 보기 · 말머리', () => {
  assert.ok(queryPosts(posts, { scope: 'cook' }).every((post) => post.boardId === 'cook'));
  assert.ok(queryPosts(posts, { scope: 'hot' }).every((post) => post.likes >= HOT_LIKES));
  assert.ok(queryPosts(posts, { scope: 'mine' }).every((post) => post.authorId === 'me'));
  assert.ok(queryPosts(posts, { scope: 'cook', head: '베이킹' }).every((post) => post.head === '베이킹'));
  assert.ok(queryPosts(posts, { scope: 'all' }).every((post) => !post.notice));
  const notice = posts.find((post) => post.notice);
  assert.deepEqual(queryPosts(posts, { scope: 'saved', saved: [notice.id] }), [notice]);
});

test('검색 — 낱말을 모두 담은 글만, 글쓴이와 게시판 이름도 찾는다', () => {
  assert.ok(queryPosts(posts, { scope: 'all', query: '캠핑 겨울' }).some((post) => post.title.startsWith('겨울 캠핑')));
  assert.ok(queryPosts(posts, { scope: 'all', query: '주말목수' }).every((post) => post.authorId === 'wood'));
  assert.equal(queryPosts(posts, { scope: 'all', query: '없는낱말' }).length, 0);
});

test('정렬 — 원래 배열은 그대로 둔다', () => {
  const before = posts.map((post) => post.id);
  const likes = queryPosts(posts, { scope: 'all', sort: 'likes' }).map((post) => post.likes);
  assert.deepEqual(likes, [...likes].sort((a, b) => b - a));
  assert.deepEqual(posts.map((post) => post.id), before);
});

test('첫머리 — 제목 줄과 표시를 뺀다', () => {
  assert.equal(excerptOf('## 재료\n\n- 두부 **한 모**\n1. 굽기\n> 끝'), '두부 한 모 굽기 끝');
});

test('이번 주 이웃 — 운영진은 빼고 점수 순서로', () => {
  const people = activePeople(posts, 7 * DAY, NOW);
  assert.ok(people.length >= 5);
  assert.ok(people.every((entry, i) => !entry.person.staff && (i === 0 || people[i - 1].score >= entry.score)));
});

test('게시판 표의 글 — 공감은 추천, 공지는 고정, 그림이 있으면 그림 첨부', () => {
  const post = posts.find((item) => item.cover);
  const row = asBoardPost(post);
  assert.deepEqual([row.id, row.categoryId, row.recommends, row.pinned, row.secret], [post.id, post.boardId, post.likes, false, false]);
  assert.ok(row.attachments.some((file) => file.type.startsWith('image/')));
  assert.equal(asBoardPost(posts.find((item) => item.authorId === 'wood')).authorName, '주말목수');
  const notice = asBoardPost(posts.find((item) => item.notice));
  assert.deepEqual([notice.pinned, notice.attachments], [true, []]);
});

test('주소의 게시판 — 모르는 값이면 전체글', () => {
  assert.equal(scopeFrom('trip'), 'trip');
  assert.equal(scopeFrom('nowhere'), 'all');
  assert.equal(scopeFrom(null), 'all');
});
