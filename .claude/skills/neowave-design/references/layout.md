# 갤러리 레이아웃(페이지) 만들기 (`apps/gallery/src/layouts`)

레이아웃은 **화면 하나 전체**다(헤더·탐색·본문·옆 패널). 모듈이 카드 한 장이라면 레이아웃은 앱 한 화면이다.
`#/layout?layout=NW-L-<ID>`로 열리고, 모두 실제로 동작한다: 상태, 상호작용, 빈·오류 상태, 키보드, 반응형.
목록과 각 화면의 책임은 `apps/gallery/src/layouts/README.md`(이 파일과 함께 갱신한다).

## 목차
1. 파일과 등록
2. 루트 크기와 반응형
3. 무엇으로 조립하나 (core · 모듈 · 공용 파일)
4. 동작 기준
5. 큰 화면을 나누는 법

---

## 1. 파일과 등록

| 할 일 | 위치 |
|---|---|
| 진입 컴포넌트 | `layouts/<Name>Layout.tsx` — `export function <Name>Layout()` |
| 스타일 | `layouts/<id>.css` (진입 컴포넌트가 import) — **모든 클래스는 `<id>-`로 시작** |
| 나눈 부품 | `layouts/<id>-*.tsx` / `<id>-*.ts` (예: `team-chat-composer.tsx`, `code-editor-model.ts`) |
| 목록 | `layouts/catalog.ts`의 `layoutCatalog`: `{ id, pageId: 'NW-L-<ID>', title, tab, group, source: '<Name>Layout.tsx' }` — 같은 탭 항목 옆에 둔다 |
| 화면 연결 | `pages/Layout.tsx`의 `examples` 맵에 `'<id>': <Name>Layout` (무거운 의존성이 있으면 `lazy(() => import(…))` — CodeEditor처럼) |
| 문서 | `layouts/README.md`의 표에 한 줄 + "Newer layouts"에 한 단락(무엇이 되는지, 키, 좁은 화면 동작) |

**탭**(`tab`, 레이아웃 페이지 위 core Tabs — 사이드바는 지금 탭만 보여 준다):

| tab | 이름 | 무엇 | 지금 묶음(group) |
|---|---|---|---|
| `landing` | 랜딩 | 제품·서비스·행사를 알리는 웹사이트 첫 화면, 종류별로 | 제품 · 커머스 · 포트폴리오 · 행사 · 온라인 강의 · 마켓플레이스 · 여행·숙소 · 배달 · 채용 · 커뮤니티 |
| `system` | 시스템 | 대시보드·관리 화면 같은 업무 시스템, 종류별로 | 대시보드 · 관리 |
| `tool` | 도구 | 편집기·메신저처럼 무언가를 만들고 주고받는 앱 | 편집기 · 작업 공간 · 일정 · 개발·자동화 · 커뮤니케이션 |
| `etc` | 기타 | 로그인·회원가입·오류처럼 웹사이트·시스템·도구 어디서나 쓰는 화면 | 인증 · 오류·상태 · 콘텐츠 페이지 |

`group`은 탭 안의 묶음(사이드바 라벨)이고 자유 이름이다. 순서는 카탈로그에 처음 나온 순서라 별도 목록이 없다.

**랜딩 탭의 글자**는 `layouts/landing-type.css` 한 곳이 정한다 — 루트에 `.landing-type`(LandingSite는 이미 붙인다).
굵기 3개(`--landing-weight-body` 400 · `-title` 600 · `-display` 700), 글자색 2개(`--nw-ink` · `--nw-ink-muted`),
크기 `--landing-text-hero/-figure/-title/-lead/-body/-small/-caption` + 섹션 제목은 core SectionHeading lg. 더 강조하려고 굵기를 올리지 않고
크기나 색으로 나눈다. 화면 CSS에 굵기 · 크기 · 자간 숫자를 쓰면 check.mjs가 ✗로 잡는다(포스터 같은 그림 글자는 그 줄에 `/* art */`).
이 범위가 core 역할 토큰도 잇는다 — `--nw-weight-body`(입력 · 설명 · AvatarLabel 설명), `--nw-heading-weight`(Card · Modal · 모듈 제목),
`--nw-display-weight`(SectionHeading 제목 · Stat 값). 그래서 core 부품도 세 굵기 안에 들어온다. 모듈 CSS의 큰 숫자도 `var(--nw-display-weight)`로 쓴다(숫자 800 금지).

끝나면 `node .claude/skills/neowave-design/scripts/check.mjs layout <id>`.

## 2. 루트 크기와 반응형

```css
.my-app {
  container: my-app / inline-size;
  position: relative;
  /* 갤러리 헤더 + 72px 툴바 아래 영역. 안쪽에서 스크롤하면 height, 페이지가 스크롤하면 min-height */
  height: max(600px, calc(100dvh - var(--shell-header, 56px) - var(--layout-toolbar, 72px)));
  min-width: 0;
  overflow: hidden;
  background: var(--nw-card);
  color: var(--nw-ink);
  font-size: var(--nw-text-sm);
}
@container my-app (max-width: 900px) { /* 옆 패널 → Drawer, 두 칸 → 한 칸 */ }
@container my-app (max-width: 560px) { /* 모바일: 상단 바·하단 탭, 꼭 필요한 것만 */ }
```

- `.layout-example`이 inline-size 컨테이너라 **`@media`가 아니라 `@container`**로 자기 폭에 반응한다.
- JS로 폭이 필요하면 ResizeObserver로 루트를 잰다(`useWidth(root)` 같은 작은 훅). 창 크기가 아니다.
- Drawer·Modal·토스트 같은 fixed 오버레이는 오프셋이 필요 없다(`main`이 stacking context가 아니다).
- **내용 폭은 1360px.** 랜딩은 `--landing-max`, 사이트 틀(`site-frame`) 화면은 머리줄과 본문이 같은 `--site-frame-pad`를 쓴다 —
  본문 맨 바깥 상자에 `padding-inline: var(--site-frame-pad)`만 주고 `width: min(100%, …)`·`margin-inline: auto`·`(100cqi - Npx) / 2`를 따로 쓰지 않는다
  (그래서 머리줄 로고와 본문 왼쪽 끝선이 맞는다). 좁을 때의 양옆 여백만 필요하면(아래 고정 줄, 끝까지 미는 가로 스크롤) `var(--site-frame-gutter)`.
  글 · 폼처럼 읽기 좋은 폭(설정 880px, 글쓰기 56rem, 문서 종이 816px)은 그 안의 칸이라 따로 둔다.
- 320px까지 가로 넘침이 없어야 한다. 넘침은 문서가 아니라 **안쪽 스크롤러**의 `scrollWidth - clientWidth`로 확인.
- 클래스 이름은 먼저 `src/styles.css`와 모듈 CSS에서 겹치는지 찾는다(`.article-layout`이 갤러리 셸 클래스와 겹쳐 본문이 문서 칸으로 줄어든 적이 있다).

## 3. 무엇으로 조립하나

아래에서 위로 찾는다. 위층에서 아래층을 다시 만들지 않는다.

1. **core 컴포넌트**(`@neowave/core`) — `references/inventory.md`의 "필요 → 쓸 것" 표. 예: 하나 고르기 토글 묶음 = `<Join segmented>`,
   계량 막대 = `Progress`, hover 도움말 = `Tooltip`, 표 = `Table`, 파일·페이지 트리 = `Tree`, 닫히는 탭 = `Tabs closable`,
   명령 팔레트 = `CommandDialog`, @멘션·/명령 = `Suggestions`, 패널 분할·접기 = `ResizablePanel collapsed`.
2. **모듈**(`modules/*Module.tsx`) — 화면의 한 구역이 이미 모듈로 있으면(가격표, FAQ, 로그인 폼, 알림 설정 …) 그 모듈을 쓴다.
   페이지에 맞게 바꿀 것이 있으면 모듈에 props를 더한다(기본값 = 지금 데모). 모듈에 없는 구역이 두 페이지 이상에서 필요하면 먼저 모듈로 만든다.
3. **갤러리 공용 파일** — `shared/*`(ids·toast·clipboard·download·validate·time·format·announce·motion),
   여러 레이아웃이 함께 쓰는 부품(`WorkspaceSidebar.tsx`, `dashboardShared.tsx`).
   캔버스 편집기는 `EditorBar`·`CanvasBar`·`inspector`·`TransformBox` + `shared/canvas`·`transform`·`history`(`inventory.md`).
4. 그래도 없으면 이 레이아웃의 `<id>-*.tsx`. 이것이 두 번째 화면에서 필요해지는 순간 공용으로 올린다.

**core 컴포넌트를 레이아웃 CSS로 다시 꾸미지 않는다.** 모양이 틀리거나 옵션이 없으면 core를 고친다(prop + 스토리 + 테스트) — 그리고 같은 패턴을 쓰는 다른 화면도 함께 옮긴다.
한 화면에서만 고친 수정은 다른 아홉 화면에 그대로 남는다(실제로 있었던 일).

## 4. 동작 기준

- 데이터는 마운트된 동안 메모리에만. 서버 호출·실제 전송 없음(가짜 지연·가짜 응답으로 흉내).
- 빈 상태·결과 없음·오류·불러오는 중·권한 없음 같은 상태를 화면마다 갖춘다 — 빈 상태·결과는 core `EmptyState`.
- 키보드: 모든 동작에 키보드 경로. 단축키는 입력 중에는 무시하고(`shared/keyboard`의 `isTypingTarget`), `?`로 단축키 목록(`Modal` + core `ShortcutList`)을 보여 준다.
  한 탭 정지로 묶이는 목록·보드는 로빙 포커스. 이동·변경은 `useAnnouncer`로 알린다.
- id는 `useId()`로 인스턴스마다 다르게(같은 예제가 두 번 그려질 수 있다). 패널 id도 마찬가지.
- 저장이 필요한 설정(표시 모드 등)만 localStorage, 실패해도 화면이 동작해야 한다(try/catch).
- 정리: pointer capture, ResizeObserver, 타이머, rAF, 전역 리스너를 언마운트 때 해제.
- `Drawer`가 있는 레이아웃의 루트에 `isolation: isolate`를 주지 않는다 — 서랍 머리가 갤러리 헤더 뒤로 들어간다. 격리는 캔버스 칸에만.
- reduced motion에서 무한 애니메이션은 멈추거나 느린 펄스로.
- 다크·다른 스타일 테마에서도 본다(토큰만 썼다면 따라온다).

## 5. 큰 화면을 나누는 법

진입 파일은 조립과 상태 연결만 하고, 나머지는 책임별로 나눈다(코드 편집기·팀 메신저가 예).
- `<id>-model.ts` / `<id>-data.ts`: 순수 함수(거르기·정렬·검색·diff)와 샘플 데이터 — React 없이 테스트할 수 있게.
- `<id>-<영역>.tsx`: 사이드바, 목록, 상세, 작성기, 대화상자 같은 영역 단위.
- 순수 모델에 테스트가 있으면 `node --test`로 도는 `.test.mjs`를 두고 CI 명령(`.github/workflows/ci.yml`)에 더한다.
