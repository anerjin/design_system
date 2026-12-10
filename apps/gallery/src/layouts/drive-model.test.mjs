// 파일 드라이브 모델 — node --test apps/gallery/src/layouts/drive-model.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileKindOf, fileNameError, sortFiles, uniqueFileName } from '../shared/files.ts';
import {
  accessOf,
  addUpload,
  copyEntries,
  createFolder,
  fitUploads,
  indexOf,
  listing,
  membersOf,
  moveEntries,
  moveProblem,
  pick,
  purgeEntries,
  renameEntry,
  restoreEntries,
  revertChange,
  shareWith,
  trashEntries,
  usageOf,
} from './drive-model.ts';

const NOW = new Date(2026, 11, 10, 12).getTime();
const DAY = 86_400_000;
let n = 0;
const context = { now: NOW, newId: (prefix) => `${prefix}-${++n}` };
const entry = (id, name, parent, over = {}) => ({
  id,
  name,
  parent,
  kind: fileKindOf(name),
  size: 10,
  modified: NOW - DAY,
  created: NOW - DAY,
  owner: 'me',
  starred: false,
  trashed: null,
  shares: [],
  link: { scope: 'restricted', role: 'viewer' },
  ...over,
});
const folder = (id, name, parent, over) => entry(id, name, parent, { kind: 'folder', size: 0, ...over });
const seed = () => ({
  entries: [
    folder('a', '디자인', 'root', { shares: [{ person: 'lee', role: 'editor' }] }),
    folder('b', '브랜드', 'a'),
    entry('logo', '로고.png', 'b', { shares: [{ person: 'lee', role: 'viewer' }] }),
    entry('plan', '계획_2027.docx', 'root', { modified: NOW - 40 * DAY }),
    entry('logo2', '로고.png', 'root'),
    folder('s', '마케팅', 'shared', { owner: 'kim', shares: [{ person: 'me', role: 'viewer' }] }),
    folder('t', '협업', 'shared', { owner: 'kim', shares: [{ person: 'me', role: 'editor' }] }),
    entry('brief', '브리프.pdf', 's', { owner: 'kim', size: 999 }),
  ],
  log: [],
});
const get = (state, id) => indexOf(state.entries).get(id);
const ids = (list) => list.map((item) => item.id).sort();

test('공용 파일 규칙: 종류 · 겹치는 이름 · 폴더는 늘 위', () => {
  assert.equal(fileKindOf('사진.JPG'), 'image');
  assert.equal(fileKindOf('메모'), 'text');
  assert.equal(uniqueFileName('로고.png', ['로고.png', '로고 (2).png']), '로고 (3).png');
  assert.equal(uniqueFileName('v1.2', ['v1.2'], 'folder'), 'v1.2 (2)');
  assert.ok(fileNameError('a/b', []));
  assert.ok(fileNameError(' ', []));
  assert.ok(fileNameError('로고.png', ['로고.png']));
  assert.equal(fileNameError('새 이름', ['다른 이름']), '');
  const { entries } = seed();
  const root = entries.filter((item) => item.parent === 'root');
  for (const direction of ['asc', 'desc']) assert.equal(sortFiles(root, entries, { key: 'name', direction })[0].id, 'a');
});

test('목록: 폴더는 바로 아래만, 찾거나 거르면 끝까지 내려간다', () => {
  const state = seed();
  const at = { kind: 'folder', id: 'root' };
  assert.deepEqual(ids(listing(state, at, { now: NOW })), ['a', 'logo2', 'plan']);
  assert.deepEqual(ids(listing(state, at, { now: NOW, query: '로고' })), ['logo', 'logo2']);
  assert.deepEqual(ids(listing(state, at, { now: NOW, query: '2027 계획' })), ['plan']);
  assert.deepEqual(ids(listing(state, at, { now: NOW, filter: { group: 'image', person: 'all', when: 'week' } })), ['logo', 'logo2']);
  assert.deepEqual(ids(listing(state, at, { now: NOW, filter: { group: 'document', person: 'all', when: 'week' } })), []);
  const recent = listing(state, { kind: 'recent' }, { now: NOW, opened: { plan: 1, logo: 5, a: 9 } });
  assert.deepEqual(recent.map((item) => item.id), ['logo', 'plan']);
});

test('권한: 위 폴더에서 물려받고, 겹치면 높은 쪽', () => {
  const byId = indexOf(seed().entries);
  const lee = membersOf(byId, byId.get('logo')).find((member) => member.person === 'lee');
  assert.equal(lee.access, 'editor');
  assert.equal(lee.from.id, 'a');
  assert.equal(accessOf(byId, byId.get('brief')), 'viewer');
});

test('옮기기: 못 옮기는 까닭, 겹치는 이름, 폴더와 그 안의 파일을 함께 골랐을 때', () => {
  const state = seed();
  assert.match(moveProblem(state, ['a'], 'b'), /자기 안/);
  assert.match(moveProblem(state, ['brief'], 'root'), /소유/);
  assert.match(moveProblem(state, ['plan'], 's'), /권한/);
  assert.match(moveProblem(state, ['plan'], 'shared'), /권한/);
  assert.match(moveProblem(state, ['plan'], 'root'), /이미/);
  assert.equal(moveProblem(state, ['plan'], 't'), '');
  assert.equal(moveEntries(state, context, ['a'], 'b'), state);
  assert.equal(get(moveEntries(state, context, ['logo2'], 'b'), 'logo2').name, '로고 (2).png');
  const both = moveEntries(state, context, ['a', 'b', 'logo'], 't');
  assert.equal(get(both, 'a').parent, 't');
  assert.equal(get(both, 'logo').parent, 'b');
});

test('휴지통: 폴더를 넣으면 안까지 숨고, 되살리면 돌아온다', () => {
  let state = trashEntries(seed(), context, ['a']);
  assert.deepEqual(ids(listing(state, { kind: 'folder', id: 'root' }, { now: NOW, query: '로고' })), ['logo2']);
  assert.deepEqual(ids(listing(state, { kind: 'trash' }, { now: NOW })), ['a']);
  state = restoreEntries(state, context, ['a']);
  assert.equal(get(state, 'a').trashed, null);
  assert.deepEqual(ids(listing(state, { kind: 'folder', id: 'a' }, { now: NOW })), ['b']);
});

test('휴지통: 폴더를 완전 삭제해도 먼저 따로 버린 것은 남고, 되살리면 내 드라이브로', () => {
  let state = trashEntries(seed(), context, ['logo']);
  state = trashEntries(state, context, ['a']);
  state = purgeEntries(state, ['a']);
  assert.equal(get(state, 'b'), undefined);
  assert.ok(get(state, 'logo'));
  state = restoreEntries(state, context, ['logo']);
  assert.equal(get(state, 'logo').parent, 'root');
  assert.equal(get(state, 'logo').name, '로고 (2).png');
});

test('저장 공간: 내 파일만, 휴지통도 자리를 차지한다 · 빈 자리에 차례로', () => {
  const state = seed();
  assert.equal(usageOf(state).used, 30);
  const trashed = usageOf(trashEntries(state, context, ['a']));
  assert.equal(trashed.used, 30);
  assert.equal(trashed.trash, 10);
  assert.equal(usageOf(purgeEntries(trashEntries(state, context, ['a']), ['a'])).used, 20);
  const { fit, over } = fitUploads([{ size: 6 }, { size: 6 }, { size: 4 }], 10);
  assert.deepEqual([fit.length, over.length], [2, 1]);
});

test('사본 · 이름 · 올리기', () => {
  const state = seed();
  const copied = copyEntries(state, context, ['a'], 'root');
  const top = get(copied.state, copied.created[0]);
  assert.equal(top.name, '디자인 (2)');
  assert.deepEqual(top.shares, []);
  assert.equal(copied.state.entries.length, state.entries.length + 3);
  const mine = copyEntries(state, context, ['brief'], 'root');
  assert.equal(get(mine.state, mine.created[0]).owner, 'me');
  assert.equal(get(renameEntry(state, context, 'plan', '계획.pdf'), 'plan').kind, 'pdf');
  assert.equal(renameEntry(state, context, 'plan', '계획_2027.docx'), state);
  // 올리는 사이에 폴더가 사라졌다
  const uploaded = addUpload(purgeEntries(state, ['a']), context, { id: 'up', name: '로고.png', size: 3, parent: 'a' });
  assert.equal(get(uploaded, 'up').parent, 'root');
  assert.equal(get(uploaded, 'up').name, '로고 (2).png');
});

test('늦게 누른 되돌리기: 그 일만 되돌리고 뒤에 올라온 파일은 남는다', () => {
  const before = seed();
  const after = moveEntries(before, context, ['plan'], 'a');
  const later = addUpload(after, context, { id: 'up', name: '새 파일.txt', size: 1, parent: 'root' });
  const back = revertChange(later, before, after);
  assert.equal(get(back, 'plan').parent, 'root');
  assert.ok(get(back, 'up'));
  assert.ok(back.log.every((item) => item.entry !== 'plan'));
  assert.equal(revertChange(after, before, after), before);
  const purged = purgeEntries(before, ['a']);
  const restored = revertChange(createFolder(purged, context, 'new', '새 폴더', 'root'), before, purged);
  assert.ok(get(restored, 'logo') && get(restored, 'new'));
});

test('공유: 같은 권한이면 그대로, 소유자에게는 못 준다', () => {
  const state = seed();
  assert.equal(shareWith(state, context, 'a', 'lee', 'editor', '이서준'), state);
  assert.equal(shareWith(state, context, 'a', 'me', 'viewer', '나'), state);
  const next = shareWith(state, context, 'a', 'lee', 'viewer', '이서준');
  assert.equal(get(next, 'a').shares[0].role, 'viewer');
  assert.match(next.log[0].text, /이서준/);
});

test('고르기: Shift는 시작 칸부터, Ctrl은 하나씩', () => {
  const order = ['a', 'b', 'c', 'd'];
  let now = pick(order, { ids: [], anchor: null }, 'b');
  now = pick(order, now, 'd', { range: true });
  assert.deepEqual(now, { ids: ['b', 'c', 'd'], anchor: 'b' });
  now = pick(order, now, 'a', { range: true });
  assert.deepEqual(now.ids, ['a', 'b']);
  now = pick(order, now, 'd', { toggle: true });
  assert.deepEqual(now, { ids: ['a', 'b', 'd'], anchor: 'd' });
  assert.deepEqual(pick(order, now, 'a', { toggle: true }).ids, ['b', 'd']);
});
