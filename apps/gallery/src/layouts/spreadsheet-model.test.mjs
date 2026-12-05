// node --test apps/gallery/src/layouts/spreadsheet-model.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  blankSheet,
  colIndex,
  colName,
  currentRegion,
  demoSheet,
  display,
  evaluator,
  insert,
  key,
  literal,
  parseRange,
  parseTSV,
  remove,
  setCells,
  shiftFormula,
  sortRange,
  toTSV,
} from './spreadsheet-model.ts';

const sheetOf = (cells, rows = 10, cols = 6) => setCells(blankSheet(rows, cols), cells);
const show = (sheet, ref) => {
  const { r, c } = parseRange(ref) && { r: parseRange(ref).r1, c: parseRange(ref).c1 };
  return display(evaluator(sheet).at(r, c));
};

test('열 이름: A · Z · AA · AZ', () => {
  assert.equal(colName(0), 'A');
  assert.equal(colName(25), 'Z');
  assert.equal(colName(26), 'AA');
  assert.equal(colName(51), 'AZ');
  assert.equal(colIndex('AA'), 26);
  assert.deepEqual(parseRange('c5:a1'), { r1: 0, c1: 0, r2: 4, c2: 2 });
});

test('입력 글자 → 값: 쉼표 숫자 · 퍼센트 · 글자', () => {
  assert.equal(literal('1,200'), 1200);
  assert.equal(literal('-3.5'), -3.5);
  assert.equal(literal('15%'), 0.15);
  assert.equal(literal('12,34'), '12,34');
  assert.equal(literal('무선 키보드'), '무선 키보드');
  assert.equal(literal(''), null);
});

test('수식: 사칙 · 우선순위 · 함수 · 범위 · 글자 잇기 · IF', () => {
  const sheet = sheetOf({ [key(0, 0)]: '1', [key(1, 0)]: '2', [key(2, 0)]: '3', [key(3, 0)]: '메모', [key(0, 1)]: '=A1+A2*A3', [key(1, 1)]: '=(A1+A2)*A3' });
  assert.equal(show(sheet, 'B1'), '7');
  assert.equal(show(sheet, 'B2'), '9');
  const more = setCells(sheet, {
    [key(2, 1)]: '=SUM(A1:A4)',
    [key(3, 1)]: '=AVERAGE(A1:A3)',
    [key(4, 1)]: '=MAX(A1:A3)-MIN(A1:A3)',
    [key(5, 1)]: '=COUNT(A1:A4)',
    [key(6, 1)]: '="합계 "&SUM(A1:A3)',
    [key(7, 1)]: '=IF(A3>2, "많음", "적음")',
    [key(8, 1)]: '=ROUND(10/3, 2)',
    [key(0, 2)]: '=1/0',
    [key(1, 2)]: '=COUNT(C1, A1:A2)&"/"&COUNTA(C1, A1:A2)',
  });
  assert.equal(show(more, 'B3'), '6');
  assert.equal(show(more, 'B4'), '2');
  assert.equal(show(more, 'B5'), '2');
  assert.equal(show(more, 'B6'), '3');
  assert.equal(show(more, 'B7'), '합계 6');
  assert.equal(show(more, 'B8'), '많음');
  assert.equal(show(more, 'B9'), '3.33');
  assert.equal(show(more, 'C2'), '2/3', 'COUNT는 숫자만, COUNTA는 오류도 센다');
});

test('오류: 0으로 나누기 · 글자 계산 · 모르는 함수 · 문법 · 순환 · 시트 밖', () => {
  const sheet = sheetOf({
    [key(0, 0)]: '글자',
    [key(0, 1)]: '=1/0',
    [key(1, 1)]: '=A1*2',
    [key(2, 1)]: '=FOO(1)',
    [key(3, 1)]: '=1+*2',
    [key(4, 1)]: '=B6',
    [key(5, 1)]: '=B5',
    [key(6, 1)]: '=Z99',
    [key(7, 1)]: '=B1+1',
  });
  assert.equal(show(sheet, 'B1'), '#DIV/0!');
  assert.equal(show(sheet, 'B2'), '#VALUE!');
  assert.equal(show(sheet, 'B3'), '#NAME?');
  assert.equal(show(sheet, 'B4'), '#ERROR!');
  assert.equal(show(sheet, 'B5'), '#CIRC!');
  assert.equal(show(sheet, 'B7'), '#REF!');
  assert.equal(show(sheet, 'B8'), '#DIV/0!', '오류는 참조한 쪽으로 번진다');
});

test('참조 밀기: 상대만, $는 고정, 글자 안은 그대로, 밖으로 나가면 #REF!', () => {
  assert.equal(shiftFormula('=A1+$B$2+C$3+$D4', 2, 1), '=B3+$B$2+D$3+$D6');
  assert.equal(shiftFormula('=SUM(A1:A5)', 1, 0), '=SUM(A2:A6)');
  assert.equal(shiftFormula('="A1"&A1', 1, 0), '="A1"&A2');
  assert.equal(shiftFormula('=A1', -1, 0), '=#REF!');
  assert.equal(shiftFormula('메모', 1, 1), '메모');
});

test('행 넣기 · 지우기: 참조가 따라가고, 지운 칸은 #REF!, 범위는 줄어든다', () => {
  const sheet = sheetOf({ [key(0, 0)]: '1', [key(1, 0)]: '2', [key(2, 0)]: '3', [key(4, 0)]: '=SUM(A1:A3)', [key(4, 1)]: '=A2*10' });
  const inserted = insert(sheet, 'row', 1);
  assert.equal(inserted.rows, 11);
  assert.equal(inserted.cells[key(5, 0)], '=SUM(A1:A4)');
  assert.equal(inserted.cells[key(5, 1)], '=A3*10');
  assert.equal(inserted.cells[key(2, 0)], '2');
  const removed = remove(sheet, 'row', 1);
  assert.equal(removed.cells[key(3, 0)], '=SUM(A1:A2)');
  assert.equal(removed.cells[key(3, 1)], '=#REF!*10');
  assert.equal(show(removed, 'A4'), '4');
  const cols = insert(sheet, 'col', 0);
  assert.equal(cols.cells[key(4, 1)], '=SUM(B1:B3)');
  assert.equal(cols.widths.length, 7);
});

test('덩어리 · 정렬: 빈 줄에서 멈추고, 행 수식이 같이 움직인다', () => {
  const sheet = demoSheet();
  const region = currentRegion(sheet, 3, 2);
  assert.deepEqual(region, { r1: 0, c1: 0, r2: 12, c2: 8 });
  const sorted = sortRange(sheet, region, 5, 'desc', true);
  const calc = evaluator(sorted);
  assert.equal(sorted.cells[key(0, 0)], '품목', '머리 행은 그대로');
  const totals = Array.from({ length: 12 }, (_, i) => calc.at(i + 1, 5));
  assert.deepEqual(totals, [...totals].sort((a, b) => b - a));
  const top = sorted.cells[key(1, 0)];
  assert.equal(top, '무선 마우스');
  assert.equal(sorted.cells[key(1, 5)], '=SUM(C2:E2)');
  assert.equal(display(calc.at(14, 5)), display(evaluator(sheet).at(14, 5)), '아래 합계는 그대로');
});

test('TSV: 탭 · 줄 · 따옴표 칸', () => {
  assert.deepEqual(parseTSV('a\tb\n1\t2\n'), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(parseTSV('"x\ty"\t"줄\n바꿈"'), [['x\ty', '줄\n바꿈']]);
  assert.equal(toTSV([['x\ty', '보통'], ['say "hi"', '']]), '"x\ty"\t보통\n"say ""hi"""\t');
  assert.deepEqual(parseTSV(toTSV([['a', 'b\nc']])), [['a', 'b\nc']]);
});

test('데모: 목표가 빈 줄은 #DIV/0!, 합계 줄은 숫자', () => {
  const sheet = demoSheet();
  const calc = evaluator(sheet);
  assert.equal(display(calc.at(10, 8)), '#DIV/0!');
  assert.equal(typeof calc.at(14, 5), 'number');
  assert.equal(calc.at(3, 10), 11, 'COUNT는 오류 칸을 건너뛴다');
});
