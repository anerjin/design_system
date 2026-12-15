---
name: neowave-design
description: 네오웨이브 디자인 스킬 — NEOWAVE 디자인 시스템(@neowave/core 패키지 + apps/gallery)에서 UI를 만들고 고치는 규칙과 절차 — core 컴포넌트, 갤러리 모듈(NW-M-*), 레이아웃·페이지(NW-L-*), 스토리, 컴포넌트 CSS, --nw-* 토큰, 모션, 테마. 이 저장소에서 "컴포넌트 만들어줘", "모듈 추가해", "레이아웃/화면/페이지 만들어", "core로 옮겨", "공용으로 정리해", "스타일/애니메이션 고쳐", "다크모드에서 이상해" 같은 요청을 받거나, NW-C-/NW-M-/NW-L- 페이지 ID가 나오거나, packages/neowave·apps/gallery 아래의 TSX·CSS를 편집하기 전에는 반드시 이 스킬을 먼저 읽는다. Use for any NEOWAVE component, module, layout, page, story, token, motion or theme work in this repo, even when the request does not name the skill.
---

# 네오웨이브 디자인 스킬

NEOWAVE는 React 디자인 시스템(`packages/neowave`, `@neowave/core`)과 그 카탈로그 앱(`apps/gallery`)이다.
이 문서와 `references/`만 보고 컴포넌트·모듈·레이아웃을 이 저장소의 방식대로 만들 수 있게 썼다.
저장소의 `CLAUDE.md`가 함께 적용된다(겹치면 둘 다 같은 말이다).

## 1. 세 층 — 무엇을 어디에 만드나

사용자가 정한 구조: **컴포넌트로 모듈을 만들고, 모듈로 페이지를 만든다. 공통인 것은 한 층 아래로.**

| 층 | 무엇 | 어디 | PAGE ID / 주소 |
|---|---|---|---|
| 컴포넌트 | 재사용 부품(버튼, 탭, 트리, 제안 목록 …). 데이터·문구는 props | `packages/neowave/src/react/<Name>.tsx` + `src/styles/components/<kebab>.css` + 스토리 | `NW-C-<KEBAB>` · `#/c/<kebab>` |
| 위젯 | 홈 화면 타일 한 장(시계 · 날씨 · 걸음 수 …) — 정사각형(넓으면 2 : 1)을 꽉 채움 | `apps/gallery/src/widgets/<Name>Widget.tsx` + `wg-<id>.css` | `NW-W-<ID>` · `#/widgets?widget=NW-W-<ID>` |
| 모듈 | 카드 한 장 크기의 동작하는 기능(FAQ, API 키, 로그인 폼 …) | `apps/gallery/src/modules/<Name>Module.tsx` + `<id>.css` | `NW-M-<ID>` · `#/modules?module=NW-M-<ID>` |
| 레이아웃 | 화면 하나 전체(메일, 팀 메신저, 코드 편집기 …) | `apps/gallery/src/layouts/<Name>Layout.tsx` + `<id>.css` + `<id>-*.tsx` | `NW-L-<ID>` · `#/layout?layout=NW-L-<ID>` |
| 모바일 화면 | 휴대폰 앱 한 개 분량(쇼핑, 송금, 채팅, 할 일 …) — 휴대폰 틀 iframe | `apps/gallery/src/mobile/<Name>Screen.tsx` + `mb-<id>.css` | `NW-MB-<ID>` · `#/mobile?screen=NW-MB-<ID>` |

**형태·위치는 화면마다, 모양·동작은 한 번만.** 화면의 배치(어디에 몇 칸, 폭, 간격, 순서)는 그 모듈·레이아웃의 고유 CSS로 쓰는 게 맞다.
그러나 **같은 모양·패턴을 두 번 쓰는 것은 잘못이다.** 빈 상태, 단축키 목록, 별표 토글, 숫자 뱃지, 검색 지우기 버튼처럼
다른 화면에 이미 있는 모양을 또 짜려는 순간 멈추고, core에 있으면 그것을 쓰고 없으면 **그 자리에서 core 컴포넌트(또는 기존 컴포넌트의 prop)로 등록한 뒤**
두 화면 모두 그것을 쓰게 옮긴다. 모듈·레이아웃을 만들다 공통이라고 판단되는 것도 같다 — 화면에 남겨 두고 "나중에"로 미루지 않는다.

어디에 둘지 정하는 질문:
1. 두 곳 이상에서 쓰일(또는 이미 다른 화면에 있는) 모양·동작인가? → **core 컴포넌트**(또는 기존 컴포넌트의 새 prop). 화면 CSS로 흉내 내지 않는다.
   행동·포맷만 같으면(입력 중 판별, 날짜 문구) 갤러리 `shared/`.
2. 한 기능이 카드 하나로 완결되는가? → **모듈**. 페이지가 조립할 수 있게 props를 받는다(기본값 = 데모).
3. 여러 구역을 묶은 한 화면인가? → **레이아웃**. 구역마다 기존 모듈이 있는지 먼저 본다.

## 2. 지켜야 하는 것 (그리고 이유)

1. **순수 CSS, 토큰만.** Tailwind·daisyUI·유틸리티 클래스가 없다(`className="flex gap-2"`는 아무 일도 안 한다). 색·라운드·그림자·모션은 `--nw-*` 토큰.
   hex 금지, 투명도는 `color-mix()`. — 스타일 테마 5종 × 라이트/다크 × 브랜드 색에서 모두 맞아야 하기 때문이다.
2. **테마 분기 금지.** 컴포넌트·모듈·레이아웃 CSS에 `[data-theme]`·`[data-nw-mode]`·`[data-nw-theme]`·`[data-nw-brand]`를 쓰지 않는다. 테마마다 달라야 하면 역할 토큰을 추가한다.
3. **리터럴 클래스 룩업 맵.** `nw-button--${color}`처럼 조립하지 않는다 — CSS 클래스 이름으로 사용처를 검색할 수 없게 된다.
4. **공용 우선, 화면별 복사 금지.** core 컴포넌트가 한 화면에서 이상하면 그 화면 CSS로 덮지 말고 core를 고치고(prop + 스토리 + 테스트) 같은 패턴을 쓰는 모든 곳을 옮긴다.
   한 화면에서만 고친 수정이 다른 아홉 곳에 그대로 남았던 적이 있다.
5. **모든 것에 모션, 모두 CSS.** 모션 라이브러리 금지. 진입은 `@starting-style` + `--nw-ease-out`, 퇴장은 즉시, 스프링은 transform에만,
   이동 거리·시작 scale에는 `--nw-motion`을 곱한다(reduced motion에서 0). 움직이는 hover(scale·translate·그림자)는 `(hover: hover) and (pointer: fine)` 안, 색만 바뀌는 hover는 밖에 둬도 된다.
6. **접근성은 기본값.** 키보드만으로 모든 동작, 올바른 role·ARIA 연결, 포커스 링 토큰, 한글 조합(IME) 중 키 가로채지 않기, 변경 알림(LiveRegion).
7. **동작하는 데모.** 모듈·레이아웃은 실제로 상태가 바뀌고 빈·오류·진행 중 상태가 있다. 서버로 아무것도 보내지 않는다(메모리 데이터).
8. **한국어 UI.** 문구·데모 데이터는 한국어 존댓말, 짧게. core의 기본 문구도 한국어이고 prop으로 바꿀 수 있다.

## 3. 작업 순서

1. **찾기** — `references/inventory.md`의 "필요 → 쓸 것" 표와 갤러리 공용 헬퍼에서 이미 있는 것을 찾는다.
   비슷한 것을 이미 만든 파일을 하나 열어 모양을 맞춘다(컴포넌트: `Suggestions`·`Tree`·`Tabs`, 모듈: `FaqModule`, 레이아웃: `TeamChatLayout`·`CodeEditorLayout`).
   같은 패턴이 다른 화면에 있는지 `node .claude/skills/neowave-design/scripts/repeats.mjs <화면id>`와 `grep -rn`으로 본다 — 있으면 core로 올린다(1절).
2. **정하기** — 위 1절의 질문으로 층을 정한다. core에 넣을 것과 화면에 남길 것을 나눈다.
3. **만들기** — 해당 레퍼런스를 읽고 그 틀을 따른다:
   - core 컴포넌트 → `references/component.md` (TSX·CSS·스토리·테스트 틀, 아이콘, 키보드·ARIA 패턴)
   - 모듈 → `references/module.md`
   - 위젯 → `references/widget.md` (타일 크기 · 공용 부품 WidgetHead · WidgetDial · useWidget* 훅 · 색)
   - 레이아웃 → `references/layout.md`
   - 모바일 화면 → `references/mobile.md` (틀 MobileApp · 스택, **카드 묶음 구성** MobileBody · MobileSection, 모바일 core, 모듈의 모바일 옵션)
   - CSS를 쓰는 모든 경우 → `references/styling.md` (토큰 고르기, 모션 조리법, 테마, 반응형)
4. **등록** — 빠뜨리면 화면에 안 나오거나 번들에 안 실린다:
   - 컴포넌트: `src/react/index.ts` export(+ type), `components/index.css` @import, `build-css.js` REQUIRED, 스토리(`title: '분류/이름'`, `parameters.gallery`)
   - 모듈: `modules/catalog.ts` 항목 + `pages/Modules.tsx`의 import와 `components` 맵
   - 레이아웃: `layouts/catalog.ts` 항목 + `pages/Layout.tsx`의 `examples` 맵 + `layouts/README.md` 표·설명
5. **검사** — `node .claude/skills/neowave-design/scripts/check.mjs <component|module|layout|mobile|widget> <이름>`. ✗는 고치고 △는 읽어 본다.
   모듈·레이아웃은 `scripts/repeats.mjs <id>`도 — 그 화면이 걸린 반복 패턴이 남아 있으면 core로 옮긴다.
6. **확인** — 타입 검사·테스트 후 화면 2~3장(`scripts/shot.mjs`). 범위별 절차는 `references/verification.md`.
   공용 틀 · core 배치를 바꿨으면 `scripts/sweep.mjs`로 전체를 한 번.
7. **커밋** — 자기 경로만(`git commit -- <paths>`). core와 갤러리 변경은 커밋을 나눈다.

## 4. 자주 틀리는 것

- 모바일 화면에서 글 · 목록을 바탕에 맨몸으로 놓거나 구역 제목 · 상자를 화면 CSS로 짠다 → `MobileBody` · `MobileSection`(카드 상자, 대표 숫자 하나는 `emphasis`). 밋밋하다는 지적을 받은 뒤 정한 구성이다 — `mobile.md` 3절.
- 일정 · 카드 · 줄 · 메시지의 한쪽 변에 색 띠를 두른다(`border-left` 3px, `border-top` 4px, `inset 3px 0 0`, 가장자리 `::before` 막대) → 쓰지 않는다.
  종류는 바탕 색 · 점 · Badge, 선택은 `--nw-selected-soft` 바탕. `styling.md` 1절, repeats.mjs가 잡는다.
- 자리를 채워야 할 core 부품(Calendar · Progress · Table · 입력칸)을 `align-self: center` · `fit-content` 상자에 넣어 글자 폭으로 쪼그라뜨린다 → 늘인다. `styling.md` 5절.
- 세로로 쌓는 `display: grid`에 열을 안 정해 넓은 자식(가로 스크롤 줄 · 표)이 카드 밖으로 밀려 나온다 → `grid-template-columns: minmax(0, 1fr)`.
- 없는 토큰 이름을 지어낸다(`--nw-card-bg`, `--nw-radius-card`). `styling.md` 토큰표나 `tokens.css`에서 이름을 확인한다 — check.mjs가 ✗로 잡는다.
- 입력 필드형 컴포넌트에서 `ref`·`id`·`aria-*`를 바깥 껍데기에 준다 → 안쪽 `<input>`에 줘야 라벨·폼이 닿는다(`Input.tsx`가 기준).
- 아이콘 이름이 레지스트리에 없다(`<Icon name="key-round">`는 아무것도 안 그린다). `icon-registry.ts`에 Lucide import와 함께 추가한다.
- 모듈·레이아웃 CSS 클래스가 갤러리 셸이나 다른 화면 이름과 겹친다 → 모든 클래스에 자기 id 접두사.
- `.x dd span` 같은 넓은 셀렉터가 core 컴포넌트 안(CountingNumber 등)까지 닿는다 → 자기 클래스를 붙여 고른다.
- 화면 폭에 `@media`로 반응한다 → 미리보기·카드가 좁은 컨테이너라 `@container`가 맞다.
- `crypto.randomUUID()` → LAN의 http 주소에서 던진다. `shared/ids`의 `newId()`.
- core `toast`를 직접 부르며 위치를 정한다 → `shared/toast`의 `notify`.
- Enter·화살표 처리에서 한글 조합을 깬다 → `event.nativeEvent.isComposing || event.keyCode === 229`면 무시.
- 필드에 붙은 목록을 눌렀더니 필드가 포커스를 잃는다 → 목록 `mousedown`에서 `preventDefault`(core `Suggestions`가 이미 한다).
- 누른 버튼이 사라지는 동작(삭제·폐기, Modal 확인 뒤)에서 포커스가 body로 떨어진다 → 다음 행의 버튼이나 목록 제목으로 옮긴다.
- 파괴적 확인(삭제·폐기·해지)을 `primary`로 칠한다 → `color="error"`. 확인·저장은 `primary`, 취소는 `variant="surface"`.
- 스토리 `title`의 이름 부분에 공백을 넣는다 → 그 이름이 주소·PAGE ID가 된다(`'Data Input/NumberInput'`).
- React `onSelect`가 Escape keydown 안에서 다시 불려 방금 닫은 목록을 연다 → "열려 있을 때만 갱신" 조건.
- 스토리에서 존재하지 않는 파일·prop을 쓴다(`./Textarea` → 실제는 `./Input`의 `Textarea`, Avatar는 `initials`). import 전에 `index.ts`를 본다.
- 종류 · 채널 · 트랙 · 라벨을 장식 회색 `--nw-tone-*`이나 상태색으로 칠한다 → 분류색 `--nw-cat-N`, 번호는 데이터에 고정(Badge `category`, Status · RadialProgress `fill`).
  상태(완료 · 오류 · 마감)만 상태색, 뜻 없는 그림만 tone. 진행 막대는 기본 primary — `accent`(잉크) 아님. 자세히는 `styling.md`의 팔레트 · 데이터 색.
- 확인을 너무 많이 한다. 같은 스크린샷 비교를 몇 번씩 돌리지 않는다 — 커밋 먼저, 확인은 한 번, 고칠 것은 다음 커밋.
- 빈 상태·결과 화면(아이콘 원 + 제목 + 설명 + 버튼)을 화면 CSS로 짠다 → core `EmptyState`(`variant`·`size`·`align`, 결과 화면은 `color`).
- 단축키 목록을 `<dl>` + `Kbd`로 짠다 → core `ShortcutList`(`groups`, 대안 키는 배열 항목, 조합은 배열 안 배열, 차례·다른 동작은 `between`).
- 전역 단축키의 "입력 중이면 건너뛰기"를 복사한다 → `shared/keyboard`의 `isTypingTarget(target, { except })`.
- core 컴포넌트 모양을 화면 CSS로 덮는다(Button 높이를 0으로, Tabs 패널 여백, ChatBubble 글자 크기 …) → 같은 덮어쓰기가 다른 화면에도 있으면 core 옵션으로.
- 회색 · 색 바탕 위 아이콘(목록 줄 앞, 기능 · 구역 머리)을 화면 CSS 상자로 짠다 → core `IconTile`(`tone` · `category` · `shape`), 구역 머리 앞이면 `SectionHeading icon`. 갤러리 30곳이 따로 그렸었다.
- core에 있는 모양을 글자 · div로 흉내 낸다 — `★★★★★ 4.9`, 읽기 전용 칸 + 복사 버튼, 점 셋 + 주소 막대, 지울 때 접히는 줄 목록 → `Rating variant="score"`·`showValue count`, `CopyField`, `MockupBrowser url`, `CommentList`.
- 가장자리 흐림을 화면마다 `mask-image: linear-gradient(…)`로 쓴다 → `Mask fade`(x · y · top · bottom) · `fadeSize`.

## 5. 레퍼런스

| 파일 | 언제 읽나 |
|---|---|
| `references/inventory.md` | 무엇이든 만들기 전에 — 이미 있는 core 컴포넌트·공용 헬퍼, PAGE ID 찾기 |
| `references/component.md` | core 컴포넌트를 만들거나 고칠 때 |
| `references/module.md` | 갤러리 모듈을 만들 때 |
| `references/widget.md` | 위젯(NW-W-*)을 만들 때 |
| `references/layout.md` | 레이아웃(페이지)을 만들 때 |
| `references/mobile.md` | 모바일 화면(NW-MB-*)을 만들 때 — 카드 묶음 구성(3절)은 반드시 |
| `references/styling.md` | CSS를 쓸 때 — 토큰·모션·테마·반응형 |
| `references/verification.md` | 검사 명령, 화면 확인, 커밋 규칙 |
| `scripts/check.mjs` | 만든 뒤 등록·규칙 검사(component · module · layout · mobile · widget) |
| `scripts/repeats.mjs` | 같은 모양·동작을 여러 화면에서 다시 짠 곳 찾기(전체 또는 화면 하나) |
| `scripts/shot.mjs` | 화면 한 장 찍기(+ 페이지 오류, 가로 넘침) |
| `scripts/sweep.mjs` | 레이아웃 · 모듈 전체를 열어 쪼그라든 부품 · 꺾인 글 · 카드 밖으로 나온 내용 · 오류 찾기(백그라운드, 10분 남짓) |

원문 규칙: `CLAUDE.md`, `packages/neowave/src/styles/README.md`(모션 규칙 1~11), `packages/neowave/src/styles/themes/README.md`,
`apps/gallery/README.md`, `apps/gallery/src/layouts/README.md`, `apps/gallery/src/shared/README.md`.
규칙이 바뀌면 이 스킬도 함께 고친다.
