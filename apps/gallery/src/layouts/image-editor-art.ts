/*
 * 이미지 편집기의 예제 그림 — 외부 이미지 없이 코드로 그린다. 같은 씨앗이라 늘 같은 그림이 나온다.
 * 색은 화면 테마와 무관한 그림 속 픽셀이다(토큰이 아니다).
 */

export type SampleId = 'lake' | 'city' | 'table';

export interface Sample {
  id: SampleId;
  title: string;
  description: string;
  w: number;
  h: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

type Ctx = CanvasRenderingContext2D;

const W = 1200;
const H = 800;

/** 씨앗이 있는 난수(mulberry32) */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function vertical(ctx: Ctx, y0: number, y1: number, stops: readonly [number, string][]) {
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

function glow(ctx: Ctx, x: number, y: number, r: number, stops: readonly [number, string][]) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** 울퉁불퉁한 산등성이 — 사인 세 개를 겹친다 */
function ridge(ctx: Ctx, base: number, height: number, seed: number, fill: string | CanvasGradient) {
  const next = random(seed);
  const waves = [1, 2.3, 5.1, 11].map((k, i) => ({ k: (k * Math.PI * 2) / W, phase: next() * 7, size: height / (i * 1.6 + 1.4) }));
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 4) {
    const up = waves.reduce((sum, wave) => sum + Math.abs(Math.sin(x * wave.k + wave.phase)) * wave.size, 0);
    ctx.lineTo(x, base - up);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** 아주 옅은 알갱이 — 매끈한 그러데이션이 사진처럼 보이게 */
function grain(ctx: Ctx, seed: number, strength: number) {
  const next = random(seed);
  const image = ctx.getImageData(0, 0, W, H);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const shift = (next() - 0.5) * strength;
    data[i] += shift;
    data[i + 1] += shift;
    data[i + 2] += shift;
  }
  ctx.putImageData(image, 0, 0);
}

/* ---- 해 질 녘 호수 ----------------------------------------------------------------- */
function drawLake(ctx: Ctx) {
  const shore = 470;
  ctx.fillStyle = vertical(ctx, 0, shore, [
    [0, 'hsl(232 45% 26%)'],
    [0.4, 'hsl(268 34% 43%)'],
    [0.7, 'hsl(345 55% 62%)'],
    [0.9, 'hsl(24 88% 68%)'],
    [1, 'hsl(42 95% 78%)'],
  ]);
  ctx.fillRect(0, 0, W, shore);
  // 산 사이 골짜기로 지는 해
  const [sunX, sunY] = [512, 372];
  glow(ctx, sunX, sunY, 360, [
    [0, 'hsl(45 100% 88% / 0.95)'],
    [0.12, 'hsl(42 100% 80% / 0.75)'],
    [0.45, 'hsl(28 95% 68% / 0.28)'],
    [1, 'hsl(20 90% 60% / 0)'],
  ]);
  ctx.fillStyle = 'hsl(48 100% 94%)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  const next = random(7);
  for (let i = 0; i < 46; i += 1) {
    const y = 70 + next() * 250;
    const length = 90 + next() * 320;
    ctx.fillStyle = `hsl(${12 + next() * 24} 85% ${70 + next() * 14}% / ${0.05 + next() * 0.13})`;
    ctx.beginPath();
    ctx.ellipse(next() * W, y, length, 4 + next() * 12, -0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ridge(ctx, 430, 120, 11, vertical(ctx, 250, shore, [[0, 'hsl(262 28% 46%)'], [1, 'hsl(340 34% 58%)']]));
  ridge(ctx, 455, 84, 23, vertical(ctx, 320, shore, [[0, 'hsl(252 32% 33%)'], [1, 'hsl(300 24% 42%)']]));
  ridge(ctx, 474, 40, 42, 'hsl(240 34% 20%)');

  // 물 — 위쪽을 뒤집어 비춘다
  const mirror = document.createElement('canvas');
  mirror.width = W;
  mirror.height = shore;
  mirror.getContext('2d')!.drawImage(ctx.canvas, 0, 0, W, shore, 0, 0, W, shore);
  ctx.save();
  ctx.translate(0, shore);
  ctx.scale(1, -(H - shore) / shore);
  ctx.drawImage(mirror, 0, -shore);
  ctx.restore();
  ctx.fillStyle = vertical(ctx, shore, H, [[0, 'hsl(240 40% 20% / 0.18)'], [1, 'hsl(236 50% 12% / 0.72)']]);
  ctx.fillRect(0, shore, W, H - shore);
  for (let i = 0; i < 260; i += 1) {
    const t = next();
    const y = shore + 4 + t * t * (H - shore);
    const nearSun = next() < 0.55;
    const x = nearSun ? sunX + (next() - 0.5) * (60 + t * 260) : next() * W;
    ctx.fillStyle = nearSun ? `hsl(40 100% 82% / ${0.2 + next() * 0.4})` : `hsl(250 50% 80% / ${0.04 + next() * 0.08})`;
    ctx.fillRect(x, y, 14 + t * 80 * next(), 1 + t * 2.4);
  }

  // 조각배
  ctx.fillStyle = 'hsl(240 40% 9%)';
  ctx.save();
  ctx.translate(330, 14);
  ctx.beginPath();
  ctx.moveTo(372, 590);
  ctx.quadraticCurveTo(440, 626, 520, 588);
  ctx.quadraticCurveTo(500, 622, 442, 624);
  ctx.quadraticCurveTo(392, 622, 372, 590);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(448, 562, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(432, 608);
  ctx.quadraticCurveTo(432, 572, 448, 572);
  ctx.quadraticCurveTo(464, 572, 466, 608);
  ctx.fill();
  ctx.strokeStyle = 'hsl(240 40% 9%)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(454, 584);
  ctx.lineTo(536, 628);
  ctx.stroke();
  ctx.restore();

  // 가까운 갈대
  for (let i = 0; i < 120; i += 1) {
    const left = i % 2 === 0;
    const x = left ? next() * 240 : W - next() * 190;
    const tall = 70 + next() * 150 * (left ? 1 - x / 320 : 1 - (W - x) / 280);
    const lean = (next() - 0.4) * 46;
    ctx.lineWidth = 1.5 + next() * 2.5;
    ctx.strokeStyle = `hsl(${230 + next() * 20} 40% ${6 + next() * 6}%)`;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x, H - tall * 0.6, x + lean, H - tall);
    ctx.stroke();
  }
  grain(ctx, 3, 9);
}

/* ---- 비 갠 밤거리 ------------------------------------------------------------------ */
function drawCity(ctx: Ctx) {
  const street = 590;
  const next = random(91);
  ctx.fillStyle = vertical(ctx, 0, street, [[0, 'hsl(226 54% 10%)'], [0.6, 'hsl(228 46% 22%)'], [1, 'hsl(262 38% 36%)']]);
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 130; i += 1) {
    ctx.fillStyle = `hsl(220 60% 92% / ${0.2 + next() * 0.6})`;
    ctx.fillRect(next() * W, next() * 280, 1 + next() * 1.4, 1 + next() * 1.4);
  }
  glow(ctx, 930, 130, 190, [[0, 'hsl(48 60% 90% / 0.5)'], [0.25, 'hsl(48 50% 85% / 0.2)'], [1, 'hsl(230 50% 60% / 0)']]);
  ctx.fillStyle = 'hsl(48 54% 92%)';
  ctx.beginPath();
  ctx.arc(930, 130, 38, 0, Math.PI * 2);
  ctx.fill();

  const row = (low: number, high: number, light: number, lit: number) => {
    let x = -30;
    while (x < W) {
      const w = 64 + next() * 92;
      const top = street - low - next() * (high - low);
      ctx.fillStyle = vertical(ctx, top, street, [[0, `hsl(230 34% ${light}%)`], [1, `hsl(252 30% ${light + 5}%)`]]);
      ctx.fillRect(x, top, w, street - top);
      const step = 15;
      for (let wy = top + 14; wy < street - 24; wy += step + 5) {
        for (let wx = x + 9; wx < x + w - 13; wx += step) {
          if (next() > lit) continue;
          ctx.fillStyle = `hsl(${next() < 0.8 ? 40 + next() * 10 : 196} 90% ${62 + next() * 20}% / ${0.45 + next() * 0.5})`;
          ctx.fillRect(wx, wy, 8, 11);
        }
      }
      x += w + 3 + next() * 8;
    }
  };
  row(190, 400, 15, 0.22);
  row(90, 250, 9, 0.36);

  // 젖은 길에 비친 불빛
  const mirror = document.createElement('canvas');
  mirror.width = W;
  mirror.height = street;
  mirror.getContext('2d')!.drawImage(ctx.canvas, 0, 0, W, street, 0, 0, W, street);
  ctx.fillStyle = 'hsl(232 36% 9%)';
  ctx.fillRect(0, street, W, H - street);
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let y = 0; y < H - street; y += 2) {
    const sway = Math.sin(y * 0.22) * (1 + y * 0.03);
    ctx.drawImage(mirror, 0, Math.max(0, street - 2 - y * 1.7), W, 2, sway, street + y, W, 2);
  }
  ctx.restore();
  ctx.fillStyle = vertical(ctx, street, H, [[0, 'hsl(232 40% 10% / 0)'], [1, 'hsl(232 40% 6% / 0.8)']]);
  ctx.fillRect(0, street, W, H - street);

  // 가로등
  [150, 520, 1040].forEach((x, i) => {
    const top = street - 170 + i * 8;
    ctx.fillStyle = 'hsl(232 30% 5%)';
    ctx.fillRect(x - 3, top, 6, street + 26 - top);
    ctx.fillRect(x - 3, top, 40, 5);
    glow(ctx, x + 34, top + 12, 130, [[0, 'hsl(38 100% 86% / 0.95)'], [0.08, 'hsl(36 100% 74% / 0.6)'], [0.4, 'hsl(30 96% 60% / 0.16)'], [1, 'hsl(30 96% 60% / 0)']]);
    const pool = ctx.createLinearGradient(0, street + 20, 0, H);
    pool.addColorStop(0, 'hsl(36 100% 70% / 0.34)');
    pool.addColorStop(1, 'hsl(36 100% 60% / 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(x + 24, street + 20, 22, H - street);
  });

  // 우산 쓴 사람
  ctx.fillStyle = 'hsl(232 34% 4%)';
  ctx.beginPath();
  ctx.moveTo(672, 668);
  ctx.quadraticCurveTo(664, 560, 690, 548);
  ctx.quadraticCurveTo(718, 560, 712, 668);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(691, 534, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(676, 664, 10, 40);
  ctx.fillRect(696, 664, 10, 40);
  ctx.fillStyle = 'hsl(352 74% 48%)';
  ctx.beginPath();
  ctx.moveTo(612, 518);
  ctx.quadraticCurveTo(690, 418, 770, 518);
  ctx.quadraticCurveTo(744, 504, 718, 518);
  ctx.quadraticCurveTo(691, 502, 664, 518);
  ctx.quadraticCurveTo(638, 504, 612, 518);
  ctx.fill();
  ctx.fillStyle = 'hsl(232 34% 4%)';
  ctx.fillRect(689, 462, 4, 110);
  grain(ctx, 5, 12);
}

/* ---- 창가 식탁 -------------------------------------------------------------------- */
function orange(ctx: Ctx, x: number, y: number, r: number, hue: number) {
  ctx.save();
  ctx.fillStyle = 'hsl(24 40% 18% / 0.3)';
  for (let i = 0; i < 8; i += 1) {
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.55, y + r * 0.82, r * (1.35 - i * 0.07), r * (0.34 - i * 0.025), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const body = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.05);
  body.addColorStop(0, `hsl(${hue + 8} 100% 76%)`);
  body.addColorStop(0.35, `hsl(${hue} 94% 58%)`);
  body.addColorStop(1, `hsl(${hue - 12} 84% 34%)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'hsl(96 34% 26%)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.1, y - r * 0.86, r * 0.13, r * 0.07, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawTable(ctx: Ctx) {
  const edge = 500;
  const next = random(33);
  ctx.fillStyle = vertical(ctx, 0, edge, [[0, 'hsl(42 30% 84%)'], [1, 'hsl(36 28% 72%)']]);
  ctx.fillRect(0, 0, W, edge);
  // 벽에 비친 창 빛
  ctx.save();
  ctx.transform(1, 0.12, -0.34, 1, 330, -20);
  [0, 1].forEach((col) =>
    [0, 1].forEach((line) => {
      ctx.fillStyle = vertical(ctx, 0, 460, [[0, 'hsl(48 100% 94% / 0.85)'], [1, 'hsl(40 90% 86% / 0.45)']]);
      ctx.fillRect(col * 190, 40 + line * 200, 172, 182);
    }),
  );
  ctx.restore();
  // 나무 식탁
  ctx.fillStyle = vertical(ctx, edge, H, [[0, 'hsl(27 44% 50%)'], [1, 'hsl(24 46% 33%)']]);
  ctx.fillRect(0, edge, W, H - edge);
  for (let i = 0; i < 170; i += 1) {
    const y = edge + next() * (H - edge);
    ctx.strokeStyle = `hsl(${20 + next() * 10} 46% ${24 + next() * 34}% / ${0.08 + next() * 0.16})`;
    ctx.lineWidth = 0.6 + next() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(W * 0.3, y + (next() - 0.5) * 16, W * 0.7, y + (next() - 0.5) * 16, W, y + (next() - 0.5) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = 'hsl(36 70% 84% / 0.34)';
  ctx.fillRect(0, edge, W, 5);

  // 꽃병
  ctx.fillStyle = 'hsl(24 40% 14% / 0.26)';
  ctx.beginPath();
  ctx.ellipse(400, 606, 150, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 13; i += 1) {
    const angle = -Math.PI / 2 + (i / 12 - 0.5) * 1.75;
    const length = 170 + next() * 80;
    const [x, y] = [312 + Math.cos(angle) * length, 396 + Math.sin(angle) * length];
    ctx.strokeStyle = `hsl(${104 + next() * 20} 30% ${28 + next() * 12}%)`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(312, 420);
    ctx.quadraticCurveTo(312 + Math.cos(angle) * length * 0.3, 396 + Math.sin(angle) * length * 0.7, x, y);
    ctx.stroke();
    const petals = 7;
    const size = 13 + next() * 9;
    for (let p = 0; p < petals; p += 1) {
      const turn = (p / petals) * Math.PI * 2;
      ctx.fillStyle = `hsl(${i % 3 === 0 ? 46 : 350} ${i % 3 === 0 ? 92 : 72}% ${66 + next() * 16}%)`;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(turn) * size * 0.8, y + Math.sin(turn) * size * 0.8, size * 0.72, size * 0.42, turn, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'hsl(38 88% 44%)';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
  const vase = ctx.createLinearGradient(236, 0, 388, 0);
  [[0, 'hsl(202 34% 70%)'], [0.28, 'hsl(200 46% 88%)'], [0.62, 'hsl(204 34% 60%)'], [1, 'hsl(210 34% 38%)']].forEach(([at, color]) => vase.addColorStop(at as number, color as string));
  ctx.fillStyle = vase;
  ctx.beginPath();
  ctx.moveTo(282, 396);
  ctx.bezierCurveTo(284, 450, 232, 470, 236, 540);
  ctx.bezierCurveTo(238, 600, 270, 616, 312, 616);
  ctx.bezierCurveTo(354, 616, 386, 600, 388, 540);
  ctx.bezierCurveTo(392, 470, 340, 450, 342, 396);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'hsl(206 34% 34%)';
  ctx.beginPath();
  ctx.ellipse(312, 396, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 찻잔
  ctx.fillStyle = 'hsl(24 40% 14% / 0.28)';
  ctx.beginPath();
  ctx.ellipse(690, 702, 190, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'hsl(40 34% 90%)';
  ctx.beginPath();
  ctx.ellipse(650, 688, 170, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'hsl(36 26% 78%)';
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.ellipse(764, 604, 42, 36, 0.2, -1.9, 1.8);
  ctx.stroke();
  const cup = ctx.createLinearGradient(540, 0, 764, 0);
  [[0, 'hsl(40 34% 84%)'], [0.3, 'hsl(44 50% 97%)'], [0.75, 'hsl(36 28% 80%)'], [1, 'hsl(32 24% 62%)']].forEach(([at, color]) => cup.addColorStop(at as number, color as string));
  ctx.fillStyle = cup;
  ctx.beginPath();
  ctx.moveTo(540, 548);
  ctx.bezierCurveTo(546, 640, 584, 684, 652, 684);
  ctx.bezierCurveTo(720, 684, 758, 640, 764, 548);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'hsl(40 34% 92%)';
  ctx.beginPath();
  ctx.ellipse(652, 548, 112, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  const tea = ctx.createLinearGradient(560, 530, 740, 566);
  tea.addColorStop(0, 'hsl(22 72% 44%)');
  tea.addColorStop(1, 'hsl(16 74% 24%)');
  ctx.fillStyle = tea;
  ctx.beginPath();
  ctx.ellipse(652, 551, 100, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  orange(ctx, 1010, 586, 70, 30);
  orange(ctx, 910, 640, 64, 26);
  orange(ctx, 1066, 668, 68, 34);
  grain(ctx, 9, 8);
}

export const SAMPLES: readonly Sample[] = [
  { id: 'lake', title: '해 질 녘 호수', description: '노을 · 물에 비친 산', w: W, h: H, draw: drawLake },
  { id: 'city', title: '비 갠 밤거리', description: '불빛 · 빨간 우산', w: W, h: H, draw: drawCity },
  { id: 'table', title: '창가 식탁', description: '꽃병 · 찻잔 · 귤', w: W, h: H, draw: drawTable },
];
