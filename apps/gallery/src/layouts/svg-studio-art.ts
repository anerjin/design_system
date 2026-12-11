/*
 * SVG 스튜디오의 밑그림 — 로고 3 · 캐릭터 3 · 아이콘 3. 데모의 "생성"은 이 밑그림에 색 · 스타일 · 움직임을 입혀 시안 세 개를 만든다.
 * 실제 생성기를 붙일 때는 generate()만 바꾸면 된다(같은 Design을 돌려주면 화면은 그대로).
 * 그림판은 240 × 240. 색은 견본 이름(main · sub · accent · light · ink)으로 칠한다 — ink는 늘 마지막(선 스타일의 선 색).
 */
import {
  applyRequest,
  applyStyle,
  hexToHsl,
  hslToHex,
  isNeutral,
  shiftTone,
  tintPalette,
  type Design,
  type DesignKind,
  type DesignStyle,
  type Layer,
  type Motion,
  type Swatch,
} from './svg-studio-model.ts';

export interface Art {
  id: string;
  kind: DesignKind;
  title: string;
  /** 요청에 이 낱말이 있으면 이 밑그림을 먼저 */
  words: string[];
  total: number;
  palette: Swatch[];
  layers: Layer[];
}

const swatches = (main: string, sub: string, accent: string, light: string, ink: string): Swatch[] => [
  { slot: 'main', label: '주인공', color: main },
  { slot: 'sub', label: '보조', color: sub },
  { slot: 'accent', label: '포인트', color: accent },
  { slot: 'light', label: '밝은 색', color: light },
  { slot: 'ink', label: '선 · 눈', color: ink },
];

const move = (preset: Motion['preset'], delay: number, duration: number, easing: Motion['easing'] = 'inout'): Motion => ({ preset, delay, duration, easing });
const layer = (id: string, name: string, shapes: Layer['shapes'], extra: Partial<Layer> = {}): Layer => ({ id, name, shapes, motion: null, ...extra });
const shadow = (cy: number, rx: number) => layer('shadow', '그림자', [{ tag: 'ellipse', cx: 120, cy, rx, ry: 8, fill: 'ink', opacity: 0.12 }]);

export const ARTS: Art[] = [
  /* ---- 캐릭터 ---- */
  {
    id: 'cat',
    kind: 'character',
    title: '고양이 캐릭터',
    words: ['고양이', '냥', '야옹', '카페'],
    total: 2400,
    palette: swatches('#f2a65a', '#de7f3a', '#f28b8b', '#fff4e6', '#3b2f2f'),
    layers: [
      shadow(214, 58),
      layer('cat', '고양이', [], { motion: move('float', 0, 2400) }),
      layer('tail', '꼬리', [{ tag: 'path', d: 'M156 182 C196 184 208 142 186 118', stroke: 'sub', width: 14, fill: 'none' }], {
        parent: 'cat',
        origin: [0, 1],
        motion: move('wiggle', 0, 1200),
      }),
      layer(
        'body',
        '몸',
        [
          { tag: 'ellipse', cx: 120, cy: 172, rx: 52, ry: 38, fill: 'main' },
          { tag: 'ellipse', cx: 120, cy: 182, rx: 30, ry: 22, fill: 'light' },
        ],
        { parent: 'cat' },
      ),
      layer(
        'head',
        '얼굴',
        [
          { tag: 'path', d: 'M76 98 L82 42 L120 74 Z', fill: 'main' },
          { tag: 'path', d: 'M164 98 L158 42 L120 74 Z', fill: 'main' },
          { tag: 'path', d: 'M86 84 L89 58 L106 74 Z', fill: 'accent' },
          { tag: 'path', d: 'M154 84 L151 58 L134 74 Z', fill: 'accent' },
          { tag: 'circle', cx: 120, cy: 104, r: 50, fill: 'main' },
          { tag: 'circle', cx: 92, cy: 122, r: 8, fill: 'accent', opacity: 0.6 },
          { tag: 'circle', cx: 148, cy: 122, r: 8, fill: 'accent', opacity: 0.6 },
          { tag: 'path', d: 'M115 114 L125 114 L120 120 Z', fill: 'accent' },
          { tag: 'path', d: 'M110 124 Q115 130 120 124 Q125 130 130 124', stroke: 'ink', width: 3, fill: 'none' },
        ],
        { parent: 'cat' },
      ),
      layer(
        'eyes',
        '눈',
        [
          { tag: 'ellipse', cx: 100, cy: 104, rx: 6, ry: 9, fill: 'ink' },
          { tag: 'ellipse', cx: 140, cy: 104, rx: 6, ry: 9, fill: 'ink' },
          { tag: 'circle', cx: 102, cy: 100, r: 2, fill: 'light' },
          { tag: 'circle', cx: 142, cy: 100, r: 2, fill: 'light' },
        ],
        { parent: 'head', motion: move('blink', 1600, 400) },
      ),
    ],
  },
  {
    id: 'blob',
    kind: 'character',
    title: '몽글이 캐릭터',
    words: ['유령', '몽글', '젤리', '슬라임', '귀여운'],
    total: 2400,
    palette: swatches('#a78bfa', '#7c5cf0', '#f9a8d4', '#ffffff', '#2e2a4a'),
    layers: [
      shadow(212, 54),
      layer('blob', '몽글이', [], { motion: move('float', 0, 2400) }),
      layer(
        'body',
        '몸',
        [
          { tag: 'path', d: 'M64 112 C64 70 90 46 120 46 C150 46 176 70 176 112 L176 190 Q162 206 148 190 Q134 206 120 190 Q106 206 92 190 Q78 206 64 190 Z', fill: 'main' },
          { tag: 'path', d: 'M82 96 Q88 72 108 64', stroke: 'light', width: 7, fill: 'none', opacity: 0.7 },
          { tag: 'circle', cx: 92, cy: 134, r: 9, fill: 'accent', opacity: 0.6 },
          { tag: 'circle', cx: 148, cy: 134, r: 9, fill: 'accent', opacity: 0.6 },
          { tag: 'path', d: 'M110 140 Q120 150 130 140', stroke: 'ink', width: 3.5, fill: 'none' },
        ],
        { parent: 'blob' },
      ),
      layer(
        'eyes',
        '눈',
        [
          { tag: 'ellipse', cx: 102, cy: 116, rx: 7, ry: 10, fill: 'ink' },
          { tag: 'ellipse', cx: 138, cy: 116, rx: 7, ry: 10, fill: 'ink' },
          { tag: 'circle', cx: 104, cy: 111, r: 2.5, fill: 'light' },
          { tag: 'circle', cx: 140, cy: 111, r: 2.5, fill: 'light' },
        ],
        { parent: 'blob', motion: move('blink', 1400, 400) },
      ),
    ],
  },
  {
    id: 'bird',
    kind: 'character',
    title: '참새 캐릭터',
    words: ['참새', '병아리', '짹짹', '새 캐릭터', '작은 새'],
    total: 1800,
    palette: swatches('#f6c94c', '#e2a42b', '#f08a3c', '#fff8e1', '#3a2e1f'),
    layers: [
      shadow(212, 50),
      layer('bird', '참새', [], { origin: [0.5, 1], motion: move('bounce', 0, 900, 'smooth') }),
      layer('legs', '다리', [{ tag: 'path', d: 'M108 186 L104 206 M132 186 L136 206', stroke: 'accent', width: 5, fill: 'none' }], { parent: 'bird' }),
      layer('tail', '꼬리', [{ tag: 'path', d: 'M72 148 L38 128 L50 164 Z', fill: 'sub' }], { parent: 'bird', origin: [1, 0.5] }),
      layer(
        'body',
        '몸',
        [
          { tag: 'circle', cx: 120, cy: 132, r: 58, fill: 'main' },
          { tag: 'ellipse', cx: 128, cy: 156, rx: 38, ry: 28, fill: 'light' },
          { tag: 'path', d: 'M168 116 L196 128 L168 140 Z', fill: 'accent' },
        ],
        { parent: 'bird' },
      ),
      layer('wing', '날개', [{ tag: 'path', d: 'M80 124 C64 146 78 176 110 174 C102 158 100 140 80 124 Z', fill: 'sub' }], {
        parent: 'bird',
        origin: [0.5, 0],
        motion: move('wiggle', 900, 900),
      }),
      layer(
        'eyes',
        '눈',
        [
          { tag: 'circle', cx: 150, cy: 110, r: 8, fill: 'ink' },
          { tag: 'circle', cx: 152, cy: 107, r: 2.5, fill: 'light' },
        ],
        { parent: 'bird', motion: move('blink', 1300, 400) },
      ),
    ],
  },

  /* ---- 로고 ---- */
  {
    id: 'wave',
    kind: 'logo',
    title: '물결 로고',
    words: ['물결', '바다', '파도', '웨이브', '여행'],
    total: 3000,
    palette: swatches('#1f6feb', '#7cc4fa', '#ffcf5c', '#ffffff', '#0f2a4a'),
    layers: [
      layer('base', '바탕', [{ tag: 'rect', x: 30, y: 30, w: 180, h: 180, rx: 44, fill: 'main' }], { motion: move('pop', 0, 700, 'spring') }),
      layer('sun', '해', [{ tag: 'circle', cx: 156, cy: 86, r: 20, fill: 'accent' }], { motion: move('pop', 400, 700, 'spring') }),
      layer(
        'waves',
        '물결',
        [
          { tag: 'path', d: 'M56 132 Q78 114 100 132 T144 132 T188 132', stroke: 'light', width: 10, fill: 'none' },
          { tag: 'path', d: 'M56 162 Q78 144 100 162 T144 162 T188 162', stroke: 'sub', width: 10, fill: 'none' },
        ],
        { motion: move('draw', 700, 1400) },
      ),
    ],
  },
  {
    id: 'sprout',
    kind: 'logo',
    title: '새싹 로고',
    words: ['새싹', '잎', '나무', '식물', '자연', '친환경', '초록'],
    total: 3000,
    palette: swatches('#2f9e63', '#7cd39b', '#b07a4f', '#eaf7ee', '#1d3b2a'),
    layers: [
      layer('base', '바탕', [{ tag: 'circle', cx: 120, cy: 120, r: 92, fill: 'light' }], { motion: move('pop', 0, 700, 'spring') }),
      layer('soil', '흙', [{ tag: 'ellipse', cx: 120, cy: 186, rx: 46, ry: 8, fill: 'accent' }], { motion: move('fade', 300, 500, 'smooth') }),
      layer('stem', '줄기', [{ tag: 'path', d: 'M120 184 L120 122', stroke: 'sub', width: 8, fill: 'none' }], { motion: move('draw', 500, 700) }),
      layer(
        'leaves',
        '잎',
        [
          { tag: 'path', d: 'M120 134 C92 134 70 114 68 86 C96 86 118 104 120 134 Z', fill: 'main' },
          { tag: 'path', d: 'M120 120 C122 88 144 64 176 62 C176 94 152 118 120 120 Z', fill: 'sub' },
        ],
        { origin: [0.5, 1], motion: move('pop', 1100, 700, 'spring') },
      ),
    ],
  },
  {
    id: 'spark',
    kind: 'logo',
    title: '별빛 모노그램',
    words: ['별빛', '별 모양', '반짝', '스파크', '모노그램', '이니셜'],
    total: 2400,
    palette: swatches('#232a3d', '#5865f2', '#ffd166', '#ffffff', '#11151f'),
    layers: [
      layer('base', '바탕', [{ tag: 'rect', x: 32, y: 32, w: 176, h: 176, rx: 40, fill: 'main' }]),
      layer('letter', '글자', [{ tag: 'text', x: 116, y: 160, text: 'S', size: 112, weight: 900, fill: 'light' }], { motion: move('fade', 0, 600, 'smooth') }),
      layer('star', '별', [{ tag: 'path', d: 'M168 48 Q172 68 192 72 Q172 76 168 96 Q164 76 144 72 Q164 68 168 48 Z', fill: 'accent' }], {
        motion: move('spin', 0, 2400, 'linear'),
      }),
      layer('twinkle', '작은 별', [{ tag: 'path', d: 'M70 162 Q72 172 82 174 Q72 176 70 186 Q68 176 58 174 Q68 172 70 162 Z', fill: 'sub' }], {
        motion: move('pulse', 600, 1000),
      }),
    ],
  },

  /* ---- 아이콘 ---- */
  {
    id: 'rocket',
    kind: 'icon',
    title: '로켓 아이콘',
    words: ['로켓', '우주', '발사', '출시', '스타트업'],
    total: 2000,
    palette: swatches('#e5484d', '#3e63dd', '#ffb224', '#f1f5ff', '#1b1f2e'),
    layers: [
      layer(
        'stars',
        '별',
        [
          { tag: 'circle', cx: 52, cy: 62, r: 4, fill: 'accent' },
          { tag: 'circle', cx: 190, cy: 88, r: 3, fill: 'accent' },
          { tag: 'circle', cx: 58, cy: 128, r: 3, fill: 'sub' },
        ],
        { motion: move('pulse', 0, 1000) },
      ),
      layer('rocket', '로켓', [], { motion: move('float', 0, 2000) }),
      layer(
        'flame',
        '불꽃',
        [
          { tag: 'path', d: 'M102 164 Q120 216 138 164 Z', fill: 'accent' },
          { tag: 'path', d: 'M112 164 Q120 194 128 164 Z', fill: 'light' },
        ],
        { parent: 'rocket', origin: [0.5, 0], motion: move('pulse', 0, 500) },
      ),
      layer(
        'fins',
        '날개',
        [
          { tag: 'path', d: 'M90 124 L62 158 L62 176 L94 164 Z', fill: 'sub' },
          { tag: 'path', d: 'M150 124 L178 158 L178 176 L146 164 Z', fill: 'sub' },
        ],
        { parent: 'rocket' },
      ),
      layer(
        'hull',
        '몸체',
        [
          { tag: 'path', d: 'M120 36 C152 62 162 104 152 166 L88 166 C78 104 88 62 120 36 Z', fill: 'main' },
          { tag: 'circle', cx: 120, cy: 100, r: 17, fill: 'light' },
          { tag: 'circle', cx: 120, cy: 100, r: 10, fill: 'sub' },
        ],
        { parent: 'rocket' },
      ),
    ],
  },
  {
    id: 'heart',
    kind: 'icon',
    title: '하트 아이콘',
    words: ['하트', '사랑', '좋아요', '마음', '찜'],
    total: 1600,
    palette: swatches('#e5484d', '#ff8fa3', '#ffb224', '#ffffff', '#3b1d24'),
    layers: [
      layer(
        'rays',
        '빛',
        [
          { tag: 'path', d: 'M120 26 L120 12', stroke: 'accent', width: 6, fill: 'none' },
          { tag: 'path', d: 'M172 38 L182 26', stroke: 'accent', width: 6, fill: 'none' },
          { tag: 'path', d: 'M68 38 L58 26', stroke: 'accent', width: 6, fill: 'none' },
        ],
        { motion: move('fade', 200, 500, 'smooth') },
      ),
      layer(
        'heart',
        '하트',
        [{ tag: 'path', d: 'M120 200 C60 160 40 128 40 96 C40 68 62 48 88 48 C102 48 114 56 120 68 C126 56 138 48 152 48 C178 48 200 68 200 96 C200 128 180 160 120 200 Z', fill: 'main' }],
        { motion: move('pulse', 0, 1000) },
      ),
      layer('shine', '반짝', [{ tag: 'path', d: 'M70 92 Q72 74 90 68', stroke: 'sub', width: 8, fill: 'none' }], { parent: 'heart' }),
    ],
  },
  {
    id: 'bell',
    kind: 'icon',
    title: '알림 종 아이콘',
    words: ['알림', '종소리', '종 아이콘', '벨 아이콘', '공지'],
    total: 2000,
    palette: swatches('#ffb224', '#f76b15', '#e5484d', '#fff7e0', '#3a2a10'),
    layers: [
      layer(
        'rings',
        '울림',
        [
          { tag: 'path', d: 'M40 82 Q28 104 40 126', stroke: 'sub', width: 6, fill: 'none' },
          { tag: 'path', d: 'M200 82 Q212 104 200 126', stroke: 'sub', width: 6, fill: 'none' },
        ],
        { motion: move('pulse', 0, 1000) },
      ),
      layer('bell', '종', [], { origin: [0.5, 0], motion: move('wiggle', 0, 1200) }),
      layer('clapper', '추', [{ tag: 'circle', cx: 120, cy: 182, r: 12, fill: 'sub' }], { parent: 'bell' }),
      layer(
        'shell',
        '몸체',
        [
          { tag: 'circle', cx: 120, cy: 42, r: 9, fill: 'main' },
          { tag: 'path', d: 'M120 46 C88 46 68 72 68 106 L68 140 L54 162 L186 162 L172 140 L172 106 C172 72 152 46 120 46 Z', fill: 'main' },
          { tag: 'rect', x: 48, y: 158, w: 144, h: 14, rx: 7, fill: 'sub' },
        ],
        { parent: 'bell' },
      ),
      layer('badge', '배지', [{ tag: 'circle', cx: 170, cy: 66, r: 18, fill: 'accent' }], { motion: move('pop', 1200, 600, 'spring') }),
    ],
  },
];

export const artOf = (id: string) => ARTS.find((art) => art.id === id) ?? ARTS[0];

export function fromArt(art: Art, palette: Swatch[] = art.palette): Design {
  return {
    base: art.id,
    title: art.title,
    kind: art.kind,
    style: 'flat',
    size: 240,
    palette: palette.map((swatch) => ({ ...swatch })),
    layers: art.layers.map((item) => ({ ...item, shapes: item.shapes.map((shape) => ({ ...shape })) })),
    total: art.total,
  };
}

/** 색 견본의 색상만 돌린다 — 흰색 · 검은색에 가까운 색은 둔다 */
function rotateHue(palette: Swatch[], degrees: number): Swatch[] {
  return palette.map((swatch) => {
    const [h, s, l] = hexToHsl(swatch.color);
    return isNeutral(swatch.color) ? swatch : { ...swatch, color: hslToHex(h + degrees, s, l) };
  });
}

/** 시안마다 다른 색 — 그대로 · 색상 돌리기 · 파스텔 */
const VARIATIONS: ((palette: Swatch[], seed: number) => Swatch[])[] = [
  (palette) => palette,
  (palette, seed) => rotateHue(palette, 40 + (seed % 5) * 24),
  (palette) => shiftTone(palette, 'pastel'),
];

export interface GenerateInput {
  kind: DesignKind;
  style: DesignStyle;
  prompt: string;
  /** 참고 그림의 대표 색 */
  accent?: string | null;
  /** 같은 요청이라도 누를 때마다 조금씩 다르게 */
  seed: number;
}

/** 요청에 맞는 밑그림 — 낱말이 맞은 것이 먼저, 그다음 같은 종류를 seed만큼 돌려서 */
export function pickArts(kind: DesignKind, prompt: string, seed: number): Art[] {
  const matched = ARTS.filter((art) => art.words.some((word) => prompt.includes(word)));
  const same = ARTS.filter((art) => art.kind === (matched[0]?.kind ?? kind));
  const turned = same.map((_, index) => same[(index + seed) % same.length]);
  return [...matched, ...turned].filter((art, index, all) => all.indexOf(art) === index);
}

/** 시안 세 개 — 맞은 밑그림이 있으면 그것의 색 두 가지 + 다른 밑그림 하나, 없으면 같은 종류 셋 */
export function generate({ kind, style, prompt, accent, seed }: GenerateInput): Design[] {
  const arts = pickArts(kind, prompt, seed);
  const matched = ARTS.some((art) => art.words.some((word) => prompt.includes(word)));
  const plan: Art[] = matched ? [arts[0], arts[0], arts[1] ?? arts[0]] : arts.slice(0, 3);
  return plan.map((art, index) => {
    let palette = VARIATIONS[index](art.palette, seed);
    if (accent && index === 0) palette = tintPalette(palette, accent);
    const design = applyStyle(fromArt(art, palette), style);
    // 요청에 든 움직임 · 색 말을 바로 입힌다("깜빡이는 고양이")
    return applyRequest(design, prompt).design;
  });
}

/** 처음 보이는 디자인 — 고양이 캐릭터 */
export const firstDesign = () => fromArt(ARTS[0]);

/** 처음 대화에 붙어 있는 참고 그림 — 손으로 그린 듯한 고양이 스케치(코드로 그린 그림) */
export const SKETCH = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="#fbf6ee"/>' +
    '<g fill="none" stroke="#c9773a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M52 62 L56 30 L74 46 M108 62 L104 30 L86 46"/><circle cx="80" cy="64" r="30"/>' +
    '<path d="M60 92 Q80 112 100 92 M104 96 Q128 98 126 76"/></g>' +
    '<g fill="#3b2f2f"><circle cx="70" cy="62" r="3.5"/><circle cx="90" cy="62" r="3.5"/></g>' +
    '<path d="M76 72 Q80 76 84 72" fill="none" stroke="#3b2f2f" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="62" cy="74" r="5" fill="#f2a0a0" opacity=".6"/><circle cx="98" cy="74" r="5" fill="#f2a0a0" opacity=".6"/></svg>',
)}`;
