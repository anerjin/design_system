// 자동화 워크플로 모델 — node --test apps/gallery/src/layouts/workflow-model.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { josa } from '../shared/josa.ts';
import {
  ALONG,
  EMPTY,
  SHAPE,
  addAfter,
  addNode,
  arrange,
  connect,
  connectProblem,
  connectTargets,
  duplicateNodes,
  edgesFrom,
  edgesTo,
  freePort,
  inPoint,
  insertOnEdge,
  neighbor,
  newNode,
  outPoint,
  patchNode,
  problems,
  removeNodes,
  structure,
  variablesAt,
} from './workflow-model.ts';
import { completeRun, currentStep, edgeState, failedStep, finishCurrent, outputOf, retryRun, startRun, stepOf, stopRun } from './workflow-run.ts';
import { checkScript, runScript, scriptOutputs } from './workflow-script.ts';
import { STEPS, execStep, fillVars, searchSteps } from './workflow-steps.ts';
import { TEMPLATES, buildTemplate, seedRuns } from './workflow-templates.ts';

let n = 0;
const id = (prefix) => `${prefix}${++n}`;
const template = (key, axis) => buildTemplate(TEMPLATES.find((item) => item.id === key), id, axis);
const named = (flow, title) => flow.nodes.find((node) => node.title === title);
const overlaps = (flow) =>
  flow.nodes.some((a, i) => flow.nodes.slice(i + 1).some((b) => Math.abs(a.x - b.x) < SHAPE[flow.axis].w && Math.abs(a.y - b.y) < SHAPE[flow.axis].h));
const run = (flow, options = {}) => completeRun(startRun(flow, { id: id('run'), at: 0, ...options }));

test('조사: 받침 · ㄹ 받침 · 숫자 · 따옴표', () => {
  assert.equal(josa('제목', '을/를'), '제목을');
  assert.equal(josa('받는 주소', '을/를'), '받는 주소를');
  assert.equal(josa('메일', '으로/로'), '메일로');
  assert.equal(josa('환불', '으로/로'), '환불로');
  assert.equal(josa('오늘 3', '으로/로'), '오늘 3으로');
  assert.equal(josa('‘채널’', '이/가'), '‘채널’이');
});

test('수식: 계산 · 앞줄 값 · 조건 · 함수, 틀리면 몇 번째 줄인지', () => {
  const { values, error } = runScript("# 메모\n차이 = 방문자 - 10 * 2\n한줄 = '합 ' + 차이\n큼 = 차이 > 50 and 포함(한줄, '합') ? '많음' : '적음'", { 방문자: 100 });
  assert.equal(error, null);
  assert.deepEqual(values, { 차이: 80, 한줄: '합 80', 큼: '많음' });
  assert.deepEqual(scriptOutputs('a = 1\nb = a\na = 2'), ['a', 'b']);
  assert.equal(checkScript('a = 1\nb = (1 + ').line, 2);
  assert.equal(checkScript('a = 없는값 + 1', new Set(['이름'])).line, 1);
  assert.match(runScript('a = 1 / 0', {}).error.message, /0으로/);
  assert.match(checkScript('a = constructor(1)').message, /함수는 없어요/);
  assert.match(runScript('a = toString', {}).error.message, /들어오지 않았어요/);
});

test('단계 표: 새 단계는 종류마다 설정 칸이 다 있고, 검색은 이름 · 설명 · 다른 말', () => {
  for (const step of STEPS) {
    assert.deepEqual(step.fields.filter((field) => !(field.key in step.initial)), [], step.type);
    assert.equal(step.category === 'trigger', !step.exec, step.type);
  }
  assert.deepEqual(searchSteps('엑셀').map((group) => group.steps.map((step) => step.type)), [['sheet']]);
  assert.equal(searchSteps('없는말').length, 0);
  assert.equal(fillVars('{{이름}} 님 {{ 없음 }}', { 이름: '하늘' }), '하늘 님 ');
});

test('템플릿: 겹치지 않고, 고칠 곳은 문의 템플릿의 시트 하나뿐', () => {
  for (const item of TEMPLATES) {
    const flow = buildTemplate(item, id);
    assert.equal(overlaps(flow), false, item.id);
    const found = problems(flow);
    assert.deepEqual(found.map((problem) => problem.field), item.id === 'inquiry' ? ['sheet'] : [], item.id);
  }
});

test('순서 · 들여쓰기: 갈래를 끝까지 간 다음 다른 갈래, 합쳐지면 다시 밖으로', () => {
  const flow = template('inquiry');
  const { order, indent, gate } = structure(flow);
  assert.deepEqual(order.map((node) => node.title), ['새 문의', '문의 내용 분류', '급한 문의인가요?', '담당 채널에 알리기', '답변 할 일 만들기', '문의 기록 남기기', '접수 확인 메일']);
  assert.deepEqual(order.map((node) => indent.get(node.id)), [0, 0, 0, 1, 1, 1, 0]);
  assert.equal(gate.get(named(flow, '접수 확인 메일').id), named(flow, '급한 문의인가요?').id);
  assert.equal(named(flow, '접수 확인 메일').x, named(flow, '급한 문의인가요?').x, '합쳐진 단계는 갈라진 곳 아래 가운데');
});

test('잇기: 자기 자신 · 트리거 앞 · 같은 선 · 되돌아오기는 안 된다', () => {
  const flow = template('inquiry');
  const [form, sort, branch, reply] = ['새 문의', '문의 내용 분류', '급한 문의인가요?', '접수 확인 메일'].map((title) => named(flow, title).id);
  assert.match(connectProblem(flow, sort, 'out', sort), /자기 자신/);
  assert.match(connectProblem(flow, sort, 'out', form), /트리거/);
  assert.match(connectProblem(flow, form, 'out', sort), /이미/);
  assert.match(connectProblem(flow, reply, 'out', sort), /되돌아오는/);
  assert.equal(connect(flow, reply, 'out', sort, id), flow);
  assert.equal(connectProblem(flow, branch, 'yes', reply), null);
  assert.equal(connectTargets(flow, reply, 'out').length, 0);
});

test('사이에 끼우기: 앞 → 새 단계 → 뒤로 잇고 아래를 내린다. 지우면 앞뒤가 다시 이어진다', () => {
  const flow = template('metrics');
  const fetch = named(flow, '어제 지표 가져오기');
  const calc = named(flow, '증감 계산');
  const node = newNode('delay', id);
  const next = insertOnEdge(flow, edgesFrom(flow, fetch.id)[0].id, node, id);
  assert.equal(edgesFrom(next, fetch.id)[0].to, node.id);
  assert.equal(edgesFrom(next, node.id)[0].to, calc.id);
  assert.equal(named(next, '증감 계산').y, calc.y + SHAPE.down.ahead);
  assert.equal(overlaps(next), false);
  const back = removeNodes(next, [node.id], id);
  assert.equal(edgesFrom(back, fetch.id)[0].to, calc.id);
  assert.equal(insertOnEdge(flow, flow.edges[0].id, newNode('form', id), id), flow, '트리거는 사이에 못 들어간다');
});

test('다음에 넣기: 빈 갈래에 붙이고, 찬 자리면 사이에 끼운다', () => {
  let flow = addNode(EMPTY, newNode('form', id));
  const form = flow.nodes[0];
  const branch = newNode('if', id);
  flow = addAfter(flow, form.id, 'out', branch, id);
  assert.equal(freePort(flow, branch), 'yes');
  const a = newNode('mail', id);
  flow = addAfter(flow, branch.id, 'yes', a, id);
  assert.equal(freePort(flow, branch), 'no');
  flow = addAfter(flow, branch.id, 'no', newNode('task', id), id);
  assert.equal(overlaps(flow), false);
  const between = newNode('delay', id);
  flow = addAfter(flow, branch.id, 'yes', between, id);
  assert.equal(edgesTo(flow, a.id)[0].from, between.id);
  assert.equal(overlaps(arrange(flow)), false);
});

test('복제: 고른 것끼리의 연결만 따라오고 겹치지 않는다', () => {
  const flow = template('inquiry');
  const picked = ['담당 채널에 알리기', '답변 할 일 만들기'].map((title) => named(flow, title).id);
  const { flow: next, ids } = duplicateNodes(flow, picked, id);
  assert.equal(next.nodes.length, flow.nodes.length + 2);
  assert.equal(next.edges.length, flow.edges.length + 1);
  assert.equal(edgesTo(next, ids[0]).length, 0);
  assert.equal(overlaps(next), false);
  assert.ok(problems(next).some((problem) => problem.node === ids[0] && problem.field === 'link'));
});

test('쓸 수 있는 값 · 검사: 앞 단계가 만든 것만, 없는 이름은 고칠 곳', () => {
  const flow = template('metrics');
  const log = named(flow, '지표 기록');
  assert.deepEqual(variablesAt(flow, log.id).map((item) => item.name), ['날짜', '요일', '방문자', '어제방문자', '가입', '증감', '한줄']);
  const broken = patchNode(flow, log.id, { config: { ...log.config, row: '{{이름}}' } });
  assert.deepEqual(problems(broken).map((problem) => problem.message), ['앞 단계에 ‘이름’ 값이 없어요.']);
  assert.deepEqual(problems(patchNode(broken, log.id, { off: true })), [], '꺼 둔 단계는 검사하지 않는다');
  const alone = addNode(EMPTY, newNode('mail', id));
  assert.deepEqual(problems(alone).map((problem) => problem.field), ['trigger', 'link', 'to', 'subject', 'body']);
});

test('키보드 이동: 위아래는 이어진 단계, 옆은 가까운 단계', () => {
  const flow = template('inquiry');
  const branch = named(flow, '급한 문의인가요?');
  assert.equal(neighbor(flow, branch.id, 'down').title, '담당 채널에 알리기');
  assert.equal(neighbor(flow, branch.id, 'up').title, '문의 내용 분류');
  assert.equal(neighbor(flow, named(flow, '담당 채널에 알리기').id, 'right').title, '문의 기록 남기기');
  assert.equal(neighbor(flow, named(flow, '새 문의').id, 'up'), null);
});

test('가로 흐름: 바꿔 정렬하면 다음 단계가 오른쪽에, 갈래는 위아래로, 겹치지 않는다', () => {
  for (const item of TEMPLATES) {
    const flow = arrange(buildTemplate(item, id), 'right');
    assert.equal(flow.axis, 'right');
    assert.equal(overlaps(flow), false, item.id);
    for (const edge of flow.edges) {
      const [from, to] = [edge.from, edge.to].map((key) => flow.nodes.find((node) => node.id === key));
      assert.ok(outPoint(from, edge.port, 'right').x < inPoint(to, 'right').x, `${from.title} → ${to.title}`);
    }
    // 순서와 자리는 바로 가로로 만든 것과 같고, 다시 세로로 돌리면 처음과 같다
    const places = (value) => value.nodes.map((node) => [node.title, node.x, node.y]);
    assert.deepEqual(places(flow), places(buildTemplate(item, id, 'right')));
    assert.deepEqual(places(arrange(flow, 'down')), places(buildTemplate(item, id)));
  }
  const flow = template('inquiry', 'right');
  const branch = named(flow, '급한 문의인가요?');
  assert.equal(named(flow, '접수 확인 메일').y, branch.y, '합쳐진 단계는 갈라진 곳과 같은 높이');
  assert.ok(named(flow, '담당 채널에 알리기').y < branch.y && named(flow, '문의 기록 남기기').y > branch.y);
});

test('가로 흐름: 끼우면 오른쪽으로 밀고, 다음에 넣기 · 복제 · 화살표도 방향을 따른다', () => {
  const flow = template('inquiry', 'right');
  const [sort, branch, yes, no] = ['문의 내용 분류', '급한 문의인가요?', '담당 채널에 알리기', '문의 기록 남기기'].map((title) => named(flow, title));
  const between = insertOnEdge(flow, edgesFrom(flow, sort.id)[0].id, newNode('delay', id), id);
  assert.equal(between.axis, 'right');
  assert.equal(named(between, '급한 문의인가요?').x, branch.x + SHAPE.right.ahead);
  assert.equal(named(between, '급한 문의인가요?').y, branch.y);
  assert.equal(overlaps(between), false);
  const last = named(flow, '접수 확인 메일');
  const added = addAfter(flow, last.id, 'out', newNode('delay', id), id);
  assert.deepEqual([added.nodes.at(-1).x, added.nodes.at(-1).y], [last.x + SHAPE.right.ahead, last.y]);
  const copy = duplicateNodes(flow, [yes.id], id).flow;
  assert.equal(copy.nodes.at(-1).x, yes.x);
  assert.equal(overlaps(copy), false);
  assert.equal(removeNodes(flow, [yes.id], id).axis, 'right');
  assert.equal(neighbor(flow, branch.id, ALONG.right.next).id, yes.id);
  assert.equal(neighbor(flow, branch.id, ALONG.right.back).id, sort.id);
  assert.equal(neighbor(flow, yes.id, 'down').id, no.id);
  assert.equal(neighbor(flow, no.id, 'up').id, yes.id);
});

test('실행: 한 단계씩, 안 간 갈래는 건너뛰고 선의 상태가 따라온다', () => {
  const flow = template('inquiry');
  const [form, sort, branch] = ['새 문의', '문의 내용 분류', '급한 문의인가요?'].map((title) => named(flow, title));
  let live = startRun(flow, { id: 'r', at: 0, sample: 'refund' });
  assert.equal(currentStep(live).id, form.id);
  live = finishCurrent(live);
  assert.equal(currentStep(live).id, sort.id);
  assert.equal(edgeState(live, edgesFrom(flow, form.id)[0]), 'flowing');
  assert.equal(edgeState(live, edgesFrom(flow, sort.id)[0]), 'idle');
  const done = completeRun(live);
  assert.equal(done.status, 'success');
  assert.deepEqual(outputOf(stepOf(done, sort.id)).분류, '환불');
  assert.equal(stepOf(done, branch.id).branch, 'yes');
  assert.equal(stepOf(done, named(flow, '문의 기록 남기기').id).status, 'skipped');
  assert.deepEqual(edgesFrom(flow, branch.id).map((edge) => edgeState(done, edge)), ['done', 'off']);
  assert.equal(stopRun(live).status, 'stopped');
  assert.equal(currentStep(stopRun(live)), undefined);
});

test('실패: 까닭을 알리고 멈춘다. 고친 뒤 실패한 단계부터 다시, 앞 결과는 그대로', () => {
  const flow = template('inquiry');
  const log = named(flow, '문의 기록 남기기');
  const failed = run(flow, { sample: 'howto' });
  assert.equal(failed.status, 'failed');
  assert.equal(failedStep(failed).id, log.id);
  assert.match(failedStep(failed).note, /시트가 비어 있어요/);
  assert.equal(stepOf(failed, named(flow, '접수 확인 메일').id).status, 'skipped');
  const fixed = patchNode(flow, log.id, { config: { ...log.config, sheet: '문의 기록' } });
  const again = completeRun(retryRun(failed, fixed, log.id, { id: 'r2', at: 1 }));
  assert.equal(again.status, 'success');
  assert.equal(stepOf(again, named(flow, '문의 내용 분류').id).kept, true);
  assert.equal(stepOf(again, log.id).kept, undefined);
  assert.equal(stepOf(again, named(flow, '접수 확인 메일').id).status, 'success');
});

test('실패해도 계속 · 꺼 둔 단계: 들어온 값을 그대로 넘긴다', () => {
  const flow = template('metrics');
  const log = named(flow, '지표 기록');
  const bad = patchNode(flow, log.id, { config: { ...log.config, sheet: '' } });
  const through = run(bad);
  assert.equal(through.status, 'success');
  assert.equal(stepOf(through, log.id).status, 'failed');
  assert.equal(stepOf(through, named(flow, '지표 채널에 알리기').id).status, 'success');
  const off = run(patchNode(flow, log.id, { off: true }));
  assert.equal(stepOf(off, log.id).status, 'skipped');
  assert.equal(stepOf(off, named(flow, '지표 채널에 알리기').id).input.증감, -20);
});

test('승인: 답할 때까지 기다리고, 답에 따라 갈래가 갈린다', () => {
  const flow = template('leave');
  const ask = named(flow, '팀장 승인');
  const waiting = finishCurrent(startRun(flow, { id: 'r', at: 0 }));
  assert.equal(waiting.status, 'waiting');
  assert.equal(stepOf(waiting, ask.id).status, 'waiting');
  const no = completeRun(finishCurrent(waiting, 'no'));
  assert.equal(no.status, 'success');
  assert.equal(stepOf(no, named(flow, '거절 메일').id).status, 'success');
  assert.equal(stepOf(no, named(flow, '승인 메일').id).status, 'skipped');
});

test('시험 실행의 오류 문장: 값이 안 온 것과 설정을 안 한 것을 나눈다', () => {
  const config = { to: '{{이메일}}', subject: 'a', body: 'b' };
  assert.match(execStep('mail', config, { 이메일: '' }).error, /\{\{이메일\}\}에 들어온 값이 없어요/);
  assert.match(execStep('mail', { ...config, to: '' }, {}).error, /설정에서 채워/);
  assert.match(execStep('if', { left: '이름', op: 'gt', right: '3' }, { 이름: '하늘' }).error, /숫자여야/);
});

test('지난 실행 예시: 성공 · 실패가 섞여 있다', () => {
  assert.deepEqual(seedRuns(template('inquiry'), 1e12, id).map((item) => item.status), ['success', 'failed', 'success']);
});
