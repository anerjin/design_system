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
