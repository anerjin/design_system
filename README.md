# NEOWAVE Design System

흰색·검은색 사이의 회색만으로 만든 모노크롬 React 디자인 시스템입니다(색상은 상태 4가지에만 씁니다).
**프레임워크 없이** 순수 CSS(`--nw-*` 토큰 + `nw-*` 클래스)로 만들었습니다. daisyUI·Tailwind를 쓰지 않습니다.
컴포넌트 62종과 `--nw-*` 토큰을 제공하고, `[data-theme]` 속성으로 테마를 전환합니다.

- **React 컴포넌트 72종** — 62종 + 효과 컴포넌트 10종, `forwardRef` + 내보낸 props 인터페이스
- **모션이 기본** — 모든 컴포넌트에 진입·퇴장·상태 전환 애니메이션(CSS 스프링, 미끄러지는 하이라이트, 카운트업). 모션 라이브러리 없이 CSS + 작은 훅. 동작 줄이기 설정을 존중
- **테마** — `neowave-light`(기본) / `neowave-dark`(반전된 회색)
- **폰트** — Pretendard(본문), Varino(영문 헤드라인), Caveat(손글씨 포인트)
- **접근성** — `Modal`은 네이티브 `<dialog>`, `ContextMenu`·`Navbar`는 `@base-ui/react`
- **아이콘** — [Lucide](https://lucide.dev/) (`<Icon name="house" size={20} />`)
- **갤러리** — 카탈로그·문서·반응형 미리보기를 갖춘 Vite 앱. 실제 화면 조각인 **모듈 55종**(11개 분류: 대시보드, 업무 관리, 폼 & 설정, 커머스, 커뮤니케이션, 콘텐츠, 인증 & 계정, 관리자, AI 어시스턴트, 마케팅, 소셜 & 미디어)과 화면 전체 템플릿인 **레이아웃 17종**(메일, 설정, 프로젝트 보드, 팀 메신저, 비디오 에디터, 문서 편집기, 쇼핑몰, 랜딩 페이지 등)

---

## 저장소 구조

```
neowave-monorepo/
├── packages/neowave/        # @neowave/core — 디자인 시스템 패키지
│   ├── src/react/          #   컴포넌트 + Storybook 스토리 (공개 API는 react/index.ts)
│   ├── src/styles/         #   CSS 진입점, --nw-* 토큰, 컴포넌트 CSS
│   ├── src/next/           #   Next.js 서버/클라이언트 컴포넌트 예제
│   ├── scripts/            #   CSS·JS 번들 빌드
│   └── .storybook/
├── apps/gallery/           # 카탈로그·문서 사이트 (Vite, 포트 5180)
├── html_markup/            # v1 시절 정적 문서 사이트 — 레거시, 아래 참고
└── .github/workflows/ci.yml
```

npm workspaces 모노레포입니다. 워크스페이스는 `packages/*`와 `apps/*`입니다.

---

## 빠른 시작

**요구 사항**: Node.js 22.18 이상 (CI는 Node 22)

```bash
git clone https://github.com/anerjin/design_system.git
cd design_system
npm install
```

### 갤러리 실행 — 권장 진입점

```bash
npm run gallery
```

http://localhost:5180/ 에서 모듈·컴포넌트 카탈로그와 사용 가이드를 봅니다.
`Ctrl`/`Cmd`+`K`로 검색합니다. 자세한 내용은 [갤러리 안내](apps/gallery/README.md).

컴포넌트 문서 상단의 PAGE ID(`NW-C-BUTTON` 등)로 소스 위치를 찾을 수 있습니다.

```bash
node apps/gallery/scripts/locate-page.mjs NW-C-BUTTON
node apps/gallery/scripts/locate-page.mjs --list
```

### Storybook 실행

```bash
npm run storybook     # http://localhost:6006
```

---

## npm 스크립트

### 루트

| 명령 | 설명 |
|------|------|
| `npm run gallery` | 갤러리 개발 서버 (포트 5180) |
| `npm run build:gallery` | 갤러리 정적 빌드 |
| `npm run storybook` | Storybook 개발 서버 (포트 6006) |
| `npm run build-storybook` | Storybook 정적 빌드 |
| `npm run build:neowave` | 타입 선언(`.d.ts`) 생성 → `dist/` |
| `npm run build:all` | 타입 선언 + CSS/JS 번들 |
| `npm run typecheck` | 패키지 타입 체크 |

### `packages/neowave`

| 명령 | 설명 |
|------|------|
| `npm run build` | `tsc` — **타입 선언만** 내보낸다(`emitDeclarationOnly`) |
| `npm run build:css` | esbuild로 @import를 묶어 `dist/neowave.css`, `neowave.min.css`, `neowave-tokens.css` 생성 |
| `npm run build:js` | Vite 라이브러리 번들 → `dist/index.js`, `index.cjs`, `neowave.umd.js` |
| `npm run build:bundle` | `build:css` + `build:js` |
| `npm run build:all` | `build` + `build:bundle` (배포 전 전체) |

---

## 사용법

```tsx
import '@neowave/core/styles';
import { Button, Card, Modal } from '@neowave/core';

export function Example() {
  return (
    <Card>
      <Card.Header>
        <Card.Title>안녕하세요</Card.Title>
      </Card.Header>
      <Card.Body>
        <Button color="primary" size="md">확인</Button>
      </Card.Body>
    </Card>
  );
}
```

설치 방법과 컴포넌트별 예제는 **[USAGE.md](./USAGE.md)** 를 참고하세요.

### 패키지 exports

| import 경로 | 대상 | 언제 쓰나 |
|-------------|------|-----------|
| `@neowave/core` | `dist/index.js` (ESM) / `dist/index.cjs` (CJS) | React 컴포넌트 |
| `@neowave/core/bundle` | `dist/neowave.umd.js` | 번들러 없이 쓸 때 |
| `@neowave/core/styles` | `dist/neowave.css` | 리셋 + 토큰·테마 + 컴포넌트 전체 (어느 프로젝트든 이것 하나) |
| `@neowave/core/styles/min` | `dist/neowave.min.css` | 위의 압축본 |
| `@neowave/core/styles/tokens` | `dist/neowave-tokens.css` | `--nw-*` 토큰만 — 자체 CSS에서 NEOWAVE 색·크기만 쓰고 싶을 때 |

웹폰트는 CSS에 묶지 않습니다. 문서 `<head>`에 다음을 넣으세요.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
<link rel="stylesheet" href="https://fonts.cdnfonts.com/css/varino" />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap" />
```

---

## 아키텍처

### 컴포넌트 패턴

`forwardRef` + 내보낸 props 인터페이스 + **리터럴 클래스 룩업 맵** + `displayName`.

```tsx
// 클래스는 리터럴로 둔다 — 코드에서 클래스 이름으로 바로 검색된다.
const COLOR: Record<ButtonColor, string> = {
  primary: 'nw-button--primary',
  secondary: 'nw-button--secondary',
  // …
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ color, size = 'md', ...props }, ref) => (
    <button ref={ref} className={cx('nw-button', color && COLOR[color], SIZE[size])} {...props} />
  ),
);
Button.displayName = 'Button';
```

`scripts/build-css.js`가 컴포넌트군별 대표 클래스와 핵심 토큰이 산출물에 있는지,
daisyUI 흔적이 다시 들어오지 않았는지 검사해 빌드를 실패시킵니다. CI에서 잡힙니다.

`Card`는 서브 컴포넌트를 붙인 복합 컴포넌트입니다 — `Card.Header`, `Card.Body`,
`Card.Footer`, `Card.Title` 등. `Modal`은 `title`/`header`/`footer` prop을 받습니다.

### 스타일

```
src/styles/
├── neowave.css           진입점 — @layer base, components 순서 + 아래 파일 import
├── tokens.css            --nw-* 토큰(색·글자 크기·모양·모션), neowave-light / neowave-dark
├── base.css              리셋(Tailwind preflight에서 옮김), 문서 기본값, 포커스, .nw-icon
├── components/           컴포넌트 하나당 CSS 하나 (nw-button, nw-card …) + index.css
├── examples.css          갤러리·Storybook 예제 전용 (ex-row, ex-stack … 레이아웃 클래스)
└── README.md             클래스 이름·CSS 작성 규칙 (작업 전에 읽기)
```

- **토큰** — 표면 `canvas`/`elevated`/`surface`/`card`, 선 `line`, 글자 `ink`/`ink-muted`/`ink-subtle`,
  역할 `primary`(검정 CTA)/`accent`(짙은 회색, 선택 상태)/`secondary`(옅은 회색)/`neutral`/`info`/`success`/`warning`/`error`
  (+ `-content`, `-strong`), 장식 회색 `tone-1`~`tone-4`
- **스타일은 `--nw-*` 토큰으로만** 씁니다. 유틸리티 클래스는 없습니다. 배치는 소비자 CSS에서 직접 작성합니다.
- **테마 전환** — `[data-theme="neowave-dark"]`가 토큰 값을 재정의. 기본은 `neowave-light`. 어느 요소에나 걸 수 있습니다.
- **클래스 이름** — BEM + `nw-` 접두사(`nw-card__body`, `nw-button--outline`), 상태는 `is-*`와 ARIA 속성
- **글자 크기** — 16px rem 기준 `--nw-text-*`. UI 본문은 `--nw-text-sm`(14px), 캡션은 `--nw-text-xs`(12px)

### 컴포넌트 모듈 72개

| 분류 | 컴포넌트 |
|------|----------|
| General | Accordion, Button, Collapse, Divider, Join, Stack, Swap |
| Feedback | Alert, Loading, Modal, Progress, RadialProgress, Skeleton, Toast, Tooltip |
| Data Display | Avatar, Badge, Card, Carousel, Chart, ChatBubble, Countdown, Diff, Indicator, Kbd, List, Mask, Mockup, Stat, Status, Table, Timeline |
| Navigation | Breadcrumb, Dock, Drawer, Fab, Footer, Hero, Link, Menu, Navbar, Pagination, Steps, Tabs |
| Data Entry | Checkbox, DatePicker, Dropdown, Fieldset, FileInput, Filter, Input, Radio, Range, Rating, Select, Toggle, Validator |
| Foundation | ContextMenu, Icon, Resizable, ThemeController, Typography |
| Effects | AutoHeight, CountingNumber, Highlight, RotatingText, ScrollProgress, Shine, ShimmeringText, SlidingNumber, Tilt, TypingText |

공개 API는 `src/react/index.ts` 한 곳에서 관리합니다(모듈 72개). `src/index.ts`는 재export만 합니다.
`Mockup`은 `MockupBrowser`·`MockupCode`·`MockupPhone`·`MockupWindow` 4종을 제공합니다.

---

## CI

`main` 푸시와 모든 pull request에서 [`ci.yml`](./.github/workflows/ci.yml)이
Node 22로 검증합니다 — 패키지 타입 체크/컴파일, CSS·JS 번들, 갤러리 메타데이터
추출 테스트, 갤러리 빌드, Storybook 정적 빌드. 자동 배포는 하지 않습니다.

---

## `html_markup/`은 레거시입니다

v1 시절의 정적 문서 사이트입니다(옛 DOI 브랜드 그대로). `assets/styles/`의 BEM 번들(`--ds-*` 토큰)을
참조하며 **현재 패키지와 연결돼 있지 않습니다.** 문서는 `apps/gallery`가 대신합니다.
참고 목적으로만 남겨 두었고, 여기를 고쳐도 패키지에는 반영되지 않습니다.

---

## 알려진 공백

- `packages/neowave/tests/`가 비어 있습니다(`.gitkeep`만). 컴포넌트 단위 테스트가
  없고, 저장소의 유일한 테스트는 `apps/gallery/plugins/story-manifest.test.mjs`입니다.
- `src/next/`에는 예제 컴포넌트 2개(`ServerButton`, `ClientButton`)만 있습니다.
- `html_markup/`이 위와 같이 v1에 묶여 있습니다.

---

## 문서

- [USAGE.md](./USAGE.md) — 다른 프로젝트에서 사용하는 방법
- [apps/gallery/README.md](./apps/gallery/README.md) — 갤러리 구조·실행·검증
- [CHANGELOG.md](./CHANGELOG.md) — 변경 이력
- [CLAUDE.md](./CLAUDE.md) — Claude Code 작업 가이드

## 라이선스

MIT
