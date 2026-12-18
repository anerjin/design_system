# 이미 있는 것 — 만들기 전에 여기서 찾는다

새로 만들기 전에 이 표에서 찾고, 이름으로 `packages/neowave/src/react/<Name>.tsx`의 props를 연다.
최신 목록: `grep -n "^export" packages/neowave/src/react/index.ts` · 아이콘 이름: `packages/neowave/src/react/icon-registry.ts`.

## 필요 → 쓸 것

| 필요 | 쓸 것 |
|---|---|
| 하나 고르는 토글 묶음, 기간 선택(일/주/월) | `<Join segmented>` (+ `fill`로 꽉 채움) |
| 여러 컨트롤을 한 덩어리로 붙이기 | `Join` / `JoinItem` |
| 직접 만든 목록·메뉴에 미끄러지는 선택 배경 | `Highlight mode="active"`(선택 따라감) / `"hover"` |
| 탭, 닫기·재정렬되는 편집기 탭 | `Tabs` (`variant`, `items[].closable/dirty`, `onClose`, `onReorder`, `listLabel`, `panels={false}` + `controls`) · 탭 옆 개수 `items[].count` · 패널 위 여백 `panelSpacing` none·sm·md·lg(`.nw-tabs__panels`를 덮지 않는다) · 높이가 정해진 칸(편집기 아래 패널 · 오류 페이지)을 채우고 내용만 스크롤 `fill` · 아이콘만(라벨은 화면 낭독기 · 툴팁, 탭이 늘어날 옆 패널) `iconOnly` · 탭 줄 끝의 접기 · 닫기 · 메뉴 버튼 `actions`(탭 목록 밖 — 화면 CSS로 버튼을 띄우지 않는다) |
| 파일·페이지 트리 | `Tree` (items 데이터, 로빙 포커스, `renderLabel`·`actions`·`contextMenu` 슬롯) |
| 명령 팔레트, 빠른 열기 | `Command` / `CommandDialog` (이름 뒤 흐린 폴더 · 위치 `CommandItem.detail`, 서버 검색 중 `loading`) · 여는 버튼은 검색칸처럼 생긴 `CommandTrigger shortcut`(돋보기 · 흐린 안내 · Kbd) — 손으로 짜지 않는다 |
| @멘션, /명령, 입력 중 자동완성 | `Suggestions` + `suggestionsKeyDown` + `suggestionId` |
| 우클릭 메뉴 | `ContextMenu`, `ContextMenuTrigger`, `ContextMenuContent`, `ContextMenuItem` … |
| 누른 것 옆에 붙는 작은 상자(일정 미리보기 · 빠른 만들기 · 이모지 고르기) | `Popover` / `PopoverTrigger` / `PopoverContent`(`title` 머리줄 + 닫기, `size` auto·sm·md·lg, `side`·`align`, 트리거 없이 `anchor` + `open`, `initialFocus`·`finalFocus`) · `PopoverDescription` · `PopoverClose` · 제목 앞 점 · 아이콘 `leading`, 아래 버튼 줄 `footer`, 장소 · 참석자 줄 `PopoverDetail icon` — base-ui Popover를 화면에서 직접 쓰고 상자를 그리지 않는다 |
| 드롭다운 메뉴 | `Dropdown`(반응 · 이모지 격자는 `columns`) · 사이드바/가로 메뉴 `Menu`(사이드바 안에서는 `variant="plain"` — 바탕·여백 없음) · 상단 바 `Navbar`(메뉴 없이 가운데에 다른 것을 놓으면 `center`) |
| 접히는 레일 사이드바(좁으면 아이콘만) · 긴 문서 · 채널 이름 말줄임 | `Menu rail`(메뉴 폭 5rem 이하면 아이콘만, 이름은 화면 낭독기에 남음) · `Menu truncate`(한 줄, 넘치면 …) — 접힌 사이드바의 이름 · 개수를 화면 CSS로 숨기지 않는다 |
| 분할 패널, 접히는 패널 | `ResizablePanelGroup` / `ResizablePanel`(`collapsible`, `collapsed`, `onCollapsedChange`) / `ResizableHandle`(`variant="gap"` 카드 사이 간격이 손잡이, `collapsed` 0까지 접힌 패널 옆에서 감추기) |
| 옆에서 나오는 패널(좁은 화면의 사이드바) | `Drawer` (`open`, `onOpenChange`, `side`, 칸마다 스크롤하는 앱 화면을 감싸면 `fill` — height·grid-template-rows를 덮어쓰지 않는다, 패널 폭은 `size` sm·md·lg·xl = 18·20·24·30rem — sidebarClassName으로 width를 주지 않는다) · 좁을 때 서랍으로 바꾸기는 `shared/size`의 `useElementWidth` |
| 대화상자, 확인 | `Modal` (네이티브 dialog) · 휴대폰에서 아래에서 올라오는 시트 `BottomSheet`(`height` auto·half·full, 끌어내려 닫기, `footer`) |
| 알림 띠 | `Alert` · 잠깐 뜨는 알림 → 갤러리에서는 `notify`(shared/toast) |
| 표(정렬·선택·고정 헤더) | `Table` — 카드 한 칸처럼 좁으면 `List` |
| 한 줄에 여러 칸인 목록(이름·설명·버튼) | `List` (`items` 모드, 행마다 클래스·애니메이션이 필요하면 children 모드 + `nw-list__row`/`nw-list__grow`) · 설정 · 메뉴처럼 행 전체를 누르면 `items[].onClick`/`href` + `chevron` · 위험 행 `tone="error"`, 상자 없이 폭 그대로 `variant="plain"` |
| 목록 행을 밀어 숨은 동작(삭제 · 읽음 · 완료) | `SwipeActions actions startActions`(끝까지 밀면 첫 동작, Tab으로 닿으면 열림) — 같은 동작을 행 안 버튼 · 메뉴에도 둔다 |
| 지표 숫자 | `Stat`(카드 안에서는 `bare`, 작은 카드 하나에 지표 하나면 `size="sm"` — 값이 카드 폭을 따라 줄고 설명이 줄바꿈, 증감 알약 `items[].delta` — `{ value, format, goodWhen }`, 칸을 누르면(팔로워 목록 · 상세 보고서) `items[].onClick`/`href`/`label` — `.nw-stat__item`을 덮지 않는다) · KPI 카드 줄은 갤러리 `layouts/MetricCards.tsx` · 차트 `Chart`(Chart.js, 색은 토큰, 카드 제목과 겹치면 `hideTitle`) · 범례 `Legend`(색을 안 주면 Chart 계열 순서, `onToggle`이면 켜고 끄는 버튼) |
| 점 격자(시간대 히트맵 · 1년 52주 · LED 진행 띠 · 칸 나뉜 배터리 · 그림판) | `DotMatrix cols values`(칸마다 0~1 밝기, 지금 · 오늘 `marks`, 요일 · 시간대 이름 `rowLabels` · `colLabels`, 부모 폭 채우기 `size="fluid"`, `shape` square, 번짐 `glow`, 칠하는 판 `editable` + `onValuesChange` — 로빙 포커스 · 끌어 칠하기) — 점을 span으로 늘어놓지 않는다 |
| 축 없는 작은 차트(지표 옆 추이 · 요일 막대 · 이퀄라이저 · 음성 파형) | `Sparkline values`(`variant` line · area · bar, 오늘 · 선택 `highlight`, 아래 이름 `labels`(막대는 칸, 선은 점 아래), 파형 `align="center"`, 범위 고정 `min` · `max`, `height`) — SVG 경로 · 막대 div를 화면마다 짜지 않는다. 축 · 눈금이 필요하면 `Chart` |
| 진행률 | `Progress`(라벨·막대·값 한 줄 `layout="inline"`, 단계 폼의 "3 / 8"은 `layout="inline" showValue formatValue` — 막대 옆 글자를 화면 CSS로 만들지 않는다, 칸 나뉜 막대·비밀번호 강도 `segments`) · 원형 `RadialProgress`(종류를 칠하면 `fill="var(--nw-cat-N)"`) · 단계 `Steps` · 시간 흐름 `Timeline`(항목 상태색 `tone`, 내용을 줄 끝까지 `fill`). 목표까지의 진행은 기본(primary) 색 — `accent`(잉크)로 칠하지 않는다. 상태를 뜻할 때만 상태색 |
| 상태 점 / 글자 붙은 상태 / 안 읽은 수·개수 | `Status` / `Badge` / `Badge count={n} max={99}`(한 자리면 원, 넘으면 `99+`) |
| 분류 태그(트랙·분야·종류·제품 — 상태가 아닌 구분) | `Badge category={1…6} variant="soft"`(분류색 `--nw-cat-N` 짝). 같은 종류는 늘 같은 번호. 직접 칠하면 `var(--nw-cat-N-soft)` 바탕 + `var(--nw-cat-N-strong)` 글자, 점·막대는 `var(--nw-cat-N)`(Status `fill`) |
| 사람 | `Avatar`(`name`이면 이니셜 자동, `size` 2xs~xl — `--_size`를 덮지 않는다) · 겹친 줄 `AvatarGroup` · 아바타+이름+한 줄 `AvatarLabel` · 알림 수 `Indicator` · 상태 점 `Avatar status`(online · away · busy · offline — 점을 화면 CSS로 얹지 않는다) · 함께 보는 사람 고리 `ring`(true · 1~6) |
| 점으로 그린 전광판 숫자(시계 · 대표 지표) | `DotNumber value`(글자 크기가 높이, 꺼진 점까지 보이면 `ghost`, 흐른 시간처럼 다르게 읽으면 `label`) — 단위는 옆에 글자로 |
| 숫자가 세어 올라감 / 자리 굴림 / 카운트다운 | `CountingNumber` / `SlidingNumber` / `Countdown`(글자 사이에 끼우면 `variant="inline"`), 남은 시간 상자는 `CountdownTimer`(문장 옆 한 줄 "2일 03:12:09"는 `size="sm"` — 화면 CSS로 글자 크기를 줄이지 않는다) |
| 높이가 부드럽게 바뀌는 상자, 접기 | `AutoHeight` · 하나 접기 `Collapse` · 여럿 `Accordion`(사이드바 목차는 `variant="flush"` + `headingLevel`, 열림 제어 `activeIds`/`onChange`) |
| 불러오는 중 | `Loading` · 자리 표시 `Skeleton` · "생각하는 중…" `ShimmeringText` · 입력 중 점 3개 `Loading variant="dots"` |
| 비었음·결과 없음·완료/실패 결과 화면 | `EmptyState` (`icon`·`title`·`description`·`actions`, `variant` plain·dashed·soft, 캔버스 · 지도 위 떠 있는 안내 `card`, `size`, `align`, 빈 편집 칸 높이를 채우면 `fill`, 결과 화면 `color`) |
| 파일을 끌어 올 때 자리 위에 겹치는 안내(점선 · 아이콘 · 한 줄) | `DropOverlay` (`icon`, 놓을 수 없는 자리 `blocked`) — 끌기 · 놓기 처리는 감싸는 쪽, 감싸는 요소는 `position: relative`. 드라이브 · 이미지 편집기 · SVG 스튜디오가 쓴다 |
| 글자 효과 | `TypingText`, `RotatingText`, `Shine`, `Tilt`, 스크롤 진행 막대 `ScrollProgress` · 검색어 표시 `HighlightText`(`<mark>` 쪼개기 대신) |
| 폼 필드(라벨·설명·오류) | `Fieldset`(+ `nw-fieldset__field`, 제목 아래 설명 `description`, 나란히 `columns`), `Label`/`FloatingLabel`("(선택)" `optional`, 줄 끝 링크 `extra`, 작게 `size="sm"` — 라벨 줄을 화면 CSS로 짜지 않는다), `Validator`(늘 보이는 도움말 `help`, 확인 글 `success`) · 상태색 도움말 `FieldsetHint color icon`(key로 다시 떠오름) |
| 수량·숫자 올리기/내리기 | `NumberInput` (`min`·`max`·`step`, −/+ 버튼, ↑↓·PageUp/Down·Home/End, 제어/비제어, 돈·큰 수는 천 단위 쉼표 `grouping`) |
| 입력 | 부모 폭을 꽉 채우면 `block`(Input · Textarea · Select — 화면 CSS로 width를 덮지 않는다) · `Input`(지우기 ✕ `clearable`, 비밀번호 보기 `revealable`, 제목 칸 글자 수 `showCount` — 필드 안 오른쪽), 글자 수 `Textarea showCount`, `Textarea`(`./Input`), `NumberInput`, `Select`, `Checkbox`, `Radio`, `Toggle`, `Range`, `Rating`, `FileInput`, `DatePicker`(`id`·`aria-label`·`aria-describedby`는 안쪽 input으로, `errorMessage`는 자동 연결), 색 `Swatch`/`SwatchGroup`, 고르면 접히는 선택 `Filter` |
| 버튼 | `Button`(`color`, `variant`, `size`, `leftIcon`, square/circle), 켜짐/꺼짐(좋아요·북마크·반응) `pressed`, 글 사이 링크 버튼 `variant="link" inline`, 떠 있는 버튼 `Fab`, 두 상태 바꾸기 `Swap`, 줄 전체 버튼의 시작 정렬(사이드바 '새 페이지' · '카드 추가') `align="start"`, 흐린 보조 동작 `quiet`, 아이콘 위 · 짧은 글 아래(공유 시트 · 세로 도구 막대 · 추천 수 · 삽입 메뉴) `stacked` — 화면 CSS로 `flex-direction: column`을 쓰지 않는다 |
| 복사 버튼(복사 → 복사됨 → 돌아옴) | `CopyButton value`(`iconOnly`+`label`, `copiedLabel`, 실패 알림 내장) · 버튼 없이 복사만 `copyToClipboard`(갤러리는 `shared/clipboard`의 `copyText`·`copyWithToast`) |
| 값이 보이는 칸 + 복사(공유 링크 · API 키 · 삽입 코드) | `CopyField value`(`multiline` · `mono` · `iconOnly`, 포커스하면 전체 선택) · 값 자체가 버튼(주문 번호 · 쿠폰) `CopyButton showValue`, 글이 안 바뀌는 버튼은 `feedback="bubble"` — 읽기 전용 Input + CopyButton을 손으로 붙이지 않는다 |
| 테마 바꾸기 | `ThemeController axis="mode|theme|brand"`(`variant` segmented 버튼 묶음 · swatches 색 칩, 줄 폭 `block`) — 라이트 · 다크 버튼이나 테마 색 칩을 화면에서 짜지 않는다 · `applyAppearance`, `useAppearance` |
| 첨부 파일(이름·크기·첨부 취소, 업로드 진행·오류, 내려받기) | `Attachment` — 입력창 위 대기 목록 `size="sm"`(알약), 업로드·메시지·메일 속 파일 `md`(카드) · `progress`(100 미만이면 막대)·`error`·`onRemove`·`action`(내려받기 `Button as="a"`)·종류 색 `tone`. 목록 `<ul>` 간격은 화면 |
| 선택·저장 막대(n개 선택됨 + 동작 + 해제) | `ActionBar open count label actions onClear` (`position` sticky-bottom·inline, ←→ 이동·Escape 해제) |
| 설정 한 줄(이름·설명 | 컨트롤) | `SettingRow label description icon` + 자식에 Toggle·Select 등(이름이 컨트롤 라벨, 설명은 aria-describedby) |
| 태그 직접 쓰기(칩 + 입력이 한 상자) | `TagInput`(Enter · `delimiter`로 추가, Backspace로 빼기, 붙여 넣기 나누기) — 글 제목 아래처럼 상자 없이 `variant="plain"`, `tagPrefix="#"`, `normalize`, `readOnly` |
| 태그·주제 알약 고르기(여럿) · 알약 필터(하나) | `Checkbox variant="chip"` · `Radio variant="chip"` — aria-pressed 알약 버튼을 직접 짜지 않는다. 기간 같은 짧은 묶음은 `Join segmented` |
| 할 일 목록(끝내면 이름에 줄) | `Checkbox strike` — 체크하면 이름이 흐려지며 줄이 서서히 그어진다. `text-decoration`을 화면 CSS로 주지 않는다 |
| 카드 | `Card`(`Card.Header/Body/Footer/Title`) · 겹친 카드 `Stack` · 구분선 `Divider`(대화의 날짜 줄은 `size="sm"` + `role="separator"`) |
| 인증 코드(OTP) 칸 | `CodeInput` (자리 수 `length`, 붙여넣기·자동 완성, 틀리면 흔들림) — 칸을 직접 늘어놓지 않는다 |
| 단계 폼 본문(다음·이전으로 미끄러짐, 높이 따라감) | `StepPanel` (`step` 키, 방향 추론, 바뀐 단계의 제목으로 포커스) — 모듈마다 방향 상태를 만들지 않는다 |
| 고르는 줄 — 라디오 · 체크박스를 품고 줄 전체가 누르는 자리(옵션 · 퀴즈 보기 · 회차) | `ChoiceCard control={<Radio … />}`(`description` · `trailing`), `RadioGroup`/`CheckboxGroup` 안에 — 화면의 `<label>` 카드를 짜지 않는다. 짧은 낱말은 `variant="chip"` |
| 고른 카드(분류 타일 · 시안 · 파일 칸 · 지금 연 거래) | `Card selected` — 카드 전체가 버튼이면 `as="button"`(aria-pressed 포함), 격자 · 목록의 작은 칸은 `variant="tile"`, 안의 버튼이 카드를 대표하면 그 버튼에 `data-card-focus`. 그림만 있는 썸네일은 `--nw-ring-selected`, 캔버스 · 타임라인의 편집 대상은 화면 |
| 하나 고르는 투표(고르기 → 결과 막대 → 다시 고르기 · 마감) | 모듈 `PollModule`(`poll` 질문 · 항목 · `closesAt`, 제어는 `vote` · `onVoteChange`) |
| 설문 · 퀴즈 · 청구서 | 모듈 `SurveyModule`(문항 `questions` — single·multi·matrix·scale·text, `when` 조건) · `QuizModule`(`questions`, `passRate`, `onComplete`) · `InvoiceModule`(작성) + `InvoicePaper`(청구서 한 장, 미리보기·상세 공용) |
| 대기 후 다시 보내기(코드·링크 재전송) | `ResendButton` (`seconds`, `onResend`, 대기 문장 `waitText`) — 숫자는 매초 읽지 않는다 |
| 이름–값 목록(상세 정보, 요약·합계) | `DescriptionList items layout`(side 이름 열 맞춤 · row 값 끝 · stack 위아래), `divided`, 좁은 곳 `size="sm"`, 합계 줄 `items[].emphasis` — `<dl>`를 손으로 쓰지 않는다 |
| 목록·표 위 검색·거르기 줄 | `FilterBar search actions` + 자식에 Select·Join·Toggle — 검색이 남는 폭, Select 10rem부터, 좁으면 줄바꿈. 적용한 거르기 칩 줄 `chips`(`FilterChips`), 스크롤 위에 붙기 `sticky`. 화면 CSS로 `-toolbar`·`-search` 폭을 만들지 않는다 |
| 키 표시 | `Kbd`, `KbdGroup` · 단축키 안내 목록(? 대화상자) `ShortcutList` (`items`/`groups`, 대안·조합·`between`) |
| 캔버스 확대 막대(− 100% + 맞추기) | `ZoomControl` (`zoom`, `onZoomChange`, `onFit`, `min`·`max`, `shortcuts`, `variant` floating·plain) |
| 링크·경로 | `Link`(`as`로 라우터 Link), `Breadcrumb`, `Pagination` |
| 모바일 하단 탭 · 위 머리 | `Dock`(items[].`badge` 수 · 점, `href`) · `AppBar`(`onBack`, `actions`, 큰 제목 `large`) + `AppBarAction icon label badge` · 그 아래 sticky top은 `--nw-app-bar-height`. 모바일 화면 틀은 `references/mobile.md` |
| 모바일 본문 구성(구역 제목 + 카드 상자 · 강조 상자 · 아이콘 바로가기) | 갤러리 `mobile/mobile-app.tsx`의 `MobileBody` · `MobileSection`(`box` card · flush · none, `emphasis`, `action`) · `MobileTiles` — core 아님, NW-MB 화면 전용. `references/mobile.md` 3절 |
| 글 작성기 | `Composer`(`layout="stacked"`, `tools` · `attachments`, `submitKey="mod-enter"`, 보내기 옆 ▾ "보내고 해결"은 `submitMenu`) |
| 말풍선 | `ChatBubble`(`size="sm"`, AI 답변 `variant="plain"`, 연속 메시지 `position` first·middle·last, `status` sending·failed, 내 말풍선 폭 `narrow`, 이어지는 메시지 이름 숨김 `headerHidden`) |
| 댓글 줄 목록(간격 · 구분선 · 빈 상태 · 지울 때 접힘) | `CommentList divided size empty` + `CommentList.Item leaving`(흐려지며 높이째 접힘, 다 접힌 뒤 목록에서 뺀다) — 답글은 Comment `replies`에 `size="sm"` 목록. 댓글 하나는 `Comment`(`variant` bubble · card, `highlighted`) |
| 슬라이드 | `Carousel`(지금 칸 `index` · `onIndexChange`) + 위치 점 `CarouselDots count index onSelect` · 겹쳐 비교 `Diff` · 모양 자르기 `Mask` |
| 가장자리 흐림(흐르는 띠 양옆 · 스크롤 목록 위아래 · 바탕으로 번지는 그림) | `Mask fade`(x · y · top · bottom) + `fadeSize`(sm · md · lg · full) — `mask-image` 그라데이션을 화면 CSS로 쓰지 않는다 |
| 페이지 첫 화면 / 하단 | `Hero` / `Footer` |
| 기기·창 틀, 제품 화면 · 스크린샷 틀 | `MockupBrowser`(주소 `url`, 탭 `tabs` · `activeTab`, `navigation`) — 점 셋 · 주소 막대를 손으로 그리지 않는다 · `MockupWindow`(`title`, `buttons`), `MockupPhone`(`statusBar` · `homeIndicator` · `camera`), `MockupCode`(`title`, `lineNumbers`, 줄 `tone` · `highlight` · `diff`) |
| 아이콘 | `Icon name="…"` (Lucide, 레지스트리에 있는 이름만, 새로고침 · 동기화 중 `spin`) |
| 회색 · 색 바탕 위 아이콘(목록 줄 앞, 기능 · 구역 머리, 확장자 칸) | `IconTile name`(`size` xs~xl, `shape` square · circle, `tone` muted · ink · primary · 상태, 분류 `category` 1~6, `variant` soft · solid · outline, 글자는 children) · 구역 머리 앞이면 `SectionHeading icon` — 바탕 칸을 화면 CSS로 그리지 않는다 |
| 별점 한 줄(★ 4.9 · 리뷰 1,280개) | 별 하나 + 점수 + 후기 수 `Rating variant="score" value count` · 별 다섯 + 점수 `Rating readOnly half showValue count` — 별 · 점수 · 개수를 글자로 늘어놓지 않는다 |
| 평균 점수 + 별 + 점수별 분포 막대(누르면 그 점수만) | `RatingSummary counts={[5점…1점]} selected onSelect` (`layout` stack/side, `size` sm/md, `allLabel`, `countLabel`). 리뷰·수강평·후기 화면에서 막대를 손으로 그리지 않는다 |
| 새 비밀번호 입력(강도 막대 + 확인 칸 + 규칙 목록) | `modules/NewPasswordFields` (`rules`, `revealable`, `columns={2}`, `showMismatch`) + `newPasswordState(password, confirm)` — 가입·재설정·변경이 같이 쓴다 |
| 디지털 상품 결제(강의·서비스 — 배송 없음) | `CheckoutModule shipping={false}` (+ `subtotalLabel`·`doneTitle`·`doneActions`)를 Modal 안에. 결제 수단·쿠폰·확인·완료 화면을 다시 만들지 않는다 |
| 색 고르기(hex 칸 + 채도·밝기 면 + 색상 막대 + 추천 색) | `ColorPicker` (`presets`, `size` sm/md/lg, 폼에는 `name`). 브라우저 `<input type="color">`를 쓰지 않는다 |
| 섹션 머리(머리글 → 제목 → 설명 → 버튼), 앱 화면 페이지 머리 | `SectionHeading` (`size` sm 설정 구역·md 카드 섹션·lg 랜딩, 대시보드·관리 화면 머리는 `variant="page"`(고정 24px, strong), `align`, `eyebrow`(문자열=오버라인, 요소=그대로)·`eyebrowIcon`, `titleProps`로 id·tabIndex) |
| 글자 스타일(제목·본문 크기), 머리글 한 줄 | `Typography`(머리글은 `variant="overline"`) 또는 `--nw-text-*` 토큰 |
| 스크린리더 전용 글자 | 클래스 `nw-sr-only` |

## 갤러리 공용 (`apps/gallery/src/shared`)

| 파일 | 쓸 때 | 대신하지 말 것 |
|---|---|---|
| `ids.ts` | `newId(prefix)` 데모가 만드는 객체 id | `crypto.randomUUID()`(LAN의 http 주소에서 던진다) |
| `toast.ts` | `notify.success/info/warning/error/show` — 위치를 화면 폭에 맞춰 정한다 | core `toast`에 화면마다 `placement` |
| `clipboard.ts` | `copyText(text)` → boolean, `copyWithToast(text, { ok, fail })` | `navigator.clipboard.writeText` 뒤 무조건 성공 메시지 |
| `download.ts` | `downloadFile`, `downloadCsv`, `toCsv`, `csvCell`(수식 주입 방지) | 손으로 만든 링크·CSV |
| `validate.ts` | `isEmail`, `emailError`, `PASSWORD_RULES`, `passwordScore`, `PASSWORD_STRENGTH` | 화면마다 다른 정규식 |
| `time.ts` | `relativeTime`(**지난 시각만** — 미래는 "방금 전"), `clock`, `shortDate`, `longDate`, `dateTime`, `dayLabel`, `duration`, `durationText`, `useNow` | 로컬 "n분 전" |
| `format.ts` | `formatNumber`, `won`, `compactNumber`, `signedNumber`, `signedPercent`, `fileSize` | `₩`/`원` 섞기, 1000/1024 섞기 |
| `announce.tsx` | `useAnnouncer()` + `<LiveRegion message />` | 화면마다 `aria-live` 문단 |
| `motion.ts` | `prefersReducedMotion()`, `scrollBehavior()` | 로컬 `matchMedia` |
| `keyboard.ts` | `isTypingTarget(target, { except })` — 전역 단축키가 입력칸을 비켜설 때 · `moveListFocus(event, selector)` — 목록의 ↑↓ · Home · End | 화면마다 다른 `isTyping` 복사 |
| `hash.ts` | `layoutPage(pageId, params)` 레이아웃 주소, `hashParam(name)`, `useHashParam(name)`(hashchange를 따라간다) | 화면마다 `location.hash.split('?')` |
| `size.ts` | `useElementWidth(ref)` 요소 폭 — 좁을 때 다른 것을 그릴 때만(패널 → Drawer) · `useElementSize(ref)` 폭·높이(캔버스 맞춤) | 화면마다 `new ResizeObserver`. 배치만 바뀌면 `@container` |
| `tokens.ts` | `useTokenColors(ref, names)` — `--nw-*` 색을 캔버스 차트(chart.js)가 읽는 `rgb()`로, 모드 · 테마가 바뀌면 다시 읽는다. 계열 · 도넛 조각을 분류색으로 칠할 때 | 화면마다 `resolveColor` + `observeTheme` 복사본 |
| `upload.ts` | `useUploads({ max, maxBytes, … })` → `files`·`add`·`remove`·`uploading` — 진행 막대와 함께 올라가는 가짜 올리기 | 화면마다 타이머로 진행률 |
| `reorder.ts` | `useReorder({ ids, onMove, … })` → `rowProps`·`handleProps`(끌기 + ↑↓·Home/End), `moveWithin` — 세로 목록 순서 바꾸기 | 화면마다 드래그 계산 |
| `mention.ts` | `useMentions({ candidates, value, onChange, fieldRef, listId })` — @로 사람 고르기(core Suggestions), 본문은 core `MentionText` | 화면마다 @ 정규식·캐럿 계산 |
| `textFormat.ts` | `applyTextFormat`·`insertTextBlock` — 글 칸 마크다운 서식(굵게·목록·인용 …) | 작성기마다 다른 서식 함수 |
| `lanes.ts` | `layoutLanes(items)` — 시간이 겹치는 일정을 나란히 놓을 줄 | 일정 화면마다 겹침 계산 |
| `flip.ts` | `useFlip(rootRef)` — 자리가 바뀐 카드 · 줄이 옛 자리에서 스프링으로 미끄러진다(FLIP) | 화면마다 getBoundingClientRect 계산 |
| `board-drag.ts` | `useBoardDrag(…)` 열 보드 카드 끌기(사본 · 자동 스크롤 · 터치 길게 누르기 · Esc), `boardKeyTarget` · `placeInColumn` 키보드 들어 옮기기 | 화면마다 포인터 끌기 · hit test |
| `canvas.ts` | 무한 캔버스 `View`·`toWorld`·`zoomAt`·`fitView`·`revealView`·`useCanvasWheel` | 편집기마다 좌표 변환·휠 처리 |
| `transform.ts` | `resizeRect`·`snapToRects`(정렬 안내선) — 그리기는 `layouts/transform-box.tsx`의 `TransformBox`·`GuideLines` | 손잡이 8개 계산 |
| `history.ts` | `useHistory(initial)` → `commit(next, label, { merge })`·`seal`·`undo`·`redo`·`jump`·`steps` | 편집기마다 past/future 배열 |
| `files.ts` | 파일 종류·아이콘·정렬·이름 규칙·폴더 나무 — 그리는 부품은 `modules/file-parts.tsx`(격자 칸 틀 `FileTile` · 올리기 목록 · 이름 대화상자 · 보기/정렬) | 확장자 판별 복사 |
| `josa.ts` | `josa(낱말, '을/를')` | "을(를)" |

여러 레이아웃이 함께 쓰는 부품: `layouts/WorkspaceSidebar.tsx`, `layouts/dashboardShared.tsx`(카드 순차 진입 `stagger(i)`, `useSectionNav`/`SectionMenu`), `layouts/MetricCards.tsx`(지표 카드 줄 — Card + Stat sm, N → 2 → 1, `figurePosition`·`variant`), `layouts/AdminConsole.tsx`(관리 콘솔 틀 — 사이드바 + 페이지 제목, 사용자·주문·청구·로그 화면. 표 카드·결과 줄·금액 칸·표 아래 줄·상세 시트 클래스는 `admin-console.css`의 `admin-console-card-body`·`-results`·`-money`·`-table-foot`·`-sheet`…), `layouts/EntryFrame.tsx`(로그인·가입·재설정 틀 — center · split · showcase), `layouts/landing-site.tsx`(랜딩 공용 틀 — Navbar 머리·섹션 띠·드러남·Footer, 고정 폭 박스 사이트(1440px · 양옆 테두리 · 박스 밖 어두운 바탕) `boxed` · 위 공지 띠 `banner` · 로고 옆 메뉴 `navAlign="start"` · 이 랜딩만 밝게/어둡게 `mode` · 브랜드 칸 없는 푸터(`footer.description` 생략) · 아래 줄 교체 `footer.bottom` · 고정폭 링크 칸 `columns[].mono`, `LandingStats` 숫자 줄, `LandingSiteDetails` 이름–값), `layouts/landing-type.css`(랜딩 글자 체계 — 루트에 `.landing-type`: 굵기 3개 `--landing-weight-body/-title/-display`, 글자색은 `--nw-ink`·`--nw-ink-muted` 둘, 크기 `--landing-text-hero/-figure/-title/-lead/-body/-small/-caption` + 섹션 제목은 SectionHeading lg. 랜딩 CSS에 굵기·크기 숫자를 쓰지 않는다).
편집기 화면(캔버스·속성 칸): `layouts/editor-bar.tsx`(`EditorBar` 이름·되돌리기·동작 머리줄), `layouts/canvas-bar.tsx`(`CanvasBar` 떠 있는 도구 막대 — 안의 메뉴는 `Popover`), `layouts/inspector.tsx`(`InspectorSection`·`InspectorRange`·`InspectorField`·`InspectorPair`), `layouts/transform-box.tsx`, 그림 자리 `layouts/video-editor-art.tsx`의 `SceneArt`(부모가 `position: relative` + `container-type: size`).
고객 응대 화면: `layouts/support-parts.tsx`(`SupportMessage` 고객 글 · 답변 · 내부 메모 · 기록 한 줄, `SupportComposer` 공개 답변 ↔ 내부 메모 + @동료 + 템플릿 — 도구 · 첨부 · `submitMenu` · `barEnd` 자리),
`layouts/contact-lines.tsx`(`ContactLines` — 이메일 · 전화 줄 + 복사 | 링크). 쓰는 곳: 고객 지원, 상담 받은편지함, 고객 관리.
화면 옆 칸의 AI 도우미: 모듈 `AiChatModule`(`embedded` · `modelPicker={false}` · `name` · `suggestions` · `answer` · `onInsert`) — 대화 UI를 다시 짜지 않는다.

게시판 글 목록(번호 표 · 고정 공지 · 범위 검색 · 쪽): `layouts/board-post-list.tsx`의 `BoardPostList` — 글 · 탭 · 링크(`hrefOf`) · 댓글 수(`commentsOf`) ·
제목 앞(`leading`)은 화면이 준다. 카드 안이면 `plain`. 쓰는 곳: 글 목록, 커뮤니티 게시판. 표만 필요하면 `board-shared`의 `BoardPostTable`.

사이트형 앱 화면(쇼핑몰·강의·마켓·숙소·채용): `layouts/site-frame.tsx`(`SiteFrame` — 브랜드·메뉴·검색·동작 머리줄 + 안에서 스크롤하는 본문, 내용 폭 1360px — 본문은 padding-inline: var(--site-frame-pad), `SiteHero` — 목록 첫 화면 소개 띠), `layouts/listing-card.tsx`(`ListingCard` — 상품·강의·서비스·공고 카드 틀: 그림·뱃지·찜(하트, `wish.kind: 'bookmark'`면 저장 책갈피)·제목 링크·본문, `ListingRating` ★ 평점 (n), `ListingPrice` 할인율·가격·정가/무료/~부터), `layouts/catalog-browse.tsx`(`CatalogBrowse` — 필터 옆 칸/서랍·개수·정렬·칩·카드 격자·더 보기, 조각 `CatalogFilterChecks`·`CatalogFilterRange`·`CatalogFilterGroup`), `layouts/thumb-art.tsx`(`ThumbArt` — 사진 대신 회색조 톤 그림), `layouts/fake-qr.tsx`(`FakeQr` — 읽히지 않는 가짜 QR 그림, seed마다 다른 무늬 · 크기는 화면 클래스의 `--fake-qr-size` · `--fake-qr-pad` — 앱 받기 · 행사 · 공연 티켓), `layouts/detail-page.tsx`(`DetailPage` — 상세 페이지 머리 / 본문 | 붙는 옆 칸 · 1023px 이하 한 줄 · after 전체 폭, `DetailSection` — 목차가 점프하는 구역 제목 h2(scroll-margin · 포커스) · extra · divided. 공고 · 숙소는 틀까지, 강의 · 서비스는 구역만), `layouts/section-nav.tsx`(`useSectionSpy` + `SectionNav` — 스크롤 상자 안 가로 구역 목차, `orientation="vertical"`이면 옆 칸 목차, &section= 딥 링크. 문서 스크롤 + 사이드 메뉴는 dashboardShared의 `useSectionNav`/`SectionMenu`), `layouts/course-site.tsx`(강의 사이트 머리줄·`CourseCard`·`CoursePrice`·찜/수강 상태). 모듈 쪽 공용: `modules/VerifyCode.tsx`(코드 확인 블록), `modules/helpful-vote.tsx`(`HelpfulVote` — "도움이 됐나요?" 예/아니요 + 고마움 한 줄, FAQ · 도움말 글), `modules/video-tile.tsx`(`VideoTile` — 화상 타일: 카메라 켬/끔 · 말하는 테두리 · 흐림 · 손 · 이름 줄(마이크 · 태그, 위/아래) · hover 동작, 칸 높이에 맞춰 아바타 크기, `initialsOf(name)` 머리글자 — 기기 확인 모듈 · 화상 회의).
위젯(`#/widgets`, NW-W-*): 틀 `widgets/WidgetFrame.tsx`, 공용 `widgets/widget-parts.tsx`(`WidgetHead` 머리줄 · `WidgetDial` 둥근 눈금판 · 화면에 보일 때만 도는 `useWidgetNow` · `useWidgetInterval` · `useWidgetFrame`), 글자 · 누름 클래스 `widgets/widgets.css`(`widget-label` · `widget-figure` · `widget-unit` · `widget-muted` · `widget-press`). 만드는 법은 `references/widget.md`.
모듈 틀: `modules/ModuleFrame.tsx`. 모듈 공용 배치 클래스: `modules/modules.css`의 `module-row`·`module-stack`·`module-form`·`module-field`·`module-fill`·`module-muted`·`module-small`·`module-note`(module.md §3). 빈 상태는 `module-empty`가 아니라 core `EmptyState`. 예제 배치 클래스: `packages/neowave/src/styles/examples.css`(`ex-*`).

## PAGE ID로 위치 찾기

사용자가 `NW-C-BUTTON`, `NW-M-FAQ`, `NW-L-TEAM-CHAT` 같은 ID를 주면:
```sh
node apps/gallery/scripts/locate-page.mjs NW-C-BUTTON   # URL, 컴포넌트 소스, 스토리 소스
node apps/gallery/scripts/locate-page.mjs --list
```
접두사: `NW-C-` 컴포넌트(`#/c/<kebab>`), `NW-W-` 위젯(`#/widgets?widget=NW-W-…`), `NW-M-` 모듈(`#/modules?module=NW-M-…`), `NW-L-` 레이아웃(`#/layout?layout=NW-L-…`), `NW-MB-` 모바일 화면(`#/mobile?screen=NW-MB-…`).
