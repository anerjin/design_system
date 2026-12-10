// node --test apps/gallery/src/layouts/presentation-model.test.mjs  (Node 22.18+ strips TypeScript types on import)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SLIDE_H,
  SLIDE_W,
  TEMPLATES,
  alignElements,
  buildTemplate,
  distributeElements,
  duplicateSlide,
  insertSlide,
  moveSlide,
  pasteElements,
  patchSlide,
  removeSlide,
  reorderElements,
  shapeElement,
  showStart,
  shownSlides,
  slideTitle,
  talkSeconds,
} from './presentation-model.ts';
import { sampleDeck } from './presentation-data.ts';
import { changedSlide } from './presentation-model.ts';
import { resizeRect, roundRect, snapToRects } from '../shared/transform.ts';

let n = 0;
const newId = (prefix) => `${prefix}-t${(n += 1)}`;
const ids = (deck) => deck.slides.map((slide) => slide.id);
const box = (id, x, y, w = 100, h = 50) => shapeElement(id, { x, y, w, h }, 'rect');
const slideOf = (...elements) => ({ ...buildTemplate('blank', newId), elements });

test('예시 문서와 템플릿: id가 겹치지 않고 모든 개체가 슬라이드 안에 있다', () => {
  const deck = sampleDeck();
  const all = [...deck.slides, ...TEMPLATES.map((item) => buildTemplate(item.id, newId))];
  const keys = all.flatMap((slide) => [slide.id, ...slide.elements.map((element) => element.id)]);
  assert.equal(new Set(keys).size, keys.length);
  for (const element of all.flatMap((slide) => slide.elements)) {
    assert.ok(element.x >= 0 && element.y >= 0 && element.x + element.w <= SLIDE_W && element.y + element.h <= SLIDE_H, element.id);
  }
  // 글상자는 적어도 적힌 줄만큼 높다(줄 간격 1.3)
  for (const element of all.flatMap((slide) => slide.elements).filter((item) => item.kind === 'text' && !item.list)) {
    assert.ok(element.text.split('\n').length * element.size * 1.3 <= element.h + 1, `${element.text} ${element.h}`);
  }
  assert.equal(slideTitle(deck.slides[0]), '2027 상반기 제품 계획');
  // 큰 숫자가 있어도 맨 위 제목이 이름이다
  assert.equal(slideTitle(deck.slides[2]), '분기별 새 팀 가입');
  assert.equal(slideTitle(buildTemplate('blank', newId)), '');
});

test('되돌린 장 찾기: 보던 장이 먼저, 아니면 바뀐 장, 순서만 바뀌면 없음', () => {
  const deck = sampleDeck();
  const [first, second, third] = ids(deck);
  const edited = { ...deck, slides: deck.slides.map((slide) => (slide.id === second || slide.id === third ? { ...slide, notes: '고침' } : slide)) };
  assert.equal(changedSlide(edited, deck, third), third);
  assert.equal(changedSlide(edited, deck, first), second);
  assert.equal(changedSlide(removeSlide(deck, second).deck, deck, first), second);
  assert.equal(changedSlide(moveSlide(deck, first, 2), deck, second), null);
  assert.equal(changedSlide({ ...deck, mode: 'dark' }, deck, first), null);
});

test('슬라이드: 끼우기 · 복제 · 옮기기 · 지우기(마지막 한 장은 남는다)', () => {
  const deck = sampleDeck();
  const [first, second] = ids(deck);
  const added = insertSlide(deck, buildTemplate('body', newId), first);
  assert.equal(ids(added)[0], first);
  assert.equal(ids(added)[2], second);

  const copy = duplicateSlide(deck, first, newId);
  assert.equal(ids(copy.deck)[1], copy.id);
  assert.notEqual(copy.deck.slides[1].elements[0].id, deck.slides[0].elements[0].id);

  assert.equal(ids(moveSlide(deck, first, 2))[2], first);
  assert.equal(moveSlide(deck, first, -5), deck);

  const last = ids(deck).at(-1);
  assert.equal(removeSlide(deck, last).next, ids(deck).at(-2));
  assert.equal(removeSlide(deck, first).next, second);
  const one = { ...deck, slides: [deck.slides[0]] };
  assert.equal(removeSlide(one, first).deck, one);
});

test('발표: 숨긴 장은 빼고, 숨긴 장에서 시작하면 다음 보이는 장부터', () => {
  const deck = sampleDeck();
  assert.equal(shownSlides(deck).length, 7);
  const hidden = deck.slides.find((slide) => slide.hidden);
  assert.equal(shownSlides(deck)[showStart(deck, hidden.id)].id, deck.slides.at(-1).id);
  const lastHidden = patchSlide(deck, deck.slides.at(-1).id, () => ({ hidden: true }));
  assert.equal(showStart(lastHidden, deck.slides.at(-1).id), 5);
  assert.equal(talkSeconds('가'.repeat(330)), 60);
});

test('개체: 정렬(하나는 슬라이드에, 여럿은 서로에), 간격 같게, 순서', () => {
  const slide = slideOf(box('a', 0, 0), box('b', 130, 40), box('c', 600, 90));
  const xs = (next) => next.elements.map((element) => element.x);
  assert.equal(alignElements(slide, ['a'], 'right').elements[0].x, SLIDE_W - 100);
  assert.deepEqual(xs(alignElements(slide, ['a', 'b', 'c'], 'right')), [600, 600, 600]);
  assert.deepEqual(xs(distributeElements(slide, ['a', 'b', 'c'], 'x')), [0, 300, 600]);
  assert.equal(distributeElements(slide, ['a', 'b'], 'x'), slide);

  const order = (next) => next.elements.map((element) => element.id).join('');
  assert.equal(order(reorderElements(slide, ['a'], 'forward')), 'bac');
  assert.equal(order(reorderElements(slide, ['a', 'b'], 'forward')), 'cab');
  assert.equal(order(reorderElements(slide, ['a'], 'front')), 'bca');
  assert.equal(order(reorderElements(slide, ['c'], 'back')), 'cab');
  assert.equal(reorderElements(slide, ['c'], 'forward'), slide);
  // 이미 맞았으면 그대로 — 되돌리기에 빈 단계가 생기지 않는다
  const aligned = alignElements(slide, ['a', 'b', 'c'], 'top');
  assert.equal(alignElements(aligned, ['a', 'b', 'c'], 'top'), aligned);
});

test('붙여넣기: 같은 자리면 비켜서, 다른 장이면 그 자리에', () => {
  const slide = slideOf(box('a', 40, 40));
  assert.equal(pasteElements(slide, slide.elements, newId).slide.elements[1].x, 64);
  assert.equal(pasteElements(slideOf(), slide.elements, newId).slide.elements[0].x, 40);
  // 같은 것을 또 붙여도 앞서 붙인 것 위에 겹치지 않는다
  const twice = pasteElements(pasteElements(slide, slide.elements, newId).slide, slide.elements, newId).slide;
  assert.deepEqual(twice.elements.map((element) => element.x), [40, 64, 88]);
});

test('transform: 크기 바꾸기는 반대쪽이 제자리, 비율 지키기, 가장 작은 크기', () => {
  const start = { x: 100, y: 100, w: 200, h: 100 };
  assert.deepEqual(resizeRect(start, 'nw', 50, 20), { x: 150, y: 120, w: 150, h: 80 });
  assert.deepEqual(resizeRect(start, 'e', 30, 999), { x: 100, y: 100, w: 230, h: 100 });
  assert.deepEqual(resizeRect(start, 'se', 100, 0, { ratio: 2 }), { x: 100, y: 100, w: 300, h: 150 });
  assert.deepEqual(resizeRect(start, 'w', 999, 0, { min: 20 }), { x: 280, y: 100, w: 20, h: 100 });
  assert.deepEqual(roundRect(resizeRect(start, 'w', 0.5, 0)), { x: 101, y: 100, w: 199, h: 100 });
});

test('transform: 안내선은 가까운 변 · 가운데에 붙고, 멀면 붙지 않는다', () => {
  const others = [
    { x: 0, y: 0, w: 1280, h: 720 },
    { x: 100, y: 100, w: 200, h: 100 },
  ];
  const snap = snapToRects({ x: 104, y: 400, w: 60, h: 40 }, others, 6);
  assert.equal(snap.dx, -4);
  assert.equal(snap.dy, 0);
  assert.deepEqual(snap.guides, [{ axis: 'x', at: 100, from: 100, to: 440 }]);
  const center = snapToRects({ x: 588, y: 338, w: 100, h: 50 }, others, 6);
  assert.deepEqual([center.dx, center.dy], [2, -3]);
  assert.deepEqual(snapToRects({ x: 400, y: 500, w: 33, h: 33 }, others, 6).guides, []);
});
