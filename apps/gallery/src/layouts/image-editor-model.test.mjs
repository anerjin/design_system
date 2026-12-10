// node --test apps/gallery/src/layouts/image-editor-model.test.mjs  (Node 22.18+ strips TypeScript types on import)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FILTERS, IDENTITY, NO_ADJUST, applyMatrix, gradeMatrix, isPlain, multiply } from './image-editor-color.ts';
import {
  addLayer,
  addPoint,
  addStroke,
  beforePicture,
  brushTarget,
  cropPicture,
  duplicateLayer,
  eraseTarget,
  fitRatio,
  flipLayer,
  gradeTarget,
  hitLayer,
  imageLayer,
  importRect,
  layerName,
  layerOf,
  layerScale,
  layerTitle,
  lineEnds,
  moveLayer,
  paintLayer,
  paintedRect,
  patchLayer,
  ratioValue,
  removeLayer,
  resizeCrop,
  shapeLayer,
  textLayer,
  toLayer,
  turnLayer,
  wrapText,
} from './image-editor-model.ts';

let n = 0;
const newId = (prefix) => `${prefix}-t${(n += 1)}`;
const STYLE = { color: 'red', fill: true, stroke: 4 };
const TEXT = { size: 20, color: 'red', bold: false, align: 'left' };
const photo = imageLayer('photo', '사진', 'lake', 400, 200);
const picture = (...layers) => ({ w: 400, h: 200, layers: [photo, ...layers] });
const ids = (value) => value.layers.map((layer) => layer.id);
const near = (actual, expected) => actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-6, `${actual} ≠ ${expected}`));
const pixel = (rgb, matrix) => {
  const data = new Uint8ClampedArray([...rgb, 200]);
  applyMatrix(data, matrix);
  return [...data];
};

test('색: 손대지 않으면 그대로, 순서대로 곱하고 투명도는 지킨다', () => {
  assert.ok(isPlain(gradeMatrix(NO_ADJUST, 'none', 100)));
  assert.ok(isPlain(gradeMatrix(NO_ADJUST, 'noir', 0)));
  assert.deepEqual(pixel([10, 120, 250], IDENTITY), [10, 120, 250, 200]);
  const twice = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0];
  const lift = [1, 0, 0, 0.1, 0, 1, 0, 0.1, 0, 0, 1, 0.1];
  near(multiply(twice, lift).filter((_, i) => i % 4 === 3), [0.2, 0.2, 0.2]);
  near(multiply(lift, twice).filter((_, i) => i % 4 === 3), [0.1, 0.1, 0.1]);
});

test('색: 밝기 · 대비 · 채도 · 색온도가 이름대로 움직인다', () => {
  const grade = (patch) => pixel([100, 120, 140], gradeMatrix({ ...NO_ADJUST, ...patch }, 'none', 100));
  assert.ok(grade({ brightness: 40 })[0] > 100 && grade({ brightness: -40 })[0] < 100);
  const spread = (patch) => {
    const matrix = gradeMatrix({ ...NO_ADJUST, ...patch }, 'none', 100);
    return pixel([200, 200, 200], matrix)[0] - pixel([60, 60, 60], matrix)[0];
  };
  assert.ok(spread({ contrast: 50 }) > 140 && spread({ contrast: -50 }) < 140);
  const [r, g, b] = grade({ saturation: -100 });
  assert.ok(r === g && g === b);
  const warm = grade({ temperature: 80 });
  assert.ok(warm[0] > 100 && warm[2] < 140);
  // 회색은 채도를 올려도 회색
  assert.deepEqual(pixel([90, 90, 90], gradeMatrix({ ...NO_ADJUST, saturation: 100 }, 'none', 100)), [90, 90, 90, 200]);
});

test('필터: 흑백은 회색, 세기는 원본과 필터 사이', () => {
  for (const id of ['mono', 'noir']) {
    const [r, g, b] = pixel([30, 160, 220], gradeMatrix(NO_ADJUST, id, 100));
    assert.ok(Math.abs(r - g) <= 1 && Math.abs(g - b) <= 1, id);
  }
  const at = (amount) => pixel([30, 160, 220], gradeMatrix(NO_ADJUST, 'mono', amount))[0];
  assert.ok(at(0) < at(50) && at(50) < at(100));
  assert.equal(new Set(FILTERS.map((item) => item.id)).size, FILTERS.length);
});

test('레이어: 고른 것 위에 넣기 · 복제 · 순서 · 지우면 바로 아래를 고른다', () => {
  const a = shapeLayer('a', '사각형', 'rect', [0, 0], [10, 10], STYLE);
  const b = shapeLayer('b', '원', 'ellipse', [0, 0], [10, 10], STYLE);
  let next = addLayer(picture(a), b, 'photo');
  assert.deepEqual(ids(next), ['photo', 'b', 'a']);
  assert.deepEqual(ids(moveLayer(next, 'b', 2)), ['photo', 'a', 'b']);
  assert.equal(moveLayer(next, 'b', 1), next);
  assert.deepEqual(ids(moveLayer(next, 'a', -3)), ['a', 'photo', 'b']);

  const locked = patchLayer(next, 'a', { locked: true });
  const copy = duplicateLayer(locked, 'a', newId);
  assert.equal(layerOf(copy.picture, copy.id).name, '사각형 2');
  assert.equal(layerOf(copy.picture, copy.id).locked, false);
  assert.deepEqual(ids(copy.picture).slice(-2), ['a', copy.id]);

  assert.equal(removeLayer(next, 'a').next, 'b');
  next = removeLayer(next, 'photo');
  assert.equal(next.next, 'b');
  assert.equal(removeLayer({ w: 1, h: 1, layers: [a] }, 'a').next, null);
  assert.equal(layerName(picture(a), '사각형'), '사각형 2');
  assert.equal(layerTitle(textLayer('t', photo, '첫 줄\n둘째', TEXT)), '첫 줄');
  assert.equal(layerTitle(textLayer('t', photo, '  ', TEXT)), '빈 글');
});

test('돌리기: 배경 사진은 그림도 함께 돌고 네 번이면 제자리, 얹은 그림은 가운데를 지킨다', () => {
  const sticker = { ...imageLayer('s', '스티커', 'x', 100, 40), x: 50, y: 60 };
  const once = turnLayer(picture(sticker), 'photo');
  assert.deepEqual([once.w, once.h], [200, 400]);
  assert.deepEqual([layerOf(once, 'photo').w, layerOf(once, 'photo').h], [200, 400]);
  const around = [1, 2, 3, 4].reduce((value) => turnLayer(value, 'photo'), picture(sticker));
  assert.deepEqual(around, picture(sticker));

  const turned = layerOf(turnLayer(picture(sticker), 's'), 's');
  near([turned.x + turned.w / 2, turned.y + turned.h / 2, turned.w, turned.h], [100, 80, 40, 100]);
  assert.equal(turnLayer(picture(shapeLayer('a', '선', 'line', [0, 0], [1, 1], STYLE)), 'a').layers.length, 2);
});

test('레이어 안 좌표: 옮기고 키우고 돌리고 뒤집어도 같은 픽셀을 가리킨다', () => {
  near(toLayer(photo, 30, 50), [30, 50]);
  near(toLayer({ ...photo, x: 100, y: 10, w: 200, h: 100 }, 150, 35), [100, 50]);
  // 시계 방향으로 한 번 돌리면 왼쪽 위 픽셀은 오른쪽 위에 있다
  const turned = layerOf(turnLayer(picture(), 'photo'), 'photo');
  near(toLayer(turned, 200, 0), [0, 0]);
  near(toLayer(turned, 0, 400), [400, 200]);
  assert.equal(layerScale(turned), 1);
  near(toLayer(layerOf(flipLayer(picture(), 'photo'), 'photo'), 400, 0), [0, 0]);
  // 뒤집은 뒤 돌려도 보이는 대로 시계 방향
  const both = layerOf(turnLayer(flipLayer(picture(), 'photo'), 'photo'), 'photo');
  near(toLayer(both, 200, 400), [0, 0]);
});

test('붓과 지우개: 칠할 곳 · 지울 수 없는 까닭 · 칠한 상자', () => {
  const paint = paintLayer('p', '붓', { w: 400, h: 200 });
  const stroke = { erase: false, color: 'red', size: 10, points: [[20, 20], [60, 20]] };
  const drawn = addStroke(picture(paint), 'p', stroke);
  assert.equal(brushTarget(drawn, 'p').strokes.length, 1);
  assert.equal(brushTarget(drawn, 'photo'), null);
  assert.equal(brushTarget(patchLayer(drawn, 'p', { locked: true }), 'p'), null);
  assert.deepEqual(paintedRect(layerOf(drawn, 'p')), { x: 15, y: 15, w: 50, h: 10 });
  assert.equal(paintedRect(paint), null);

  assert.equal(eraseTarget(drawn, 'photo').layer.id, 'photo');
  assert.match(eraseTarget(drawn, null).problem, /골라/);
  assert.match(eraseTarget(patchLayer(drawn, 'photo', { locked: true }), 'photo').problem, /잠긴/);
  assert.match(eraseTarget(picture(textLayer('t', photo, '글', TEXT)), 't').problem, /글과 도형/);
  assert.equal(addPoint([[0, 0]], [1, 0], 2).length, 1);
  assert.equal(addPoint([[0, 0]], [3, 0], 2).length, 2);
});

test('누른 곳: 위에서부터, 숨김 · 잠금은 지나치고, 빈 도형은 테두리만', () => {
  const ring = shapeLayer('ring', '원', 'ellipse', [100, 50], [200, 150], { ...STYLE, fill: false });
  const frame = shapeLayer('frame', '사각형', 'rect', [220, 20], [320, 120], { ...STYLE, fill: false });
  const line = shapeLayer('line', '선', 'line', [20, 180], [80, 120], STYLE);
  const paint = { ...paintLayer('p', '붓', { w: 400, h: 200 }), strokes: [{ erase: false, color: 'red', size: 8, points: [[350, 20], [350, 100]] }] };
  const all = picture(ring, frame, line, paint);
  const hit = (x, y, value = all) => hitLayer(value, x, y, 2)?.id ?? null;
  assert.equal(hit(100, 100), 'ring');
  assert.equal(hit(150, 100), 'photo');
  assert.equal(hit(220, 60), 'frame');
  assert.equal(hit(270, 70), 'photo');
  assert.equal(hit(50, 150), 'line');
  assert.equal(hit(25, 125), 'photo');
  assert.equal(hit(351, 60), 'p');
  assert.equal(hit(370, 60), 'photo');
  assert.equal(hit(50, 150, patchLayer(all, 'line', { hidden: true })), 'photo');
  assert.equal(hit(5, 5, patchLayer(all, 'photo', { locked: true })), null);
  assert.deepEqual(lineEnds(line), [[20, 180], [80, 120]]);
});

test('자르기: 비율 상자 · 손잡이는 그림 안에서 비율을 지킨다 · 자르면 레이어가 밀린다', () => {
  const frame = { w: 400, h: 200 };
  assert.deepEqual(fitRatio({ x: 0, y: 0, ...frame }, 1), { x: 100, y: 0, w: 200, h: 200 });
  assert.equal(ratioValue(frame, 'original'), 2);
  assert.equal(ratioValue(frame, 'free'), null);

  const start = { x: 100, y: 50, w: 100, h: 100 };
  const free = resizeCrop(start, 'nw', -500, -500, frame, null);
  assert.deepEqual(free, { x: 0, y: 0, w: 200, h: 150 });
  for (const handle of ['nw', 'ne', 'se', 'sw']) {
    const sign = [handle.includes('w') ? -1 : 1, handle.includes('n') ? -1 : 1];
    const crop = resizeCrop(start, handle, 900 * sign[0], 900 * sign[1], frame, 1);
    assert.ok(Math.abs(crop.w - crop.h) < 1e-9, handle);
    assert.ok(crop.x >= 0 && crop.y >= 0 && crop.x + crop.w <= 400 && crop.y + crop.h <= 200, handle);
  }

  const cut = cropPicture(picture(), { x: 100, y: 50, w: 100.4, h: 80 });
  assert.deepEqual([cut.w, cut.h, cut.layers[0].x, cut.layers[0].y, cut.layers[0].w], [100, 80, -100, -50, 400]);
  const same = picture();
  assert.equal(cropPicture(same, { x: 0, y: 0, w: 400, h: 200 }), same);
  // 밖으로 나간 상자도 그림 안에서 자른다
  const out = cropPicture(picture(), { x: 350, y: 0, w: 100, h: 100 });
  assert.deepEqual([out.w, out.layers[0].x], [100, -300]);
});

test('글: 낱말에서 줄을 나누고, 긴 낱말은 글자에서, 빈 줄은 지킨다', () => {
  const measure = (text) => text.length * 10;
  assert.deepEqual(wrapText('가나 다라 마바', 50, measure), ['가나 다라', '마바']);
  assert.deepEqual(wrapText('가나다라마바사', 30, measure), ['가나다', '라마바', '사']);
  assert.deepEqual(wrapText('가\n\n나', 100, measure), ['가', '', '나']);
  // 한 글자도 안 들어가는 폭이어도 끝난다
  assert.deepEqual(wrapText('가나', 5, measure), ['가', '나']);
});

test('들여오기 · 비교 · 보정할 그림', () => {
  assert.deepEqual(importRect({ w: 400, h: 200 }, 1000, 1000), { x: 120, y: 20, w: 160, h: 160 });
  assert.deepEqual(importRect({ w: 400, h: 200 }, 100, 50, [60, 60]), { x: 10, y: 35, w: 100, h: 50 });
  const edited = patchLayer(picture(textLayer('t', photo, '글', TEXT)), 'photo', { filter: 'mono', adjust: { ...NO_ADJUST, contrast: 20 }, opacity: 40 });
  const before = beforePicture(edited);
  assert.deepEqual(before, picture());
  assert.equal(gradeTarget(edited, 't').id, 'photo');
  assert.equal(gradeTarget({ w: 1, h: 1, layers: [] }, null), null);
});
