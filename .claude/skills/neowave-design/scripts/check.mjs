#!/usr/bin/env node
/**
 * NEOWAVE 제작 규칙 검사 — 만든 것이 제자리에 등록됐는지, 규칙을 어기지 않았는지 본다.
 *
 *   node .claude/skills/neowave-design/scripts/check.mjs component <PascalName>   (예: Suggestions)
 *   node .claude/skills/neowave-design/scripts/check.mjs module <id>              (예: faq)
 *   node .claude/skills/neowave-design/scripts/check.mjs layout <id>              (예: team-chat)
 *   node .claude/skills/neowave-design/scripts/check.mjs mobile <id>              (예: bank-home)
 *
 * ✗ = 고쳐야 한다(종료 코드 1), △ = 확인해 볼 것. 타입 검사·테스트·빌드를 대신하지 않는다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const CORE = path.join(ROOT, 'packages/neowave');
const GALLERY = path.join(ROOT, 'apps/gallery/src');

const [kind, name] = process.argv.slice(2);
if (!['component', 'module', 'layout', 'mobile', 'widget'].includes(kind) || !name) {
  console.log('사용법: check.mjs component <PascalName> | module <id> | layout <id> | mobile <id> | widget <id>');
  process.exit(2);
}

let errors = 0;
let warnings = 0;
const ok = (msg) => console.log(`  ✓ ${msg}`);
const bad = (msg) => (errors++, console.log(`  ✗ ${msg}`));
const warn = (msg) => (warnings++, console.log(`  △ ${msg}`));
const rel = (file) => path.relative(ROOT, file).replaceAll('\\', '/');
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase();
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** 패키지 CSS 어디에선가 선언된 --nw-* 이름 */
function declaredTokens() {
  const names = new Set();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.css')) {
        for (const m of stripComments(fs.readFileSync(full, 'utf8')).matchAll(/(--nw-[a-z0-9-]+)\s*:/g)) names.add(m[1]);
      }
    }
  };
  walk(path.join(CORE, 'src/styles'));
  return names;
}

/** icon-registry.ts의 ICONS 키 */
let iconCache;
function iconNames() {
  if (!iconCache) {
    const src = read(path.join(CORE, 'src/react/icon-registry.ts'));
    const map = src.slice(src.indexOf('export const ICONS'), src.indexOf('};', src.indexOf('export const ICONS')));
    iconCache = new Set([...map.matchAll(/^\s*'?([a-z0-9-]+)'?\s*:/gm)].map((m) => m[1]));
  }
  return iconCache;
}

/** CSS 한 파일의 공통 검사: 토큰만, 테마 분기 없음, 프레임워크 흔적 없음 */
function lintCss(file, { requireLayer }) {
  const raw = read(file);
  if (raw === null) return null;
  const css = stripComments(raw);
  const label = rel(file);

  if (requireLayer) {
    // 맨 바깥 블록: @layer components, 그리고 레이어에 들 수 없는 @property·@keyframes만 허용
    const outside = [];
    let depth = 0;
    let start = 0;
    let layered = false;
    for (let i = 0; i < css.length; i++) {
      if (css[i] === '{') {
        if (depth === 0) {
          const prelude = css.slice(start, i).trim();
          if (prelude === '@layer components') layered = true;
          else if (!/^@(property|keyframes)\b/.test(prelude)) outside.push(prelude.split('\n').pop().slice(0, 40));
        }
        depth++;
      } else if (css[i] === '}' && --depth === 0) start = i + 1;
    }
    if (!layered) bad(`${label}: 모든 규칙을 @layer components { … } 안에 둔다`);
    else if (outside.length) bad(`${label}: @layer components 밖의 규칙 ${outside.join(', ')}`);
    else ok(`${label}: @layer components 안`);
  }

  const hex = [...css.matchAll(/(?<![\w&-])#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
  if (hex.length) bad(`${label}: hex 색 ${[...new Set(hex)].slice(0, 5).join(' ')} — --nw-* 토큰이나 color-mix()로`);
  const rgb = css.match(/\b(rgba?|hsla?|oklch)\(/g);
  if (rgb) warn(`${label}: ${[...new Set(rgb)].join(' ')} 직접 색 — 토큰이 아니면 테마·다크에서 깨진다 (그림자 안의 투명 검정 정도만 허용)`);

  const branches = css.match(/\[data-(theme|nw-mode|nw-theme|nw-brand)[^\]]*\]/g);
  if (branches) bad(`${label}: 테마 분기 ${[...new Set(branches)].join(' ')} — 테마마다 다르면 역할 토큰을 만든다`);

  const tw = css.match(/--tw-|@apply\b|@theme\b|@tailwind\b/g);
  if (tw) bad(`${label}: Tailwind 흔적 ${[...new Set(tw)].join(' ')}`);

  if (/!important/.test(css)) warn(`${label}: !important — 레이어 순서로 해결되는지 먼저 본다`);

  const tokens = declaredTokens();
  const ownDecl = new Set([...css.matchAll(/(--nw-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  // core 컴포넌트가 여는 공개 변수: 자기 블록 이름으로 시작하고 읽는 곳마다 기본값이 있다 — var(--nw-calendar-cell, 2rem)
  const blocks = requireLayer ? [...new Set([...css.matchAll(/\.nw-([a-z0-9]+(?:-[a-z0-9]+)*)/g)].map((m) => m[1]))] : [];
  const isKnob = (t) => blocks.some((b) => t.startsWith(`--nw-${b}-`)) && !new RegExp(`var\\(\\s*${t}\\s*\\)`).test(css);
  const unknown = [...new Set([...css.matchAll(/var\(\s*(--nw-[a-z0-9-]+)/g)].map((m) => m[1]))].filter(
    (t) => !tokens.has(t) && !ownDecl.has(t) && !isKnob(t),
  );
  if (unknown.length) bad(`${label}: 없는 토큰 ${unknown.join(' ')} — tokens.css에서 이름을 확인`);
  else ok(`${label}: 쓴 --nw-* 토큰이 모두 존재`);

  for (const m of css.matchAll(/@property\s+(--_[a-z0-9-]+)/g)) {
    if (!/^--_[a-z]+-[a-z0-9-]+$/.test(m[1])) warn(`${label}: @property ${m[1]} — 문서 전체에서 하나인 이름이라 컴포넌트 접두사를 붙인다(--_radial-v)`);
  }

  const motion = new Set();
  walkRules(css, (selector, body, outer) => {
    const starting = outer.some((p) => p.startsWith('@starting-style')) || selector.startsWith('@starting-style');
    const reduced = outer.some((p) => /prefers-reduced-motion:\s*reduce/.test(p));
    // 이동 거리에 --nw-motion을 곱해야 reduced에서 사라진다
    for (const m of body.matchAll(/(?:^|;)\s*(translate\s*:[^;]*|transform\s*:[^;]*translate[^;]*)/g)) {
      const decl = m[1].trim();
      const moves = /var\(--nw-shift-|-?\d*\.?\d+(px|rem|em|%)/.test(decl.replace(/translate\s*:\s*0\s*0?\s*$/, ''));
      if (moves && !decl.includes('--nw-motion') && !reduced && (starting || /--nw-shift-/.test(decl)))
        motion.add(`"${selector.slice(0, 40)} { ${decl.slice(0, 50)} }" — 이동 거리에 var(--nw-motion)을 곱한다`);
    }
    for (const m of body.matchAll(/transition\s*:([^;]*)/g)) {
      for (const part of m[1].split(/,(?![^(]*\))/)) {
        const prop = part.trim().split(/\s+/)[0];
        if (/var\(--nw-spring-/.test(part) && !/^(scale|rotate|translate|transform)$/.test(prop))
          motion.add(`"${selector.slice(0, 40)}": 스프링을 ${prop}에 — 스프링은 transform(scale·rotate·translate)에만`);
        if (/^(top|left|right|bottom|inset|margin(-\w+)?)$/.test(prop))
          motion.add(`"${selector.slice(0, 40)}": ${prop}를 애니메이션 — transform(translate)으로`);
      }
    }
    // 움직이는 hover는 (hover: hover) and (pointer: fine) 안에서 (색만 바꾸는 hover는 괜찮다)
    if (/:hover\b/.test(selector) && !outer.some((p) => /\(hover:\s*hover\)/.test(p)) && /(^|;)\s*(transform|scale|translate|rotate|box-shadow)\s*:/.test(body))
      motion.add(`"${selector.slice(0, 50)}": 움직이는 hover가 (hover: hover) and (pointer: fine) 밖에 있다`);
  });
  for (const m of motion) warn(`${label}: ${m}`);
  return css;
}

/** 규칙마다 (셀렉터, 직접 선언, 바깥 at-rule·셀렉터 목록)을 넘긴다 */
function walkRules(css, visit) {
  const stack = [{ prelude: '', body: '' }];
  let buf = '';
  for (const ch of css) {
    if (ch === '{') {
      stack.push({ prelude: buf.trim().replace(/\s+/g, ' '), body: '' });
      buf = '';
    } else if (ch === '}') {
      const block = stack.pop();
      block.body += buf;
      buf = '';
      if (!stack.length) return;
      visit(block.prelude, block.body, stack.map((b) => b.prelude).filter(Boolean));
    } else if (ch === ';') {
      stack.at(-1).body += `${buf};`;
      buf = '';
    } else buf += ch;
  }
}

/** TSX 공통 검사: 클래스 조립·유틸리티 클래스·공용 헬퍼 우회 */
function lintTsx(file, { gallery }) {
  const src = read(file);
  if (src === null) return null;
  const label = rel(file);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // className={`nw-x--${v}`} · cx(`nw-x--${v}`) · const c = `nw-x__${v}` — 수정자·요소 클래스 조립(id용 `nw-tree-${id}`는 괜찮다)
  if (/(className=\{\s*|cx\([^)]*?)`[^`]*\bnw-[a-z0-9_-]*\$\{/.test(code) || /`[^`]*\bnw-[a-z0-9-]*(--|__)\$\{/.test(code))
    bad(`${label}: nw-* 클래스를 템플릿 리터럴로 조립 — 리터럴 룩업 맵(Record<T, string>)으로`);
  const icons = iconNames();
  const missingIcons = [...new Set([...code.matchAll(/<Icon\b[^>]*?\bname=["']([a-z0-9-]+)["']/g)].map((m) => m[1]))].filter((n) => !icons.has(n));
  if (missingIcons.length) bad(`${label}: 레지스트리에 없는 아이콘 ${missingIcons.join(' ')} — 아무것도 그리지 않는다. icon-registry.ts에 추가`);
  const UTILITY =
    /^(flex|inline-flex|grid|hidden|block|items-center|justify-between|gap-\d+|p[xytrbl]?-\d+|m[xytrbl]?-\d+|w-full|h-full|text-(xs|sm|base|lg|xl)|bg-[a-z-]+|rounded(-[a-z]+)?|btn|btn-[a-z]+|card-body|join-item|menu)$/;
  const classTokens = [...src.matchAll(/className=(?:"([^"]*)"|'([^']*)'|\{\s*['"`]([^'"`]*)['"`]\s*\})/g)].flatMap((m) =>
    (m[1] ?? m[2] ?? m[3] ?? '').split(/\s+/),
  );
  const util = classTokens.find((token) => UTILITY.test(token));
  if (util) bad(`${label}: 유틸리티/daisyUI 클래스 "${util}" — 이 저장소에는 없는 클래스다. 컴포넌트 props나 자기 CSS로`);
  // 템플릿 문자열 안(데모 파일 내용 같은 글)은 코드가 아니다
  const inCode = (re) => [...src.matchAll(re)].some((m) => (src.slice(0, m.index).match(/`/g)?.length ?? 0) % 2 === 0);
  if (gallery) {
    if (inCode(/crypto\.randomUUID/g)) bad(`${label}: crypto.randomUUID — LAN http에서 던진다. shared/ids의 newId()`);
    if (/navigator\.clipboard/.test(src)) warn(`${label}: navigator.clipboard 직접 — shared/clipboard의 copyText/copyWithToast`);
    if (/\btoast(\.\w+)?\(/.test(src) && /from '@neowave\/core'[^;]*\btoast\b|\{[^}]*\btoast\b[^}]*\}\s*from '@neowave\/core'/.test(src))
      warn(`${label}: core toast 직접 — shared/toast의 notify`);
    if (/matchMedia\(['"]\(prefers-reduced-motion/.test(src)) warn(`${label}: matchMedia로 reduced motion — shared/motion의 prefersReducedMotion()/scrollBehavior()`);
    if (/aria-live=/.test(src) && !/LiveRegion|useAnnouncer/.test(src)) warn(`${label}: aria-live 직접 — shared/announce의 useAnnouncer + <LiveRegion>`);
    if (/style=\{\{[^}]*#[0-9a-fA-F]{3,8}/.test(src)) bad(`${label}: 인라인 style에 hex 색`);
    // 이미 core·shared로 올린 모양·동작을 다시 짠다 (전체는 scripts/repeats.mjs)
    if (/function isTyping\w*\(/.test(src)) warn(`${label}: 입력 중 판별을 직접 — shared/keyboard의 isTypingTarget`);
    if (/<dl\b/.test(src) && /<Kbd(Group)?\b/.test(src) && !/ShortcutList/.test(src)) warn(`${label}: <dl> + Kbd 단축키 목록 — core ShortcutList`);
  }
  return src;
}

/** 갤러리 CSS: 자기 접두사 밖의 클래스와 core 클래스 재스타일, 다시 짠 빈 상태를 알린다 */
function prefixCheck(css, file, prefix) {
  // EmptyState에 자리 클래스로 붙인 것(여백·폭만)은 괜찮다 — 모양(테두리·색·정렬·모션)을 다시 짰을 때만
  const empty = [...css.matchAll(/^\.([a-z0-9-]+-empty)\s*\{([^}]*)\}/gm)].find((m) =>
    /\b(border|background|color|text-align|justify-items|animation|font-size)\s*:/.test(m[2]),
  );
  if (empty) warn(`${rel(file)}: .${empty[1]} — 빈 상태·결과 화면을 CSS로 다시 짬. core EmptyState로(배치만 남긴다)`);
  const classes = [...new Set([...css.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]))];
  const core = classes.filter((c) => c.startsWith('nw-'));
  const foreign = classes.filter((c) => !c.startsWith('nw-') && c !== prefix && !c.startsWith(`${prefix}-`) && !c.startsWith('is-'));
  if (foreign.length) warn(`${rel(file)}: "${prefix}-" 밖의 클래스 ${foreign.slice(0, 6).join(' ')}${foreign.length > 6 ? ' …' : ''} — 다른 화면·갤러리 셸과 부딪칠 수 있다`);
  else ok(`${rel(file)}: 클래스가 모두 "${prefix}" 접두사`);
  if (core.length)
    warn(`${rel(file)}: core 클래스를 건드린다 (${core.slice(0, 5).join(' ')}${core.length > 5 ? ' …' : ''}) — 배치(간격·폭·grid 자리)만이면 괜찮고, 모양을 바꾸면 core에 옵션을 추가한다`);
}

function checkComponent(Name) {
  const k = kebab(Name);
  console.log(`\n[component] ${Name}  (CSS 블록 nw-${k})`);
  let tsx = path.join(CORE, 'src/react', `${Name}.tsx`);
  if (!fs.existsSync(tsx)) {
    // 한 파일에 여러 컴포넌트가 있는 경우(Label → Fieldset.tsx 같은)
    const host = fs
      .readdirSync(path.join(CORE, 'src/react'))
      .find((f) => f.endsWith('.tsx') && !f.includes('.stories.') && new RegExp(`export (const|function) ${Name}\\b`).test(read(path.join(CORE, 'src/react', f))));
    if (host) tsx = path.join(CORE, 'src/react', host);
  }
  const file = path.basename(tsx, '.tsx');
  const src = lintTsx(tsx, { gallery: false });
  if (src === null) return bad(`${rel(tsx)}이 없다`);
  ok(rel(tsx));
  if (new RegExp(`export (interface|type) ${Name}\\w*Props\\b`).test(src)) ok(`${Name}…Props export`);
  else bad(`export interface ${Name}Props가 없다 — 모든 props 인터페이스를 export`);
  if (/forwardRef/.test(src)) ok('forwardRef');
  else warn('forwardRef 없음 — DOM 요소를 그리는 컴포넌트면 ref를 넘긴다');
  if (new RegExp(`${Name}\\.displayName\\s*=`).test(src)) ok('displayName');
  else warn(`${Name}.displayName이 없다`);
  if (/@example/.test(src)) ok('JSDoc @example');
  else warn('컴포넌트 JSDoc에 @example이 없다');

  const index = read(path.join(CORE, 'src/react/index.ts'));
  if (
    new RegExp(`export \\{[^}]*\\b${Name}\\b[^}]*\\} from '\\./${file}'`).test(index) ||
    index.includes(`export * from './${file}';`)
  )
    ok('src/react/index.ts에서 export');
  else bad(`src/react/index.ts에 export { ${Name} } from './${file}' 가 없다 — 공개 API가 아니다`);
  if (new RegExp(`export type \\{[^}]*\\b${Name}\\w*Props\\b`).test(index)) ok('index.ts에서 타입 export');
  else warn(`index.ts에 export type { ${Name}Props … } 가 없다`);

  // 하위 컴포넌트(Textarea → Input.tsx)는 host 파일의 CSS·스토리를 본다
  const cssKebab = fs.existsSync(path.join(CORE, 'src/styles/components', `${k}.css`)) ? k : kebab(file);
  const cssFile = path.join(CORE, 'src/styles/components', `${cssKebab}.css`);
  const css = lintCss(cssFile, { requireLayer: true });
  if (css === null) warn(`${rel(cssFile)}이 없다 — 다른 컴포넌트의 클래스만 쓰는 경우에만 괜찮다`);
  else {
    const reg = read(path.join(CORE, 'src/styles/components/index.css'));
    if (reg.includes(`@import './${cssKebab}.css';`)) ok('components/index.css에 등록');
    else bad(`components/index.css에 @import './${cssKebab}.css'; 가 없다 — 번들에 실리지 않는다`);
    const build = read(path.join(CORE, 'scripts/build-css.js'));
    const required = build.slice(build.indexOf('const REQUIRED'), build.indexOf('];', build.indexOf('const REQUIRED')));
    if (required.includes(`.nw-${cssKebab}`)) ok('build-css.js REQUIRED에 대표 클래스');
    else warn(`scripts/build-css.js의 REQUIRED에 '.nw-${cssKebab}…' 대표 클래스를 넣는다(빠지면 빌드가 잡는다)`);
    // 자기 블록이 없는 셀렉터에서 다른 컴포넌트 클래스를 정의하면 전역으로 그 컴포넌트를 바꾼다
    const foreign = new Set();
    // 같은 파일이 내보내는 컴포넌트들(Input·Textarea, Command·CommandDialog)의 블록은 자기 것
    const ownBlocks = [...new Set([cssKebab, ...[...src.matchAll(/export (?:const|function) ([A-Z]\w*)/g)].map((m) => kebab(m[1]))])].map((b) => `nw-${b}`);
    walkRules(css, (selector) => {
      if (selector.startsWith('@')) return;
      for (const sel of selector.split(/,(?![^(]*\))/)) {
        const classes = [...sel.matchAll(/\.(nw-[\w-]+)/g)].map((m) => m[1]);
        const own = (c) => ownBlocks.some((b) => c === b || c.startsWith(`${b}-`) || c.startsWith(`${b}_`));
        if (classes.length && !classes.some(own)) foreign.add(sel.trim().slice(0, 40));
      }
    });
    if (foreign.size) warn(`${rel(cssFile)}: 자기 블록(nw-${cssKebab}) 없이 다른 클래스를 정의 — ${[...foreign].slice(0, 4).join(' · ')}${foreign.size > 4 ? ' …' : ''} (품을 때는 .nw-${cssKebab} .nw-x 두 클래스로)`);
  }

  const ownStory = path.join(CORE, 'src/react', `${Name}.stories.tsx`);
  const storyFile = fs.existsSync(ownStory) ? ownStory : path.join(CORE, 'src/react', `${file}.stories.tsx`);
  const story = read(storyFile);
  if (story === null) bad(`${rel(storyFile)}이 없다 — 갤러리 문서·미리보기가 스토리에서 나온다`);
  else {
    const types = read(path.join(GALLERY, 'registry/types.ts'));
    const cats = [...types.slice(types.indexOf('CATEGORIES'), types.indexOf('] as const')).matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const title = /\btitle:\s*'([^'/]+)\/([^']+)'/.exec(story);
    if (!title) bad('스토리 meta에 title: \'분류/이름\'이 없다');
    else if (!cats.includes(title[1])) bad(`스토리 분류 "${title[1]}"가 갤러리 분류(${cats.join(', ')})에 없다`);
    else ok(`스토리 title ${title[1]}/${title[2]}`);
    if (title) {
      // 이름 부분이 주소(#/c/<kebab>)와 PAGE ID가 된다
      if (!/^[A-Z][A-Za-z0-9]*$/.test(title[2])) bad(`스토리 이름 "${title[2]}" — 공백 없는 PascalName이어야 주소·PAGE ID가 깨지지 않는다`);
      else if (title[2] !== Name && title[2] !== file) warn(`스토리 이름 "${title[2]}"이 컴포넌트 이름과 다르다 — PAGE ID가 NW-C-${kebab(title[2]).toUpperCase()}가 된다`);
      const twins = fs
        .readdirSync(path.join(CORE, 'src/react'))
        .filter((f) => f.endsWith('.stories.tsx') && path.join(CORE, 'src/react', f) !== storyFile)
        .filter((f) => kebab(/\btitle:\s*'[^'/]+\/([^']+)'/.exec(read(path.join(CORE, 'src/react', f)))?.[1] ?? '') === kebab(title[2]));
      if (twins.length) bad(`스토리 이름 "${title[2]}"이 ${twins.join(', ')}와 겹친다 — 같은 주소가 된다`);
    }
    if (/gallery:\s*\{/.test(story) && /description:/.test(story)) ok('parameters.gallery.description');
    else warn('스토리 parameters.gallery { description, cssClass, props }가 없다 — 갤러리 상세 페이지 설명이 빈다');
    if (/tags:\s*\[[^\]]*'autodocs'/.test(story)) ok("tags: ['autodocs']");
    else warn("tags: ['autodocs']가 없다");
  }
  const tests = fs.readdirSync(path.join(CORE, 'tests')).filter((f) => (f.startsWith(Name) || f.startsWith(file)) && /\.test\.tsx?$/.test(f));
  if (tests.length) ok(`테스트 ${tests.join(', ')}`);
  else warn(`tests/${Name}.test.tsx가 없다 — 키보드·상태·ARIA가 있는 컴포넌트는 테스트를 둔다`);
}

function catalogEntry(catalogFile, id) {
  // 카탈로그 배열 안에서만 찾는다 — layoutTabs의 { id: 'landing' } 같은 다른 목록과 겹치지 않게
  const all = read(catalogFile);
  const src = all.slice(Math.max(0, all.search(/export const \w*[cC]atalog\b/)));
  const at = src.search(new RegExp(`id:\\s*'${id}'`));
  if (at < 0) return null;
  const block = src.slice(at, src.indexOf('}', at));
  const field = (key) => new RegExp(`${key}:\\s*'([^']*)'`).exec(block)?.[1];
  return { pageId: field('pageId'), source: field('source'), tab: field('tab'), group: field('group'), category: field('category') };
}

function checkModule(id) {
  console.log(`\n[module] ${id}`);
  const entry = catalogEntry(path.join(GALLERY, 'modules/catalog.ts'), id);
  if (!entry) return bad(`modules/catalog.ts에 id: '${id}' 항목이 없다`);
  ok(`catalog 항목 ${entry.pageId} (${entry.category})`);
  if (!/^NW-M-[A-Z0-9-]+$/.test(entry.pageId ?? '')) bad(`pageId "${entry.pageId}" — NW-M-<ID> 형식`);
  const modulesPage = read(path.join(GALLERY, 'pages/Modules.tsx'));
  const map = modulesPage.slice(modulesPage.indexOf('const components'));
  if (new RegExp(`(^|\\s)'?${id}'?:\\s*\\w+Module`, 'm').test(map)) ok('pages/Modules.tsx components 맵에 등록');
  else bad(`pages/Modules.tsx의 components 맵에 '${id}': <Name>Module 이 없다 — 그리드에 안 나온다`);
  const tsx = path.join(GALLERY, 'modules', entry.source ?? `${id}.tsx`);
  const src = lintTsx(tsx, { gallery: true });
  if (src === null) return bad(`${rel(tsx)}이 없다`);
  const css = lintCss(path.join(GALLERY, 'modules', `${id}.css`), { requireLayer: false });
  if (css === null) warn(`modules/${id}.css가 없다 (core 컴포넌트만으로 충분하면 괜찮다)`);
  else {
    if (src.includes(`'./${id}.css'`)) ok(`${id}.css import`);
    else warn(`${entry.source}이 './${id}.css'를 import하지 않는다 — 스타일이 실리지 않는다`);
    prefixCheck(css, path.join(GALLERY, 'modules', `${id}.css`), id);
    if (!/@container/.test(css)) warn(`modules/${id}.css: @container 없음 — 카드 한 칸(좁음)일 때를 자기 폭으로 맞춘다`);
  }
  const catalogSrc = read(path.join(GALLERY, 'modules/catalog.ts'));
  const block = catalogSrc.slice(catalogSrc.search(new RegExp(`id:\\s*'${id}'`)), catalogSrc.indexOf('}', catalogSrc.search(new RegExp(`id:\\s*'${id}'`))));
  const icon = /icon:\s*'([^']+)'/.exec(block)?.[1];
  if (icon && !iconNames().has(icon)) bad(`catalog icon '${icon}'이 icon-registry.ts에 없다 — 제목 옆 아이콘이 비어 보인다`);
  const index = read(path.join(CORE, 'src/react/index.ts'));
  const listed = [...(/components:\s*\[([^\]]*)\]/.exec(block)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const unknownParts = listed.filter((n) => !new RegExp(`\\b${n}\\b`).test(index));
  if (unknownParts.length) warn(`catalog components의 ${unknownParts.join(', ')} — core에서 export되는 이름이 아니다(사용한 컴포넌트 링크가 깨진다)`);
  if (!/export (interface|type) \w+ModuleProps/.test(src))
    warn('props가 없다 — 페이지가 이 모듈을 조립할 수 있게 데이터·핸들러·문구를 props로(기본값 = 지금 데모)');
}

/* 랜딩 글자 체계(layouts/landing-type.css) — 굵기 · 크기 · 자간 · 글자색은 역할 변수로만. 그림 글자는 같은 줄에 art 주석 */
const LANDING_TYPE_RULES = [
  [/font-weight:\s*(\d|var\(--nw-weight-)/, '굵기 숫자 · core 굵기 토큰 → --landing-weight-title|display (본문은 물려받음)'],
  [/font-size:[^;]*\d(px|rem)\b/, '크기 숫자 → --landing-text-* (섹션 제목은 SectionHeading lg)'],
  [/letter-spacing:\s*-?[\d.]+(px|em)/, '자간 숫자 → --nw-tracking-display|tight'],
  [/(^|[\s;{])color:\s*(var\(--nw-ink-subtle\)|color-mix\()/, '글자색 → --nw-ink | --nw-ink-muted 둘뿐'],
];
function landingTypeCheck(file) {
  const hits = [];
  read(file)
    .split(/\r?\n/)
    .forEach((line, i) => {
      if (/\/\*\s*art\b/.test(line)) return;
      for (const [re, why] of LANDING_TYPE_RULES) if (re.test(line)) hits.push(`${i + 1}: ${line.trim()} — ${why}`);
    });
  if (!hits.length) return ok(`${rel(file)}: 랜딩 글자 체계(landing-type) 역할만 쓴다`);
  bad(`${rel(file)}: 랜딩 글자 체계 밖의 값 ${hits.length}곳 — layouts/landing-type.css 머리 주석이 규칙, 그림 글자는 /* art */`);
  for (const h of hits.slice(0, 10)) console.log(`      ${h}`);
  if (hits.length > 10) console.log(`      … ${hits.length - 10}곳 더`);
}

function checkLayout(id) {
  console.log(`\n[layout] ${id}`);
  const entry = catalogEntry(path.join(GALLERY, 'layouts/catalog.ts'), id);
  if (!entry) return bad(`layouts/catalog.ts에 id: '${id}' 항목이 없다`);
  ok(`catalog 항목 ${entry.pageId} (${entry.tab} · ${entry.group})`);
  const TABS = ['landing', 'system', 'tool', 'etc'];
  if (!TABS.includes(entry.tab ?? '')) bad(`tab "${entry.tab}" — landing(랜딩) · system(시스템) · tool(도구) · etc(기타) 중 하나`);
  if (!entry.group) bad('group이 없다 — 탭 안의 묶음 이름(사이드바 라벨)');
  if (!/^NW-L-[A-Z0-9-]+$/.test(entry.pageId ?? '')) bad(`pageId "${entry.pageId}" — NW-L-<ID> 형식`);
  const layoutPage = read(path.join(GALLERY, 'pages/Layout.tsx'));
  const map = layoutPage.slice(layoutPage.indexOf('const examples'));
  if (new RegExp(`(^|\\s)'?${id}'?:\\s*\\w+`, 'm').test(map)) ok('pages/Layout.tsx examples 맵에 등록');
  else bad(`pages/Layout.tsx의 examples 맵에 '${id}' 가 없다`);
  const readme = read(path.join(GALLERY, 'layouts/README.md'));
  if (readme.includes(entry.pageId)) ok('layouts/README.md 표에 있다');
  else warn(`layouts/README.md 표에 ${entry.pageId} 줄을 넣는다`);
  const dir = path.join(GALLERY, 'layouts');
  const files = fs.readdirSync(dir).filter((f) => f === entry.source || f.startsWith(`${id}-`) || f === `${id}.css`);
  for (const f of files.filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.mjs'))) lintTsx(path.join(dir, f), { gallery: true });
  if (!fs.existsSync(path.join(dir, entry.source ?? ''))) bad(`layouts/${entry.source}이 없다`);
  else ok(`layouts/${entry.source}`);
  const cssFile = path.join(dir, `${id}.css`);
  const css = lintCss(cssFile, { requireLayer: false });
  if (css === null) warn(`layouts/${id}.css가 없다`);
  else {
    prefixCheck(css, cssFile, id);
    if (!/@container/.test(css)) warn(`${rel(cssFile)}: @container 없음 — .layout-example이 inline-size 컨테이너라 화면 폭은 @container로 맞춘다`);
  }
  const usesLandingType = files.some((f) => /\.tsx$/.test(f) && /landing-type|<LandingSite\b/.test(read(path.join(dir, f))));
  if (usesLandingType && css !== null) landingTypeCheck(cssFile);
  const moduleImports = files.some((f) => /\.tsx$/.test(f) && /from '\.\.\/modules\//.test(read(path.join(dir, f))));
  if (!moduleImports) warn('모듈을 하나도 쓰지 않는다 — 이미 있는 모듈이 다루는 구역이면 모듈을 조립한다(references/layout.md)');
}

/** 모바일 화면(NW-MB-*) — 등록, 공통 규칙, 카드 묶음 구성(references/mobile.md 3절) */
function checkMobile(id) {
  console.log(`\n[mobile] ${id}`);
  const dir = path.join(GALLERY, 'mobile');
  const entry = catalogEntry(path.join(dir, 'catalog.ts'), id);
  if (!entry) return bad(`mobile/catalog.ts에 id: '${id}' 항목이 없다`);
  ok(`catalog 항목 ${entry.pageId} (${entry.tab} · ${entry.group})`);
  if (!['commerce', 'finance', 'social', 'life', 'common'].includes(entry.tab ?? '')) bad(`tab "${entry.tab}" — commerce · finance · social · life · common 중 하나`);
  if (!/^NW-MB-[A-Z0-9-]+$/.test(entry.pageId ?? '')) bad(`pageId "${entry.pageId}" — NW-MB-<ID> 형식`);
  if (new RegExp(`['"]?${id}['"]?:\\s*lazy\\(`).test(read(path.join(dir, 'screens.ts')))) ok('screens.ts 화면 지도에 등록');
  else bad(`screens.ts에 '${id}': lazy(...) 줄이 없다`);
  if (!entry.source || !fs.existsSync(path.join(dir, entry.source))) return bad(`mobile/${entry.source}이 없다`);

  // 화면 파일에서 시작해 ./mb-* 조각을 따라간다(한 앱을 여러 PAGE ID가 나눠 쓰면 접두사는 앱 이름 — mb-shop-)
  const files = new Set();
  const css = new Set();
  const visit = (name) => {
    const file = [name, `${name}.tsx`, `${name}.ts`].map((n) => path.join(dir, n)).find((f) => /\.tsx?$/.test(f) && fs.existsSync(f));
    if (!file || files.has(file)) return;
    files.add(file);
    for (const m of read(file).matchAll(/(?:from|import) '\.\/(mb-[\w-]+?)(\.css)?'/g)) {
      if (m[2]) css.add(`${m[1]}.css`);
      else visit(m[1]);
    }
  };
  visit(entry.source);
  const sources = [...files].map((file) => lintTsx(file, { gallery: true }) ?? '').join('\n');

  // 카드 묶음: 바탕에 글 · 목록을 맨몸으로 두지 않고, 구역 제목 · 상자는 공용 MobileSection
  const sections = (sources.match(/<MobileSection\b/g) ?? []).length;
  if (sections) ok(`카드 묶음 — MobileSection ${sections}곳`);
  else warn('MobileSection이 없다 — 내용 묶음을 상자에 넣는다(mobile.md 3절). 대화방 · 온보딩처럼 바탕을 그대로 쓰는 화면, 모듈이 grouped로 상자를 그리면 괜찮다');
  if (/<section\b/.test(sources)) warn('<section>을 직접 그린다 — 구역 제목 + 상자는 MobileSection');

  if (!css.size) warn('화면 CSS(./mb-<id>.css)를 import하지 않는다');
  for (const name of css) {
    const file = path.join(dir, name);
    const text = lintCss(file, { requireLayer: false });
    if (text === null) {
      bad(`${rel(file)}이 없다`);
      continue;
    }
    const prefix = name.replace(/\.css$/, '');
    prefixCheck(text, file, prefix);
    const boxes = [];
    const headings = [];
    const media = [];
    let pageBg = false;
    walkRules(text, (selector, body, outer) => {
      if (selector.startsWith('@')) {
        if (/^@media\b.*\b(min|max)-(width|height)\b/.test(selector)) media.push(selector);
        return;
      }
      if (outer.some((p) => p.startsWith('@keyframes'))) return;
      // 카드색 바탕 + 둥근 모서리 + 테두리/그림자 = 화면이 따로 짠 상자
      if (/background(-color)?:\s*var\(--nw-card\)/.test(body) && /border-radius:/.test(body) && /(box-shadow|border):/.test(body)) boxes.push(selector);
      if (/-(heading|section-title|section-head)\b/.test(selector) && /font-(size|weight):/.test(body)) headings.push(selector);
      if (selector === `.${prefix}` && /background(-color)?:\s*var\(--nw-(canvas|card|elevated)\)/.test(body)) pageBg = true;
    });
    if (boxes.length) warn(`${rel(file)}: 화면이 짠 카드 상자 ${boxes.slice(0, 3).join(' · ')} — 구역 상자는 MobileSection(box card · flush). 상자 안의 칸이면 괜찮다`);
    if (headings.length) warn(`${rel(file)}: 구역 제목을 CSS로 ${headings.slice(0, 3).join(' · ')} — MobileSection title · description`);
    if (media.length) bad(`${rel(file)}: 폭 @media "${media[0]}" — iframe이 휴대폰 폭이다. 360 · 390 · 430에 모두 맞게(필요하면 @container)`);
    if (pageBg) warn(`${rel(file)}: .${prefix}에 바탕색 — 바탕은 틀이 깐다(--nw-canvas-grouped). 페이지 색이 필요하면 var(--mb-page-bg)`);
  }
}

function checkWidget(id) {
  console.log(`\n[widget] ${id}`);
  const entry = catalogEntry(path.join(GALLERY, 'widgets/catalog.ts'), id);
  if (!entry) return bad(`widgets/catalog.ts에 id: '${id}' 항목이 없다`);
  ok(`catalog 항목 ${entry.pageId} (${entry.category})`);
  if (entry.pageId !== `NW-W-${id.toUpperCase()}`) bad(`pageId "${entry.pageId}" — NW-W-${id.toUpperCase()}`);
  const page = read(path.join(GALLERY, 'pages/Widgets.tsx')) ?? '';
  const map = page.slice(page.indexOf('const components'));
  if (new RegExp(`'${id}':\\s*\\w+Widget`).test(map)) ok('pages/Widgets.tsx components 맵에 등록');
  else bad(`pages/Widgets.tsx의 components 맵에 '${id}': <Name>Widget 이 없다 — 격자에 안 나온다`);
  const tsx = path.join(GALLERY, 'widgets', entry.source ?? `${id}.tsx`);
  const src = lintTsx(tsx, { gallery: true });
  if (src === null) return bad(`${rel(tsx)}이 없다`);
  if (/자리표시\(곧 채운다\)/.test(src)) bad(`${rel(tsx)}: 아직 자리표시다`);
  const cssFile = path.join(GALLERY, 'widgets', `wg-${id}.css`);
  const css = lintCss(cssFile, { requireLayer: false });
  if (css === null) return bad(`widgets/wg-${id}.css가 없다`);
  if (src.includes(`'./wg-${id}.css'`)) ok(`wg-${id}.css import`);
  else bad(`${entry.source}이 './wg-${id}.css'를 import하지 않는다`);
  // 공용 widget-* 클래스는 widgets.css가 정한다 — 위젯 CSS에서 다시 정의하지 않는다
  const shared = [...new Set([...stripComments(css).matchAll(/(^|[\s,}])\.(widget-[\w-]+)/g)].map((m) => m[2]))];
  if (shared.length) bad(`widgets/wg-${id}.css: 공용 클래스 ${shared.join(' ')}를 다시 정의 — widgets.css에 두거나 자기 wg-${id}-… 클래스로`);
  prefixCheck(css, cssFile, `wg-${id}`);
  if (!/Motion/.test(read(cssFile) ?? '')) warn(`widgets/wg-${id}.css: 머리 주석에 Motion(무엇이 움직이나 · reduced에서 무엇이 남나)이 없다`);
  if (/@media[^{]*\b(min|max)-width/.test(css)) bad(`widgets/wg-${id}.css: 폭 @media — 타일 크기는 @container widget(cqi · cqb)로`);
  const catalogSrc = read(path.join(GALLERY, 'widgets/catalog.ts'));
  const at = catalogSrc.search(new RegExp(`id:\\s*'${id}'`));
  const block = catalogSrc.slice(at, catalogSrc.indexOf('}', at));
  const icon = /icon:\s*'([^']+)'/.exec(block)?.[1];
  if (icon && !iconNames().has(icon)) bad(`catalog icon '${icon}'이 icon-registry.ts에 없다`);
  const index = read(path.join(CORE, 'src/react/index.ts'));
  const listed = [...(/components:\s*\[([^\]]*)\]/.exec(block)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const unknownParts = listed.filter((n) => !new RegExp(`\\b${n}\\b`).test(index));
  if (unknownParts.length) bad(`catalog components의 ${unknownParts.join(', ')} — core에서 export되는 이름이 아니다`);
  const used = listed.filter((n) => !new RegExp(`<${n}\\b`).test(src));
  if (used.length) warn(`catalog components의 ${used.join(', ')} — ${entry.source}에서 <${used[0]}>를 쓰지 않는다(목록과 화면을 맞춘다)`);
  if (/setInterval\(|requestAnimationFrame\(/.test(src)) warn(`${rel(tsx)}: 타이머 · rAF 직접 — widget-parts의 useWidgetInterval · useWidgetNow · useWidgetFrame(화면 밖에서 멈춘다)`);
}

if (kind === 'component') checkComponent(name);
if (kind === 'module') checkModule(name);
if (kind === 'layout') checkLayout(name);
if (kind === 'mobile') checkMobile(name);
if (kind === 'widget') checkWidget(name);

console.log(`\n${errors ? `✗ ${errors}개 고칠 것` : '✓ 막는 문제 없음'}${warnings ? `, △ ${warnings}개 확인` : ''}`);
process.exit(errors ? 1 : 0);
