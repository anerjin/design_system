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
  retime,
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
  // 슬라이더는 처음 디자인에서 매번 계산한다 — 2400 → 1600은 몇 번에 나눠 가도 같다
  const direct = setTotal(design, 1600);
  assert.deepEqual(layerOf(direct, 'eyes').motion, { preset: 'blink', delay: 1100, duration: 300, easing: 'inout' });
  assert.deepEqual(setTotal(design, 1000).layers.length, design.layers.length);
  const slower = setTotal(design, 4800);
  assert.equal(slower.total, 4800);
  assert.equal(layerOf(slower, 'eyes').motion.delay, 3200);
  assert.equal(setTotal(design, 99999).total, 8000);
  assert.equal(makeMotion('float', 1000).duration, 1000);
});

test('retime — 끌지 않는 쪽 끝은 그대로, 한 바퀴 밖으로 나가지 않는다', () => {
  const blink = { preset: 'blink', delay: 1600, duration: 400, easing: 'inout' };
  assert.deepEqual(retime(blink, 'end', 600, 2400), { ...blink, duration: 800 });
  assert.deepEqual(retime(blink, 'end', -5000, 2400), { ...blink, duration: 200 });
  assert.deepEqual(retime(blink, 'start', 50, 2400), { ...blink, delay: 1700, duration: 300 });
  assert.deepEqual(retime(blink, 'start', 900, 2400), { ...blink, delay: 1800, duration: 200 });
  assert.deepEqual(retime(blink, 'start', -9000, 2400), { ...blink, delay: 0, duration: 2000 });
  assert.deepEqual(retime(blink, 'move', 900, 2400), { ...blink, delay: 2000 });
  assert.deepEqual(retime(blink, 'move', -40, 2400), blink);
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
  // 선 · 눈 색과 밝은 색은 톤 · 두 색 스타일에서 그대로 — 눈이 몸 색에 묻히지 않는다
  for (const art of ARTS) {
    const ink = art.palette.at(-1).color;
    assert.equal(applyStyle(fromArt(art), 'duo').palette.at(-1).color, ink, art.id);
    assert.equal(shiftTone(art.palette, 'warm').at(-1).color, ink, art.id);
  }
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
  assert.equal(applyRequest(design, '온라인 쇼핑몰에 쓸 거예요').design.style, 'flat');
});

test('applyStyle — 선 스타일은 면을 비우고 선으로', () => {
  const line = applyStyle(firstDesign(), 'line');
  const body = layerOf(line, 'body').shapes[0];
  assert.equal(body.fill, 'none');
  assert.equal(body.stroke, 'ink');
});

test('toSvg — 움직임은 @keyframes로, 묶음은 g 안에, 규칙은 뿌리 id 아래에만, 멈춘 그림에는 style이 없다', () => {
  const design = firstDesign();
  const svg = toSvg(design);
  const root = svg.match(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" id="(cat-[0-9a-f]{6})" viewBox="0 0 240 240"/)?.[1];
  assert.ok(root, svg.slice(0, 120));
  assert.ok(svg.includes(`@keyframes ${root}-l-eyes {`));
  assert.ok(svg.includes(`#${root} .l-eyes { transform-box: fill-box;`));
  assert.ok(svg.includes(`animation: ${root}-l-eyes 2400ms linear infinite both;`));
  assert.ok(svg.includes(`@media (prefers-reduced-motion: reduce) { #${root} * { animation: none !important; } }`));
  assert.ok(svg.includes(`<g id="${root}-cat" class="l-cat">\n    <g id="${root}-tail"`));
  assert.equal((svg.match(/<g /g) ?? []).length, design.layers.length);
  // 다른 디자인은 다른 뿌리 id — 한 페이지에 둘을 붙여 넣어도 겹치지 않는다
  assert.notEqual(toSvg(recolor(design, 'main', '#123456')).match(/id="([^"]+)"/)[1], root);
  const still = toSvg(design, { animated: false });
  assert.doesNotMatch(still, /<style>/);
  assert.doesNotMatch(toSvg(updateLayer(design, 'cat', (layer) => ({ ...layer, hidden: true }))), /-eyes"/);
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
