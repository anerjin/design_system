# NEOWAVE Design System 사용 가이드

`@neowave/core`(Tailwind CSS 4 + NEOWAVE CSS, daisyUI 없음)를 다른 프로젝트에서 쓰는 방법입니다.

## 목차

- [설치 방법](#설치-방법)
- [CSS 임포트 — 두 갈래](#css-임포트--두-갈래)
- [테마](#테마)
- [아이콘](#아이콘)
- [프레임워크별 설정](#프레임워크별-설정)
- [컴포넌트 예제](#컴포넌트-예제)

---

## 설치 방법

### 1. 모노레포에 흡수 (디자인 시스템을 함께 키울 때)

`packages/neowave`를 소비하는 쪽 모노레포로 가져오고, 번들러 alias로 **소스를 직접** 봅니다.
이 저장소의 `apps/gallery`가 쓰는 방식입니다. 컴포넌트를 고치면 즉시 반영되고 매번 빌드할
필요가 없습니다.

```ts
// vite.config.ts
resolve: {
  alias: { '@neowave/core': path.resolve(dirname, '../../packages/neowave/src/index.ts') },
}
```

```css
/* 앱의 CSS 진입점 */
@import '../../packages/neowave/src/styles/neowave.css';
@source "./";
```

`neowave.css`가 자기 컴포넌트(`@source "../react"`)를, `@source "./"`가 앱 소스를 스캔합니다.

### 2. 로컬 tarball (팀 내부 공유)

```bash
# 디자인 시스템 저장소에서
npm run build:all --workspace=packages/neowave
cd packages/neowave && npm pack

# 사용할 프로젝트에서
npm install ../design_system/packages/neowave/neowave-core-3.0.0.tgz
```

### 3. npm link (디자인 시스템을 함께 개발할 때)

```bash
# 디자인 시스템 저장소에서
cd packages/neowave && npm link

# 사용할 프로젝트에서
npm link @neowave/core
```

### 4. Git 서브모듈 / npm 배포

서브모듈로 두거나 레지스트리에 배포해 일반 의존성으로 설치합니다.
어느 쪽이든 `npm run build:all`로 만든 `dist/`를 소비합니다.

---

## CSS 임포트 — 두 갈래

소비하는 프로젝트가 Tailwind를 쓰는지에 따라 갈립니다.

### A. Tailwind를 쓰지 않는 프로젝트 — 완성본을 가져온다

```ts
import '@neowave/core/styles';       // dist/neowave.css
// 또는
import '@neowave/core/styles/min';   // 압축본
```

Tailwind preflight + 컴포넌트가 쓰는 유틸리티 + NEOWAVE 토큰·테마·컴포넌트 CSS가 모두 들어 있습니다.
설정이 필요 없습니다.

### B. 이미 Tailwind v4를 쓰는 프로젝트 — 소스 CSS를 가져온다

```css
@import 'tailwindcss';
@import '@neowave/core/styles/tokens';   /* dist/neowave-tokens.css */
@source "../node_modules/@neowave/core/dist";
```

`neowave-tokens.css`는 토큰, `@theme inline` 연결(`bg-card`, `text-ink` 같은 유틸리티), base,
컴포넌트 CSS(`nw-*`)를 가공하지 않고 이어 붙인 파일이라 **소비자 쪽 Tailwind가 필요합니다.**
컴포넌트 안에서 쓰는 Tailwind 유틸리티가 빠지지 않도록 `@source`로 패키지 산출물을 스캔합니다.

### 웹폰트

CSS에는 폰트 파일을 묶지 않습니다. 문서 `<head>`에 추가하세요.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
<link rel="stylesheet" href="https://fonts.cdnfonts.com/css/varino" />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap" />
```

---

## 테마

`[data-theme]` 속성으로 전환합니다. 기본값은 `neowave-light`입니다.

```html
<html data-theme="neowave-dark">
```

```tsx
import { ThemeController } from '@neowave/core';

document.documentElement.dataset.theme = 'neowave-dark';
```

테마는 `neowave-light`와 `neowave-dark` 두 가지입니다(`NEOWAVE_THEMES`). `data-theme`은 `<html>`뿐 아니라
어느 요소에나 걸 수 있어, 페이지 일부만 다크로 보여 줄 수도 있습니다.

토큰은 `--nw-*` 이름을 씁니다.

| 묶음 | 토큰 | Tailwind 유틸리티 예 |
| --- | --- | --- |
| 표면 | `--nw-canvas` `--nw-elevated` `--nw-surface` `--nw-card` | `bg-canvas` `bg-card` |
| 선 | `--nw-line` `--nw-line-strong` | `border-line` |
| 글자 | `--nw-ink` `--nw-ink-muted` `--nw-ink-subtle` | `text-ink` `text-ink-muted` |
| 역할 | `--nw-primary` `secondary` `accent` `neutral` `info` `success` `warning` `error` (+ `-content`, `-strong`) | `bg-primary` `text-error-strong` |
| 장식 회색 | `--nw-tone-1` … `--nw-tone-4` (+ `-soft`, 1이 가장 짙음) | `bg-tone-2` `bg-tone-3-soft` |
| 모양·모션 | `--nw-radius-*` `--nw-shadow-*` `--nw-ease-out-expo` | `rounded-box` `shadow-md` |

자체 CSS에서는 `var(--nw-*)`를 쓰세요. Tailwind 테마가 `inline`이라 `var(--color-*)`는 정의되지 않습니다.

---

## 아이콘

[Lucide](https://lucide.dev/)를 SVG로 렌더링합니다. 아이콘 폰트나 별도 CSS가 필요 없습니다.

```tsx
import { Icon } from '@neowave/core';

<Icon name="house" size={20} />
```

갤러리의 `NW-C-ICON` 페이지에서 이름을 검색하고 코드를 복사할 수 있습니다.

---

## 프레임워크별 설정

### Vite

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [react(), tailwindcss()] });
```

```ts
// main.tsx
import '@neowave/core/styles';
```

### Next.js (App Router)

```tsx
// app/layout.tsx
import '@neowave/core/styles';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-theme="neowave-light">
      <body>{children}</body>
    </html>
  );
}
```

상호작용이 있는 컴포넌트는 클라이언트 컴포넌트에서 씁니다.
`packages/neowave/src/next/`에 서버/클라이언트 예제가 있습니다.

---

## 컴포넌트 예제

### Button

```tsx
import { Button } from '@neowave/core';

<Button color="primary" size="md">확인</Button>
<Button color="error" variant="outline">삭제</Button>
<Button variant="ghost" shape="circle"><Icon name="x" size={16} /></Button>
```

`color`: `neutral | primary | secondary | accent | info | success | warning | error`
`variant`: `solid | surface | outline | dash | soft | ghost | link`
`size`: `xs | sm | md | lg | xl` · `shape`: `square | circle`

### Card (복합 컴포넌트)

```tsx
import { Card, Button } from '@neowave/core';

<Card>
  <Card.Header>
    <Card.Title>카드 제목</Card.Title>
  </Card.Header>
  <Card.Body>본문</Card.Body>
  <Card.Actions>
    <Button color="primary">확인</Button>
  </Card.Actions>
</Card>
```

서브 컴포넌트: `Card.Figure` · `Card.Header` · `Card.Body` · `Card.Title` ·
`Card.Actions` · `Card.Footer`.

### Modal

네이티브 `<dialog>` 기반이라 포커스 트랩과 Escape가 브라우저에서 동작합니다.

```tsx
import { Modal, Button } from '@neowave/core';

const [open, setOpen] = useState(false);

<Modal
  open={open}
  onClose={() => setOpen(false)}
  title="삭제할까요?"
  footer={<Button color="error" onClick={remove}>삭제</Button>}
>
  되돌릴 수 없습니다.
</Modal>
```

주요 prop: `open` · `size` · `placement` · `title` · `header` · `footer` ·
`closable` · `staticBackdrop` · `disableEscapeKeyDown` · `onClose` · `onOpen`.

---

전체 컴포넌트와 변형은 갤러리에서 확인하세요.

```bash
npm run gallery   # http://localhost:5180/
```

props 인터페이스는 모두 export되어 있어 타입으로 가져다 쓸 수 있습니다.
