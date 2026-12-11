# 스타일·토큰·모션·테마

core 컴포넌트, 모듈, 레이아웃 CSS 모두에 적용된다. 원문은 `packages/neowave/src/styles/README.md`(규칙 1~11)와
`src/styles/themes/README.md`. 여기는 고를 때 필요한 것만 모았다. 값은 `tokens.css`에서 확인한다.

## 목차
1. 바탕 규칙
2. 토큰 고르기 (역할별)
3. 모션 규칙과 조리법
4. 테마·모드·브랜드
5. 반응형

---

## 1. 바탕 규칙

- **순수 CSS.** Tailwind·daisyUI·유틸리티 클래스가 없다. `className="flex gap-2"`는 아무 일도 하지 않는다.
- **값은 `--nw-*` 토큰만.** hex/rgb를 직접 쓰지 않는다. 투명도는 `color-mix(in srgb, var(--nw-error) 14%, transparent)`.
  이유: 스타일 테마 5종 × 라이트/다크 × 브랜드 색에서 모두 맞아야 한다. 하드코딩한 값은 어느 하나에서 반드시 깨진다.
- **팔레트**: UI(버튼·메뉴·제목·바탕)는 흰색~검은색 사이 순수 회색뿐이다. 유채색은 상태 4색(info·success·warning·error)과
  콘텐츠에만 쓰는 분류색 `--nw-cat-1…6`뿐이다. 상태색은 상태를 나타낼 때만 쓴다(장식·강조로 쓰지 않는다).
  **콘텐츠가 뜻을 가지면 색으로 말한다**: 완료·진행·마감·증가 같은 상태 → 상태색(Badge `color` soft, Status), 종류·트랙·분야·제품·차트 계열 → 분류색
  (Badge `category={n}` soft, `var(--nw-cat-n)`, `-soft` 바탕 + `-strong` 글자). 같은 종류는 화면 어디서나 같은 번호. 장식 회색 `--nw-tone-*`로 분류를 칠하지 않는다. 강조·선택에는 ink가 아니라 primary·selected 토큰.
- **데이터 색 정하는 법**(대시보드 · 랜딩 · 도구에서 정한 것):
  - 번호는 **데이터에 고정**한다(`{ name: '검색', cat: 1 }` 같은 지도). 정렬 · 필터 · 팔레트 순서로 색이 바뀌면 범례와 그림이 어긋난다.
  - 계열 하나뿐인 차트는 `cat-1`. 지난 기간 · 비교선 · 목표선은 회색 `--nw-ink-subtle`(점선). 지난 날 막대는 `-soft`, 오늘 · 선택은 꽉 찬 `cat-N`.
  - 한 화면의 분류는 6개까지. 이웃한 번호가 비슷해 보이면(남색 · 보라) 번호를 바꾼다. 색만으로 구분하지 않게 이름 · 아이콘을 함께 둔다.
  - 회색으로 두는 것: 6개를 넘는 종류(아이콘으로 구분), 사용자가 쓰는 자유 태그, 순서(입문 · 중급 · 심화), 문서 제목, 큰 성과 숫자, 사진 · 커버 · 썸네일 그림(`data-tone` 변주).
  - 상태와 종류를 가른다: 버그 · 환불 · 매진 · 마감 임박은 상태(error · warning · neutral), PDF · 회의 · 트랙은 종류. 상태색을 그림 장식에 쓰지 않는다.
  - 점 · 링 · 진행처럼 `color`(역할)만 받는 core 부품은 `fill="var(--nw-cat-N)"`(Status · RadialProgress), 태그는 Badge `category`.
- **한쪽 변 색 띠 금지.** 카드 · 줄 · 일정 · 메시지 같은 항목의 한 변에만 색을 두르지 않는다 — `border-left`/`border-inline-start`/`border-top`(2px 이상 색),
  `box-shadow: inset 3px 0 0 …`, 가장자리에 붙인 3px `::before` 막대 모두. 종류는 바탕(`color-mix(… 20%, var(--nw-card))` 또는 `-soft`) · 점(Status) · Badge로,
  선택 · 지금 항목은 core 메뉴처럼 `--nw-selected-soft` 바탕(+ `--nw-selected-strong` 글자), 멘션 · 경고 줄은 상태색 옅은 바탕만.
  띠가 아닌 것은 그대로: 인용(blockquote)의 회색 세로줄, 타임라인 · 트리의 연결선(`--nw-line`), 차트 범례의 선 견본, 재생 위치선.
- **테마 분기 금지**: 컴포넌트·모듈·레이아웃 CSS에 `[data-theme]`·`[data-nw-mode]`·`[data-nw-theme]`·`[data-nw-brand]` 셀렉터를 쓰지 않는다.
  테마마다 달라야 하면 `tokens.css`에 역할 토큰을 추가(기본값 = 지금 값)하고 테마 파일이 그 값을 정한다.
- **core CSS는 `@layer components` 안.** 소비자가 레이어 없이 쓴 CSS가 항상 이긴다. 갤러리 모듈·레이아웃 CSS는 레이어 없이 쓴다.
- **클래스**: core는 BEM + `nw-` 접두사(`nw-card__body`, `nw-button--outline`). 갤러리 모듈·레이아웃은 자기 id 접두사(`faq-…`, `team-chat-…`).
  상태는 ARIA/네이티브 속성 우선, 다음 `is-*`.
- **색 × 변형**은 로컬 변수로: 색 수정자는 `--_tone`/`--_on-tone`만 바꾸고 변형(outline·soft·ghost)이 그 값을 소비한다(`components/button.css`가 기준).
- **포커스**: `:focus-visible { outline: var(--nw-focus-width) solid var(--nw-focus-color); outline-offset: var(--nw-focus-offset); }`.
  잘리는 목록 항목만 `box-shadow: var(--nw-focus-ring-inset)`.
  필드(Input·Textarea·Composer·DatePicker·NumberInput·Select, 화면이 직접 만든 입력칸도)는 바깥 링 없이 테두리 색 `--nw-field-focus`만 — 검은 outline·`--nw-focus-ring`을 두르지 않는다.
- **글자 크기**: 16px rem 기준. UI 본문 `--nw-text-sm`(14px), 캡션 `--nw-text-xs`(12px). 12px 밑으로 내리지 않는다.

## 2. 토큰 고르기

| 하려는 것 | 토큰 |
|---|---|
| 페이지 바탕 → 카드 | `--nw-canvas` → `--nw-elevated` → `--nw-surface` → `--nw-card` (`--nw-card-hover`) |
| 카드 묶음 바탕(카드보다 한 단계 어둡게 — 모바일) | `--nw-canvas-grouped`(라이트 elevated · 다크 canvas). AppBar를 같은 색으로: `--nw-app-bar-bg` |
| 글자 | `--nw-ink` 본문, `--nw-ink-muted` 보조, `--nw-ink-subtle` 플레이스홀더·비활성 |
| 개수 · 숫자 표시 | 바탕 위는 `--nw-ink-muted`(subtle 금지 — 라이트에서 2.0~2.5로 안 읽힌다). 꽉 찬 선택 바탕(`--nw-selected`) 위는 글자 `--nw-selected-content` + 바탕 그 색 20% (core Tabs box · Menu가 기준) |
| 선 | `--nw-line`, `--nw-line-strong`, 구분선 `--nw-divider-color` + `--nw-divider-width`, 테두리 두께 `--nw-border-width`(`-strong`) |
| 주요 버튼(CTA) | `--nw-primary`, `-content`(위 글자), `-hover`, `-strong`(밝은 바탕 위 글자·아이콘) |
| 선택·활성·체크 | `--nw-selected`, `-content`, `-hover`, `-soft`(옅은 배경), `-strong`(글자) — 브랜드 색이 바꾼다 |
| 짙은 회색 강조 | `--nw-accent` (`-content`, `-hover`, `-soft`, `-strong`) |
| 보조·무채 | `--nw-secondary`, `--nw-neutral` (각각 `-content`, `-hover`, `-strong`) |
| 상태 | `--nw-info`·`--nw-success`·`--nw-warning`·`--nw-error` (+ `-content`, `-hover`, `-strong` = 밝은 바탕 위 글자 AA) |
| 분류(차트 계열·분류 태그·종류 구분) | `--nw-cat-1…6` (+ `-soft` 바탕, `-strong` 글자, `--nw-cat-content` 꽉 찬 바탕 위 글자). 태그는 Badge `category` |
| 아바타·그림 장식 회색 | `--nw-tone-1…4`(+`-soft`) — 뜻이 없는 장식만 |
| 반전 | `--nw-inverse`, `--nw-inverse-content` |
| 오버레이 | `--nw-overlay`, `--nw-backdrop-overlay` |
| 진행선·연결선 | `--nw-track`, 탭 바닥선 `--nw-tab-rail` |
| **팝업 표면**(드롭다운·메뉴·제안 목록) | `padding: var(--nw-popup-pad)`, `border-radius: var(--nw-radius-popup)`, `background: var(--nw-sheen-popup) var(--nw-popup-fill)`, `backdrop-filter: var(--nw-backdrop-popup)`, `box-shadow: var(--nw-depth-popup)`, `z-index: var(--nw-z-dropdown)` |
| 라운드 (역할 우선) | `--nw-radius-button` `-button-square` `-field` `-box` `-popup` `-item` `-selector` `-badge` `-tile` `-tooltip` `-track` `-indicator` `-inline` `-mark` `-round` / 단계 `-xs…xl` `-pill` |
| 깊이 | 역할 `--nw-depth-box` `-button` `-field` `-popup` `-overlay` `-tooltip` `-bar` `-fab` `-thumb` `-hover` `-pressed`, 단계 `--nw-shadow-sm/md/lg/hover/glow`, `--nw-lift-hover`, `--nw-press-shift` |
| 표면 질감 | `--nw-sheen-box/button/popup`, `--nw-glass`, `--nw-canvas-image` |
| 컨트롤 높이·글자 | `--nw-control-xs…xl`(24/32/36/40/48px), `--nw-control-fs-xs…xl` |
| 글자 | `--nw-text-xs…7xl`(+`-leading`), `--nw-font-sans` `-heading` `-display` `-mono` `-hand`, `--nw-weight-body` `-ui` `-medium` `-strong` `-numeral`, `--nw-heading-weight/-tracking/-transform`, `--nw-label-transform/-tracking` |
| z 순서(낮은 것부터) | `--nw-z-sticky` `-tooltip` `-dropdown` `-overlay` `-modal` `-toast`. 툴팁이 메뉴보다 아래다 — 옆 버튼의 툴팁이 열린 메뉴를 가리지 않게. 끌기 사본처럼 늘 위에 떠야 하는 것은 `-overlay` |
| 간격 | `--nw-space-gutter`, `--nw-space-section`, `--nw-density`, `--nw-container` |
| 아이콘·선 | `--nw-icon-stroke`, `--nw-stroke`, `--nw-indicator-width`, `--nw-ring-selected`, `--nw-ring-cutout`, `--nw-halo` |
| 포커스 | `--nw-focus-color` `--nw-focus-width` `--nw-focus-offset` `--nw-focus-ring` `--nw-focus-ring-inset`, 필드 포커스 테두리 `--nw-field-focus` |
| 모션 | 아래 3절 (`--nw-duration-*`, `--nw-ease-*`, `--nw-spring-*`, `--nw-transition-*`, `--nw-shift-*`, `--nw-scale-*`, `--nw-motion`) |

이 표는 자주 고르는 것을 모은 것이다. 표에 없으면 `grep -n "\-\-nw-이름" packages/neowave/src/styles/tokens.css`로 확인한다 — 이름을 지어내지 않는다(check.mjs가 없는 토큰을 ✗로 잡는다).

## 3. 모션

모든 컴포넌트에 모션이 있다 — 이것이 NEOWAVE의 특징이다. 모션 라이브러리(Motion, framer 등)는 쓰지 않는다. CSS로 그리고 CSS로 안 되는 것만 내부 훅.

### 토큰

| 토큰 | 값 | 용도 |
|---|---|---|
| `--nw-transition-instant/fast/base/slow` | .12/.2/.3/.45s + ease-out | `transition: opacity var(--nw-transition-fast)` — 퇴장 / hover·press·메뉴 진입 / popover·체크·하이라이트 / modal·drawer·toast 진입 |
| `--nw-ease-out` | 진입·상태 변화 기본. **UI에 ease-in을 쓰지 않는다** | |
| `--nw-ease-in-out`, `--nw-ease-drawer` | 두 위치 사이 이동 / 패널 진입(살짝 넘침) | |
| `--nw-spring-press` | 버튼 누름, 손잡이 늘어남 | transform만 |
| `--nw-spring-pop` | 팝오버·툴팁 scale, 토스트 진입, 화살표 회전 | transform만 |
| `--nw-spring-bounce` | 라디오 점, 체크·별·배지 pop | transform만 |
| `--nw-shift-sm/md/lg` | 6/12/24px 진입 이동 거리 | × `--nw-motion` |
| `--nw-scale-press/menu/popover/tooltip` | .97/.9/.8/.7 시작 scale (reduced에서 1) | |
| `--nw-blur-sm/md` | 교체·표면 진입 blur | |
| `--nw-stagger` | 30ms 형제 순차 지연 `calc(var(--i) * var(--nw-stagger))` | |
| `--nw-motion` | 1, reduced에서 0 | 모든 이동 거리·scale 차이에 곱한다 |
| `--nw-transition-height` | 높이 변화(reduced에서 0s) | |
| keyframes (`base.css`) | `nw-pop` `nw-fade-in` `nw-rise-in` `nw-shake` `nw-pulse` `nw-flash` | 새로 더한 · 바뀐 줄 반짝임은 `nw-flash`(색 `--nw-flash`) — 화면마다 `-flash` keyframes를 만들지 않는다 |

### 규칙
1. 진입은 `--nw-ease-out`, 퇴장은 더 빠르게(instant) — 퇴장은 진입을 되감는 모양.
2. 스프링은 transform(scale·rotate·translate)에만. width·height·fr에는 `--nw-transition-base`.
3. 이동 거리와 시작 scale에는 `--nw-motion`을 곱한다: `translate: 0 calc(var(--nw-motion) * var(--nw-shift-md));`
4. reduced motion: 이동은 사라지고 opacity·색은 남는다. 무한 반복(스피너·shimmer)은 `@media (prefers-reduced-motion: reduce)`에서 `nw-pulse` 같은 느린 대체로(멈추지 않게).
   scroll-driven·View Transition은 `(prefers-reduced-motion: no-preference)` 안에서만.
5. 진입은 `@starting-style`. 닫히며 사라지는 요소(dialog·popover·`hidden`)는 `transition`에 `display … allow-discrete, overlay … allow-discrete`.
   React에서 언마운트되는 요소는 `usePresence`.
6. transform·opacity 위주. top/left/margin을 애니메이션하지 않는다. **움직임이 있는 hover**(scale·translate·들림 그림자)는 `@media (hover: hover) and (pointer: fine)` 안 — 터치에서 눌린 채 남지 않게. 색·배경만 바꾸는 hover는 밖에 둬도 된다(core 관례).
7. 눌린 요소는 hover로 scale하지 않는다. 자주 쓰는 것(press·tooltip·menu·tabs·toggle)은 빠르게.
8. 재트리거는 목표만 바꾼다(transition). 상태를 keyframe으로 그리지 않는다.
9. 미끄러지는 하이라이트: `transition: translate calc(var(--nw-duration-base) * var(--nw-motion)) var(--nw-ease-out), width …` — reduced에서 즉시 이동.
10. 높이 변화(grid-template-rows 0fr→1fr, `::details-content`, AutoHeight)는 `var(--nw-transition-height)`.
11. `@property` 이름은 문서 전체에서 하나 → 컴포넌트 접두사(`--_radial-v`).

### 조리법

팝업 진입(아래로 열림, 퇴장은 언마운트라 즉시):
```css
.x-popup {
  transform-origin: top left;
  transition: opacity var(--nw-transition-fast), translate var(--nw-transition-fast), scale var(--nw-spring-pop);
}
@starting-style {
  .x-popup {
    opacity: 0;
    scale: var(--nw-scale-menu);
    translate: 0 calc(var(--nw-motion) * var(--nw-shift-sm) * -0.5);
  }
}
```

목록 순차 진입:
```css
.x-row { animation: nw-rise-in var(--nw-transition-base) both; animation-delay: calc(var(--i) * var(--nw-stagger)); }
```
(TSX: `style={{ '--i': index } as React.CSSProperties}`)

접고 펴기:
```css
.x-collapse { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--nw-transition-height); }
.x-collapse[data-open='true'] { grid-template-rows: 1fr; }
.x-collapse > * { min-height: 0; overflow: hidden; }
```
(이미 있는 것: `Collapse`, `Accordion`, `AutoHeight` — 직접 짜기 전에 그것을 쓴다)

눌림: `.x:active { scale: var(--nw-scale-press); transition: scale var(--nw-spring-press); }`

작은 성공 표시: `.x-check { animation: nw-pop var(--nw-spring-bounce); }`

## 4. 테마·모드·브랜드

세 축이 모두 HTML 속성이고 어느 요소에서든 범위를 연다.
- 스타일 `data-nw-theme="neowave|swiss|brutalism|aero|luxury|glass"` — 팔레트 성격·모양·선·그림자·글꼴·모션 곡선
- 모드 `data-nw-mode="light|dark|system"` (예전 `data-theme="neowave-light|dark"`는 별칭)
- 브랜드 `data-nw-brand="<프리셋>|custom"` + `--nw-brand` — primary와 selected만 바꾼다
- `data-nw-palette="neutral"` — 사진·로고 같은 콘텐츠 범위에서 색만 neowave 회색으로

컴포넌트가 할 일은 **역할 토큰을 쓰는 것뿐**이다. 그러면 테마가 저절로 따라온다.
JS로 색을 읽어야 하면(차트 등) `getPropertyValue` 대신 `resolveColor(el, '--nw-x')` — 토큰 값이 `light-dark(…)` 원문이라서.
테마 변경은 `observeTheme(el, callback)`으로 듣는다. 앱 쪽 API: `applyAppearance`, `useAppearance`, `themeScript`, `ThemeController axis="theme|mode|brand"`.
새 스타일 테마를 만드는 일은 `src/styles/themes/README.md`를 따른다(`node scripts/check-themes.js --verbose`).
테마의 분류색 경고는 0개로 유지한다: 한 모드의 `cat-1…6`은 밝기를 한쪽에 모은다(라이트는 진하게 + 흰 글자, 다크는 밝게 + 검은 글자).
밝은 원색을 살리는 테마는 `--nw-cat-content`를 검정으로 바꾼다(brutalism). 연회색 분류는 바탕에서 사라진다.

## 5. 반응형

- 화면 폭이 아니라 **자기 폭**에 반응한다: 루트에 `container: <name> / inline-size;`, 규칙은 `@container <name> (max-width: 560px) { … }`.
  갤러리 미리보기·모듈 카드·레이아웃 예제가 모두 좁은 컨테이너 안에 그려지기 때문이다.
- 갤러리에서 쓰는 관례적 경계: 약 1024px(사이드 필터 → Drawer), 900px(두 칸 → 한 칸, 사이드 패널 → Drawer), 760px, 560px(모바일 바), 320px까지 깨지지 않게.
- 터치 대상은 최소 32px(`--nw-control-sm`), 주요 동작은 36px 이상.
- **자리를 채우는 core 부품(달력 · 진행 막대 · 표 · 입력칸)은 늘이고, 내용 폭으로 줄이지 않는다.** flex 세로 줄의 `align-self: center`·
  `align-items: center`, `width: fit-content`, `inline-block` 안에 두면 스스로 정한 폭이 없는 부품이 글자 폭으로 쪼그라든다
  (캘린더 옆 칸의 작은 달력이 256px 칸 안에서 129px가 됐다). 가운데 두고 싶으면 부품 대신 감싼 상자에 `max-width` + `margin-inline: auto`.
  core 쪽은 그런 자리에서도 무너지지 않게 최소 폭을 둔다(Calendar `min-width: min(100%, 한 달 폭)`).
- **세로로 쌓는 grid에는 `grid-template-columns: minmax(0, 1fr)`.** 열을 정하지 않은 grid는 `auto` 열이라 가장 넓은 자식(줄바꿈 없는 Join · 비교표 ·
  가로 스크롤 줄)의 폭까지 늘어나, 자식의 `overflow-x: auto`가 듣지 않고 카드 밖으로 밀려 나온다(사진 갤러리 앨범 줄 171px, 서비스 상세 비교표 138px).
- **화면 내용을 감싸는 core 컴포넌트에 `container-type`을 주지 않는다.** 화면의 이름 없는 `@container (max-width…)`가
  화면 대신 그 컴포넌트를 재게 된다(FilterBar를 컨테이너로 만들었더니 1440px에서 칸반이 좁은 배치로 바뀌었다).
  감싸는 컴포넌트는 줄바꿈(`flex-wrap` + `flex-basis`)으로 좁아진다. 화면 쪽 `@container`에는 이름을 붙인다.
- 갤러리 CSS는 `@layer` 밖이라 core(`@layer components`)를 늘 이긴다. core 배치 컴포넌트로 옮길 때는 화면이
  그 자식에 걸어 둔 규칙(`flex: 1` 같은 것)부터 지운다.
- **높이가 정해진 스크롤 상자가 grid이면 `auto` 줄은 최소 크기만 받는다.** 그 줄의 카드가 `overflow: hidden` + `min-height: 0`이면
  0으로 눌려 다음 줄과 겹친다(강의 수강 좁은 화면의 목차 카드가 2px 줄). 모서리만 자르려면 `overflow: clip`(스크롤 상자가 아니라 내용 높이를 지킨다).
  flex 세로 목록도 같다 — `overflow: hidden` 항목은 줄어든다(core Accordion 항목은 `flex-shrink: 0`).
