# CLAUDE.md

Claude Code가 이 저장소에서 작업할 때 참고하는 안내입니다.

## 무엇인가

**NEOWAVE** React 디자인 시스템(`@neowave/core` v3.3.0)과 그 카탈로그 사이트(`apps/gallery`)를 담은
npm workspaces 모노레포입니다. UI(버튼·메뉴·제목·바탕)는 **흰색~검은색 사이 순수 회색만** 쓰고, 유채색은 상태 4색(info·success·warning·error)과
**콘텐츠에만 쓰는 분류색 6개**(`--nw-cat-1…6` — 차트 계열·분류 태그·종류 구분)뿐입니다.
**daisyUI도 Tailwind도 쓰지 않습니다.** 순수 CSS(`--nw-*` 토큰 + `nw-*` BEM 클래스)로 만듭니다.
유틸리티 클래스는 없습니다. Tailwind 클래스(`flex gap-2`, `bg-card` …)를 새로 쓰지 마세요 — 아무 효과가 없습니다.

> **이력.** v1(BEM + `--ds-*`, `html_markup/`에만 남음) → v2(Tailwind + daisyUI, `@bricks/core`, DOI INC)
> → v3(2026-12, NEOWAVE: daisyUI·Tailwind 제거, `@neowave/core`, `--nw-*` 토큰, `nw-*` BEM, 회색조 팔레트).
> v2 코드는 `main`의 v3 병합 이전 커밋에서 `packages/bricks/` 경로로 볼 수 있습니다.

## 저장소 구조

- **`packages/neowave`** (`@neowave/core`) — 디자인 시스템 패키지
  - `src/react/` — 컴포넌트 + Storybook 스토리. **공개 API는 `src/react/index.ts` 한 곳**
  - `src/styles/` — CSS 진입점(`neowave.css`), 토큰, 컴포넌트 CSS. **규칙은 `src/styles/README.md`**
  - `src/next/` — Next.js 서버/클라이언트 예제 2개
  - `scripts/` — `build-css.js`(먼저 `check-themes.js`로 테마 계약·대비를 검사), `build-js.js`
  - `tests/` — Vitest + jsdom 단위 테스트(`npm test --workspace=packages/neowave`)
- **`apps/gallery`** — 카탈로그·문서 Vite 앱(포트 5180). 구조는 `apps/gallery/README.md`
  - 상단 **모바일** 탭(`#/mobile`, `NW-MB-*`) — 휴대폰 틀 iframe 안의 앱 화면. `src/mobile/`, 만드는 법은 스킬의 `references/mobile.md`
- **`html_markup/`** — v1 정적 문서 사이트. **레거시이며 현재 패키지와 연결돼 있지 않다**
- **`.github/workflows/ci.yml`** — 빌드 검증만. 자동 배포 없음. 갤러리는 `npm run deploy:gallery`로 직접
  NAS(https://ui.xplay.kr)에 올린다 — `apps/gallery/README.md`의 "배포"

## 명령

### 루트

| 명령 | 설명 |
|------|------|
| `npm run gallery` | 갤러리 개발 서버 (5180) |
| `npm run build:gallery` | 갤러리 정적 빌드 |
| `npm run deploy:gallery` | 갤러리 빌드 → NAS `web/ui` 복사 (https://ui.xplay.kr) |
| `npm run storybook` | Storybook (6006) |
| `npm run build-storybook` | Storybook 정적 빌드 |
| `npm run build:neowave` | 타입 선언(`.d.ts`) 생성 → `dist/` |
| `npm run build:all` | 타입 선언 + CSS/JS 번들 |
| `npm run typecheck` | 패키지 타입 체크 |

### `packages/neowave`

`build` · `build:css` · `build:js` · `build:bundle` · `build:all` · `typecheck` · `watch`.

## 아키텍처

### 컴포넌트 패턴

`forwardRef` + 내보낸 props 인터페이스 + **리터럴 클래스 룩업 맵** + `displayName`.

```tsx
const COLOR: Record<ButtonColor, string> = {
  primary: 'nw-button--primary',
  secondary: 'nw-button--secondary',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ color, size = 'md', ...props }, ref) => (
    <button ref={ref} className={cx('nw-button', color && COLOR[color], SIZE[size])} {...props} />
  ),
);
Button.displayName = 'Button';
```

> ⚠️ **클래스를 템플릿 리터럴로 조립하지 마세요.** 코드에서 클래스 이름으로 검색이 안 됩니다.
> 반드시 리터럴 룩업 맵을 씁니다.

### 스타일 — 작업 전에 `src/styles/README.md`를 읽을 것

- 진입점 `src/styles/neowave.css` — `@layer tokens, themes, prefs, base, components;` 선언 후
  `tokens.css` → `brand.css` → `base.css`(리셋 + 문서 기본값) → `components/index.css`.
- **토큰은 `--nw-*`** (`tokens.css`): 색(`light-dark()`), 글자 크기(`--nw-text-*`), 라운드, 그림자, 모션, z-index, 역할 토큰.
- **테마는 세 축**이고 모두 HTML 속성이라 어느 요소에서든 범위를 연다 — 규칙은 `src/styles/themes/README.md`.
  - 모드 `data-nw-mode="light|dark|system"`(예전 `data-theme="neowave-light|dark"`는 별칭)
  - 스타일 `data-nw-theme="neowave|swiss|brutalism|aero|luxury|glass"`(`src/styles/themes/<id>.css`, `@layer themes`, 토큰만 덮어씀)
  - 브랜드 `data-nw-brand="<프리셋>|custom"` + `--nw-brand` → 주요 버튼·선택 상태만(`brand.css`)
  - 콘텐츠 범위 `data-nw-palette="neutral"`(색만 neowave 기본으로, 분류색도 회색)
  - JS: `applyAppearance`·`useAppearance`·`themeScript`(첫 페인트 전)·`ThemeController axis`. 색을 JS로 읽으면 `resolveColor`·`observeTheme`.
- 스토리·갤러리 예제의 배치는 `examples.css`의 `ex-*` 클래스(`ex-row`, `ex-stack`, `ex-grid`, `ex-caption` …)나
  인라인 style로 씁니다. 패키지 API가 아닙니다.
- 컴포넌트 CSS는 `src/styles/components/<kebab>.css` 하나씩, 전부 `@layer components` 안,
  클래스는 BEM + `nw-` 접두사(`nw-card__body`, `nw-button--outline`), 상태는 `is-*`/ARIA.
  색 × 변형은 로컬 변수(`--_tone`, `--_on-tone`, `--_tone-text`)로 풉니다 — `components/button.css`가 기준.
- 컴포넌트 CSS에 hex 값·`[data-theme]`·`[data-nw-mode]`·`[data-nw-theme]` 분기를 쓰지 않습니다. 역할색 글자는 `--nw-<role>-strong`(AA).
  강조·선택에는 ink가 아니라 primary·selected 토큰. 테마마다 달라야 하면 역할 토큰을 추가합니다(기본값 = 지금 값).
- 글자 크기는 16px rem 기준. UI 본문 `--nw-text-sm`(14px), 캡션 `--nw-text-xs`(12px). Pretendard / Varino / Caveat.
- **컴포넌트 CSS를 추가하면 `components/index.css`에 등록**합니다. `build-css.js`(esbuild)가 `@import`를 묶고,
  `REQUIRED`의 대표 클래스가 빠지거나 daisyUI·Tailwind 흔적(`--tw-`, `@apply`, `@theme` …)이 있으면 실패합니다.

### 빌드 산출물

| 파일 | 내용 |
|------|------|
| `dist/neowave.css` / `.min.css` | 리셋 + NEOWAVE 토큰·테마·컴포넌트 (esbuild 번들) |
| `dist/neowave-tokens.css` | `--nw-*` 토큰만 (tokens + brand) |
| `dist/neowave-themes.css` / `dist/themes/<id>.css` | 스타일 테마 전부 / 하나씩. `neowave.css` 다음에 싣는다(`@neowave/core/styles/themes`, `…/themes/<id>`) |
| `dist/index.js` / `.cjs` / `neowave.umd.js` | Vite 라이브러리 번들 (ESM/CJS/UMD) |
| `dist/*.d.ts` | `tsc`가 내보내는 타입 선언 — `build`는 JS를 내보내지 않는다 |

### 모션 — 이 시스템의 핵심 특징

- 모든 컴포넌트에 애니메이션이 있습니다. **모션 라이브러리(Motion 등)는 쓰지 않습니다.** CSS(`@starting-style`,
  `transition-behavior: allow-discrete`, `linear()` 스프링, `grid-template-rows`, scroll-driven, View Transition)와
  `src/react/motion/`의 내부 훅(usePresence, useActiveIndicator, withViewTransition, useCountUp, usePointerVars,
  useReducedMotion)으로 만듭니다. 훅은 `index.ts`로 공개하지 않습니다.
- **작업 전에 `src/styles/README.md`의 "모션" 절(토큰표, 규칙 1~11)을 읽을 것.** 핵심:
  진입 `--nw-ease-out`·퇴장은 더 빠르게(`instant`), 스프링(`--nw-spring-press/pop/bounce`)은 transform에만,
  이동 거리·시작 scale에는 `--nw-motion`을 곱함(reduced에서 0), 높이는 `--nw-transition-height`,
  하이라이트는 `calc(var(--nw-duration-base) * var(--nw-motion))`, hover는 `(hover:hover) and (pointer:fine)` 안,
  무한 루프는 reduced에서 `nw-pulse` 같은 대체, `@property` 이름에 컴포넌트 접두사.
- 효과 컴포넌트(Effects 분류): CountingNumber, SlidingNumber, ShimmeringText, TypingText, RotatingText, Highlight,
  AutoHeight, ScrollProgress, Tilt, Shine.
- 수치는 Animate UI 공개 문서를 참고했지만 **코드는 가져오지 않습니다**(MIT + Commons Clause, 재배포 금지).

### 접근성

- `Modal`은 네이티브 `<dialog>` + `showModal()`. 포커스 트랩·Escape가 브라우저에서 나옵니다.
  `aria-labelledby`/`aria-label`을 상황에 따라 붙입니다.
- `ContextMenu`·`Navbar`는 `@base-ui/react`를 씁니다.
- 갤러리의 모바일 메뉴·검색도 native dialog입니다.

## 규칙

- 컴포넌트: `PascalCase.tsx` (`packages/neowave/src/react/`)
- 스토리: 같은 폴더의 `PascalCase.stories.tsx`. 제목은 `분류/컴포넌트`
- 크기 변형: `xs | sm | md | lg | xl`
- **모든 props 인터페이스를 export**합니다
- TypeScript strict + `noUnusedLocals` / `noUnusedParameters` / `noImplicitReturns`
- 새 컴포넌트는 `src/react/index.ts`에 등록해야 공개 API가 됩니다

## 알려진 공백

- **컴포넌트 테스트가 일부만 있습니다.** `packages/neowave/tests/`는 상호작용이 복잡한 컴포넌트(Drawer, Dropdown,
  Modal, Tabs, Table, Toast …)와 모션 훅만 다룹니다. 갤러리는 `plugins/story-manifest.test.mjs`와
  `src/layouts/chatModels.test.mjs`뿐이고, 모듈·레이아웃은 브라우저로 확인합니다.
- **`html_markup/`이 v1에 묶여 있습니다.** `assets/styles/`의 BEM 번들을 참조하며
  패키지와 동기화되지 않습니다. 고쳐도 패키지에 반영되지 않습니다.
- `src/next/`에는 예제 2개뿐입니다.

## 환경

Node.js 22.18 이상(CI는 Node 22). 패키지 매니저는 npm(workspaces).
React는 peer로 18 또는 19를 허용하며 개발 의존성은 18입니다.
