// node --test apps/gallery/src/layouts/calendar-app-model.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  applyPlacement,
  monthGrid,
  occurrencesIn,
  periodTitle,
  shiftAnchor,
  skipOne,
  spanLabel,
  startsOn,
  timeLabel,
} from './calendar-app-model.ts';

const event = (extra = {}) => ({
  id: 'e',
  title: '회의',
  source: 'work',
  date: '2026-12-01',
  allDay: false,
  days: 1,
  start: 600,
  end: 660,
  repeat: 'none',
  until: null,
  skip: [],
  place: '',
  note: '',
  ...extra,
});
const ALL = new Set(['mine', 'work', 'family', 'holiday']);

test('monthGrid: 1일이 든 주의 일요일부터 42칸', () => {
  const grid = monthGrid('2026-12-05');
  assert.equal(grid.length, 42);
  assert.equal(grid[0], '2026-11-29');
  assert.equal(grid[2], '2026-12-01');
});

test('shiftAnchor: 달을 넘길 때 없는 날은 그 달 마지막 날로', () => {
  assert.equal(shiftAnchor('month', '2026-01-31', 1), '2026-02-28');
  assert.equal(shiftAnchor('week', '2026-12-05', -1), '2026-11-28');
  assert.equal(shiftAnchor('day', '2026-12-31', 1), '2027-01-01');
});

test('periodTitle: 주는 달이 바뀌면 달을 붙인다', () => {
  assert.equal(periodTitle('week', '2026-12-05'), '2026년 11월 29일 – 12월 5일');
  assert.equal(periodTitle('month', '2026-12-05'), '2026년 12월');
});

test('startsOn: 반복 규칙 · 끝 · 뺀 날', () => {
  const weekdays = event({ repeat: 'weekdays', skip: ['2026-12-03'], until: '2026-12-10' });
  assert.equal(startsOn(weekdays, '2026-12-02'), true);
  assert.equal(startsOn(weekdays, '2026-12-03'), false); // 뺀 날
  assert.equal(startsOn(weekdays, '2026-12-05'), false); // 토요일
  assert.equal(startsOn(weekdays, '2026-12-11'), false); // 끝난 뒤
  assert.equal(startsOn(weekdays, '2026-11-30'), false); // 시작 전
  assert.equal(startsOn(event({ repeat: 'weekly' }), '2026-12-08'), true);
  assert.equal(startsOn(event({ repeat: 'monthly' }), '2027-01-01'), true);
});

test('occurrencesIn: 여러 날 일정은 날마다 조각, 숨긴 캘린더는 빠진다', () => {
  const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
  const trip = event({ id: 't', allDay: true, days: 3, date: '2026-12-02' });
  const map = occurrencesIn([trip, event({ id: 'h', source: 'holiday' })], days, ALL);
  assert.deepEqual(
    days.map((d) =>
      map
        .get(d)
        .map((o) => `${o.event.id}${o.first ? '<' : ''}${o.last ? '>' : ''}`)
        .join(','),
    ),
    ['h<>', 't<', 't', 't>'],
  );
  const hidden = occurrencesIn([event({ source: 'holiday' })], days, new Set(['work']));
  assert.equal(hidden.get('2026-12-01').length, 0);
});

test('applyPlacement: 반복 하나만 · 전체 · 반복 없음', () => {
  let n = 0;
  const id = () => `new-${++n}`;
  const series = event({ repeat: 'daily', until: '2026-12-20' });
  const one = applyPlacement(series, '2026-12-03', { date: '2026-12-04', start: 720, end: 780 }, 'one', id);
  assert.deepEqual(one.update.skip, ['2026-12-03']);
  assert.equal(one.add.date, '2026-12-04');
  assert.equal(one.add.repeat, 'none');
  assert.equal(one.add.start, 720);
  const all = applyPlacement(series, '2026-12-03', { date: '2026-12-05', start: 540, end: 600 }, 'all', id);
  assert.equal(all.update.date, '2026-12-03');
  assert.equal(all.update.until, '2026-12-22');
  assert.equal(all.add, undefined);
  const single = applyPlacement(event(), '2026-12-01', { date: '2026-12-02', start: 0, end: 60 }, 'one', id);
  assert.equal(single.update.date, '2026-12-02');
  assert.equal(single.add, undefined);
  assert.equal(skipOne(event(), '2026-12-01'), null);
  assert.deepEqual(skipOne(series, '2026-12-02').skip, ['2026-12-02']);
});

test('timeLabel · spanLabel', () => {
  assert.equal(timeLabel(0), '오전 12:00');
  assert.equal(timeLabel(13 * 60 + 5), '오후 1:05');
  assert.equal(spanLabel({ allDay: false, days: 1, start: 600, end: 690 }), '오전 10:00 – 11:30');
  assert.equal(spanLabel({ allDay: false, days: 1, start: 690, end: 780 }), '오전 11:30 – 오후 1:00');
  assert.equal(spanLabel({ allDay: true, days: 3, start: 0, end: 0 }, '2026-12-24'), '12월 24일 (목) – 12월 26일 (토)');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});
