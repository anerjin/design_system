import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STEPS,
  PLAN_DONE,
  advanceSessions,
  advanceTurn,
  approveTurn,
  filterSessions,
  previewKind,
  retryTurn,
  sessionOutput,
  stopTurn,
  titleFromPrompt,
} from './code-start-model.ts';

const turn = (over = {}) => ({
  id: 't',
  prompt: '25분 집중, 5분 휴식을 반복하는 뽀모도로 타이머를 만들어 주세요.',
  attachments: [],
  mode: 'auto',
  model: 'wave',
  effort: 'medium',
  done: 0,
  status: 'running',
  approved: false,
  files: [],
  ...over,
});

const session = (id, status, updatedAt, title = id) => ({
  id,
  title,
  project: `${title} 프로젝트`,
  updatedAt,
  turns: [turn({ status })],
});

test('titles come from the object of the request, without adnominal lead-ins', () => {
  assert.equal(titleFromPrompt('책 추가 버튼과 책 목록이 있는 독서 기록 앱을 만들어 주세요.'), '독서 기록 앱');
  assert.equal(titleFromPrompt('25분 집중, 5분 휴식을 반복하는 뽀모도로 타이머를 만들어 주세요.'), '뽀모도로 타이머');
  assert.equal(titleFromPrompt('새 서비스 아이디어를 소개하는 한 페이지짜리 랜딩 사이트를 만들어 주세요.'), '랜딩 사이트');
  assert.equal(titleFromPrompt('   '), '새 세션');
  assert.ok(titleFromPrompt('가'.repeat(60)).length <= 24);
});

test('auto mode runs every step and lists files from the third step', () => {
  let current = turn();
  const seen = [];
  while (current.status === 'running') {
    current = advanceTurn(current);
    seen.push([current.done, current.files.length > 0]);
  }
  assert.equal(current.status, 'done');
  assert.equal(current.done, STEPS.length);
  assert.deepEqual(seen.map(([done]) => done), [1, 2, 3, 4]);
  assert.deepEqual(seen.map(([, files]) => files), [false, false, true, true]);
  assert.ok(current.files.includes('src/Timer.tsx'));
});

test('interactive mode waits after the plan and continues once approved', () => {
  let current = turn({ mode: 'interactive' });
  current = advanceTurn(advanceTurn(current));
  assert.equal(current.status, 'waiting');
  assert.equal(current.done, PLAN_DONE);
  assert.equal(advanceTurn(current), current, 'a waiting turn does not move by itself');
  current = approveTurn(current);
  assert.equal(current.status, 'running');
  current = advanceTurn(advanceTurn(current));
  assert.equal(current.status, 'done');
});

test('stop and retry resume from file creation, keeping the approved plan', () => {
  const stopped = stopTurn(turn({ done: 3 }));
  assert.equal(stopped.status, 'stopped');
  const again = retryTurn(stopped);
  assert.equal(again.status, 'running');
  assert.equal(again.done, PLAN_DONE);
  assert.equal(again.approved, true);
  const failed = retryTurn(turn({ status: 'error', done: 2, error: '연결 실패' }));
  assert.equal(failed.error, undefined);
  assert.equal(retryTurn(turn({ status: 'done' })).status, 'done', 'finished turns are left alone');
});

test('advanceSessions only touches running sessions and keeps identity when nothing runs', () => {
  const idle = [session('a', 'done', 1), session('b', 'error', 2)];
  assert.equal(advanceSessions(idle, 10), idle);
  const mixed = [session('a', 'done', 1), session('b', 'running', 2)];
  const next = advanceSessions(mixed, 10);
  assert.equal(next[0], mixed[0]);
  assert.equal(next[1].updatedAt, 10);
  assert.equal(next[1].turns[0].done, 1);
});

test('previewKind picks the result type from the first request, sessionOutput merges files', () => {
  assert.equal(previewKind('뽀모도로 타이머를 만들어 주세요'), 'timer');
  assert.equal(previewKind('포트폴리오 사이트'), 'site');
  assert.equal(previewKind('시간대 비교 도구'), 'zones');
  assert.equal(previewKind('할 일 목록 앱'), 'list');
  assert.equal(previewKind('버튼 하나 있는 앱'), 'counter');
  const portfolio = {
    id: 'p',
    title: '포트폴리오',
    project: '포트폴리오',
    updatedAt: 0,
    turns: [
      turn({ prompt: '포트폴리오 사이트를 만들어 주세요.', status: 'done', done: 4, files: ['index.html', 'src/site.css'] }),
      turn({ prompt: '연락처 구역을 추가해 주세요.', status: 'running', done: 3, files: ['src/Contact.tsx', 'src/site.css'] }),
    ],
  };
  assert.deepEqual(sessionOutput(portfolio), {
    kind: 'site',
    files: ['index.html', 'src/site.css', 'src/Contact.tsx'],
    ready: true,
  });
  const fresh = { ...portfolio, turns: [turn({ prompt: '날씨 앱', status: 'error', done: 2 })] };
  assert.equal(sessionOutput(fresh).ready, false);
});

test('filterSessions matches title or project, groups waiting with running and sorts newest first', () => {
  const list = [
    session('a', 'done', 1, '날씨 앱'),
    session('b', 'waiting', 3, '타이머'),
    session('c', 'stopped', 2, '포트폴리오'),
    session('d', 'running', 4, '독서 기록'),
  ];
  assert.deepEqual(filterSessions(list, '', 'all').map((s) => s.id), ['d', 'b', 'c', 'a']);
  assert.deepEqual(filterSessions(list, '', 'running').map((s) => s.id), ['d', 'b']);
  assert.deepEqual(filterSessions(list, '', 'error').map((s) => s.id), ['c']);
  assert.deepEqual(filterSessions(list, '날씨', 'all').map((s) => s.id), ['a']);
  assert.deepEqual(filterSessions(list, '포트폴리오 프로젝트', 'all').map((s) => s.id), ['c']);
  assert.deepEqual(filterSessions(list, '없는 이름', 'all'), []);
});
