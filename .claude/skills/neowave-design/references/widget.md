# 위젯 만들기 (`apps/gallery/src/widgets`)

위젯은 **홈 화면에 놓는 타일 한 장 분량의, 혼자 도는 기능 하나**다(시계 · 날씨 · 걸음 수 · 지금 재생 중 …).
상단 **위젯** 탭(`#/widgets`)에 분류별 격자로 놓이고 PAGE ID는 `NW-W-<ID>`(`#/widgets?widget=NW-W-<ID>`).
모듈(카드 한 장 크기의 폼 · 목록)보다 작고, 정해진 정사각형(넓으면 2 : 1) 안에 꽉 차게 그린다.
가까운 예: `AnalogClockWidget`(눈금판 + 누르면 바뀜), `YearDotsWidget`(DotMatrix + CountdownTimer), `StockTickerWidget`(Sparkline + 버튼).

## 1. 파일과 등록

| 할 일 | 위치 |
|---|---|
| 컴포넌트 | `widgets/<Name>Widget.tsx` — `export function <Name>Widget(props)`, 맨 위 `import './wg-<id>.css';` |
| 스타일 | `widgets/wg-<id>.css` — 모든 클래스가 `wg-<id>` · `wg-<id>-…` |
| 목록 | `widgets/catalog.ts`의 `widgetCatalog` 항목(`id` · `pageId` · `title` · `description` · `category` · `icon` · `components` · `source` · `wide`) |
| 화면 연결 | `pages/Widgets.tsx`의 import + `components` 맵 `'<id>': <Name>Widget` |

`WidgetFrame`이 타일(core `Card`), 이름 · 번호 · 설명, 사용한 컴포넌트 링크, PAGE ID 복사를 그린다. **위젯은 내용만** 그린다(Card로 다시 감싸지 않는다).
`components`에는 화면에 실제로 쓴 core 컴포넌트 이름만(갤러리 부품 WidgetDial 등은 빼고). 검사: `node .claude/skills/neowave-design/scripts/check.mjs widget <id>`.

## 2. 크기 — 타일을 꽉 채운다

- 타일은 정사각형이다(약 230~330px, 안쪽 여백 18px). `wide: true`는 페이지가 넓으면 두 칸 · 2 : 1, 좁으면 한 칸 · 정사각형 — **두 모양 모두** 맞춘다.
- 안쪽 칸 `.widget-stage`가 **size container `widget`** 이다. 위젯 루트는 `height: 100%`인 grid로 칸을 채우고, 크기는 `cqi`(폭) · `cqb`(높이)로 맞춘다:
  `width: min(100cqi, calc(100cqb - 2rem))`(정사각형 그림), `@container widget (max-width: 14rem) { … }`(작은 타일), `@container widget (min-aspect-ratio: 3/2) { … }`(넓은 타일).
  화면 폭 `@media`는 쓰지 않는다.
- 넘치면 잘린다(`overflow: clip`) — 글이 넘치지 않게 줄 수를 정하고, 긴 이름은 말줄임. 글자는 12px 밑으로 내리지 않는다.
- 세로로 쌓는 grid는 `grid-template-columns: minmax(0, 1fr)`, 남는 줄은 `minmax(0, 1fr)`(그림이 들어갈 자리).

## 3. 공용 부품 · 클래스 (`widgets/widget-parts.tsx`, `widgets/widgets.css`)

| 필요 | 쓸 것 |
|---|---|
| 첫 줄(아이콘 + 작은 머리글 · 오른쪽 배지/버튼) | `<WidgetHead label icon action />` |
| 작은 머리글 · 큰 숫자 · 단위 · 보조 글 | 클래스 `widget-label` · `widget-figure`(`--sm` · `--lg`) · `widget-unit` · `widget-muted` — 숫자는 display 글꼴 · tabular |
| 타일 전체를 누르면 바뀌는 위젯(모드 바꾸기 · 다음 날씨) | `<button className="widget-press …" aria-pressed / aria-label>` — 맨 버튼, 누르면 살짝 줄어든다 |
| 둥근 눈금판(시계 · 나침반 · 해 위치) | `<WidgetDial ticks major shape mark cardinals>`(`cardinals` = 안쪽 N · E · S · W, 간격 `--widget-dial-cardinal-inset` · 북쪽 색 `--widget-dial-north`) + 자식 `<div className="widget-dial-hand …" style={{'--angle': deg}}>`(가운데 축으로 도는 바늘 칸 — 바늘 모양은 자기 CSS의 `::before`) |
| 매초 시각 | `useWidgetNow(ms)` |
| 주기적으로 값 바꾸기(시세 · 이퀄라이저 · 충전) | `useWidgetInterval(callback, ms \| null)` — null이면 멈춤 |
| 매 프레임(바늘 감쇠 · 흐르는 심전도) | `useWidgetFrame(step(elapsedMs), running)` |

세 훅은 타일이 화면에 보이고 탭이 앞에 있을 때만 돈다(30개가 한 페이지에 있다). `setInterval` · `requestAnimationFrame`을 직접 쓰지 않는다.
공용 `widget-*` 클래스를 자기 CSS에서 다시 정의하지 않는다(check가 ✗). 바꿀 것이 있으면 `widgets.css`를 고친다.

## 4. 쓸 core 컴포넌트

| 위젯 속 모양 | core |
|---|---|
| 점 격자 · 히트맵 · LED 띠 · 그림판 · 칸 나뉜 배터리 | `DotMatrix`(`cols` · `values` 0~1 · `marks` · `size="fluid"` · `shape` · `glow` · `editable` + `onValuesChange` · 행 · 열 이름 `rowLabels` · `colLabels`) |
| 추이 선 · 면, 요일 막대, 이퀄라이저 · 파형 | `Sparkline`(`variant` line · area · bar, `align="center"`, `highlight`, `min` · `max`, `height`, 아래 이름 `labels` — 막대는 같은 칸, 선은 점 바로 아래) |
| 둥근 진행(배터리 · 걸음 · 타이머 · 활동 링) | `RadialProgress`(`value` · `size` · `thickness` · `color` · `fill` · `showValue={false}` + children). 겹친 링은 크기를 줄여 겹쳐 놓는다 |
| 한 달 달력 | `Calendar size="sm"` — 타일 높이에 맞추려면 칸 크기를 CSS `--nw-calendar-cell`로(달력 위젯) |
| 막대 진행 · 칸 막대 | `Progress`(`segments`) |
| 모드 고르기(휴식 · 걷기 · 달리기) | `Join segmented`(+ `aria-label`, 버튼마다 `aria-pressed`). 좁은 타일은 `fill` — 같은 폭으로 나누고 버튼 여백을 줄인다. 아이콘까지 넣으려면 칸 버튼에 `stacked` |
| 켜고 끄는 둥근 버튼 | `Button shape="circle" pressed` / 아이콘만이면 `aria-label` |
| 상태 점 · 글자 배지 · 범례 | `Status` · `Badge` · `Legend` |
| 세어 올라가는 숫자 · 굴러가는 자리 · 카운트다운 | `CountingNumber` · `SlidingNumber` · `CountdownTimer` |
| 밝기 · 위치 | `Range` · 전원 `Toggle` |
| 단계 | `Steps` |

core에 없는 모양을 두 위젯 이상에서 쓰면 멈추고 core(또는 `widget-parts`)로 올린다 — 위젯마다 복사하지 않는다.

## 5. 색

- UI는 회색. 위젯의 **강조**(초침 · 지금 칸 · 켜진 토글 · 재생 버튼)는 `--nw-primary` / `color="primary"` — 기본은 검정 · 흰색이고 브랜드 색을 고르면 그 색이 된다.
- 켜진 점 · 큰 숫자는 `--nw-ink`, 꺼진 점 · 바탕 링은 `--nw-track`(core가 이미 그런다).
- **종류**(움직이기 · 운동 · 일어서기, 앱 · 미디어 · 시스템, 조명 장면)는 분류색 `--nw-cat-N`(링 `fill`, Legend, Badge `category`). 번호는 데이터에 고정.
- **상태**(충전 중 · 배터리 부족 · 좋음 · 경고 · 진단 통과)만 상태색. 주가는 한국 관례대로 오름 error(빨강) · 내림 info(파랑).
- hex 금지, 투명도는 `color-mix()`. 바탕 그라데이션 · 네온 번짐을 화면 CSS로 칠하지 않는다(점 번짐은 DotMatrix `glow`).

## 6. 움직임

- 모든 위젯이 살아 있다: 시각 · 값이 흐르고, 누르면 바로 반응한다. CSS로(transition · keyframes · `@starting-style`), CSS로 안 되는 연속 계산만 `useWidgetFrame`.
- 바늘 · 회전은 `rotate`, 크기는 `scale`, 높이 변화는 core(Sparkline · DotMatrix)에 맡긴다. 이동 거리 · 시작 scale에는 `--nw-motion`.
- 무한 반복(도는 음반 · 팬 · 햇살 · 깜박이는 콜론)은 `@media (prefers-reduced-motion: reduce)`에서 멈추거나 `nw-pulse` 같은 느린 대체. 각도를 계속 쌓아(줄이지 않아) 바늘이 거꾸로 감기지 않게.
- CSS 머리 주석에 Motion(무엇이 움직이나 · reduced에서 무엇이 남나)을 쓴다.

## 7. 접근성 · 문구

- 누르는 것은 모두 `<button>`(core Button 또는 `widget-press`). 아이콘만이면 `aria-label`, 켜짐 상태는 `aria-pressed`.
- 그림(링 · 점 · 선)은 core가 `role="img"`/`progressbar`로 읽힌다 — `label`/`aria-label`에 값을 문장으로. 장식은 `aria-hidden`.
- 누른 결과(녹음 시작 · 1주 샀음 · 모드 바뀜)는 `useAnnouncer` + `<LiveRegion>`. 매초 바뀌는 숫자는 읽히지 않게(aria-live 끔).
- 문구 · 데모 데이터는 한국어, 짧게. 서버로 아무것도 보내지 않는다. props로 데이터 · 문구를 열고 기본값 = 데모(`<Name>WidgetProps` export).
