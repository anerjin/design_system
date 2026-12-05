// 폼 빌더 모델 — node --test apps/gallery/src/layouts/form-builder-model.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { changeType, defaultRule, demoForm, duplicate, newQuestion, problems, ruleSources, ruleText, signature, toSurvey } from './form-builder-model.ts';

let n = 0;
const id = (prefix) => `${prefix}${++n}`;

test('새 문항: 종류마다 바로 미리볼 수 있는 기본값', () => {
  const single = newQuestion('single', id);
  assert.equal(single.options.length, 2);
  const matrix = newQuestion('matrix', id);
  assert.equal(matrix.rows.length, 2);
  assert.deepEqual(matrix.scale, ['낮음', '보통', '높음']);
  const scale = newQuestion('scale', id);
  assert.equal(scale.from, 1);
  assert.equal(scale.to, 5);
});

test('종류 바꾸기: 제목 · 필수 · 조건은 남고, 선택지는 고르기끼리만 옮긴다', () => {
  const single = { ...newQuestion('single', id), title: '참가 방식', required: true };
  const multi = changeType(single, 'multi', id);
  assert.equal(multi.id, single.id);
  assert.equal(multi.title, '참가 방식');
  assert.equal(multi.required, true);
  assert.deepEqual(multi.options, single.options);
  const text = changeType(multi, 'short', id);
  assert.equal(text.options.length, 0);
  assert.equal(changeType(text, 'single', id).options.length, 2, '글에서 고르기로 오면 새 선택지');
});

test('복제: 새 id, 선택지 id도 새로, 제목에 (사본)', () => {
  const question = { ...newQuestion('single', id), title: '식사' };
  const copy = duplicate(question, id);
  assert.notEqual(copy.id, question.id);
  assert.equal(copy.title, '식사 (사본)');
  assert.ok(copy.options.every((option, i) => option.id !== question.options[i].id && option.label === question.options[i].label));
});

test('설문으로: 종류 · 선택지 값(id) · 글 형식 · 조건(when)', () => {
  const form = demoForm(id);
  const survey = toSurvey(form.questions);
  assert.equal(survey.length, form.questions.length);
  assert.equal(survey[0].type, 'text');
  assert.equal(survey[1].format, 'email');
  assert.equal(survey[1].placeholder, 'name@example.com');
  const how = form.questions[2];
  const meal = survey[3];
  assert.equal(meal.when({ [how.id]: how.options[0].id }), true, '현장 참석이면 식사를 묻는다');
  assert.equal(meal.when({ [how.id]: how.options[1].id }), false);
  assert.equal(meal.when({}), false);
  const score = form.questions[5];
  const regret = survey[6];
  assert.equal(regret.when({ [score.id]: 2 }), true);
  assert.equal(regret.when({ [score.id]: 4 }), false);
  assert.equal(survey[4].max, 2);
  assert.equal(survey[4].options.at(-1).other, true);
  assert.equal(survey[6].multiline, true);
});

test('조건 문구와 고를 수 있는 앞 문항', () => {
  const form = demoForm(id);
  const [, , how, meal] = form.questions;
  assert.equal(ruleText(form.questions, meal.rule), 'Q3 어떻게 참가하세요?에서 ‘현장 참석’을(를) 고르면');
  assert.deepEqual(
    ruleSources(form.questions, meal.id).map((q) => q.id),
    [how.id],
    '앞에 있는 고르기 · 점수 문항만',
  );
  assert.deepEqual(defaultRule(how), { source: how.id, op: 'is', value: how.options[0].id });
});

test('검사: 데모는 문제없음, 고칠 곳은 문항 순서대로', () => {
  const form = demoForm(id);
  assert.deepEqual(problems(form), []);
  const broken = structuredClone(form);
  broken.title = ' ';
  broken.questions[0].title = '';
  broken.questions[2].options = broken.questions[2].options.slice(0, 1);
  broken.questions[4].options[1].label = '토큰 · 테마';
  broken.questions[4].max = 9;
  broken.questions[5].from = 5;
  const list = problems(broken);
  assert.deepEqual(
    list.map((p) => p.field),
    ['form-title', 'title', 'options', 'options', 'max', 'range', 'rule'],
  );
  assert.match(list[3].message, /토큰 · 테마/);
  assert.match(list[6].message, /5–5 사이/, '점수 범위 밖의 조건');
});

test('검사: 조건의 앞 문항이 지워지거나 뒤로 가거나 종류가 바뀌면', () => {
  const form = demoForm(id);
  const [a, b, how, meal, ...rest] = form.questions;
  const gone = { ...form, questions: [a, b, meal, ...rest] };
  assert.match(problems(gone)[0].message, /지워졌어요/);
  const after = { ...form, questions: [a, b, meal, how, ...rest] };
  assert.match(problems(after)[0].message, /뒤에 있어요/);
  const changed = { ...form, questions: [a, b, changeType(how, 'scale', id), meal, ...rest] };
  assert.match(problems(changed)[0].message, /종류가 바뀌었어요/);
});

test('서명: 같은 내용이면 같고, 한 글자라도 바뀌면 다르다', () => {
  const form = demoForm(id);
  assert.equal(signature(form), signature(structuredClone(form)));
  const edited = structuredClone(form);
  edited.questions[0].hint = '실명으로';
  assert.notEqual(signature(form), signature(edited));
});
