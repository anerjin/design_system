# 변경 로그

이 프로젝트의 모든 주요 변경 사항은 이 파일에 문서화됩니다.
형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.0.0/)를 기반으로 하며,
이 프로젝트는 [Semantic Versioning](https://semver.org/spec/v2.0.0.html)을 준수합니다.

## [3.3.0] — 2026-12-04

### ✨ 추가

- **갤러리 레이아웃 17종(7개 묶음)** — 화면 하나 전체를 채우는 템플릿 11종을 더했습니다:
  메일, 설정, 프로젝트 보드, 팀 메신저(업무 앱) · **비디오 에디터**, 문서 편집기(에디터) ·
  아티클, 랜딩 페이지, 온라인 강의(콘텐츠) · 쇼핑몰(커머스) · 오류 페이지(시스템).
  모두 실제로 동작하고 키보드·스크린리더·반응형·라이트/다크·reduced motion을 지원합니다.
- Drawer `sidebarProps` — 패널 속성(오버레이일 때 dialog 이름).
- 아이콘 20종: `pause`, `scissors`, `undo-2`, `redo-2`, `volume-2`, `volume-x`, `magnet`, `eye-off`, `music`, `film`,
  `hash`, `at-sign`, `bold`, `italic`, `strikethrough`, `captions`, `grip-vertical`, `quote`, `smile-plus`, `lightbulb`

### 🔄 변경

- **Drawer** — 오버레이로 열리면 모달처럼 동작합니다: 패널로 포커스, 본문 inert, Tab 순환, Esc로 닫기,
  닫으면 연 요소로 포커스 복귀, 패널은 `role="dialog"`. 숨은 토글 체크박스는 Tab 순서에서 빠집니다.
  `alwaysOpenOnDesktop`으로 붙어 있는 사이드바는 그대로입니다.
- **Dropdown** — 트리거에 `aria-haspopup`·`aria-expanded`·`aria-controls`. 항목을 고르거나 Esc를 누르면
  트리거로 포커스가 돌아오고, Esc는 바깥(Drawer 등)으로 전파되지 않습니다. 메뉴 안 ↑/↓ 이동.
- 갤러리 레이아웃 사이드바를 묶음별로 나누고 '전체 레이아웃'을 없앴습니다.
- 기존 레이아웃 6종(로그인 1~3, 3단, 대시보드 01·02) 점검: 웜톤·하드코딩 흔적 정리, 모션 추가
  (로그인↔가입 전환, 숫자 카운트업, 카드 등장, 채팅 진입), 입력 검증과 포커스, 패널별 스크롤.

### 🐛 수정

- Collapse·Accordion 화살표가 reduced motion에서도 돌던 문제
- 갤러리: `main`의 상시 `view-transition-name` 때문에 레이아웃 안의 Drawer가 헤더 밑에 갇히던 문제
- 갤러리 레이아웃: 아티클 루트 클래스가 셸 클래스와 겹쳐 폭이 줄던 문제, CountingNumber 안의 span에
  단위 선택자가 걸려 숫자가 작아지던 문제, 대시보드 도넛 카드 넘침, 교차 검토로 찾은 포커스·한글 입력 버그 36건

## [3.2.0] — 2026-12-04

### ✨ 추가

- **갤러리 모듈 55종(11개 분류)** — 14종에서 41종을 더했습니다. 새 분류: 커뮤니케이션, 콘텐츠, 인증 & 계정, 관리자,
  AI 어시스턴트, 마케팅, 소셜 & 미디어. 모든 모듈은 실제로 동작하고(빈·오류 상태, 키보드·스크린리더 지원),
  라이트·다크·360px·reduced motion에서 확인했습니다.
- 아이콘 11종: `trending-up`, `trending-down`, `skip-back`, `skip-forward`, `shuffle`, `repeat`, `zoom-in`, `zoom-out`,
  `thumbs-up`, `thumbs-down`, `square`

### 🔄 변경

- 갤러리 모듈 페이지는 한 번에 한 분류만 보여 줍니다('전체' 제거). 검색은 분류 안에서 하고, 결과가 없으면
  일치하는 다른 분류로 이동하는 버튼을 보여 줍니다. 현재 분류의 모듈만 마운트합니다.

### 🐛 수정

- Chart: 스크린리더용 요약 표가 `width: 1px`를 무시해 카드 밖으로 넘치던 문제(표를 `div.nw-sr-only`로 감쌈)
- 갤러리: 레이어 밖 `a { color: inherit }`가 `.nw-button`을 이겨 링크 버튼 글자색이 사라지던 문제
- 갤러리: 모듈 그리드 칸에 `min-width: 0` — 넓은 표가 좁은 화면을 가로로 밀어내던 문제

## [3.1.0] — 2026-12-04

**모션을 시스템의 핵심 특징으로** 만들었습니다. 모든 컴포넌트에 진입·퇴장·상태 전환 애니메이션을 넣었고,
효과 컴포넌트 10종을 추가했습니다. 모션 라이브러리 없이 CSS와 작은 내부 훅으로 구현했습니다.

### ✨ 추가

- **모션 토큰** — 지속 시간 4단계(`--nw-duration-instant/fast/base/slow`), 이징(`--nw-ease-out`, `--nw-ease-in-out`,
  `--nw-ease-drawer`), CSS `linear()` 스프링 3종(`--nw-spring-press/pop/bounce`), `--nw-stagger`, `--nw-shift-*`,
  `--nw-blur-*`, `--nw-scale-*`, `--nw-transition-height`, 그리고 동작 줄이기 스위치 `--nw-motion`
- **효과 컴포넌트(Effects)** — CountingNumber, SlidingNumber, ShimmeringText, TypingText, RotatingText, Highlight,
  AutoHeight, ScrollProgress, Tilt, Shine
- **컴포넌트 애니메이션** — Modal·Drawer·DatePicker·Toast·Alert 퇴장, Toggle 스프링, Checkbox 그리기, Radio 점,
  Tooltip·Dropdown·Select 원점 scale, Tabs·Navbar·Pagination·Dock·Join 미끄러지는 하이라이트, Accordion·Collapse·Menu
  드러남, RadialProgress·Progress 채움, Stat 카운트업, Steps·Timeline 순차, Carousel `effect="focus"`, Card press 등
- 새 opt-in prop: Hero `reveal`, Card `zoom`, Stat `countUp`, Carousel `effect`, Table `animateSort`, Drawer·Toast 끌어서 닫기(명령형 toast)
- Tabs 화살표·Home·End 키 탐색(WAI-ARIA)
- 갤러리: 페이지 전환, nav pill 이동, 테마 원형 전환(View Transition)

### 🔄 변경

- **reduced motion 처리** — 전역 `0.01ms !important` 규칙을 없애고 토큰으로 전환: 움직임은 없어지고
  페이드·색 피드백은 남으며, 스피너 같은 무한 루프는 멈추지 않고 느린 펄스로 바뀝니다.
- 기존 지속 시간 토큰 값이 짧아졌습니다(fast .25→.2s, base .4→.3s, slow .7→.45s).
- Tooltip은 hover 시 0.3초 뒤에 열립니다(키보드 포커스는 즉시).
- Progress는 `span.nw-progress` 안에 투명한 `<progress>`를 두는 구조가 됐고, `formatValue`는 카운트 중 중간 값으로도 불립니다.
- RadialProgress는 채움과 숫자를 함께 카운트합니다(`aria-valuetext` 추가, 최종 % 텍스트는 DOM에 남음).
- Tabs는 이미 선택된 탭을 다시 눌러도 `onChange`를 부르지 않습니다(문서의 "탭이 바뀔 때"와 일치).
- Toast는 3개를 넘으면 오래된 것이 접힌 스택이 되고, hover·focus로 펼쳐집니다.
- Resizable은 접기·펼치기 애니메이션 중 `onResize`·`getSize`가 중간 크기를 보고합니다.

## [3.0.0] — 2026-12-03

**NEOWAVE 디자인 시스템으로 전면 교체**했습니다. daisyUI와 Tailwind를 모두 제거하고, 모노크롬 시각 언어
(흰색·검은색 사이 순수 회색, 상태 4색만 유채색, 중립 그림자, 큰 라운드, Pretendard·Varino·Caveat)를 순수 CSS로 만들었습니다.

### 💥 호환성이 깨지는 변경

- **패키지·브랜드 이름 변경**

  | 이전 | 현재 |
  |------|------|
  | `@bricks/core` | `@neowave/core` |
  | `packages/bricks/` | `packages/neowave/` |
  | `dist/bricks.css` · `bricks.min.css` · `bricks-tokens.css` · `bricks.umd.js` | `dist/neowave.*` |
  | `bricks-light` / `bricks-dark` | `neowave-light` / `neowave-dark` |
  | DOI INC | NEOWAVE |
  | 갤러리 PAGE ID `DOI-C-BUTTON` | `NW-C-BUTTON` |

- **daisyUI 제거** — 의존성, `@plugin "daisyui"`, 내장 테마 35종을 모두 뺐습니다. 컴포넌트 클래스는
  `btn`/`card-body` 같은 daisyUI 이름 대신 NEOWAVE BEM(`nw-button`, `nw-button--primary`, `nw-card__body`)입니다.
  React 컴포넌트의 props는 그대로입니다. 클래스를 직접 쓰던 마크업은 바꿔야 합니다.
- **Tailwind 제거** — `tailwindcss`·`@tailwindcss/*` 의존성과 Vite 플러그인을 뺐습니다. 리셋은 `base.css`(Tailwind preflight에서 옮김)가,
  CSS 번들은 esbuild가 맡습니다. 유틸리티 클래스(`flex`, `gap-2`, `bg-card` …)는 더 이상 제공하지 않습니다.
  `@neowave/core/styles/tokens`(`neowave-tokens.css`)는 이제 `--nw-*` 토큰만 담습니다.
- **`Rating` `color` prop** — 기본값이 Tailwind 클래스 `'bg-warning'`에서 역할 이름 `'warning'`으로 바뀌었습니다.
  옛 `'bg-<역할>'` 값도 계속 받습니다.
- **토큰 교체** — daisyUI 시멘틱 변수(`--color-primary`, `--color-base-100/200/300`, `--color-base-content`)를
  `--nw-*`로 바꿨습니다(`--nw-primary`, `--nw-card`/`--nw-elevated`/`--nw-surface`, `--nw-ink`).
  글자 크기는 Tailwind `--text-*` 대신 `--nw-text-*` / `--nw-text-*-leading`입니다.
- **`ThemeController` export 변경** — `DAISY_THEMES`/`DaisyTheme` → `NEOWAVE_THEMES`/`NeowaveTheme`.
  기본 테마 목록은 `neowave-light`, `neowave-dark` 두 가지입니다.

### ✨ 추가

- `tokens.css` — 표면·선·글자·역할색(+ `-content`, AA 대비를 맞춘 `-strong`)·장식 회색(tone-1~4)·
  글자 크기·라운드(8/12/20/28/pill)·중립 그림자·모션·z-index 토큰, 반전 회색 다크 테마
- `src/styles/components/` — 컴포넌트 하나당 CSS 하나, 작성 규칙은 `src/styles/README.md`
- `build-css.js` — esbuild 번들, 대표 클래스 누락과 daisyUI·Tailwind 흔적을 검사
- `examples.css` — 스토리·갤러리 예제 전용 배치 클래스(`ex-row`, `ex-stack`, `ex-grid`, `ex-caption` …)

## [2.0.0] — 2026-09-08

BEM + 자체 CSS 토큰 체계를 버리고 **Tailwind CSS 4 + daisyUI 5** 위에 다시 만들었습니다.
(`8bb9a80`, `99d7ac2`)

### 💥 호환성이 깨지는 변경

- **CSS 아키텍처 교체** — `core/styles/`(base → tokens → layout → atoms → molecules →
  utilities)와 BEM 클래스(`.btn--primary`)를 폐기했습니다. 컴포넌트 클래스는 이제
  daisyUI가 제공하고(`.btn`, `.btn-primary`), 이 저장소의 CSS는 그 위의 보정입니다.
- **토큰 이름 교체** — `--ds-*`(`--ds-prime`, `--ds-gray-500`, `--ds-space-4`)를
  daisyUI 시멘틱 토큰(`--color-primary`, `--color-base-100/200/300`,
  `--color-base-content`)으로 바꿨습니다.
- **테마 이름 변경** — `[data-theme="dark"]` → `bricks-light`(기본) / `bricks-dark`.
  daisyUI 내장 테마 35종도 함께 사용할 수 있습니다.
- **패키지 exports 변경**

  | 이전 | 현재 |
  |------|------|
  | `@bricks/core/styles` → `core/styles/bundle.css` | `dist/bricks.css` |
  | `@bricks/core/styles/bundle` | `@bricks/core/styles` |
  | `@bricks/core/styles/bundle.min` | `@bricks/core/styles/min` |
  | `@bricks/core/styles/*` (개별 CSS) | 제거 |
  | — | `@bricks/core/styles/tokens` → `dist/bricks-tokens.css` (신규) |

- **`src/components/`(바닐라 TS 클래스) 제거.**
- **Button props 변경** — `variant="primary"`가 색을 뜻하던 것을 `color`/`variant`로
  나눴습니다. `color`는 시멘틱 색, `variant`는 `solid | surface | outline | dash |
  soft | ghost | link`입니다.

### 🚀 추가됨

- **`apps/gallery`** — 카탈로그·문서·반응형 미리보기 Vite 앱(포트 5180).
  해시 라우팅, `Ctrl`/`Cmd`+`K` 검색, PAGE ID로 소스를 찾는
  `scripts/locate-page.mjs`, 스토리 메타데이터를 AST로 추출하는 `story-manifest` 플러그인.
- **컴포넌트 확대** — 25종 → **모듈 62개**. Carousel, ChatBubble, Collapse, ContextMenu,
  Countdown, Diff, Dock, Drawer, Fab, Fieldset, FileInput, Filter, Hero, Indicator, Join,
  Kbd, List, Mask, Mockup, Range, Rating, Resizable, Stack, Status, Steps, Swap,
  ThemeController, Timeline, Toast, Validator 등.
- **접근성** — `Modal`을 네이티브 `<dialog>` + `showModal()` 기반으로 다시 만들어
  포커스 트랩·Escape를 브라우저에 맡깁니다. `ContextMenu`·`Navbar`는 `@base-ui/react`를 씁니다.
- **`dist/bricks-tokens.css`** — 이미 Tailwind + daisyUI를 쓰는 프로젝트가 토큰만
  가져갈 수 있는 산출물.
- **빌드 안전장치** — `scripts/build-css.js`가 대표 클래스를 검사해, 컴포넌트가 클래스를
  템플릿 리터럴로 조립해 산출 CSS에서 빠지면 빌드를 실패시킵니다.
- **`src/next/`** — Next.js 서버/클라이언트 컴포넌트 예제.
- CI에 갤러리 메타데이터 추출 테스트와 갤러리 빌드를 추가했습니다.

### 🔄 변경됨

- 워크스페이스에 `apps/*` 추가.
- Storybook 10, Vite 5.4, TypeScript 5.7, Node 22 기준.
- React는 peer로 18 또는 19를 허용합니다.

### 📝 문서

- README·CLAUDE.md·USAGE.md를 v2 기준으로 다시 썼습니다. v2 코드가 들어온 뒤에도
  이 문서들이 v1(BEM·`--ds-*`·25종)을 설명하고 있었습니다.

### ⚠️ 남은 것

- **`html_markup/`은 v1 구조에 묶여 있습니다.** `assets/styles/`의 BEM 번들을 참조하며
  현재 패키지와 연결돼 있지 않습니다. 문서는 `apps/gallery`가 대신합니다.
- **컴포넌트 테스트가 없습니다.** `packages/bricks/tests/`는 비어 있고, 유일한 테스트는
  `apps/gallery/plugins/story-manifest.test.mjs`입니다.

## [1.x] — 모노레포 전환 (v1, 별도 릴리스 없음)

> 아래는 v1 시절의 기록입니다. 현재 구조는 위 2.0.0 항목을 보세요.

### 🚀 추가됨
- TypeScript 지원 및 React 컴포넌트 라이브러리 (`@bricks/core`, 25종)
- 디자인 토큰 시스템 (`--ds-*` CSS 변수)
- `[data-theme="dark"]` 기반 다크/라이트 테마
- Storybook 문서화 (405개 스토리, Foundation 카테고리 포함)
- 루트 `README.md` 추가

### 🔄 변경됨
- npm workspaces 모노레포로 전환 — 디자인 시스템은 `packages/bricks` 로 이동
- 정적 HTML 문서 사이트를 `html_markup/` 으로 분리 (사이드바 + iframe 프레임셋 구조)
- CSS 구조 정리 — `core/styles/` 하위에 `base` → `tokens` → `layout` → `atoms` → `molecules` → `utilities`
- `CLAUDE.md` 를 실제 저장소 구조에 맞게 전면 재작성
- `USAGE.md` 를 실제 패키지명(`@bricks/core`)과 export 경로 기준으로 재작성
- GitHub Actions 워크플로우를 `deploy.yml` → `ci.yml` 로 교체 — 이 저장소는 private 이고
  Pages 가 활성화되어 있지 않아 배포가 불가능하므로, 빌드 검증(패키지 빌드 · CSS/JS 번들 ·
  Storybook 정적 빌드)만 수행. 액션은 `@v5`, Node 는 22 로 상향

### ❌ 삭제됨
- `apps/showcase` (Next.js 쇼케이스 앱) — 저장소에서 제거됨. 관련 npm 스크립트와 워크플로우 단계도 함께 정리
- `MIGRATION.md` — 이미 완료된 v1→v2 폴더 이동 가이드로, 현재 존재하지 않는 경로를 안내하고 있어 삭제
- 커밋되어 있던 `packages/bricks/core/scripts/` 생성물 289개 — `tsc` 산출물이므로 추적 해제 후 `.gitignore` 등록
- `html_markup` 의 미참조 파일 — `index.json`, `assets/js/navigation.js`, `assets/js/codeHighlighter.js`, `assets/css/codeHighlighter.css`

### 📦 의존성
- React 18.3.1 (peer: `^18.0.0 || ^19.0.0`)
- TypeScript 5.7.3
- Storybook 10.1.11 (`@storybook/react-vite`)
- Vite 5.4.11

## [1.0.0] - 2024-09-21

### 초기 릴리스
- DOI INC 디자인 시스템 기본 구조 구현
- HTML/CSS/JavaScript 기반 컴포넌트 라이브러리
- 기본 컴포넌트 세트:
  - **Atoms**: Button, Input, Badge, Checkbox, Radio, Toggle, Avatar, Progress, Spinner, Select
  - **Molecules**: Card, Alert, Modal, Dropdown, Tabs, Accordion, Datepicker, Pagination, Breadcrumb, Navbar, Table, Chart
- 레이아웃 시스템 (Grid, Container, Flexbox)
- 유틸리티 클래스 (Display, Position, Overflow)
- 인터랙티브 문서 사이트
- 템플릿 예제 (Dashboard, Settings, Widget)

## [0.9.0] - 2024-09-19

### 베타 릴리스
- 프로젝트 초기 설정
- 기본 폴더 구조 생성
- CSS 토큰 시스템 구현
- 기본 컴포넌트 프로토타입

---

## 버전 관리 가이드

### 버전 번호 형식
- **Major (X.0.0)**: 하위 호환성이 없는 API 변경
- **Minor (0.X.0)**: 하위 호환성 있는 기능 추가
- **Patch (0.0.X)**: 하위 호환성 있는 버그 수정

### 변경 유형
- 🚀 **추가됨** (Added): 새로운 기능
- 🔄 **변경됨** (Changed): 기존 기능 변경
- 🗑️ **제거됨** (Deprecated): 곧 제거될 기능
- ❌ **삭제됨** (Removed): 제거된 기능
- 🐛 **수정됨** (Fixed): 버그 수정
- 🔒 **보안** (Security): 보안 취약점 수정



⏺ 🎯 DOI INC 디자인 시스템 사용 방법

  방법 1: 직접 복사 (가장 간단)

  # 프로젝트의 components 폴더에 직접 복사
  cp -r src/react/* YOUR_PROJECT/components/
  cp -r core/styles/* YOUR_PROJECT/styles/

  방법 2: Git Submodule

  # 프로젝트에 서브모듈로 추가
  git submodule add https://github.com/anerjin/private_project_design_system.git libs/bricks

  # 사용하기
  import { Button } from './libs/bricks/src/react/Button';
  import './libs/bricks/core/styles/bundle.css';

  방법 3: NPM 로컬 패키지

  # DOI INC 폴더에서
  npm run build:lib
  npm pack

  # 프로젝트 폴더에서
  npm install ../private_project_design_system/yourusername-bricks-design-system-1.0.0.tgz

  방법 4: NPM 배포 (공개 배포시)

  # package.json의 name을 수정 (@yourusername → 실제 사용자명)
  # NPM 로그인
  npm login

  # 배포
  npm publish --access public

  # 다른 프로젝트에서 설치
  npm install @yourusername/bricks-design-system

  Next.js 프로젝트에서 사용 예시:

  // app/layout.tsx
  import '@yourusername/bricks-design-system/core/styles/bundle.css';
  import 'boxicons/css/boxicons.min.css';

  // app/page.tsx
  import { Button, Card } from '@yourusername/bricks-design-system';

  export default function Home() {
    return (
      <Card>
        <Button variant="primary">Click me</Button>
      </Card>
    );
  }

  React (CRA) 프로젝트에서 사용:

  // index.tsx
  import '@yourusername/bricks-design-system/core/styles/bundle.css';
  import 'boxicons/css/boxicons.min.css';

  // App.tsx
  import { Button, Input } from '@yourusername/bricks-design-system';

  추천 방법:
  - 개인 프로젝트: 방법 1 (직접 복사) 또는 방법 2 (Git Submodule)
  - 팀 프로젝트: 방법 3 (NPM 로컬) 또는 방법 4 (NPM 배포)