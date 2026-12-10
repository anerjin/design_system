// node --test apps/gallery/src/shared/shared.test.mjs  (Node 22.18+ strips TypeScript types on import)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csvCell, toCsv } from './download.ts';
import { isEmail, emailError, passwordScore, PASSWORD_STRENGTH } from './validate.ts';
import { relativeTime, dayLabel, duration, durationText, longDate, dateTime, clock, minuteLabel, hourLabel, minuteSpan, startOfDay, addDays, toISO, fromISO, dayText } from './time.ts';
import { won, fileSize, signedPercent, signedNumber, formatNumber } from './format.ts';
import { newId } from './ids.ts';
import { applyTextFormat, insertTextBlock, toggleTask, continueList } from './textFormat.ts';
import { moveWithin } from './reorder.ts';
import { layoutLanes } from './lanes.ts';
import { bounds, clampZoom, fitView, pinchView, rectFromPoints, revealView, toWorld, zoomAt } from './canvas.ts';
import { commitStep, moveToStep, sealStep, startHistory } from './history.ts';

test('달력 날: startOfDay · addDays(달 · 해 넘김) · toISO/fromISO(현지 날짜, 없는 날은 null) · dayText', () => {
  const day = startOfDay(new Date(2026, 11, 31, 18, 45));
  assert.equal(day.getHours(), 0);
  assert.equal(day.getMinutes(), 0);
  assert.equal(toISO(day), '2026-12-31');
  assert.equal(toISO(addDays(day, 1)), '2027-01-01');
  assert.equal(toISO(addDays(day, -31)), '2026-11-30');
  assert.equal(fromISO('2026-12-19')?.getTime(), new Date(2026, 11, 19).getTime());
  assert.equal(fromISO('2026-02-30'), null);
  assert.equal(fromISO('12/19'), null);
  assert.equal(fromISO(null), null);
  assert.equal(dayText(new Date(2026, 11, 19)), '12월 19일 (토)');
  assert.equal(dayText(new Date(2026, 11, 19, 20).getTime()), '12월 19일 (토)');
});

test('csvCell: 수식 주입 차단, 따옴표·쉼표·줄바꿈, 숫자는 그대로', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('+82 10'), "'+82 10");
  assert.equal(csvCell('-cmd'), "'-cmd");
  assert.equal(csvCell('@admin'), "'@admin");
  assert.equal(csvCell(-5), '-5');
  assert.equal(csvCell(3.5), '3.5');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('줄\n바꿈'), '"줄\n바꿈"');
  assert.equal(csvCell(null), '');
  assert.equal(toCsv([['이름', '값'], ['a', 1]]), '이름,값\r\na,1');
});

test('이메일 판정은 모든 화면에서 같다', () => {
  assert.equal(isEmail('name@company.com'), true);
  assert.equal(isEmail(' name@company.com '), true);
  assert.equal(isEmail('a@b.c'), false);
  assert.equal(isEmail('no-at.com'), false);
  assert.equal(emailError(''), '이메일을 입력해 주세요.');
  assert.equal(emailError('name@company.com'), '');
});

test('비밀번호 점수와 표시', () => {
  assert.equal(passwordScore(''), 0);
  assert.equal(passwordScore('abc'), 1);
  assert.equal(passwordScore('abcdefgh'), 2);
  assert.equal(passwordScore('abcdefg1'), 3);
  assert.equal(passwordScore('abcdef1!'), 4);
  assert.equal(PASSWORD_STRENGTH[4].label, '강함');
});

test('상대 시간·날짜 라벨·재생 시간', () => {
  const now = new Date(2026, 11, 4, 12, 0).getTime();
  assert.equal(relativeTime(now - 10_000, now), '방금 전');
  assert.equal(relativeTime(now - 5 * 60_000, now), '5분 전');
  assert.equal(relativeTime(now - 3 * 3_600_000, now), '3시간 전');
  assert.equal(relativeTime(now - 2 * 86_400_000, now), '2일 전');
  assert.match(relativeTime(now - 10 * 86_400_000, now), /11월 24일/);
  assert.equal(dayLabel(now, now), '오늘');
  assert.equal(dayLabel(now - 86_400_000, now), '어제');
  assert.equal(duration(65), '1:05');
  assert.equal(duration(3723), '1:02:03');
  assert.equal(durationText(6.54), '6.5초');
  assert.equal(durationText(12 * 60), '12분');
  assert.equal(durationText(90 * 60), '1시간 30분');
  assert.equal(durationText(2 * 3600), '2시간');
  assert.equal(longDate(now), '2026년 12월 4일');
  assert.equal(dateTime(new Date(2026, 11, 4, 14, 5).getTime()), '2026년 12월 4일 14:05');
  assert.equal(clock(new Date(2026, 11, 4, 9, 5).getTime(), { hour12: false }), '09:05');
  assert.equal(dayLabel(now - 3 * 86_400_000, now, { weekday: false }), '12월 1일');
  assert.equal(durationText(204, { precise: true }), '3분 24초');
  assert.equal(durationText(3723, { precise: true }), '1시간 2분 3초');
  assert.equal(durationText(0, { precise: true }), '0초');
});

test('금액·크기·증감·숫자', () => {
  assert.equal(won(12000), '₩12,000');
  assert.equal(won(9999.6), '₩10,000');
  assert.equal(fileSize(0), '0 B');
  assert.equal(fileSize(532 * 1024), '532 KB');
  assert.equal(fileSize(4.24 * 1024 * 1024), '4.2 MB');
  assert.equal(signedPercent(4.3), '+4.3%');
  assert.equal(signedPercent(-1.25), '−1.3%');
  assert.equal(signedPercent(0.01), '±0.0%');
  assert.equal(signedNumber(2.04, { unit: '%p' }), '+2.0%p');
  assert.equal(signedNumber(-3, { digits: 0, unit: '분' }), '−3분');
  assert.equal(signedNumber(0, { unit: '%p' }), '±0.0%p');
  assert.equal(formatNumber(0.456, { style: 'percent', maximumFractionDigits: 1 }), '45.6%');
  assert.equal(formatNumber(1234567), '1,234,567');
});

test('newId는 겹치지 않고 randomUUID를 쓰지 않는다', () => {
  const ids = new Set(Array.from({ length: 1000 }, () => newId('card')));
  assert.equal(ids.size, 1000);
  assert.match([...ids][0], /^card-/);
});

test('applyTextFormat: 감싸기 · 링크 · 줄 앞 서식(켜고 끄기)', () => {
  assert.deepEqual(applyTextFormat('안녕 세상', 3, 5, 'bold'), { text: '안녕 **세상**', from: 5, to: 7 });
  assert.deepEqual(applyTextFormat('', 0, 0, 'code'), { text: '`코드`', from: 1, to: 3 });
  assert.deepEqual(applyTextFormat('보기', 0, 2, 'link'), { text: '[보기](https://)', from: 5, to: 13 });
  // 고른 줄 모두에 붙이고, 다시 누르면 뗀다
  const listed = applyTextFormat('하나\n둘', 0, 4, 'list');
  assert.deepEqual(listed, { text: '- 하나\n- 둘', from: 0, to: 8 });
  assert.equal(applyTextFormat(listed.text, 0, 8, 'list').text, '하나\n둘');
  // 선택 없이: 그 줄 전체, 커서는 줄 끝 · 소제목은 이미 있는 #을 바꾼다
  assert.deepEqual(applyTextFormat('첫 줄\n둘째', 6, 6, 'quote'), { text: '첫 줄\n> 둘째', from: 8, to: 8 });
  assert.equal(applyTextFormat('### 작은 제목', 0, 0, 'heading').text, '## 작은 제목');
  // 줄바꿈 바로 뒤에서 끝나는 선택은 다음 줄을 끌어들이지 않는다
  assert.equal(applyTextFormat('가\n나', 0, 2, 'quote').text, '> 가\n나');
});

test('insertTextBlock: 앞뒤를 빈 줄로 떼어 한 문단으로', () => {
  assert.deepEqual(insertTextBlock('', 0, '![그림](a)'), { text: '![그림](a)\n', caret: 9 });
  assert.equal(insertTextBlock('앞\n뒤', 1, 'X').text, '앞\n\nX\n\n뒤');
  assert.equal(insertTextBlock('앞\n\n', 3, 'X').text, '앞\n\nX\n');
});

test('moveWithin: 걸러진 목록에서 옮긴 자리를 전체 목록에 반영한다', () => {
  const all = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  const ids = (list) => list.map((item) => item.id).join('');
  // 보이는 것 a c e — e를 맨 앞으로: a 앞에
  assert.equal(ids(moveWithin(all, ['a', 'c', 'e'], 'e', 0)), 'eabcd');
  // a를 c 뒤로(보이는 목록 끝에서 하나 앞): e 앞에
  assert.equal(ids(moveWithin(all, ['a', 'c', 'e'], 'a', 1)), 'bcdae');
  // 보이는 목록 맨 끝: 마지막 보이는 항목 뒤
  assert.equal(ids(moveWithin(all, ['a', 'c'], 'a', 1)), 'bcade');
  assert.equal(ids(moveWithin(all, ['a', 'b', 'c', 'd', 'e'], 'b', 3)), 'acdbe');
});

test('applyTextFormat task: 체크리스트 줄을 붙이고 떼며, 목록 ↔ 체크리스트를 바꾼다', () => {
  assert.equal(applyTextFormat('우유\n빵', 0, 5, 'task').text, '- [ ] 우유\n- [ ] 빵');
  assert.equal(applyTextFormat('- [ ] 우유\n- [x] 빵', 0, 15, 'task').text, '우유\n빵');
  assert.equal(applyTextFormat('- 우유', 0, 0, 'task').text, '- [ ] 우유');
  // 목록 버튼은 체크리스트 줄을 보통 목록으로
  assert.equal(applyTextFormat('- [x] 우유', 0, 0, 'list').text, '- 우유');
  assert.equal(applyTextFormat('- 우유', 0, 0, 'list').text, '우유');
});

test('toggleTask: 그 줄의 체크만 바꾼다', () => {
  const text = '장보기\n- [ ] 우유\n- [x] 빵\n- 그냥 목록';
  assert.equal(toggleTask(text, 1, true), '장보기\n- [x] 우유\n- [x] 빵\n- 그냥 목록');
  assert.equal(toggleTask(text, 2, false), '장보기\n- [ ] 우유\n- [ ] 빵\n- 그냥 목록');
  assert.equal(toggleTask(text, 3, true), text);
  assert.equal(toggleTask(text, 9, true), text);
});

test('continueList: Enter로 목록을 잇고, 빈 항목에서 끝낸다', () => {
  assert.deepEqual(continueList('- [x] 우유', 8, 8), { text: '- [x] 우유\n- [ ] ', caret: 15 });
  assert.deepEqual(continueList('1. 하나', 5, 5), { text: '1. 하나\n2. ', caret: 9 });
  assert.deepEqual(continueList('> 인용', 4, 4), { text: '> 인용\n> ', caret: 7 });
  assert.deepEqual(continueList('- 하나\n- ', 7, 7), { text: '- 하나\n', caret: 5 });
  assert.equal(continueList('보통 문장', 5, 5), null);
  assert.equal(continueList('- 하나', 0, 0), null);
  assert.equal(continueList('- 하나', 2, 4), null);
});

test('layoutLanes: 겹치는 일정은 나란히, 맞닿은 일정은 같은 줄', () => {
  const at = (id, start, end) => ({ id, start, end });
  const lanes = layoutLanes([at('a', 540, 600), at('b', 570, 630), at('c', 600, 660), at('d', 720, 780)]);
  const pick = (id) => `${lanes.get(id).lane}/${lanes.get(id).lanes}`;
  // a와 b가 겹치고, c는 a가 끝난 자리(0번 줄)로 — 이 묶음은 2줄
  assert.equal(pick('a'), '0/2');
  assert.equal(pick('b'), '1/2');
  assert.equal(pick('c'), '0/2');
  // 따로 떨어진 일정은 혼자 한 줄
  assert.equal(pick('d'), '0/1');
  assert.equal(layoutLanes([]).size, 0);
});

test('하루 안의 시각: 오전/오후 · 자정 · 범위 줄임', () => {
  assert.equal(minuteLabel(0), '오전 12:00');
  assert.equal(minuteLabel(9 * 60 + 30), '오전 9:30');
  assert.equal(minuteLabel(12 * 60), '오후 12:00');
  assert.equal(minuteLabel(24 * 60), '자정');
  assert.equal(hourLabel(0), '오전 12시');
  assert.equal(hourLabel(13), '오후 1시');
  assert.equal(minuteSpan(9 * 60, 11 * 60 + 30), '오전 9:00 – 11:30');
  assert.equal(minuteSpan(11 * 60, 13 * 60), '오전 11:00 – 오후 1:00');
  assert.equal(minuteSpan(22 * 60, 24 * 60), '오후 10:00 – 자정');
});

test('canvas: 확대해도 누른 자리가 그대로, 모두 보기, 보이게 옮기기', () => {
  const view = { x: 10, y: -20, zoom: 1 };
  const before = toWorld(view, 200, 100);
  const next = zoomAt(view, 2, 200, 100);
  assert.equal(next.zoom, 2);
  assert.deepEqual(toWorld(next, 200, 100), before);
  assert.equal(clampZoom(99), 3);
  assert.equal(clampZoom(0.01, { min: 0.1, max: 8 }), 0.1);

  assert.equal(bounds([]), null);
  const box = bounds([{ x: 0, y: 0, w: 100, h: 50 }, { x: 300, y: 150, w: 100, h: 50 }]);
  assert.deepEqual(box, { x: 0, y: 0, w: 400, h: 200 });
  const fit = fitView(box, 496, 600);
  assert.equal(fit.zoom, 1);
  assert.deepEqual([fit.x, fit.y], [48, 200]);
  assert.equal(fitView({ x: 0, y: 0, w: 10, h: 10 }, 1000, 1000).zoom, 1.25);

  const shown = { x: 0, y: 0, zoom: 1 };
  assert.equal(revealView(shown, { x: 100, y: 100, w: 50, h: 50 }, 800, 600), shown);
  assert.deepEqual(revealView(shown, { x: 900, y: 100, w: 50, h: 50 }, 800, 600), { x: -214, y: 0, zoom: 1 });
  assert.deepEqual(rectFromPoints(10, 10, 4, 30), { x: 4, y: 10, w: 6, h: 20 });
});

test('canvas: 두 손가락 — 잡은 곳이 손가락 가운데를 따라오고, 벌린 만큼 확대, 범위 안', () => {
  const view = { x: 40, y: -30, zoom: 0.5 };
  const from = [{ x: 100, y: 200 }, { x: 300, y: 200 }];
  // 같이 옮기면 이동만
  assert.deepEqual(pinchView(view, from, [{ x: 130, y: 190 }, { x: 330, y: 190 }]), { x: 70, y: -40, zoom: 0.5 });
  // 두 배로 벌리며 가운데가 (200, 200) → (260, 240)
  const to = [{ x: 60, y: 240 }, { x: 460, y: 240 }];
  const next = pinchView(view, from, to);
  assert.equal(next.zoom, 1);
  assert.deepEqual(toWorld(next, 260, 240), toWorld(view, 200, 200));
  // 한계에서도 잡은 곳은 따라온다
  const far = pinchView(view, from, [{ x: 0, y: 200 }, { x: 4000, y: 200 }], { min: 0.1, max: 2 });
  assert.equal(far.zoom, 2);
  assert.deepEqual(toWorld(far, 2000, 200), toWorld(view, 200, 200));
  // 두 손가락이 같은 점이어도 숫자가 깨지지 않는다
  const same = pinchView(view, [from[0], from[0]], [from[0], from[0]]);
  assert.ok([same.x, same.y, same.zoom].every(Number.isFinite));
});

test('history: 되돌린 뒤 바꾸면 앞으로의 단계를 버리고, 같은 열쇠는 한 단계로, 한도', () => {
  let state = startHistory('a');
  state = commitStep(state, 'b', '둘');
  state = commitStep(state, 'c', '셋');
  assert.equal(commitStep(state, 'c', '같은 값'), state);
  state = commitStep(moveToStep(state, 1), 'd', '넷');
  assert.deepEqual(state.steps.map((step) => step.value), ['a', 'b', 'd']);
  assert.equal(moveToStep(state, 9), state);

  state = commitStep(state, 'e', '크기', { merge: 'size' });
  state = commitStep(state, 'f', '크기', { merge: 'size' });
  assert.deepEqual(state.steps.map((step) => step.value), ['a', 'b', 'd', 'f']);
  state = commitStep(sealStep(state), 'g', '크기', { merge: 'size' });
  assert.equal(state.steps.length, 5);

  for (let i = 0; i < 10; i += 1) state = commitStep(state, i, '많이', { limit: 4 });
  assert.equal(state.steps.length, 5);
  assert.equal(state.index, 4);
  assert.equal(state.steps[4].value, 9);
});
