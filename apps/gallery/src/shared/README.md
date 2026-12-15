# Gallery shared utilities

Helpers every layout and module uses, so the same thing works and reads the same on every screen.
**Use these instead of writing a local copy.** If one is missing something, extend it here.
UI belongs in `@neowave/core`; this folder holds behavior and formatting only.

| File | Use it for | Instead of |
|---|---|---|
| `ids.ts` | `newId(prefix)` for objects a demo creates | `crypto.randomUUID()` (throws over http on a LAN address), local `newId` copies |
| `toast.ts` | `notify.success/info/warning/error/show` — core toast without `placement`; `toastPlacement()` | core `toast` with a per-screen `placement` (or none) |
| `clipboard.ts` | `copyText(text)` → `boolean`; `copyWithToast(text, { ok, fail })`; `COPY_FAIL_MESSAGE` | `navigator.clipboard.writeText` with a success message after `catch` |
| `download.ts` | `downloadFile(name, content, type)`, `downloadCsv(name, rows)`, `toCsv`, `csvCell` | hand-made links, CSV without formula-injection guard |
| `validate.ts` | `isEmail`, `emailError`, `PASSWORD_RULES`, `passwordScore`, `PASSWORD_STRENGTH` | per-screen email regexes and strength formulas |
| `time.ts` | `relativeTime`, `clock` (`hour12: false`), `shortDate`, `longDate`, `dateTime`, `dayLabel` (`weekday: false`), `duration`, `durationText` (`precise`), `useNow` (`enabled`), calendar days at local midnight → `startOfDay`, `addDays`, `toISO`/`fromISO` (local "2026-12-19", not the UTC date), `dayText` ("12월 19일 (토)"), minutes since midnight → `minuteLabel` ("오전 9:30", 24:00 "자정"), `hourLabel` ("오후 1시"), `minuteSpan` ("오전 9:00 – 11:30") | local "n분 전" helpers, ad-hoc timers, per-screen `startOfDay`/`addDays` copies |
| `format.ts` | `formatNumber` (Intl options), `won`, `compactNumber`, `signedNumber` (digits, unit), `signedPercent`, `fileSize` | mixed `₩`/`원`, 1000/1024, `-`/`−` |
| `announce.tsx` | `useAnnouncer()` + `<LiveRegion message />` | per-screen `aria-live` paragraphs and `*-sr` classes (use core `nw-sr-only`) |
| `motion.ts` | `prefersReducedMotion()`, `scrollBehavior()` | local `matchMedia` checks, always-smooth scrolling |
| `keyboard.ts` | `isTypingTarget(target, { except })` — focus is in a text field (input · textarea · select · contenteditable · `role="textbox"`), so global shortcuts (`/`, `[`, `?` …) step aside · `moveListFocus(event, selector)` — ↑↓ Home End move focus between the matching buttons of a list (its `onKeyDown`) | local `isTyping` copies with different rules |
| `hash.ts` | `layoutPage(pageId, params)` 레이아웃 주소 만들기, `hashParam(name)` 지금 `&name=` 값, `useHashParam(name)` 같은 페이지 안에서 링크가 바뀌어도 따라오는 값 | 화면마다 `location.hash.split('?')` 파서 |
| `reorder.ts` | `useReorder({ ids, onMove, name, announce })` → `rowProps(id)`(줄: ref · 비켜서는 translate · `data-dragging`/`data-settling`) · `handleProps(id)`(손잡이: 끌기 + ↑↓ · Home/End, 옮긴 뒤 같은 손잡이로 포커스 · 새 자리 알림), `moveWithin(all, visible, id, to)` 걸러진 목록에서 옮긴 자리를 전체에 — 세로 목록 순서 바꾸기. 줄 transition은 화면 CSS(할 일 `todo.css`가 예) | 화면마다 pointer 끌기 · 순서 키 처리 |
| `lanes.ts` | `layoutLanes(items)` → `Map<id, { lane, lanes }>` — 시간이 겹치는 일정을 나란히 놓을 줄(맞닿은 일정은 안 겹침, 한 묶음은 같은 줄 수) | 주간 일정 모듈 · 캘린더 레이아웃이 따로 계산 |
| `flip.ts` | `useFlip(rootRef)` → `capture({ skip?, from? })` — 상태를 바꾸기 직전에 `[data-flip-id]` 자리를 재 두면 다음 커밋에서 옛 자리부터 스프링(`transition: translate var(--nw-spring-pop)`은 화면 CSS)으로 미끄러진다. 움직이는 중에 다시 옮겨도 이어 가고, reduced motion이면 아무것도 안 한다 | 화면마다 FLIP 계산 (프로젝트 보드 · 고객 관리) |
| `board-drag.ts` | `useBoardDrag({ rootRef, scrollerRef, scrollAxis, onMove, onDrop, onCancel })` → `dragging` · `overColumn` · `overlayRef` · `onPointerDown(e, id)` · `consumeClick()` — 열 보드 카드 끌기(떠 있는 사본, 지나가는 자리로 바로 옮김, 가장자리 자동 스크롤, 터치는 길게 눌러 시작, Esc 취소). DOM 약속 `[data-drop-column]` › `[data-drop-list]`(position: relative) › `[data-card-id]`. 키보드 들어 옮기기용 순수 함수 `boardKeyTarget(columns, sizeOf, at, key, mode)` · `placeInColumn(list, id, column, beforeId, columnOf, withColumn)` · `edgeScroll` | 화면마다 포인터 끌기 · hit test (프로젝트 보드 · 고객 관리) |
| `textFormat.ts` | `applyTextFormat(text, start, end, kind)` — 글 칸 서식(굵게·기울임·취소선·코드·링크, 줄 앞 소제목·목록·인용 켜고 끄기) → 새 글자와 고를 범위, `insertTextBlock(text, at, snippet)` 한 줄 덩어리(그림)를 한 문단으로 | 작성기마다 다른 서식 함수(팀 메신저·게시판 글쓰기가 이것을 쓴다) |
| `upload.ts` | `useUploads({ max, maxBytes, onAnnounce, initial, replace, preview, bytesPerSecond, onDone })` → `files` · `add(FileList \| {name,size,type}[])`(넣은 줄을 돌려준다) · `remove(id)` · `clear()` · `clearFinished()` · `reset(list)` · `uploading` · `done` — 고른 파일이 진행 막대와 함께 올라가는 가짜 올리기(크기 초과는 오류 줄, 개수 초과는 알림). 첨부 하나짜리 입력창 `replace`, 고치는 글의 기존 첨부 `initial`·`reset`, 그림 미리보기 주소 `preview`, 크기에 맞춘 속도 `bytesPerSecond`, 다 오른 파일 처리 `onDone`. 목록은 core `Attachment` — 게시판 글쓰기 · 팀 메신저 · 파일 관리 · 마켓 주문이 쓴다 | 화면마다 `setInterval` 업로드 흉내 |
| `mention.ts` | `useMentions({ candidates, value, onChange, fieldRef, listId })` → `fieldProps` · `detect(value, caret)` · `onKeyDown` · `suggestions`(core Suggestions에 펼침) — 글 칸에서 @를 치면 사람 목록, 고르면 "@이름 ". 본문은 core `MentionText names` · `findMention(value, caret)` | 화면마다 @ 찾기 정규식·캐럿 계산 (팀 메신저 · 고객 지원 · 댓글 모듈) |
| `tokens.ts` | `useTokenColors(ref, names)` — `--nw-*` 색을 캔버스 차트가 읽는 `rgb()`로(모드 · 테마가 바뀌면 다시 읽음). 분류색으로 도넛 조각 · 비교선 · 스파크라인 색을 정할 때 | 화면마다 `resolveColors` + `observeTheme` 복사본 |
| `size.ts` | `useElementWidth(ref, initial?)` — 요소 폭(px, ResizeObserver). 좁을 때 **다른 것을 그릴** 때만(패널 → Drawer, 표 → 목록) · `useElementSize(ref)` — 폭·높이(캔버스를 화면에 맞추기·가운데에 놓기) | 화면마다 `useWidth`·`new ResizeObserver` 복사본. 배치만 바뀌면 CSS `@container` |
| `canvas.ts` | 무한 캔버스 계산 — `View`(화면 = 월드 × zoom + x, y) · `Rect`, `toWorld` · `zoomAt`(그 점을 고정하고 확대) · `fitView` · `revealView` · `bounds` · `intersects` · `rectFromPoints` · `snapTo` · `clampZoom`, `useCanvasWheel(ref, view, onView, { range, ignore })` 휠 = 이동, Ctrl · ⌘ + 휠 = 그 자리 확대, `useCanvasTouch(ref, view, onView, onInterrupt, { range, ignore })` 두 손가락 = 이동 · 확대, 캔버스에는 한 포인터만 · `pinchView`(두 손가락의 앞뒤 자리 → 화면) | 편집기마다 좌표 변환 · 휠 처리 (화이트보드 · 워크플로 · 프레젠테이션) |
| `transform.ts` | 개체 크기 · 정렬 — `resizeRect(start, handle, dx, dy, { min, ratio })`(반대쪽이 제자리), `snapToRects(moving, others, threshold, edges?)` → 붙을 거리와 안내선, `handleEdges`, `HANDLES`. 그리기는 `layouts/transform-box.tsx` | 편집기마다 손잡이 8개 계산 |
| `history.ts` | `useHistory(initial, { limit })` → `value` · `commit(next, label, { merge })` · `seal()` · `undo()`/`redo()`(되돌린 단계 이름) · `jump(i)` · `steps` — 이름 있는 되돌리기. 이어지는 바꾸기(타자 · 슬라이더)는 같은 `merge` 열쇠로 한 단계, 손을 떼면 `seal` | 편집기마다 past/future 배열 |
| `files.ts` | 파일 · 폴더 — `fileKindOf`(확장자) · `FILE_ICON` · `FILE_KIND_LABEL`, `pathTo` · `withDescendants` · `childCount`, `sortFiles`/`compareFiles`(폴더 먼저), `fileNameError` · `uniqueFileName` · `stemEnd`. 그리는 부품은 `modules/file-parts.tsx` | 파일 화면마다 종류 판별 · 이름 규칙 (파일 관리자 · 파일 드라이브) |
| `josa.ts` | `josa('제목', '을/를')` → "제목을" — 을/를 · 이/가 · 은/는 · 과/와 · 으로/로, 숫자 받침도 | "을(를)" 표기, 화면마다 받침 계산 |

Rules the helpers enforce:

- Copy never reports success when it failed; the failure message tells the user what to do.
- CSV text starting with `= + - @` (tab, CR) is prefixed with `'`; numbers are written as they are.
- An announcement repeated word for word is still read again.
- Every toast goes through `notify`, which places it: bottom center on wide screens (clears Drawers on
  both sides), top center at 600px and below (the bottom edge belongs to Drawers, tab bars and composers).
  `NotifyOptions` has no `placement`, so a screen cannot pick its own.

Tests: `node --test apps/gallery/src/shared/shared.test.mjs` (also run in CI).
