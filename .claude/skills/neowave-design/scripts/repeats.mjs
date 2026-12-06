#!/usr/bin/env node
/**
 * NEOWAVE 반복 패턴 찾기 — 갤러리 모듈·레이아웃에서 같은 모양·동작을 여러 번 짠 곳을 찾는다.
 * 같은 패턴이 두 화면 이상에 있으면 core 컴포넌트(또는 기존 컴포넌트의 prop)·공용 헬퍼로 올릴 신호다.
 *
 *   node .claude/skills/neowave-design/scripts/repeats.mjs            전체 보고
 *   node .claude/skills/neowave-design/scripts/repeats.mjs <id>       그 화면(code-start, faq …)이 걸린 것만
 *   node .claude/skills/neowave-design/scripts/repeats.mjs --min 4    클래스 역할은 4개 파일 이상만
 *
 * 1) 알려진 반복 — 이미 공용 답이 있거나(→ 그것을 쓴다) 후보로 정한 패턴. 화면 코드에서 찾는다.
 * 2) 클래스 역할 — `<화면>-empty`, `-toolbar`처럼 끝 이름이 같은 CSS 블록이 몇 개 파일에 있나.
 *    이름이 같다고 모양이 같은 것은 아니다. 많이 겹치는 이름부터 열어 보고 판단한다.
 * 종료 코드는 늘 0이다(판단은 사람이 한다).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const GALLERY = path.join(ROOT, 'apps/gallery/src');
const DIRS = ['modules', 'layouts'];

const args = process.argv.slice(2);
const minAt = args.indexOf('--min');
const MIN = minAt >= 0 ? Number(args[minAt + 1]) || 3 : 3;
const focus = args.find((arg, index) => !arg.startsWith('--') && (minAt < 0 || index !== minAt + 1)) ?? null;

const files = DIRS.flatMap((dir) =>
  fs
    .readdirSync(path.join(GALLERY, dir))
    .filter((name) => /\.(tsx|ts|css)$/.test(name) && !/\.test\./.test(name))
    .map((name) => ({ dir, name, full: path.join(GALLERY, dir, name) })),
).map((file) => ({ ...file, src: fs.readFileSync(file.full, 'utf8') }));

/** 파일 이름 → 화면 id 비슷한 것(code-start-panel.tsx → code-start) — 필터용 */
const screenOf = (name) =>
  name
    .replace(/\.(tsx|ts|css)$/, '')
    .replace(/(Module|Layout)$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();
const touches = (list) => !focus || list.some((name) => screenOf(name).startsWith(focus));

// 1) 알려진 반복 ---------------------------------------------------------------------------
// answer: 지금 쓸 것. 공용 답이 아직 없으면 '후보 — …'로 적는다(만들고 나면 이 줄을 고친다).
const KNOWN = [
  {
    name: '빈 상태(아이콘·제목·설명·버튼, 가운데 정렬 상자)',
    // 자리 클래스(여백·폭만)는 빼고, 모양(테두리·색·정렬·모션)을 다시 짠 블록만
    test: (f) =>
      /\.css$/.test(f.name) &&
      [...f.src.matchAll(/^\.[a-z0-9-]+-empty\s*\{([^}]*)\}/gm)].some((m) =>
        /\b(border|background|color|text-align|justify-items|animation|font-size)\s*:/.test(m[1]),
      ),
    answer: 'core EmptyState (결과 화면은 color)',
  },
  {
    name: '키보드 단축키 목록(<dl> + Kbd)',
    test: (f) => /\.tsx$/.test(f.name) && /<dl[^>]*>/.test(f.src) && /<Kbd(Group)?\b/.test(f.src) && /SHORTCUTS/.test(f.src),
    answer: 'core ShortcutList',
  },
  {
    name: '입력 중인지 판별(단축키가 입력칸을 건너뛰게)',
    test: (f) => /\.tsx?$/.test(f.name) && /function isTyping|function isTypingTarget|function isEditable/.test(f.src),
    answer: 'shared/keyboard의 isTypingTarget',
  },
  {
    name: '요소 폭을 재서 좁은 배치로 바꾸기(ResizeObserver)',
    test: (f) => /\.tsx$/.test(f.name) && /new ResizeObserver/.test(f.src) && /set(Narrow|Compact|Vertical|Width)\(/.test(f.src),
    answer: 'shared/size의 useElementWidth (배치·크기만 바뀌면 CSS @container가 먼저)',
  },
  {
    name: '첨부 파일 칩(이름·크기·첨부 취소)',
    test: (f) => /\.tsx$/.test(f.name) && /첨부 취소/.test(f.src) && !/<Attachment\b/.test(f.src),
    answer: 'core Attachment (sm 알약 · md 카드, progress·error·onRemove·action)',
  },
  {
    name: '직접 짠 접기 머리(aria-expanded 버튼 + 셰브런)',
    // 클래스와 aria-expanded가 같은 요소에 — 한 파일에 구역 머리글(landing-section-head)과 햄버거 버튼이 따로 있는 것은 아니다
    test: (f) =>
      /\.tsx$/.test(f.name) &&
      /className="[a-z0-9-]+-(section|group|folder)-(toggle|head)"[^<>]*aria-expanded=|aria-expanded=[^<>]*className="[a-z0-9-]+-(section|group|folder)-(toggle|head)"/.test(
        f.src,
      ),
    answer: 'Collapse · Accordion · Menu children으로 되는지 먼저 본다',
  },
  {
    name: '겹친 아바타 묶음을 직접 짬',
    test: (f) => /\.css$/.test(f.name) && /\.[a-z0-9-]+-(avatars|faces)\s*[{,]/.test(f.src),
    answer: 'AvatarGroup',
  },
  {
    name: 'Drawer가 부모 높이를 채우게 덮어씀',
    test: (f) => /\.css$/.test(f.name) && /-drawer\s*\{[^}]*grid-template-rows:\s*minmax\(0,\s*1fr\)/.test(f.src),
    answer: 'Drawer fill',
  },
  {
    name: '상태 점(작은 원 + 배경색)을 직접 짬',
    // 6–10px 원에 배경색 — 차트·SVG 점(fill)과 캐러셀 점 버튼은 빠진다
    test: (f) =>
      /\.css$/.test(f.name) &&
      [...f.src.matchAll(/^\.[a-z0-9-]+-dot\s*\{([^}]*)\}/gm)].some(
        (m) =>
          /\bwidth:\s*(6|7|8|9|10)px/.test(m[1]) &&
          /border-radius:\s*(50%|var\(--nw-radius-(round|pill)\))/.test(m[1]) &&
          /background(-color)?\s*:/.test(m[1]),
      ),
    answer: 'core Status (color · size xs–xl · pulse, 나타날 때 팝)',
  },
  {
    name: '분류 · 계열(종류 · 채널 · 트랙 · 태그)을 장식 회색 --nw-tone-*로 칠함',
    // 데이터 지도에 tone 색을 적거나, 종류별 data 속성 규칙이 tone을 고른다 — 뜻이 있는 구분은 분류색
    test: (f) =>
      (/\.tsx?$/.test(f.name) && /(color|fill|tone)\s*:\s*'var\(--nw-tone-[1-4]|\[\s*'--nw-tone-[1-4]'/.test(f.src)) ||
      (/\.css$/.test(f.name) &&
        (f.src.match(/\[data-(kind|type|category|cat|channel|track|tag|label|series)=[^\]]+\][^{]*\{[^}]*var\(--nw-tone-[1-4]/g) ?? [])
          .length >= 2),
    answer:
      '분류색 --nw-cat-1…6 — 번호를 데이터에 고정, 태그는 Badge category, 점 · 막대는 var(--nw-cat-N), 바탕은 -soft + 글자 -strong. 상태면 상태색, 뜻 없는 장식만 tone',
  },
  {
    name: '항목 한쪽 변에만 색 띠(border-left · border-top · inset 그림자 · 가장자리 막대)',
    // 색 있는 한 변 border(2px 이상), inset Npx 0 0 그림자, 가장자리에 붙인 가는 ::before 막대 — 회색 선(--nw-line) · currentColor(화살표) · 점선(지도 경로) · 장식 회색 tone(인용)은 뺀다
    test: (f) =>
      /\.css$/.test(f.name) &&
      (/border-(left|inline-start|right|inline-end|top|block-start)\s*:\s*[2-6]px solid var\(--(nw-(cat|primary|accent|selected|info|success|warning|error|brand)|_tone\)|[a-z]+(-[a-z]+)*-tone\))/.test(f.src) ||
        /box-shadow\s*:\s*inset (-?[2-6]px 0|0 -?[2-6]px) 0 var\(--(nw-(cat|primary|accent|selected|info|success|warning|error)|_tone\)|[a-z]+(-[a-z]+)*-tone\))/.test(f.src) ||
        /::before\s*\{[^}]*inset-block:\s*0;[^}]*width:\s*[2-5]px;[^}]*background:\s*var\(--nw-(selected|primary|accent|cat)/.test(f.src)),
    answer:
      '띠를 빼고 바탕으로 — 종류는 color-mix(var(--nw-cat-N) 20%, var(--nw-card)) · Status · Badge, 선택은 --nw-selected-soft 바탕(core 메뉴), 멘션 · 경고는 상태색 옅은 바탕',
  },
  {
    name: '사이트 틀 화면이 본문 최대 폭 · 양옆 여백 식을 따로 짬',
    // (100cqi - 1200px) / 2 같은 가운데 여백 식, 또는 site-frame 화면의 width: min(100%, …) + margin auto 페이지 상자
    test: (f) =>
      /\.css$/.test(f.name) &&
      f.name !== 'site-frame.css' &&
      (/\(100(cqi|%) - \d{3,4}px\) \/ 2/.test(f.src) ||
        (/var\(--site-frame-/.test(f.src) && /width:\s*min\(100%,\s*(\d{4}px|[6-9]\d(\.\d+)?rem)\)/.test(f.src))),
    answer:
      'site-frame — 머리줄과 본문이 같은 1360px · 같은 여백을 쓴다. 본문 맨 바깥 상자에 padding-inline: var(--site-frame-pad)(좁을 때 여백만이면 var(--site-frame-gutter))',
  },
  {
    name: '새로 더한 · 바뀐 줄 반짝임 keyframes를 직접 짬',
    // 바탕색(또는 테두리 · 외곽선)이 물들었다가 돌아오는 화면별 keyframes
    test: (f) => /\.css$/.test(f.name) && /@keyframes [a-z0-9-]+-(flash|fresh)(-[a-z])?\s*\{/.test(f.src),
    answer: 'core keyframes nw-flash (animation: nw-flash 1.6s var(--nw-ease-out), 색은 --nw-flash)',
  },
  {
    name: '섹션 머리글(eyebrow·kicker)을 직접 짬',
    test: (f) => /\.css$/.test(f.name) && /^\.[a-z0-9-]+-(eyebrow|kicker)\s*\{/m.test(f.src),
    answer: 'core SectionHeading (제목·설명까지 한 묶음) · 한 줄만이면 Typography variant=overline. 히어로 디스플레이(cta-banner·landing-hero)·기사·강의 머리는 한 화면짜리 제목이라 둔다',
  },
  {
    name: '상세 페이지 구역(목차 점프 제목) · 머리 / 본문 | 붙는 옆 칸을 직접 짬',
    // 구역 제목(h2 · -section-title)에 scroll-margin-top — 목차가 점프해 포커스하는 제목. 랜딩 · 대시보드의 앵커 구역(구역 자체에만)은 빼고
    test: (f) =>
      /\.css$/.test(f.name) &&
      !/(^|\/)(detail-page|section-nav)\.css$/.test(f.name) &&
      /^\.[a-z0-9-]+-section(-head)?(\s+h2|-title)\s*\{[^}]*scroll-margin-top/m.test(f.src),
    answer: 'layouts/detail-page — DetailSection(id · title · extra · divided) · 머리 / 본문 | 옆 칸은 DetailPage(head · aside · after)',
  },
  {
    name: '복사 버튼의 복사됨 상태를 직접 짬',
    test: (f) => /.tsx$/.test(f.name) && /setCopied|'복사됨'/.test(f.src) && !/CopyButton/.test(f.src),
    answer: 'core CopyButton (복사만 하고 토스트로 알리면 shared copyWithToast)',
  },
  {
    name: '검색어를 <mark>로 쪼개 감쌈',
    // 검색어로 쪼갠 것만 — split(new RegExp(…)) 또는 toLowerCase().indexOf(…). 퍼지 색인(빠른 열기) · 정규식 찾기 결과 한 건 ·
    // 채운 변수 값(프롬프트 미리보기)처럼 위치가 따로 정해진 <mark>는 HighlightText로 표현되지 않는다
    test: (f) =>
      /\.tsx$/.test(f.name) &&
      /<mark\b/.test(f.src) &&
      /\.split\(new RegExp\(|\.toLowerCase\(\)\.indexOf\(/.test(f.src) &&
      !/HighlightText/.test(f.src),
    answer: 'core HighlightText (검색어 일치만 — 퍼지 색인·정규식 결과처럼 한 화면에만 있는 강조는 그 화면 클래스 하나로)',
  },
  {
    name: '입력 중 점 세 개 애니메이션을 직접 짬',
    test: (f) => /\.css$/.test(f.name) && /@keyframes [a-z0-9-]*(dot|typing|bounce-dot)/.test(f.src),
    answer: 'core Loading variant="dots"',
  },
  {
    name: '아바타 크기를 --_size로 덮어씀',
    test: (f) => /\.css$/.test(f.name) && /avatar[^{]*\{[^}]*--_size\s*:/.test(f.src),
    answer: 'Avatar size(2xs·xs·sm…) — 사이 크기가 여러 곳이면 core에 크기 추가',
  },
  {
    name: '개수 알약(안 읽은 수·탭 옆 숫자)을 직접 짬',
    test: (f) =>
      /\.css$/.test(f.name) &&
      [...f.src.matchAll(/^\.[a-z0-9-]+-(count|badge|unread)\s*\{([^}]*)\}/gm)].some(
        (m) => /border-radius:\s*var\(--nw-radius-pill\)/.test(m[2]) && /background\s*:/.test(m[2]),
      ),
    answer: 'Badge count (탭이면 Tabs items[].count, 메뉴면 Menu 개수)',
  },
  {
    name: 'Tabs 패널 여백을 덮어씀(.nw-tabs__panels)',
    test: (f) => /\.css$/.test(f.name) && /\.nw-tabs__panels\s*\{[^}]*padding/.test(f.src),
    answer: 'Tabs panelSpacing',
  },
  {
    name: 'core 컴포넌트 모양을 화면 CSS로 덮어씀',
    test: (f) =>
      /\.css$/.test(f.name) &&
      /\.nw-[a-z-]+(__[a-z-]+)?(--[a-z-]+)?\s*[^{]*\{[^}]*(border-radius|background|border(-color)?|box-shadow|font-size|height|padding)\s*:/.test(f.src),
    answer: '배치(간격·폭·grid 자리)만 허용 — 모양이면 core에 옵션',
  },
];

console.log(`\n[repeats] ${focus ? `'${focus}'가 걸린 것` : '갤러리 모듈·레이아웃 전체'}\n`);
console.log('1) 알려진 반복');
let shown = 0;
for (const rule of KNOWN) {
  const hits = files.filter(rule.test).map((f) => f.name);
  if (hits.length < 2 || !touches(hits)) continue;
  shown += 1;
  console.log(`  △ ${rule.name} — ${hits.length}곳 → ${rule.answer}`);
  console.log(`     ${hits.slice(0, 14).join(' ')}${hits.length > 14 ? ' …' : ''}`);
}
if (!shown) console.log('  ✓ 없음');

// 2) 클래스 역할 ---------------------------------------------------------------------------
const roles = new Map();
for (const file of files.filter((f) => f.name.endsWith('.css'))) {
  const seen = new Set();
  for (const m of file.src.matchAll(/^\.([a-z0-9]+(?:-[a-z0-9]+)+)\s*[{,:]/gm)) {
    const role = m[1].split('-').pop();
    if (seen.has(role)) continue;
    seen.add(role);
    if (!roles.has(role)) roles.set(role, []);
    roles.get(role).push(`${file.name}:.${m[1]}`);
  }
}
// 구조 이름(머리·몸통·제목 …)은 어디에나 있는 게 정상이라 뺀다
const STRUCTURAL = new Set([
  'head', 'body', 'title', 'text', 'label', 'icon', 'name', 'main', 'inner', 'content', 'list', 'item', 'row', 'grid',
  'meta', 'value', 'actions', 'foot', 'section', 'heading', 'line', 'top', 'bar', 'panel', 'card', 'shell', 'frame',
  'slot', 'art', 'brand', 'link', 'form', 'scroll', 'unit', 'time', 'total', 'hint', 'caption', 'note', 'track',
]);
const ranked = [...roles]
  .filter(([role, hits]) => hits.length >= MIN && !STRUCTURAL.has(role) && touches(hits.map((h) => h.split(':')[0])))
  .sort((a, b) => b[1].length - a[1].length);
console.log(`\n2) 같은 역할 이름의 CSS 블록 (${MIN}개 파일 이상, 구조 이름 제외)`);
if (!ranked.length) console.log('  ✓ 없음');
for (const [role, hits] of ranked.slice(0, 25)) {
  console.log(`  -${role}  ${hits.length}곳: ${hits.slice(0, 6).map((h) => h.split(':')[1]).join(' ')}${hits.length > 6 ? ' …' : ''}`);
}
console.log('\n열어 보고 모양·동작이 같으면 core(또는 shared)로 올린다 — references/inventory.md "만들기 전에".');
