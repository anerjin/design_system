# 스타일 테마 · 모드 · 브랜드 색

NEOWAVE는 세 축을 따로 바꾼다. 모두 HTML 속성이라 어느 요소에서든 범위를 열 수 있다.

| 속성 | 값 | 바꾸는 것 |
| --- | --- | --- |
| `data-nw-theme` | `neowave`(기본) `swiss` `brutalism` `aero` `luxury` `glass` | 팔레트 성격, 모양, 선, 그림자, 글꼴, 표면, 모션 곡선 |
| `data-nw-mode` | `light`(기본) `dark` `system` | `color-scheme` 하나 |
| `data-nw-brand` | 프리셋 id 또는 `custom` + `style="--nw-brand: #…"` | 주요 버튼(primary)과 선택 상태(selected) |
| `data-nw-palette` | `neutral` | 색만 NEOWAVE 회색으로 고정. 사진·상품·로고 같은 콘텐츠에 |

예전 `data-theme="neowave-light|neowave-dark"`는 모드 별칭으로 계속 동작한다.

CSS는 `neowave.css` 다음에 테마를 싣는다: 전부는 `@neowave/core/styles/themes`(`dist/neowave-themes.css`),
하나씩은 `@neowave/core/styles/themes/<id>`(`dist/themes/<id>.css`). 각 파일 맨 앞에 레이어 순서 선언이 있어
`neowave.css`보다 먼저 실려도 순서가 바뀌지 않는다.

## 쓰기

```tsx
import { applyAppearance, useAppearance, themeScript, ThemeController } from '@neowave/core';

// 첫 페인트 전에 저장값을 적는다(깜빡임 방지). <head>의 스타일시트보다 앞에.
<script dangerouslySetInnerHTML={{ __html: themeScript({ defaults: { mode: 'system' } }) }} />

applyAppearance({ theme: 'swiss', brand: '#e30613' }); // 일부만 바꿔도 된다. 브랜드를 지우려면 brand: null
const { appearance, resolvedMode, setAppearance } = useAppearance();

<ThemeController variant="toggle" />          // 모드
<ThemeController axis="theme" />              // 스타일
<ThemeController axis="brand" variant="dropdown" />
```

- 저장 키는 `neowave-appearance`(`{theme, mode, brand}`)다. 예전 키 `neowave-theme`·`nw-appearance`는 새 키가 없을 때 모드로 옮겨 온다.
- 테마 웹폰트는 레지스트리(`src/react/theme/registry.ts`)의 URL을 `applyAppearance`·`themeScript`가 `<link>`로 넣는다.
  CSS 번들은 `@font-face`를 싣지 않는다.
- 색을 JS로 읽어야 하면 `getPropertyValue` 대신 `resolveColor(el, '--nw-x')`를 쓴다. 토큰 값이 `light-dark(…)` 원문이기 때문이다.
  테마가 바뀌는 것은 `observeTheme(el, callback)`으로 듣는다.

## 브랜드 색

색 하나(`--nw-brand`, 선택 `--nw-brand-dark`)에서 채움·글자·진한 글자·hover·soft를 만든다(`../brand.css`).
WCAG 휘도로 계산해서 **글자 대비 AA가 항상 보장된다**: 채움 위 글자는 흑/백 중 4.58:1 이상인 쪽,
진한 글자(`-strong`)는 라이트·다크의 canvas·elevated·card 위에서 4.5:1 이상이다.
같은 계산의 JS 거울이 `src/react/theme/brandColor.ts`(`deriveBrand`, `brandContrast`)다. 둘은 함께 고친다.

브랜드는 포커스 색, 상태 4색(info·success·warning·error), accent, tone, 선, 글자색을 바꾸지 않는다.

## 테마 만들기

1. `registry.ts`의 `NEOWAVE_STYLE_THEMES`에 항목을 넣는다(id, 이름, 설명, 키워드, 글꼴 URL, 견본 3색).
2. `themes/<id>.css`를 만든다. 형식은 이것 하나다.

   ```css
   @layer themes {
     [data-nw-theme='<id>'] {
       --nw-canvas: light-dark(#ffffff, #0b0b0b); /* 색은 light-dark(라이트, 다크) */
       --nw-radius-md: 0;                          /* 모양·글꼴 등은 값 하나 */
       --nw-style-primary: #e30613;                /* 프라이머리·선택은 --nw-style-* 입력으로 */
     }
   }
   ```

3. `themes/index.css`에 `@import './<id>.css';`를 넣는다.
4. `node scripts/check-themes.js --verbose`로 계약과 대비를 확인한다(`build:css`도 먼저 이 검사를 돌리고, 실패하면 빌드하지 않는다).
5. Storybook 툴바의 **Style**에서 라이트·다크를 둘 다 본다.

### 바꿀 수 있는 것

`tokens.css`가 선언한 `--nw-*` 토큰 전부. 주로 쓰는 것:

- **색**: `canvas` `elevated` `surface` `card` `card-hover` `overlay` `line` `line-strong` `ink` `ink-muted` `ink-subtle`
  `focus-color` `cat-1…6`(범주·차트 색, 스타일 고유 색은 여기에)
  `track`(steps·timeline 연결선, 밑줄 탭 hover 밑줄. 기본 `line-strong` — 선이 selected와 같은 색인 테마는 꼭 정한다)
  `tab-rail`(테두리 탭의 바닥선. 기본 `divider-color` — 구분선이 selected와 같은 색이면 `var(--nw-track)`으로)
  `depth-popup`(드롭다운·메뉴·팝오버. 그림자가 없는 테마는 `0 0 0 1px var(--nw-line-strong)`처럼 선으로)
- **프라이머리·선택 입력**: `--nw-style-primary` `-primary-content` `-primary-strong` `-primary-hover`,
  `--nw-style-selected` `-selected-content` `-selected-strong` `-selected-hover` `-selected-soft`.
  값은 `deriveBrand('<색>')` 결과를 쓰면 대비가 맞는다.
- **모양**: 크기 단계 `--nw-radius-xs…xl` `-pill`과 역할 `--nw-radius-button` `-field` `-box` `-popup` `-item` `-selector` …
- **선**: `--nw-border-width` `-strong` `--nw-divider-width` `--nw-indicator-width` `--nw-stroke` `--nw-icon-stroke` `--nw-focus-width`
- **깊이**: 그림자 단계 `--nw-shadow-sm…hover`, 역할 `--nw-depth-*`, `--nw-press-shift`, `--nw-depth-pressed`(누를 때 그림자), `--nw-lift-hover`
- **글꼴**: `--nw-font-sans` `--nw-font-heading` `--nw-heading-weight/-tracking/-transform` `--nw-display-weight`(큰 제목 · 큰 숫자, 자간은 `--nw-tracking-display`) `--nw-weight-ui` `--nw-label-transform/-tracking`
- **표면**: `--nw-sheen-*` `--nw-popup-fill` `--nw-box-fill`(카드 · 모달 · 서랍 같은 상자의 바탕. 반투명이면 유리 상자) `--nw-backdrop-*` `--nw-glass` `--nw-canvas-image`
- **모션 곡선**: `--nw-spring-*` `--nw-ease-*` `--nw-duration-*`

### 하면 안 되는 것 (검사가 막는다)

- 컴포넌트 클래스 셀렉터, `!important`, `@import`, `[data-nw-theme='<id>']` 밖의 셀렉터
- `--nw-motion`(사용자의 모션 줄이기 설정이 이긴다), 브랜드 출력 `--nw-primary*`·`--nw-selected*`(입력 `--nw-style-*`를 바꾼다)
- `tokens.css`에 없는 이름 — 필요하면 역할 토큰을 먼저 추가한다(기본값 = 지금 값)
- 토큰 값 안의 컴포넌트 지역 변수(`var(--_tone)`)
- 검사가 읽을 수 없는 색(`oklch()`, `hsl()`, 이름 색). 대비를 보장할 수 없으므로 hex·`rgb()`로 쓴다

### 알아 둘 것

- **중첩**: 테마 범위(`data-nw-theme`)는 neowave 기본값에서 다시 출발한다. 모드·브랜드 범위는 바깥 테마를 그대로 이어받는다.
  `data-nw-palette` 범위는 색만 neowave로 돌아가고 모양·글꼴은 테마를 따른다.
- **글자 대비**: 테마의 `ink`·`ink-muted`·역할 `-strong`·`-content`는 4.5:1, `focus-color`는 3:1을 넘어야 한다.
  범주색은 경고만 하지만 0개로 유지한다: `cat-N`은 바탕 위 3:1, `cat-N-strong`은 `cat-N-soft` 위 4.5:1,
  채움 위 글자 `cat-content`는 `cat-N` 위 4.5:1. 그래서 한 모드의 범주 6개는 밝기가 한쪽에 모여야 한다
  (라이트는 진하게 + 흰 글자, 다크는 밝게 + 검은 글자). 밝은 원색을 살리는 테마는 `cat-content`를 검정으로 바꾼다(brutalism).
- **배경 그림 · 유리 상자**: `--nw-canvas-image`에 색이 있으면 검사는 그 색 하나하나(canvas 위에 합성) 위의 글자도 본다.
  `--nw-box-fill`이 반투명이면 그 상자를 canvas와 그림의 색마다, 그리고 어두운 막(`--nw-overlay`, 모달 · 서랍) 위에 얹어서 본다.
  그래서 그림이 진한 테마는 상태색 글자(`--nw-<role>-strong`)를 한 단계 진하게 정해야 한다(aero · glass).
- **유리 상자는 흐리지 않는다**: 상자에 `backdrop-filter`를 걸면 상자가 쌓임 맥락 · 고정 위치의 기준이 되어, 그 안에서 연
  드롭다운 · 날짜 고르개가 다음 카드 밑으로 가고 툴팁 위치가 상자 안으로 묶인다. 흐림은 팝업(`--nw-backdrop-popup`) ·
  막대(`--nw-glass`) · 모달 뒤(`--nw-backdrop-overlay`)에만 있다. 표 칸 · 입력칸 · 잘라내는 고리는 불투명한 `--nw-card`를 쓴다.
- **모션**: 곡선은 바꿔도 되지만 이동 거리와 시작 크기는 컴포넌트가 `--nw-motion`을 곱해서 정한다.
