// node --test apps/gallery/src/layouts/svg-studio-model.test.mjs  (Node 22.18+ strips TypeScript types on import)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTS, artOf, firstDesign, fromArt, generate, pickArts } from './svg-studio-art.ts';
import {
  applyRequest,
  applyStyle,
  depthOf,
  fitMotion,
  hexToHsl,
  hslToHex,
  isHiddenIn,
  layerOf,
  layerRows,
  makeMotion,
  motionFrames,
  recolor,
  setMotion,
  setTotal,
  shiftTone,
  slotsOf,
  toSvg,
  updateLayer,
} from './svg-studio-model.ts';

test('밑그림은 모두 견본에 있는 색만 쓰고, 묶음은 있는 레이어를 가리킨다', () => {
  for (const art of ARTS) {
    const slots = new Set(art.palette.map((swatch) => swatch.slot));
    assert.equal(art.palette.at(-1).slot, 'ink', `${art.id}: ink가 마지막`);
    const ids = new Set(art.layers.map((layer) => layer.id));
    assert.equal(ids.size, art.layers.length, `${art.id}: 레이어 id가 겹친다`);
    for (const layer of art.layers) {
      for (const slot of slotsOf(layer)) assert.ok(slots.has(slot), `${art.id}/${layer.id}: ${slot}`);
      if (layer.parent) assert.ok(ids.has(layer.parent), `${art.id}/${layer.id}: 묶음 ${layer.parent}`);
      if (layer.motion) assert.ok(layer.motion.delay + layer.motion.duration <= art.total, `${art.id}/${layer.id}: 한 바퀴를 넘는다`);
    }
  }
});

test('motionFrames — 한 바퀴 안의 자리로 옮기고, 시작 전 · 끝난 뒤에는 멈춘다', () => {
  const frames = motionFrames({ preset: 'blink', delay: 1000, duration: 400, easing: 'inout' }, 2000);
  assert.deepEqual(
    frames.map((frame) => frame.offset),
    [0, 0.5, 0.6, 0.7, 1],
  );
  assert.equal(frames[0].props.transform, 'scaleY(1)');
  assert.equal(frames.at(-1).easing, 'linear');
  for (let i = 1; i < frames.length; i += 1) assert.ok(frames[i].offset >= frames[i - 1].offset);

  const full = motionFrames({ preset: 'spin', delay: 0, duration: 2400, easing: 'linear' }, 2400);
  assert.deepEqual(
    full.map((frame) => frame.offset),
    [0, 1],
  );
});

test('fitMotion · setTotal — 움직임이 한 바퀴를 넘지 않는다', () => {
  assert.deepEqual(fitMotion({ preset: 'float', delay: 2900, duration: 1000, easing: 'inout' }, 3000), { preset: 'float', delay: 2000, duration: 1000, easing: 'inout' });
  assert.equal(fitMotion({ preset: 'float', delay: 0, duration: 50, easing: 'inout' }, 3000).duration, 200);

  const design = firstDesign();
  const slower = setTotal(design, 4800);
  assert.equal(slower.total, 4800);
  assert.equal(layerOf(slower, 'eyes').motion.delay, 3200);
  assert.equal(setTotal(design, 99999).total, 8000);
  assert.equal(makeMotion('float', 1000).duration, 1000);
});

test('묶음 — 줄 순서 · 깊이 · 숨긴 묶음', () => {
  const design = firstDesign();
  const rows = layerRows(design).map(({ layer, depth }) => `${depth}:${layer.id}`);
  assert.deepEqual(rows, ['0:cat', '1:head', '2:eyes', '1:body', '1:tail', '0:shadow']);
  assert.equal(depthOf(design, layerOf(design, 'eyes')), 2);
  const hidden = updateLayer(design, 'cat', (layer) => ({ ...layer, hidden: true }));
  assert.ok(isHiddenIn(hidden, layerOf(hidden, 'eyes')));
  assert.ok(!isHiddenIn(hidden, layerOf(hidden, 'shadow')));
});

test('색 — hex ↔ hsl, 톤 바꾸기는 회색을 두고, 견본 고치기는 소문자', () => {
  for (const hex of ['#f2a65a', '#1f6feb', '#3b2f2f', '#ffffff']) assert.equal(hslToHex(...hexToHsl(hex)), hex);
  const design = firstDesign();
  const warm = shiftTone(design.palette, 'cool');
  assert.notEqual(warm[0].color, design.palette[0].color);
  const white = [{ slot: 'w', label: '흰색', color: '#ffffff' }];
  assert.deepEqual(shiftTone(white, 'cool'), white);
  assert.equal(recolor(design, 'main', '#ABCDEF').palette[0].color, '#abcdef');
});

test('applyRequest — 깜빡임은 눈에, 통통은 전체 묶음에, 멈춰는 모두 뺀다', () => {
  const design = setMotion(firstDesign(), 'eyes', null);
  const blink = applyRequest(design, '눈을 깜빡이게 해 줘');
  assert.equal(layerOf(blink.design, 'eyes').motion.preset, 'blink');
  assert.equal(blink.changes.length, 1);

  const bounce = applyRequest(design, '통통 튀게 하고 색은 따뜻하게');
  assert.equal(layerOf(bounce.design, 'cat').motion.preset, 'bounce');
  assert.equal(bounce.changes.length, 2);

  const still = applyRequest(design, '움직임은 멈춰 줘');
  assert.ok(still.design.layers.every((layer) => layer.motion === null));

  assert.deepEqual(applyRequest(design, '새로운 느낌으로 다시').changes, []);
});

test('applyStyle — 선 스타일은 면을 비우고 선으로', () => {
  const line = applyStyle(firstDesign(), 'line');
  const body = layerOf(line, 'body').shapes[0];
  assert.equal(body.fill, 'none');
  assert.equal(body.stroke, 'ink');
});

test('toSvg — 움직임은 @keyframes로, 묶음은 g 안에, 멈춘 그림에는 style이 없다', () => {
  const design = firstDesign();
  const svg = toSvg(design);
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 240 240"/);
  assert.match(svg, /@keyframes l-eyes/);
  assert.match(svg, /prefers-reduced-motion/);
  assert.match(svg, /<g id="cat" class="l-cat">\n {4}<g id="tail"/);
  assert.equal((svg.match(/<g /g) ?? []).length, design.layers.length);
  const still = toSvg(design, { animated: false });
  assert.doesNotMatch(still, /<style>/);
  assert.doesNotMatch(toSvg(updateLayer(design, 'cat', (layer) => ({ ...layer, hidden: true }))), /id="eyes"/);
  const escaped = toSvg({ ...design, title: '<b>"고양이"</b>' });
  assert.match(escaped, /aria-label="&lt;b&gt;&quot;고양이&quot;&lt;\/b&gt;"/);
});

test('generate — 낱말이 맞은 밑그림이 먼저, 시안 셋은 색이 다르다', () => {
  assert.equal(pickArts('logo', '로켓 아이콘 만들어 줘', 0)[0].id, 'rocket');
  assert.equal(pickArts('logo', '깔끔한 로고', 1)[0].kind, 'logo');
  const designs = generate({ kind: 'character', style: 'flat', prompt: '카페 마스코트 고양이', seed: 3 });
  assert.equal(designs.length, 3);
  assert.equal(designs[0].base, 'cat');
  assert.equal(designs[1].base, 'cat');
  assert.notEqual(designs[0].palette[0].color, designs[1].palette[0].color);
  const tinted = generate({ kind: 'logo', style: 'flat', prompt: '로고', accent: '#22aa44', seed: 0 });
  assert.notEqual(tinted[0].palette[0].color, fromArt(artOf(tinted[0].base)).palette[0].color);
  const blink = generate({ kind: 'character', style: 'line', prompt: '몽글이가 통통 튀게', seed: 0 });
  assert.equal(blink[0].style, 'line');
  assert.equal(layerOf(blink[0], 'blob').motion.preset, 'bounce');
});
