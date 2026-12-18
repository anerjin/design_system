# Layout examples

A layout is a whole screen (header, navigation, content, side panels), unlike a gallery
module, which is one card. Each one works: state, interactions, empty and error states,
keyboard access and responsive behavior.

`catalog.ts` lists every layout (`id`, `pageId`, `title`, `tab`, `group`, `source`) and the four
tabs (`layoutTabs`): **랜딩** (`landing`, website front pages by kind), **시스템** (`system`,
dashboards and admin screens), **도구** (`tool`, editors, messengers and other apps) and **기타**
(`etc`, sign-in, sign-up, errors and other pages every site, system or tool needs).
The toolbar shows the tabs (core `Tabs`, strip only); choosing one opens that tab's first layout,
so the URL alone decides the tab. The sidebar lists only the current tab, by `group` in catalog
order (no separate order list). Keep a tab's entries together in `catalog.ts`.
`pages/Layout.tsx` maps `id` to its component, resolves `#/layout?layout=PAGE-ID` and supplies the
gallery toolbar and preview container. Without a page ID the first layout (the landing page) is shown.

| Tab · Group | Page ID | Title | Files |
|---|---|---|---|
| 랜딩 · 제품 | `NW-L-LANDING` | 랜딩 페이지 | `LandingLayout.tsx`, `landing-data.ts`, `landing-product.tsx`, `landing.css` |
| 랜딩 · 커머스 | `NW-L-STOREFRONT` | 쇼핑몰 | `StorefrontLayout.tsx`, `StorefrontData.ts`, `storefront.css`, 공용 틀 `site-frame.*`·`catalog-browse.*`·`thumb-art.*`·`listing-card.*` |
| 랜딩 · 제품 | `NW-L-LANDING-APP` | 앱 소개 | `LandingAppLayout.tsx`, `landing-app-*.ts(x)`, `landing-app.css`, 공용 틀 `landing-site.tsx`·`landing-site.css` |
| 랜딩 · 포트폴리오 | `NW-L-LANDING-AGENCY` | 에이전시 | `LandingAgencyLayout.tsx`, `landing-agency-*.ts(x)`, `landing-agency.css`, 공용 틀 `landing-site.*` |
| 랜딩 · 온라인 강의 | `NW-L-LANDING-ACADEMY` | 개발 교육 | `LandingAcademyLayout.tsx`, `landing-academy-data.ts`, `landing-academy-parts.tsx`, `landing-academy.css`, 공용 틀 `landing-site.*`·`thumb-art.*` |
| 랜딩 · 온라인 강의 | `NW-L-COURSE-CATALOG` | 강의 목록 | `CourseCatalogLayout.tsx`, `course-catalog.css`, 강의 사이트 공용 `course-site.*`·`course-catalog-data.ts` (+ site-frame, catalog-browse, thumb-art, listing-card) |
| 랜딩 · 온라인 강의 | `NW-L-COURSE-DETAIL` | 강의 상세 | `CourseDetailLayout.tsx`, `course-detail-sections.tsx`, `course-detail.css` (+ course-site, `section-nav.*`, CheckoutModule·FaqModule) |
| 랜딩 · 온라인 강의 | `NW-L-COURSE` | 강의 수강 | `CourseLayout.tsx`, `course-data.ts`, `course-player.tsx`, `course.css` (+ course-site) |
| 랜딩 · 온라인 강의 | `NW-L-MY-LEARNING` | 내 학습 | `MyLearningLayout.tsx`, `my-learning-sections.tsx`, `my-learning-dialogs.tsx`, `my-learning-data.ts`, `my-learning-certificate.ts`, `my-learning.css` (+ course-site, thumb-art) |
| 랜딩 · 마켓플레이스 | `NW-L-MARKET-HOME` | 마켓 홈 | `MarketHomeLayout.tsx`, `market-home.css`, 마켓 공용 `market-shared.*`·`market-data.ts` (+ site-frame, catalog-browse, thumb-art, listing-card) |
| 랜딩 · 마켓플레이스 | `NW-L-MARKET-SERVICE` | 서비스 상세 | `MarketServiceLayout.tsx`, `market-service-buy.tsx`, `market-service-sections.tsx`, `market-service.css` (+ market-shared, `section-nav.*`, CheckoutModule) |
| 랜딩 · 마켓플레이스 | `NW-L-MARKET-ORDER` | 주문 진행 | `MarketOrderLayout.tsx`, `market-order-sections.tsx`, `market-order-data.ts`, `market-order.css` (+ market-shared, shared/upload) |
| 랜딩 · 여행·숙소 | `NW-L-STAY-SEARCH` | 숙소 찾기 | `StaySearchLayout.tsx`, `stay-search-map.tsx`, `stay-search.css`, 숙소 공용 `stay-site.*`·`stay-fields.*`·`stay-data.ts` (+ site-frame, catalog-browse, thumb-art, listing-card) |
| 랜딩 · 여행·숙소 | `NW-L-STAY-DETAIL` | 숙소 상세 | `StayDetailLayout.tsx`, `stay-detail-book.tsx`, `stay-detail-sections.tsx`, `stay-detail.css` (+ stay-site, stay-fields, stay-search-map의 StayMapArt, `section-nav.*`, CheckoutModule) |
| 랜딩 · 배달 | `NW-L-FOOD-ORDER` | 메뉴 주문 | `FoodOrderLayout.tsx`, `food-order-cart.tsx`, `food-order-data.ts`, `food-order.css` (+ site-frame, thumb-art, `section-nav.*`, MenuOptionsModule, CartModule, CheckoutModule) |
| 랜딩 · 채용 | `NW-L-JOBS` | 채용 | `JobsLayout.tsx`, `jobs-data.ts`, `jobs-list.tsx`, `jobs-detail.tsx`, `jobs-applied.tsx`, `jobs.css` (+ site-frame, catalog-browse, listing-card, thumb-art, `detail-page.*`, `section-nav.*`, JobApplyModule) |
| 랜딩 · 커뮤니티 | `NW-L-COMMUNITY-MAIN` | 커뮤니티 메인 | `CommunityMainLayout.tsx`, `community-main.css`, 커뮤니티 공용 `community-shared.*`·`community-data.ts`·`community-store.ts` (+ site-frame, listing-card, thumb-art, `board-shared`의 BoardTitleMarks, PollModule) |
| 랜딩 · 커뮤니티 | `NW-L-COMMUNITY-SUB` | 커뮤니티 서브 | `CommunitySubLayout.tsx`, `community-sub.css`, 목록 화면 공용 `community-place.*`·`community-post.*`, 커뮤니티 공용 (+ site-frame, listing-card, `board-shared`의 BoardBody, CommentsModule, PollModule) |
| 랜딩 · 커뮤니티 | `NW-L-COMMUNITY-BOARD` | 커뮤니티 게시판 | `CommunityBoardLayout.tsx`, `community-board.css`, 목록 화면 공용 `community-place.*`·`community-post.*`, 커뮤니티 공용 (+ 글 목록과 같은 `board-post-list.*`) |
| 랜딩 · 행사 | `NW-L-LANDING-EVENT` | 행사·컨퍼런스 | `LandingEventLayout.tsx`, `landing-event-*.ts(x)`, `landing-event.css`, 공용 틀 `landing-site.*` (+ 가짜 QR `fake-qr.*`) |
| 랜딩 · 행사 | `NW-L-EVENT-SEATS` | 공연 예매 | `EventSeatsLayout.tsx`, `event-seats-data.ts`, `event-seats-ticket.tsx`, `event-seats.css` (+ site-frame, thumb-art, fake-qr, SeatPickerModule, CheckoutModule) |
| 시스템 · 대시보드 | `NW-L-DASHBOARD-01` | 대시보드 타입 01 | `DashboardType01.tsx`, `Dashboard*.tsx`, `dashboardData.ts`, `dashboardShared.tsx`, `dashboard.css` |
| 시스템 · 대시보드 | `NW-L-DASHBOARD-02` | 대시보드 타입 02 | `DashboardType02.tsx`, `dashboardCommerceData.ts`, `dashboardShared.tsx`, `dashboard-commerce.css` |
| 시스템 · 대시보드 | `NW-L-DASHBOARD-03` | 대시보드 타입 03 | `DashboardType03.tsx`, `dashboard-03-*.ts(x)`, `dashboardShared.tsx`, `dashboard-03.css` |
| 시스템 · 관리 | `NW-L-SETTINGS` | 설정 | `SettingsLayout.tsx`, `settings.css` |
| 시스템 · 관리 | `NW-L-KANBAN-BOARD` | 프로젝트 보드 | `KanbanBoardLayout.tsx`, `kanban-board-*.ts(x)`, `kanban-board.css` |
| 시스템 · 관리 | `NW-L-ADMIN-USERS` | 사용자 관리 | `AdminUsersLayout.tsx`, `admin-users.css`, 공용 틀 `AdminConsole.tsx`·`admin-console.css`, `MetricCards.tsx`·`metric-cards.css` |
| 시스템 · 관리 | `NW-L-ADMIN-ORDERS` | 주문 관리 | `AdminOrdersLayout.tsx`, `admin-orders-*.ts(x)`, `admin-orders.css` (+ AdminConsole, MetricCards) |
| 시스템 · 관리 | `NW-L-INVOICES` | 청구 | `InvoicesLayout.tsx`, `invoices-*.ts(x)`, `invoices.css`, 모듈 `InvoiceModule`(작성·`InvoicePaper`) (+ AdminConsole, MetricCards) |
| 시스템 · 관리 | `NW-L-ADMIN-LOGS` | 로그 탐색 | `AdminLogsLayout.tsx`, `admin-logs-*.ts(x)`, `admin-logs.css` (+ AdminConsole) |
| 시스템 · 고객 지원 | `NW-L-HELPDESK` | 고객 지원 | `HelpdeskLayout.tsx`, `helpdesk-data.ts`, `helpdesk-queue.tsx`, `helpdesk-thread.tsx`, `helpdesk-customer.tsx`, `helpdesk.css` (+ `support-parts`) |
| 시스템 · 고객 지원 | `NW-L-SUPPORT-INBOX` | 상담 받은편지함 | `SupportInboxLayout.tsx`, `support-inbox-data.ts`, `support-inbox-nav.tsx`, `support-inbox-list.tsx`, `support-inbox-thread.tsx`, `support-inbox-details.tsx`, `support-inbox-dialogs.tsx`, `support-inbox-columns.tsx`, `support-inbox.css` (+ `support-parts` · `contact-lines`, 모듈 `AiChatModule` · `NotificationCenterModule`) |
| 시스템 · 고객 지원 | `NW-L-SUPPORT-WORKSPACE` | 상담 워크스페이스 | `SupportWorkspaceLayout.tsx`, `support-inbox-agents.tsx`, `support-inbox-board.tsx`, `support-inbox-board-data.ts`, `support-inbox-board.css` (`SupportInboxLayout shape="workspace"` — 부품 · CSS는 상담 받은편지함과 같다) |
| 시스템 · 고객 지원 | `NW-L-HELP-CENTER` | 도움말 센터 | `HelpCenterLayout.tsx`, `help-center-data.ts`, `help-center-search.tsx`, `help-center-article.tsx`, `help-center-views.tsx`, `help-center.css` (+ `site-frame` · `section-nav` · `detail-page`, 모듈 `FaqModule` · `FeedbackModule` · `ContactFormModule` · `helpful-vote`) |
| 시스템 · 영업 | `NW-L-CRM` | 고객 관리 | `CrmLayout.tsx`, `crm-data.ts`, `crm-board.tsx`, `crm-detail.tsx`, `crm-dialogs.tsx`, `crm.css` (+ `shared/board-drag` · `shared/flip`, 모듈 `CommentsModule`) |
| 시스템 · 금융 | `NW-L-FINANCE` | 가계부 | `FinanceLayout.tsx`, `finance-chart.tsx`, `finance-add.tsx`, `finance.css` (+ 모듈 `TransactionsModule` · `BudgetModule`, `modules/financeData.ts`, `MetricCards`) |
| 도구 · 편집기 | `NW-L-VIDEO-EDITOR` | 비디오 에디터 | `VideoEditorLayout.tsx`, `video-editor-*.ts(x)`, `video-editor.css` |
| 도구 · 편집기 | `NW-L-DOCS-EDITOR` | 문서 편집기 | `DocsEditorLayout.tsx`, `docs-editor-*.ts(x)`, `docs-editor.css` |
| 도구 · 편집기 | `NW-L-CODE-EDITOR` | 코드 편집기 | `CodeEditorLayout.tsx`, `code-editor-*.ts(x)`, `code-editor.css` |
| 도구 · 편집기 | `NW-L-CODE-START` | 코드 편집 시작 | `CodeStartLayout.tsx`, `code-start-*.ts(x)`, `code-start.css` |
| 도구 · 편집기 | `NW-L-SPREADSHEET` | 스프레드시트 | `SpreadsheetLayout.tsx`, `spreadsheet-model.ts`, `spreadsheet-grid.tsx`, `spreadsheet.css` |
| 도구 · 편집기 | `NW-L-FORM-BUILDER` | 폼 빌더 | `FormBuilderLayout.tsx`, `form-builder-model.ts`, `form-builder-panel.tsx`, `form-builder.css` |
| 도구 · 편집기 | `NW-L-PRESENTATION` | 프레젠테이션 | `PresentationLayout.tsx`, `presentation-model.ts`, `presentation-data.ts`, `presentation-slide.tsx`, `presentation-canvas.tsx`, `presentation-panels.tsx`, `presentation-inspector.tsx`, `presentation-show.tsx`, `presentation.css` (+ 편집기 공용, `video-editor-art` 장면 그림) |
| 도구 · 편집기 | `NW-L-IMAGE-EDITOR` | 이미지 편집기 | `ImageEditorLayout.tsx`, `image-editor-model.ts`, `image-editor-color.ts`, `image-editor-render.ts`, `image-editor-art.ts`, `image-editor-canvas.tsx`, `image-editor-tools.tsx`, `image-editor-panels.tsx`, `image-editor-dialogs.tsx`, `image-editor.css` (+ 편집기 공용) |
| 도구 · 편집기 | `NW-L-SVG-STUDIO` | SVG 스튜디오 | `SvgStudioLayout.tsx`, `svg-studio-model.ts`, `svg-studio-art.ts`, `svg-studio-render.tsx`, `svg-studio-chat.tsx`, `svg-studio-stage.tsx`, `svg-studio-timeline.tsx`, `svg-studio-panels.tsx`, `svg-studio.css` (+ 편집기 공용) |
| 도구 · 작업 공간 | `NW-L-THREE-COLUMN` | 3단 레이아웃 | `ThreeColumnLayout.tsx`, `LayoutOptions.tsx`, `LayoutChat.tsx`, `ChatModelPicker.tsx`, `use*.ts`, `three-column.css`, `layout-chat.css`, `chat-model-picker.css` |
| 도구 · 작업 공간 | `NW-L-WHITEBOARD` | 화이트보드 | `WhiteboardLayout.tsx`, `whiteboard-model.ts`, `whiteboard-canvas.tsx`, `whiteboard-panels.tsx`, `whiteboard.css` |
| 도구 · 작업 공간 | `NW-L-NOTES` | 메모 | `NotesLayout.tsx`, `notes-data.ts`, `notes-editor.tsx`, `notes.css` |
| 도구 · 작업 공간 | `NW-L-DRIVE` | 파일 드라이브 | `DriveLayout.tsx`, `drive-model.ts`, `drive-data.ts`, `drive-drag.ts`, `drive-sidebar.tsx`, `drive-files.tsx`, `drive-details.tsx`, `drive-preview.tsx`, `drive-viewer.tsx`, `drive-share.tsx`, `drive-dialogs.tsx`, `drive.css` (+ `shared/files`, `modules/file-parts`) |
| 도구 · 일정 | `NW-L-CALENDAR` | 캘린더 | `CalendarLayout.tsx`, `calendar-app-model.ts`, `calendar-app-views.tsx`, `calendar-app-dialogs.tsx`, `calendar-app.css` |
| 도구 · 개발·자동화 | `NW-L-WORKFLOW` | 자동화 워크플로 | `WorkflowLayout.tsx`, `workflow-model.ts`, `workflow-steps.ts`, `workflow-canvas.tsx`, `workflow-parts.tsx`, `workflow-settings.tsx`, `workflow-runs.tsx`, `workflow-list.tsx`, `workflow-dialogs.tsx`, `workflow.css` (+ 편집기 공용) |
| 도구 · 개발·자동화 | `NW-L-API-CLIENT` | API 테스트 | `ApiClientLayout.tsx`, `api-client-*.ts(x)`, `api-client.css` (+ `code-theme.ts` · `code-theme.css`) |
| 도구 · 커뮤니케이션 | `NW-L-TEAM-CHAT` | 팀 메신저 | `TeamChatLayout.tsx`, `team-chat-*.ts(x)`, `team-chat.css` |
| 도구 · 커뮤니케이션 | `NW-L-MAIL` | 메일 | `MailLayout.tsx`, `MailData.ts`, `mail.css` |
| 도구 · 커뮤니케이션 | `NW-L-MEETING` | 화상 회의 | `MeetingLayout.tsx`, `meeting-model.ts`, `meeting-stage.tsx`, `meeting-panel.tsx`, `meeting.css` |
| 기타 · 인증 | `NW-L-LOGIN-1` · `-2` · `-3` | 로그인 타입 1~3 | `LoginType1~3.tsx`, `LoginForm.tsx`, `login-layouts.css` (+ 공용 틀 `EntryFrame.tsx`·`entry-frame.css`) |
| 기타 · 인증 | `NW-L-LOGIN-4` | 로그인 타입 4 | `LoginType4.tsx` (+ `SocialSignInModule`, 공용 틀 `EntryFrame.tsx`·`entry-frame.css`) |
| 기타 · 인증 | `NW-L-SIGN-UP` | 회원가입 | `SignUpLayout.tsx` (+ EntryFrame, `SignUpModule`) |
| 기타 · 인증 | `NW-L-PASSWORD-RESET` | 비밀번호 재설정 | `PasswordResetLayout.tsx` (+ EntryFrame, `PasswordResetModule`) |
| 기타 · 인증 | `NW-L-ONBOARDING` | 온보딩 | `OnboardingLayout.tsx` (+ EntryFrame, `OnboardingModule`) |
| 기타 · 오류·상태 | `NW-L-ERROR-PAGES` | 오류 페이지 | `ErrorPagesLayout.tsx`, `error-pages.css` |
| 기타 · 오류·상태 | `NW-L-MAINTENANCE` | 점검 안내 | `MaintenanceLayout.tsx` (+ EntryFrame, `MaintenanceModule`) |
| 기타 · 콘텐츠 페이지 | `NW-L-ARTICLE` | 아티클 | `ArticleLayout.tsx`, `article-*.ts(x)`, `article.css` |
| 기타 · 게시판 | `NW-L-BOARD-LIST` | 글 목록 | `BoardListLayout.tsx`, `board-list-categories.tsx`, `board-list.css`, 목록 본체 `board-post-list.*` (+ 공용 `board-data.ts`·`board-shared.tsx`·`board-shared.css`) |
| 기타 · 게시판 | `NW-L-BOARD-VIEW` | 글 보기 | `BoardViewLayout.tsx`, `board-view-comments.tsx`, `board-view.css` (+ 공용 `board-data.ts`·`board-shared.tsx`·`board-shared.css`) |
| 기타 · 게시판 | `NW-L-BOARD-WRITE` | 글쓰기 | `BoardWriteLayout.tsx`, `board-write-editor.tsx`, `board-write.css` (+ 공용 `board-data.ts`·`board-shared.tsx`) |

## Adding a layout

1. Add the entry to `catalog.ts` (a `tab` and a `group` inside it, next to that tab's entries) and the component to
   the `examples` map in `pages/Layout.tsx`.
2. Put the component in `<Name>Layout.tsx`, its styles in `<id>.css` (imported by the
   component) and helpers in `<id>-*.ts(x)`. **Every class starts with `<id>-`.** Check the
   name against `src/styles.css` and the module CSS first: `.article-layout` once matched a
   gallery shell class and squeezed the article to the docs column.
3. Size the root to the area under the gallery header and the 72px toolbar:
   `calc(100dvh - var(--shell-header, 56px) - var(--layout-toolbar, 72px))` as a height (inner scroll regions) or
   a min-height (the page scrolls). `.layout-example` is an inline-size container, so
   respond to the layout's own width with `@container`.
4. Drawers, Modals and other fixed overlays need no offset: `main` is not a stacking
   context (its `view-transition-name` is set only during route changes), so they cover
   the gallery header.
5. Same rules as the package: `--nw-*` tokens only, icons from the core registry, the
   motion rules in `packages/neowave/src/styles/README.md`. A selector such as
   `.x dd span` also reaches inside CountingNumber/SlidingNumber; give units their own class.
6. **Shared, never per screen.** Use the core component when one exists (a pick-one toggle
   group is `<Join segmented>`, a meter is `Progress`, hover help is `Tooltip`, a table view is
   `Table`). Do not restyle a core component inside one layout's CSS — if it looks wrong or
   lacks an option, change it in `@neowave/core` (prop + story + test) and migrate every usage.
   A pattern used by two or more layouts lives in one shared file here (`WorkspaceSidebar`,
   `dashboardShared.tsx`), not in copies.

## Code responsibilities

- **진입 화면 공용 틀** (`EntryFrame.tsx`): the pages people pass through outside the product
  (login, sign-up, password reset, onboarding, maintenance) share one frame — `center` (brand over
  a card on a fading dot grid), `split` (brand story with `EntryFeatures` in a large rounded box beside the card; a
  one-line banner when narrow) and `showcase` (form and visual in one wide card; the visual becomes
  a band above the form when narrow). The card's content is a module; screen CSS holds only
  what is its own (login's orbit art).
- `LoginType1.tsx` / `LoginType2.tsx` / `LoginType3.tsx`: centered card, full split
  and split-card compositions. Login type 3 turns its visual panel into a brand strip on
  narrow widths and its orbit visual reacts to the form status.
- `LoginType4.tsx`: social-only sign-in — no sign-up, no password; Kakao · Naver · Google through
  `SocialSignInModule`. Login type 2's split frame with the story box on the right (`storySide="end"`; still the
  banner on top when narrow). The pressed button connects (others locked, “연결 취소” returns focus), the last used
  provider carries a “최근 사용” badge (localStorage), and a sign-in confirms on the button, then goes to the dashboard.
- `LoginForm.tsx`: shared login/signup form, password visibility and recovery modal.
  A successful login (email or social) only confirms and then goes straight to `redirect`
  (default `NW-L-DASHBOARD-01`) — there is no welcome step with a "go" button.
  Controls use core Card, Fieldset, Label, Input, Button, Tabs, Divider, Modal and
  Alert components; local CSS in `login-layouts.css` controls composition and spacing.
  Validation marks fields `aria-invalid`, links the message with `aria-describedby` and
  focuses the first error. The login/signup switch slides and animates its height.
  `onStatusChange(status)` reports idle/pending/success/error to the composition.
  Authentication is a UI demo: the demo account is `demo@neowave.example` /
  `neowave1234`; nothing is sent, no account is created, no recovery mail goes out and
  social buttons do nothing.
- `ThreeColumnLayout.tsx`: menu, document content, chat slot and panel composition.
  Fixed height with an inner scroll region per panel; the options panel collapses
  (`aria-expanded`). Its rules live in `three-column.css`; `layouts.css` keeps only the
  gallery's `.layout-library`, `.layout-example` and `.layout-page-toolbar`.
- `dashboardShared.tsx`: shared by both dashboards — card entrance `stagger(i)`,
  `useSectionNav`/`SectionMenu` (sliding menu highlight that follows scrolling),
  and `useTokenColors` (chart colors read from `--nw-*` tokens). Ids for demo objects come from
  `newId()` in `../shared/ids`.
- `DashboardType01.tsx`: workspace overview composed from core Card, Stat, Chart,
  Table, Progress, Avatar, Badge, Button, Input, Select, Fieldset, Label and Modal.
  Period selection updates the animated area chart and metrics; project search,
  status filtering, creation, completion and filtered CSV export are interactive.
  `dashboardData.ts` holds sample data; edits last only while the example is mounted.
  `dashboard.css` scopes the responsive composition and spacing to this example.
- `DashboardProjectCharts.tsx`: radar comparison of the first five projects and
  polar-area visualization of active projects per member, using core Chart.
  Both charts reflect project creation and completion. Its cumulative completion
  chart follows the selected period, completing the 50:25:25 primary chart row.
- `DashboardHighlights.tsx`: local agenda checklist and member workload.
  Member actions filter the main project list.
- `DashboardType02.tsx`: commerce composition with a 240px left menu, central
  metrics/charts/orders and a 300px right widget rail for goals, products and campaigns.
  The rail moves below the content on narrower screens; the left menu stacks on mobile.
  Central grids respond to their own available width through a named CSS container.
  It reuses core Card, Stat, Chart, RadialProgress, Table and form controls.
  `dashboardCommerceData.ts` supplies sample period aggregates and recent orders;
  `dashboard-commerce.css` scopes the responsive layout. Colors are the grayscale tokens;
  status colors mark status only (shipping success, refund error, running campaign success).
  Period selection updates aggregates and charts. Order shipping and campaign
  toggles update local demo state only; they do not contact a store or send messages.
- `LayoutOptions.tsx`: document and display controls, using the core components.
- `useLayoutDocument.ts`: document-specific title, body, status, priority and read-only
  state; shared display settings and their reset defaults.
- `useLayoutPanels.ts`: container measurement, saved chat width and header alignment.
- `LayoutChat.tsx`: chat UI, local messages and selected model.
- `useChatWindow.ts`: open/closed/minimized state, saved dock mode, pointer/keyboard
  movement, resize constraints and cleanup.
- `ChatModelPicker.tsx` / `chatModels.ts`: catalog UI and API normalization. See
  [CHAT_MODELS.md](./CHAT_MODELS.md) for the integration boundary.

Layout, chat-window and model-picker styles have separate files. Shared colors and
controls continue to come from the design system.

### Newer layouts

Every one keeps its data in memory for the mounted example and contacts no service.

- **화상 회의** (`MeetingLayout`, `meeting-model.ts` · `-stage.tsx` · `-panel.tsx`): starts with the
  device-check module (NW-M-DEVICE-CHECK) as the lobby, then a call screen: grid or speaker view
  (share → pinned → speaking person gets the big tile), a speaking ring, pin, a fake shared slide,
  floating reactions, raised hands in order, captions, recording, and a people/chat panel where
  the host (me) mutes, mutes all, lowers hands and removes people. Tiles come from
  `modules/video-tile.tsx`, shared with the device-check module. Keys `m` mic, `v` camera,
  `h` hand, `g` view, `p` people, `c` chat, `?` help; ignored while typing. Others joining,
  speaking, captions and chat replies are simulated on timers. Below 760px the panel overlays
  the stage; below 480px share and captions move into the more menu. Leaving ends on a summary
  with a call-quality rating.
- **메일** (`MailLayout`): folder rail with unread counts and labels, message list (search,
  page-wide selection, bulk archive/read/delete, 20 per page), thread reader with inline
  reply/forward, and a docked compose window that minimizes. Keys `j`/`k` move, `e`
  archives, `r` replies, `c` composes, `/` searches; they are ignored while typing.
  Below 900px the list and reader alternate; below 560px a folder Select replaces the rail.
- **설정** (`SettingsLayout`, `settings-sections.tsx`, `settings-data.ts`): a grouped menu
  (개인: 프로필 · 화면 · 알림 · 보안 / 워크스페이스: 일반 · 멤버 · 결제·사용량 · API 키 · 위험 구역)
  and one section at a time, picked by the address (`&section=`). Sections are cards built from
  modules — Profile (two columns), Appearance (mode, style theme, brand color), Notifications
  (event × channel matrix), PasswordChange, TwoFactor (enable in a dialog), Sessions, UsersAdmin,
  RolesMatrix, UsageQuota, ApiKeys, DangerZone (workspace) — plus label-above two-column forms,
  SettingRow lists and an invoice Table. Values that need saving go through one save bar
  (core ActionBar: count, revert, save → saved; changed sections get a dot in the menu, invalid
  fields send you to the field). Search lists matching settings; choosing one opens the section,
  centers the field, outlines it briefly and focuses it. Below 760px the menu is the first screen
  and a section opens over it with a back button.
- **쇼핑몰** (`StorefrontLayout`): filter sidebar (categories, price Range, removable chips),
  sort, product grid with wishlist and quick-view Modal, load-more, no-result state, and
  a cart Drawer with free-shipping Progress and a rolling total. Below 1024px the filters
  move into a Drawer. Header and scroll box are the shared `site-frame` (content up to 1360px, centered on wide
  screens — every site-frame screen pads its body with `var(--site-frame-pad)` so the header and body edges line up), the list is the shared
  `catalog-browse`, product pictures are `thumb-art`.
  Product, course and service cards share `listing-card` (border, hover, wish, title link, rating and
  price lines; each screen adds its own slots), and the course and market home hero band is `SiteHero` in `site-frame`.
- **강의 목록** (`CourseCatalogLayout`): online course site front — hero, field Tabs with counts,
  `catalog-browse` with level/price/length checks and a rating Radio, sort, a "찜한 강의" toggle,
  course cards (title links to the detail, wish, "수강 중"), empty states for no result and no wish.
  `&field=` · `&q=` · `&view=wish` come from the detail page's header search and wish link.
- **강의 상세** (`CourseDetailLayout`): `&course=<id>`. Hero (Breadcrumb, badges, rating, instructor)
  and a sticky buy card spanning hero and body (preview Modal, price with sale CountdownTimer, enroll,
  wish, share, what's included). `section-nav` follows the scroll and jumps to 소개 · 커리큘럼
  (Accordion, expand all, preview lectures) · 강사 · 수강평 (core RatingSummary filters by score, sort,
  helpful toggle, more) · FaqModule, then related cards. Paid enroll opens `CheckoutModule shipping={false}`
  in a Modal; free enroll is immediate; both turn the CTA into "학습 이어가기" → NW-L-COURSE. Below
  1024px the buy card moves under the hero and a sticky price + CTA bar appears at the bottom.
  Wish and enrollment are shared with the catalog through `useCourseStore` (course-site.tsx).
- **내 학습** (`MyLearningLayout`): the learner's page, the site nav's "내 학습". Greeting, this week
  (goal RadialProgress with an inline NumberInput editor, streak Stat with the best run, study time Stat
  against last week up to the same weekday with day bars), "이어서 학습하기" for the course studied last
  (next lecture, Progress, → NW-L-COURSE), then 수강 중 / 완료 / 찜한 강의 Tabs (`&tab=`) with counts,
  sort, a "숨긴 강의 보기" check, and per-course rows (progress, next lecture, last studied, more menu:
  rate in a Modal, hide, refund request with the demo rule — 7 days, under 10% — or cancel for free
  courses). Side column: certificates (drawn on a canvas in Pretendard, a one-page PDF through
  `my-learning-certificate.ts` and `shared/download`) and recent notes and questions. Enrolling on the detail page shows up here at 0%; progress, goal and records live in
  `my-learning-data.ts`. Below 960px the side column moves under the list; rows wrap at 560px.
- **마켓 홈** (`MarketHomeLayout`): freelance service marketplace front, demo brand "NEOWAVE 마켓" (no
  real marketplace's name, look or data). Hero with popular-search toggles, category tiles (a scrolling
  row when narrow), two curated shelves (Carousel with shelf-level prev/next, only on the unfiltered
  home) and `catalog-browse` with sub-category · max price · delivery days · seller level · rating
  filters, six sorts and a wish-only toggle. `&category=` · `&q=` · `&view=wish` come from the detail
  page's breadcrumb, header search and wish link.
- **서비스 상세** (`MarketServiceLayout`): `&service=<id>` (default logo-signature) · `&package=` ·
  `&section=`. Breadcrumb, title, seller · level · rating · sales, wish and link copy, image Carousel,
  then `section-nav` over 서비스 설명 · 가격 정보 (STANDARD/DELUXE/PREMIUM comparison Table; its 선택
  row and the panel tabs drive the same order) · 작업 순서 (Steps) · 판매자 (Stat, 문의) · 후기 (core
  RatingSummary filters core Comment items with seller replies) · FAQ (Accordion), and the seller's
  other services. The sticky buy panel: package Tabs → options → quantity → total and due date →
  구매하기 (`CheckoutModule shipping={false}` in a Modal) or 문의 (Modal with quick phrases and an
  empty-message error). Below 1024px the panel moves into an end Drawer opened from a sticky bottom
  bar. Wishes are shared with the home through `useWishes` (market-data.ts).
- **주문 진행** (`MarketOrderLayout`): after checkout. `&service=&package=&options=&qty=`
  (`marketHref.order`) opens a just-paid order at 요구사항 제출; without a service it is a demo order whose
  first delivery has arrived. `&view=seller` shows the same order to the seller. Steps (결제 완료 →
  요구사항 제출 → 작업 중 → 납품 확인 → 구매 확정) and the next thing to do; the stage card is the
  service's questions + file attachments (FileInput → Attachment, `shared/upload`), the due countdown,
  the delivery (note, files, auto-confirm countdown, 구매 확정 Modal, revision request with the
  revisions left), then the review (Rating + text). The seller delivers (note + files) and asks for
  more days (Modal → the buyer accepts or declines in an Alert). 취소·분쟁 요청 (Modal: reason Radio +
  detail) cancels at once before work starts, otherwise waits for the seller, who accepts or sends it
  to mediation. A 1:1 thread (ChatBubble + Composer, day dividers, order events inline; the seller
  answers the buyer in the demo) and a side column with the order summary, the other party and the
  history (Timeline). State is one pure `orderReducer` (market-order-data.ts).
- **숙소 찾기** (`StaySearchLayout`): stay booking front, demo brand "NEOWAVE STAY" (made-up stays in four
  regions, `stay-data.ts`). The search bar inside the SiteHero has 여행지 · 체크인–체크아웃 · 인원 field buttons;
  each opens a panel below it (`stay-fields.tsx`: StayPanel pushes content down instead of floating, Esc
  closes and returns focus; StayDatesPicker is core Calendar range, two months; StayGuestsPicker is
  NumberInputs). 검색 writes `&dest=&in=&out=&adults=&children=&rooms=` (`stayHref`, read back by
  `useStayQuery`; a bare URL means 제주 · nine days out · 2 nights · 2 adults) and shows a short loading
  state. Stays booked on those nights or too small for the party drop out (the count says how many).
  The list is catalog-browse inside its own container, so filters (nightly price cap, type, amenities,
  rating) always live in the drawer; next to it a sticky grey fake map (`stay-search-map.tsx`) with
  price pins. Pointer or focus on a card raises its pin; a pin press selects the stay (aria-pressed),
  shows a preview card on the map and rings + scrolls to the card in the list (loading more if needed).
  At ≤860px the page shows the list or the map with a floating switch button. Wishes are shared with
  the detail page (`useStayStore`); `&view=wish` shows only wished stays, with links to other regions.
- **숙소 상세** (`StayDetailLayout`): `&stay=<id>` (default 애월 돌담 독채) plus the search's dates and party.
  Dates that are already booked for this stay are cleared with a notice. Header (breadcrumb back to the
  search, rating, share, wish) and a photo grid (1 large + 4) that opens a Modal with core Carousel
  (thumbnail strip, ← →, starts at the clicked photo). Sections behind `section-nav`: host and facts,
  room types (RadioGroup; rooms too small for the party are disabled; the room sets the nightly price),
  amenities and house rules, availability (StayDatesPicker two months: booked nights blocked, check-out
  allowed on a booked day, nightly price under each day, Friday/Saturday +20%), reviews (RatingSummary
  filters the list, aspect scores), location (StayMapArt + marker + nearby), cancellation policy turned
  into dated refund steps once a check-in is picked. The sticky booking card (`stay-detail-book.tsx`)
  shares dates and party with the page, breaks the price down (weekday/weekend nights, cleaning,
  10% service, CountingNumber total) and books through `CheckoutModule shipping={false}` in a Modal;
  the booked nights then block in the calendar (highlighted as yours) and a confirmation shows the
  order number. ≤1023px: the card moves under the photos and a sticky bottom bar (total + 예약하기)
  appears; its button jumps to the calendar when no dates are picked.
- **메뉴 주문** (`FoodOrderLayout`): one noodle shop. The store header (cover art, rating, hours, 배달/포장 Join, terms as a
  DescriptionList that changes with the mode, wish and share, the owner's notice) sits above a menu search and a `section-nav`
  of categories (popular, noodles, rice, sides, drinks) that follows the scroll. Each menu row opens `MenuOptionsModule`
  in a Modal; sold-out rows stay focusable and only announce. Rows show how many are in the cart. The cart
  (`food-order-cart.tsx`) is `CartModule` with `minOrder` and a 배달팁 (`shippingLabel`) for delivery, no fee or
  minimum for pickup; it orders through `CheckoutModule` (address and delivery notes for delivery, `shipping={false}`
  for pickup), then shows the order status (Steps that advance every few seconds, ETA, order number). Below 960px the
  cart moves into a Drawer (`useElementWidth`) and a sticky bottom bar shows the total or what is missing to the minimum.
- **채용** (`JobsLayout`): one page, three screens by address. The list (`&view=saved` for saved only) is a
  `SiteHero` and `catalog-browse` with role · career band · employment type · region · condition checks (counts per
  group), four sorts and a 저장 toggle; cards are `listing-card` with a D-day badge (warning within 3 days), 새 공고 or
  지원 완료, and a bookmark (`wish.kind: 'bookmark'`). `&job=<id>` is the detail on the shared `detail-page`
  (head / body | sticky aside, `DetailSection` blocks under a `section-nav`): summary card (DescriptionList, 지원하기 or
  the current stage), duties, requirements, preferred, the hiring process (vertical Steps), company and benefits, and
  similar postings. 지원하기 opens `JobApplyModule` (NW-M-JOB-APPLY) in a Modal; submitting adds an application.
  `&view=applied` lists applications in 진행 중 · 종료 tabs with Steps (vertical when narrow), the next date, and
  지원 취소 behind a confirm (the job can then be applied to again). Saves and applications are shared by all three.
- **커뮤니티 메인 · 서브** (`CommunityMainLayout`, `CommunitySubLayout`): a hobby community's front page and its inner
  page, on one in-memory store (`community-store.ts`), so a like, vote or new post on one shows on the other. The main
  page has the week's lead post with three more, a popular list (오늘 · 이번 주 · 이번 달), the newest five of each of the six
  boards, and an aside with my activity (attendance points), notices, a poll (`PollModule`, NW-M-POLL) and active
  neighbours; picture posts and unanswered questions run full width below. The sub page has a board menu, the board head
  (subscribe), topic chips, sort, list/card view and pages; `&board=` is a board id or hot · saved · mine, `&q=` searches,
  and `&post=` reads a post in place (like, save, copy link, `CommentsModule`, more from the board). Coming back from a
  post keeps the topic, sort and page. 글쓰기 is a dialog on both pages; your own posts can be edited, deleted (confirm)
  and, for questions, marked solved. Each board keeps one category colour. Ranking, filters and search are pure
  (`community-data.test.mjs`). The sub page drops the aside below the list at 1080px and turns the menu into a scrolling
  row at 760px.
- **커뮤니티 게시판** (`CommunityBoardLayout`): the same community with the board table of 글 목록 (NW-L-BOARD-LIST) in the
  middle. `board-post-list` is the list body both pages use: count and page, sort, posts per page, a search dialog with a
  range, pinned notices over the numbered table (two-line rows when narrow) and pages; the page passes the posts, the tabs
  and the links. Here the tabs are 전체 · 인기 · the six boards · 저장 · 내 글, a board adds a topic select, and
  `asBoardPost` turns a community post into a table row. `&post=` reads a post with the list underneath, the open post
  marked and its page turned to; searching there keeps the post open. Shared parts link within the page they are on
  (`CommunitySite links`), and the store is the one of 메인 · 서브.
- **오류 페이지** (`ErrorPagesLayout`): 404, 500, maintenance (countdown, progress),
  offline (auto-reconnect countdown) and forbidden (access request), switched with Tabs,
  each with a grayscale CSS illustration whose motion stops under reduced motion.
- **회원가입** (`SignUpLayout`): split frame with sign-up benefits; `SignUpModule verifyEmail` —
  account (duplicate check, password rules), a 6-digit email code (core CodeInput; demo 246810,
  resend countdown), profile and terms, then a confetti done state.
- **비밀번호 재설정** (`PasswordResetLayout`): center card; `PasswordResetModule method="code" steps`
  — email → code → new password (strength, match) → done, back links to Login 1.
- **온보딩** (`OnboardingLayout`): center card (md); `OnboardingModule` — workspace name and
  address (slug from the name, taken/invalid checks) → invite teammates as email chips (Enter,
  comma or paste adds several; Backspace removes the last; role per invite) → interests and team
  size as chips → done, which opens Dashboard 01.
- **점검 안내** (`MaintenanceLayout`): center card (md); `MaintenanceModule` — countdown and
  progress, work items that tick through as time passes, service status and a notify-me email form.
- **프로젝트 보드** (`KanbanBoardLayout`): four columns with WIP limits, pointer drag
  (overlay, placeholder, edge auto-scroll, long-press on touch) and keyboard moves (the
  board is one tab stop; arrows, Space to lift/drop, Escape to cancel, announced), FLIP
  movement, assignee swimlanes, a sortable list view and a card detail Drawer.
- **관리 콘솔 공용 틀** (`AdminConsole.tsx`, `MetricCards.tsx`): the three admin screens share one
  frame — WorkspaceSidebar (사용자·주문·로그 link to each other; collapses, bottom tabs at ≤560px)
  and a page SectionHeading with actions — and one metric card grid (Card + bare Stat with count-up,
  staggered rise). Screen CSS holds only placement.
- **사용자 관리** (`AdminUsersLayout`): metric cards (members, active, pending invites, 2FA share)
  and Tabs over three modules — 멤버 (`UsersAdminModule` with `details`: the name opens a side
  sheet with role, team, joined, last seen, 2FA, re-invite and recent activity; deactivate/delete),
  역할·권한 (`RolesMatrixModule`) and 감사 로그 (`AuditLogModule`). CSV export.
- **주문 관리** (`AdminOrdersLayout`): metric cards, status Tabs with counts, search · period ·
  payment filters, a sortable selectable table (10 per page) and a bulk ActionBar (to preparing,
  export, cancel). The order number opens a side sheet: progress Steps, items, payment summary,
  customer and shipping (copy tracking), history and an internal memo; the next step (prepare →
  ship with carrier and a validated tracking number → delivered), cancel and partial refund.
- **청구** (`InvoicesLayout`, `invoices-data.ts`, `invoices-detail.tsx`): the same console frame and table parts
  (admin-console.css). Metric cards (to collect, overdue, received this month, average days to pay), status Tabs
  (draft · waiting · overdue · paid · void; paid, partial and overdue follow from payments and today), search ·
  client · period, a sortable selectable table and a bulk ActionBar (payment reminder, export, void). The number
  opens a side sheet with the invoice paper (InvoicePaper from the invoice module, stamped when paid or void),
  received-amount Progress, payments and history. Drafts are edited and sent through `InvoiceModule` in a dialog;
  open invoices take payments (partial allowed, NumberInput `grouping`), a once-a-day reminder and void; closed ones
  are duplicated into a new draft. Narrow widths follow the console (bottom tab bar, scrolling table).
- **로그 탐색** (`AdminLogsLayout`): search over message, trace id and `key:value` attributes,
  service Select, 15m/1h/24h range (skeleton while it "loads"), level chips with counts and a
  stacked histogram whose bars narrow the time window. Rows expand to attributes with "same
  trace only" and JSON copy. Live tail appends every 2.5s; `/` search, `L` live, `?` shortcuts.
- **고객 지원** (`HelpdeskLayout`, `helpdesk-data.ts` · `-queue` · `-thread` · `-customer`): a ticket queue
  (내 티켓 / 미배정 / 전체 with counts, search by number, subject or customer, status and priority Selects, rows
  sorted by the SLA clock with remaining or overdue time) → the conversation (customer messages, replies, dashed
  internal notes with @mentions from `shared/mention`, status/assignment records) with status, priority and
  assignee Selects (saving spinner, a record line, the changed ticket stays listed until you pick another) →
  customer info (contact, plan, tags, other tickets that open in place). The composer toggles 공개 답변 ↔ 내부 메모,
  inserts canned replies, and sets the status after sending; the first reply fails once (다시 보내기). 새 티켓
  확인 brings one ticket in. J/K next/previous, R reply, N note, A take, / search, ? shortcuts. Below 1180px the
  customer panel opens in a Drawer; below 760px queue and conversation swap (Escape goes back).
- **상담 받은편지함** (`SupportInboxLayout`, `support-inbox-data.ts` · `-nav` · `-list` · `-thread` · `-details` · `-dialogs` · `-columns`):
  a shared inbox for chat and email — five columns, each its own `Card`: an app rail (other work screens, notifications, my status), views
  (내 담당 · 멘션 · 미배정 · 전체, team inboxes, saved and shared views, each counting its open conversations), the list
  (status and sort menus, priority bars, channel, unread count, a reply mark when we wrote last), the conversation split by
  day, and contact details with an AI tab. The message row and composer are `support-parts`, shared with 고객 지원 (that
  screen tracks ticket deadlines; this one is the team's inbox). The composer adds attachments, emoji, an AI draft,
  fold/enlarge and ▾ 보내고 해결/보류; the first email fails once (다시 보내기) and a chat customer reads, types and answers
  once. Assignee, team, priority and status leave a record line, and the conversation stays listed until you pick another.
  AI 도우미 is `AiChatModule` with this conversation's summary, draft and next steps, and 답장에 넣기 fills the composer.
  J/K conversations, R reply, N note, A take, E resolve, / search, Ctrl+K commands, ? shortcuts. The gaps
  between cards are the resize handles (`ResizableHandle variant="gap"`): drag, arrow keys, or double-click for the default
  width; views and details fold when dragged to the end, and the app rail shows its labels when widened. `InboxSplit`
  nests "one column | the rest", so a handle changes only its own column and the conversation takes the difference; it
  remembers each width in px and restores it after a fold or a breakpoint. Breakpoints are the sums of the column minimums:
  below 1192px details, below 926px views open in Drawers, below 744px list and conversation swap (Escape goes back).
- **상담 워크스페이스** (`SupportWorkspaceLayout`): the same screen as 상담 받은편지함 with a live board in the middle and no
  top bar. It renders `SupportInboxLayout shape="workspace"`, so conversations, shortcuts, drag handles and dialogs are one
  code. The rail (`InboxRail standalone`) carries what a header would: the NEOWAVE "N" logo on top (`BrandGlyph` in a
  core `IconTile`, linking to this page) and, at its foot, notifications, the light/dark toggle (`ThemeController`, in
  step with the gallery's own button) and the signed-in agent (`InboxAccount full`: status, settings, sign out).
  Columns: one inbox card | board | contact details. The inbox card holds the icon rail and icon tabs (core `Tabs iconOnly`,
  left-aligned so more can be added): 받은편지함 (the views) and 채팅 (list and conversation swap, ← or Escape goes back; the
  tab counts unread conversations). The fold button at the end of the tab row (`Tabs actions`) — or dragging the handle to
  the end — folds the card to the rail plus a strip of the same tab icons (unread dot on 채팅); an icon or 펴기 unfolds it.
  Picking a view, a conversation, search, `R`/`N` or a board card opens the 채팅 tab (and unfolds). The board (`SupportBoard`) is a bento of small
  cards on the canvas, 1 · 2 · 4 columns by its own width: a dot clock (core `DotNumber`), waiting and unassigned counts,
  first replies, the agents as dot faces, the longest wait, message flow, busy hours and recent activity. Counts, waits,
  replies and activity come from the conversations in the inbox and open them when pressed; message flow, busy hours and
  the agents' daily counts are samples. (Look after the open-source nullframe dashboard; no code taken.) `children` replace
  the board with a card of their own. The agents (`support-inbox-agents.tsx`, data only) are called from the board's agent
  card, which opens the AI 도우미 tab as that agent. Breakpoints: below 872px details open in a Drawer, below 606px the inbox
  card fills the screen and the board becomes its third tab, 상담 현황.
- **도움말 센터** (`HelpCenterLayout`, `help-center-data.ts` · `-search` · `-article` · `-views`): the customer-facing
  knowledge base (the agent side is 고객 지원 above). Every screen is an address (`&article=`, `&category=`, `&q=`,
  `&contact=1&from=`), so back, new tabs and copied links work; moving scrolls to the top and focuses the title.
  Home: a hero search whose live suggestions (core Suggestions, focus stays in the field) show matching articles
  with the terms highlighted and a last "see all results" row, popular searches, category cards, the most-read
  articles and `FaqModule` with its own questions. Articles: breadcrumb, updated · reading time · helpful count ·
  copy link, sections (`DetailSection`) with steps and notes in the `DetailPage` frame, a table of contents (vertical
  `SectionNav` in the side column, the sticky horizontal one above the text once the frame folds to one column), "이 글이 도움이 됐나요?" (`modules/helpful-vote`, shared with FAQ) — 아니요
  opens `FeedbackModule` without stars to say what was missing — related articles and a contact link that
  prefills `ContactFormModule` (type from the category, subject from the article). Category pages sort by views or
  recency; results filter by category and fall back to an EmptyState with popular searches. / search, ? shortcuts.
- **고객 관리** (`CrmLayout`, `crm-data.ts` · `-board` · `-detail` · `-dialogs`): a deal pipeline in six stage columns
  (리드 → 요구 확인 → 제안 → 협상 → 성사 · 무산) with count, total and chance per stage (totals roll with CountingNumber),
  plus a summary strip (open deals, pipeline, weighted forecast, won). Cards drag between stages with `shared/board-drag`
  (floating copy, cards make room as you pass, edge scroll, long-press on touch, Esc cancels) and slide with `shared/flip`;
  from the keyboard, arrows move focus, Space lifts, arrows move the lifted card, Space/Enter drops, Esc puts it back.
  Dropping on 무산 asks for a reason (cancel returns the card). The deal detail (beside the board from 1200px, a Drawer below)
  has stage and owner Selects, contact lines with copy, the next action (완료 → record → set a new one with a due Select),
  an activity log (통화/메일/미팅) on a Timeline, and notes from `CommentsModule` (size sm). 새 거래 (C) opens a validated
  form. 내 거래 / 전체 and search filter the board; / search, ? shortcuts. Below 720px columns snap one at a time.
- **가계부** (`FinanceLayout`, `finance-chart.tsx` · `finance-add.tsx`): account balances (net worth, then each account;
  the card shows what is due) on `MetricCards`, six months of income/expense bars (core Chart) with a line comparing
  this month's spending to the same days last month, and the transactions and budget modules. The layout owns the
  transaction list and budgets and controls both modules, so adding a transaction or changing a category moves the
  balances, the chart and the budget bars together; transfers between accounts never count as income or spending.
  거래 더하기 (N) opens a validated Modal (kind, amount, date — no future days, place, category, account, memo); the
  new row flashes, and crossing a budget raises a warning toast. From 1080px the budget sits beside the list; below
  it opens in a Drawer from 예산 (B), whose badge counts categories over budget. / search, ? shortcuts.
- **아티클** (`ArticleLayout`): reading progress on the inner scroller, a top bar that swaps
  to the title, a table of contents that follows the section, a reaction rail, article
  body (figure, table, code with copy, quote), related posts and comments. Up to 979px the
  contents become a Collapse with a bottom dock.
- **랜딩 페이지** (`LandingLayout`): a full marketing page — shrinking navigation with the
  current section, hero with RotatingText, pausable logo strip, features, monthly/annual
  pricing, testimonials, FAQ, CTA form and footer. `&section=` deep-links a section.
- **랜딩 공용 틀** (`landing-site.tsx`): the frame the newer landing pages share — core Navbar header
  (ghost at the top, glass once scrolled, current section from scrolling, ☰ when narrow), section bands
  on core SectionHeading, scroll reveal (`[data-reveal]`), `&section=` deep links and core Footer.
  A landing page passes its brand, sections and footer columns; it never copies the header or footer.
- **랜딩 글자 체계** (`landing-type.css`, `.landing-type` on every landing root incl. `LandingLayout`): three weights
  (body 400 · title 600 · display 700 — core SectionHeading and Stat follow via `--nw-display-weight`), two text
  colours (`--nw-ink`, `--nw-ink-muted`) and a eight-step size scale (`--landing-text-*`, big figures `-figure`, section titles = SectionHeading lg).
  Landing CSS uses these roles, never a raw font-weight or px size; poster-style display type may differ in size only.
- **앱 소개** (`LandingAppLayout`): habit app ‘루티’ — hero with store buttons and a phone
  (MockupPhone) whose habit list really checks off, FeaturesModule, three-step how-to on core Tabs
  with a changing phone screen, reviews filtered by score bars (EmptyState when none), FaqModule,
  CtaBannerModule, and a download dialog (store choice, QR, text-me-a-link form with validation).
- **개발 교육** (`LandingAcademyLayout`): one-person developer-education brand ‘리얼코드’ in a ruled column (side rules,
  a rule above every section). Announcement strip and a start-aligned menu (landing-site `banner` · `navAlign`);
  search opens a CommandDialog over skills and posts. First screen: eyebrow, large title, two buttons, LandingStats
  rule | a spotlit portrait drawing that fades into the page (Mask fade). Statement title | three paragraphs; six
  skill groups in one bordered 3×2 grid (command chips copy with CopyButton showValue, “…로 시작” opens an install
  dialog with CopyField); four learning-path rows (question | core List of articles · videos); cohort waitlist and
  the free email course share one name · email · button form (validate → sending → done, focus moves to the result);
  three quote cells + twelve client marks; 3×2 post cards (ThumbArt); footer of four link columns without a brand
  column (`footer.bottom`) whose theme button cycles system → light → dark for this page only (`mode`).
  Narrow: grids 3 → 2 → 1, the hero drawing hides under 768px, the signup row stacks under 560px.
- **에이전시** (`LandingAgencyLayout`): design studio ‘결’ — a headline that rises line by line, counted
  stats and clients; work grid filtered by service chips and industry (EmptyState with reset) opening a
  case dialog (previous/next, “ask about a similar project”); client reviews from TestimonialsModule
  (project-end survey score, featured quotes carrying the case results, scrolling one-liners);
  services on an Accordion in a dark band;
  team cards with a hiring card; contact details with copy and an inquiry form (validation that focuses
  the first error, sending, sent summary). Asking from a case or a service preselects it in the form.
- **행사·컨퍼런스** (`LandingEventLayout`): conference ‘FORM 27’ — a dark hero with the opening
  CountdownTimer (live reading left off, its default); speaker cards opening a bio dialog whose “see in
  schedule” switches to that day and flashes the session; schedule tabs (Day 1, Day 2, My schedule with
  saved sessions, overlap warnings and an EmptyState) filtered by room; venue map drawing with copyable
  address and code; ticket tiers (one sold out with a waitlist), quantity and totals, and a checkout
  dialog (buyer validation, paying, a QR ticket; seats go down). FaqModule closes the page.
- **공연 예매** (`EventSeatsLayout`): one invented musical over an 8-week run that starts today (closed Mondays,
  sales close an hour before curtain). Steps run date and time → seats → payment → tickets. A core Calendar disables
  days with nothing to book and marks nearly sold-out ones; performance cards (time, alternating cast, seats left,
  sold-out or closed badges) are radios. `SeatPickerModule` gets each performance's sold seats; submitting holds the
  seats for 7 minutes (CountdownTimer in the summary and above checkout), locks the map, and opens `CheckoutModule`
  (`shipping={false}`) in a Modal. The hold can be resumed or released; when it runs out (or the demo button ends it)
  the seats are released with a warning. After paying, each seat gets a ticket stub with a fake QR, and the booked
  seats count as sold for that performance.
- **비디오 에디터** (`VideoEditorLayout`): top bar (rename, autosave, undo/redo history,
  aspect ratio, export Modal with progress), media bin (drag to a track or add at the
  playhead, simulated import, effect presets), preview (clip under the playhead with text,
  filters, transforms and transitions; J/K/L shuttle, timecode, safe areas), a selection
  inspector and a Resizable timeline with four tracks — move with snapping, trim, split,
  ripple delete, duplicate, markers, zoom, context menu and keyboard editing on a focused
  clip. `video-editor-model.ts` holds the pure timeline model; `?` lists the shortcuts.
  Only the stage and thumbnails stay dark. It responds to its own width: panels slide in
  below about 900px and below 560px only the preview remains with a desktop notice.
  Playback runs on requestAnimationFrame at 30fps; audio and export are simulated.
- **문서 편집기** (`DocsEditorLayout`): page tree (`role=tree`, search, favorites, context
  menu), block editor (plain-text contentEditable blocks; `/` menu; block handle menu to
  move, duplicate, convert, comment, delete), outline and page info, comments panel, share
  menu with invite and Markdown export, save status (`Ctrl+S`). Below 900px the tree is a Drawer.
- **코드 편집기** (`CodeEditorLayout`): a VS Code–style IDE over an in-memory React + TS
  project, built on CodeMirror 6 (the only layout with its own dependencies; `pages/Layout.tsx`
  lazy-loads it so CodeMirror stays out of the main chunk). Activity bar with explorer
  (`role=tree`, context menu, inline create/rename, delete with undo), project search and
  replace, changes (diff counts, revert, commit) and settings; closable, reorderable editor
  tabs with unsaved dots; breadcrumbs; a React find/replace panel inside CodeMirror; a
  Resizable bottom panel with problems (simple real checks shared with the editor's lint),
  output and a simulated terminal (`npm run dev/build/test`, `ls`, `cat`, `git status` …);
  quick open (`Ctrl+P`), command palette (`Ctrl+Shift+P`/`F1`), status bar and `?` for the
  shortcuts. CodeMirror is themed with tokens only (`EditorView.theme` + `HighlightStyle` in
  `code-editor-cm.ts`); syntax colours are `--_syn-*` mixes declared in `code-editor.css`.
  `code-editor-model.ts` holds the pure helpers (tree, fuzzy match, search, checks, diff).
  Below 900px the side view is a Drawer; below 560px a top bar replaces the activity bar.
- **코드 편집 시작** (`CodeStartLayout`): the first screen of an AI coding assistant. Sidebar with a
  홈/코드 switch, 새 세션 · 내 작업 · 자동화, a session list (search, status filter, running/needs-review/error
  marks) and the user; the start view has a hero, a prompt card (project picker above core `Composer`;
  tools: attach files, 대화형/자동 mode, model + reasoning level, simulated voice input) and three idea
  cards whose line art draws on hover. Sending creates a session whose steps (요청 읽기 → 계획 세우기 →
  파일 만들기 → 미리 보기 준비) advance on a timer; 대화형 pauses for plan approval, Esc/the stop button
  stops, errors and stops can be retried, follow-ups append turns, and 편집기에서 열기 links to
  `NW-L-CODE-EDITOR`. 홈 summarizes statuses and recent sessions, 내 작업 filters and deletes (confirm
  Modal, focus moves to the next row), 자동화 is an empty state. Keys: Enter/Shift+Enter, `/` prompt,
  `[` sidebar, `]` right panel, `?` shortcuts. A session opens a right panel (core Resizable split,
  drag to resize, drag shut to close) with three tabs: 미리 보기 — the "built" app running inside
  MockupBrowser (timer, list, landing site, time zones or counter by the first request; desktop/mobile
  width, reload), 코드 — file list + MockupCode source with copy and download, 터미널 — the run log
  that grows with the steps. It opens by itself as soon as the session you are viewing starts building
  (after the plan; once per request — closing it keeps it closed), showing the app frame with
  skeletons, the current step and the files to be written, then the running app with a step badge
  until it finishes. Also opens from the header toggle, 결과 미리 보기, or any created file. When the main column is
  narrower than 760px the panel covers the conversation (conversation inert, Esc closes).
  `code-start-model.ts` holds the pure session logic (tested by `code-start-model.test.mjs`),
  `code-start-sources.ts` the sample sources, `code-start-preview.tsx` the little apps.
  Below 900px the sidebar is a Drawer; below 760px ideas stack.
- **화이트보드** (`WhiteboardLayout`, `whiteboard-model.ts` · `-canvas.tsx` · `-panels.tsx`): an infinite dot-grid
  canvas. Sticky notes, text boxes, rectangles, ellipses and diamonds are placed with a tool (click for the
  default size or drag a size), moved on an 8px grid, resized from the corner handle, recolored with the
  gray tones (`--nw-tone-n-soft`) and joined with arrows (connector tool: drag item to item; or select two →
  잇기). Marquee and Shift selection, duplicate, bring to front, delete, 100-step undo/redo (snapshots in
  `whiteboard-model.ts`, pure). Pan with the hand tool, Space + drag, middle button or the wheel;
  Ctrl/⌘ + wheel zooms at the cursor; + − 0 and Shift+1 (fit). Two fingers pan and zoom, here and on the
  presentation, workflow and image editor canvases (`useCanvasTouch` in `shared/canvas.ts`). Keyboard only: items are buttons in the
  Tab order, arrows nudge, Enter/F2 edits, Delete removes, and a shape tool pressed with the keyboard
  places the shape in the middle. A side list mirrors the board as text (picking one reveals and focuses
  it). Collaborator cursors are decoration. Below 720px the list opens over the canvas.
- **편집기 공용** — pieces the canvas editors share (whiteboard, presentation, workflow, video editor). Use them
  before writing a local one: `editor-bar.tsx` (`EditorBar`: icon, editable title, status, undo/redo, actions; wrap
  button text in `.editor-bar-label` to hide it below 560px), `canvas-bar.tsx` (`CanvasBar` floating tool bar,
  `dock="bottom"`; menus inside it are `Popover`, because `Dropdown` is not portaled and gets clipped),
  `inspector.tsx` (`InspectorSection` · `InspectorRange` · `InspectorField` · `InspectorPair`), `transform-box.tsx`
  (`TransformBox` selection frame with eight `data-handle` handles, `GuideLines`), core `ZoomControl`, and the math in
  `shared/canvas` · `shared/transform` · `shared/history`. Anything floating on the canvas carries `data-ui` so the
  canvas ignores its pointer events. Do not set `isolation: isolate` on a layout root that holds a `Drawer`: the
  drawer header slides under the gallery header. Isolate the canvas pane instead.
- **프레젠테이션** (`PresentationLayout`, `presentation-model.ts` · `-slide.tsx` · `-canvas.tsx` · `-panels.tsx` ·
  `-inspector.tsx` · `-show.tsx`): slides are always 1280 × 720 and `SlideView` scales them for thumbnails, the canvas
  and the show. The slide list adds from seven templates, reorders by dragging or Ctrl+↑↓, duplicates (Ctrl+D), hides
  and deletes (the last slide stays). Text, shapes, pictures (`SceneArt`) and bar/line/donut charts move with snap
  guides (Alt turns them off), resize from eight handles (Shift keeps the ratio; pictures the other way round), select
  by Shift or marquee, align, distribute, reorder, copy/cut/paste across slides. Double click or Enter edits text in
  place and the box grows to fit. With nothing selected the inspector edits the slide (background, transition, hidden)
  and the deck's light/dark paper, which is independent of the gallery theme. Speaker notes estimate the talk time.
  발표 (P) opens a full-window `<dialog>`: audience view (the bar hides when the pointer rests, click or swipe) and
  presenter view (next slide, notes, timer, clock) — → ← Home End, S, B, F, Esc; hidden slides are skipped and closing
  returns to the last slide shown. 100-step undo, JSON and notes export. `presentation-model.test.mjs`. Below 1080px the
  inspector is a Drawer; below 760px the slide list becomes a strip under the canvas and the notes start closed.
- **이미지 편집기** (`ImageEditorLayout`, `image-editor-model.ts` · `-color.ts` · `-render.ts` · `-canvas.tsx` · `-tools.tsx` ·
  `-panels.tsx` · `-dialogs.tsx`): crop (ratios, 90° turn, flip), adjust, paint and write on a picture, then save it. The
  side tabs are layers (order, show, lock, opacity, seven blend modes), adjustments (brightness, contrast, saturation,
  temperature, seven filters with strength, before/after) and history (press a step to go back to it). PNG, JPEG or WebP at
  50, 100 or 200%: the screen and the file use the same drawing code (`image-editor-render.ts`). Three sample pictures are
  drawn in code (`image-editor-art.ts`); your own opens by picking, dropping or pasting and stays in the browser (up to
  30MB, the long side shrunk to 2560px). Keys: V H C B E T U tools, [ ] brush size, arrows move (Shift ×10), Alt+arrows
  resize the crop box, the brush moves with arrows and paints with Shift+arrows, Enter places or crops, PageUp/PageDown
  pick a layer, `` compares, ?. `image-editor-model.test.mjs`. Below 1000px the side column is a Drawer; below 760px the
  tools move to the bottom and zoom goes into the ⋯ menu.
- **SVG 스튜디오** (`SvgStudioLayout`, `svg-studio-model.ts` · `-art.ts` · `-render.tsx` · `-chat.tsx` · `-stage.tsx` ·
  `-timeline.tsx` · `-panels.tsx`): make a logo, character or icon as SVG by chatting, then animate it. The chat on the left
  takes reference pictures (pick, paste or drop; read only in the browser for their main colour), a kind (logo, character,
  icon) and a style (fill, line, two colours); a request returns three drafts as cards, and a follow-up such as "눈을
  깜빡이게" or "색을 따뜻하게" makes a numbered version you can go back to. Generation is a demo: `generate()` in
  `svg-studio-art.ts` dresses nine coded drawings with colour, style and motion words, so a real generator only has to return
  the same `Design`. The centre is the drawing (transparent, light or dark backdrop, zoom; press a shape to pick its layer)
  and an animation bar: play, back to start, a ruler to scrub (arrows, Home, End), one row per layer whose motion bar drags
  to move and drags at either end to resize (arrows, Shift+arrows, Delete). Layers nest, so the eyes blink while the head
  floats. Side tabs: layers (show or hide, colour swatches that recolour every use, tone buttons), motion (nine presets,
  start, length, curve, loop length) and code (the SVG, animated or still, copy). Export: animated SVG with CSS
  `@keyframes` that stop under reduced motion, still SVG, PNG 1024px or copy. The screen and the file use the same
  keyframes (`motionFrames`); the preview drives Web Animations from one clock, so scrubbing and playing are the same thing.
  Keys: Space play or pause, Ctrl+Z / Ctrl+Shift+Z, Esc drops the pick. `svg-studio-model.test.mjs`. Below 1180px the side
  column is a Drawer; below 820px chat and canvas switch in the top bar. Paused at first under reduced motion.
- **자동화 워크플로** (`WorkflowLayout`, `workflow-model.ts` · `-steps.ts` · `-canvas.tsx` · `-settings.tsx` · `-runs.tsx` ·
  `-list.tsx`): trigger → action, condition, wait and code steps joined on a dot-grid canvas. Drag a step from the list
  (onto a line = between, onto a card = after it) or press it to add; drag from a port to connect. The flow runs top to
  bottom or left to right (`flow.axis`, two buttons in the canvas bar): cards, ports, lines, inserting, copying and the
  arrow keys all follow it, and the left-to-right cards are narrow so a long flow stays readable. Steps with missing
  settings are counted in 고칠 곳 n, which jumps to them, and the on/off switch refuses until they are fixed. 시험 실행 runs
  step by step (running → success · skipped · failed, the flow moves along the lines); after a failure the run continues
  from the fixed step, and the approval step waits for 승인 / 거절 in the run panel (time, input and output per step, past
  runs). Three templates, undo, JSON export; nothing is sent. Keys: arrows move between steps, Shift+arrows move the card,
  Enter settings, A next step, C connect, Ctrl+D, Delete, L tidy up, Shift+L switch direction, Ctrl+Enter run, / search, ?. The model is pure
  (`workflow-model.test.mjs`). Below 1080px settings open in a Drawer, below 860px the step list becomes a picker dialog,
  below 640px a vertical list replaces the canvas.
- **파일 드라이브** (`DriveLayout`, `drive-model.ts` · `-drag.ts` · `-files.tsx` · `-viewer.tsx` · `-share.tsx` · `-dialogs.tsx`):
  folder tree, grid/table list and details. Select with click, Shift, Ctrl or a marquee from empty space; drag onto
  folders in the list, the tree, the path or the trash. Files dropped on the screen upload (nothing leaves the browser);
  when space runs out the storage dialog frees some and 다시 올리기 retries. Shared folders block rename, move and upload by
  permission. Everything but permanent delete can be undone, and permanent delete clears the undo history. A viewer
  (documents, sheets, pictures, video) and a share dialog (people, link scope). Sheets download as CSV and documents as
  text. File kinds, names and sorting come from `shared/files`, and the upload list and name dialog from
  `modules/file-parts` — NW-M-FILE-MANAGER uses the same ones. Keys: arrows, Enter open, Space view, Backspace up, F2, M
  move, S star, Delete, N folder, U upload, / search, V view, I details, ?. State rules are pure (`drive-model.test.mjs`).
  Below 1180px details and below 900px the left column are Drawers; below 560px details open as a bottom sheet.
- **API 테스트** (`ApiClientLayout`, `api-client-*.ts(x)`): a request collection (folder tree, search, context menu) and
  the sent history, closable request tabs with an unsaved dot, method · address · send, params, headers, auth (Bearer,
  Basic, API key) and body (JSON, form, text), and the response (status, time, size; pretty, raw, headers; search). The
  query string and the params table follow each other, and `{{variables}}` take the value of the chosen environment;
  masked ones stay as names when copied as curl or fetch. No request leaves the browser: a fake server in the screen
  answers (200 to 500, a 5-second timeout, cancel). Keys: Ctrl+Enter send, Esc cancel, Ctrl+S save, Alt+N new, Alt+W close
  tab, U address, / search, Ctrl+F in the response, ?. `api-client-model.test.mjs`. Below 760px the left column is a
  Drawer; when the middle is under 900px request and response stack, under 560px one shows at a time. CodeMirror takes
  its look from `code-theme.ts` (`codeTheme` · `codeFoldGutter`, an ancestor with `.code-theme` and `--_code-fs`), shared with
  the code editor.
- **메모** (`NotesLayout`, `notes-data.ts` · `notes-editor.tsx`): folders, pinned and tags (core Menu) → a note
  list (search across title, body and #tags, sort, pinned first, one-tab-stop listbox with ↑↓ Home/End) → an
  editor (folder, pin, title, tags, a formatting toolbar and Ctrl+B/I/K from `shared/textFormat`, Enter
  continues lists and `- [ ]` checklists). 편집/보기 switches to the board body renderer (`BoardBody`) where
  checklist items tick in place. Autosave shows 저장 중 → 저장됨 · time. Trash keeps notes read-only with restore,
  delete forever and empty (Modal confirm); duplicate and .md download sit in the more menu. N new · / search ·
  ? shortcuts. Below 900px the folders open in a Drawer; below 700px list and editor swap.
- **캘린더** (`CalendarLayout`, `calendar-app-model.ts` · `-views.tsx` · `-dialogs.tsx`; id `calendar-app` because the
  week-schedule module owns `.calendar-*`): month, week and day views; a mini core `Calendar` (jumps to a day, paints
  the visible week, dots busy days) and per-calendar toggles in gray and status tones. Click or drag an empty slot (a
  time range, or several days in the month) → a quick-create popover → 자세히 opens the Modal (all day, dates, time,
  repeat daily · weekdays · weekly · monthly with an end, calendar, place, note; validated). Drag events to move them
  (across days too), drag the bottom edge to resize; 15-minute snap. Overlapping events sit side by side
  (`shared/lanes`). Changing a repeating event asks 이 일정만 / 모든 반복 일정 (skip + detach in
  `calendar-app-model.ts`, pure, `calendar-app-model.test.mjs`). Keyboard: month cells move with arrows, PageUp/Down,
  Home/End, Enter opens the day; events move 15 min (↑↓, Shift 1 h), a day (←→), resize (Alt+↑↓), delete; T, M/W/D, N,
  ?. A short first load, a holiday calendar that fails once (retry), and empty states for a quiet day or no calendars.
  Below 900px the left column is a Drawer; below 640px the week scrolls sideways and month chips become color bars.
- **스프레드시트** (`SpreadsheetLayout`, `spreadsheet-model.ts` · `spreadsheet-grid.tsx`): a 50 × 12 grid with a sticky header
  row, row numbers and an optional frozen first row; a formula bar (name box jumps to B3 / A1:C5, fx shows the raw input) and a
  status bar (sum · average · count of the range, the active cell's error explained). One input floats over the active cell
  and takes every key, so typing (Korean IME too) starts an edit in place; Enter/F2/double click edit, Enter · Tab commit and
  move, Esc cancels; while typing a formula, clicking or dragging cells inserts A1 / A1:B5. Formulas: + - * / ^ &, comparisons,
  SUM AVERAGE MIN MAX COUNT COUNTA ROUND ABS IF; errors #DIV/0! #REF! #NAME? #VALUE! #CIRC! #ERROR! spread to dependents
  (`spreadsheet-model.ts`, pure, `spreadsheet-model.test.mjs`). Drag or Shift+arrows select ranges, Ctrl+arrows jump to the
  data edge, Ctrl+A picks the block then the sheet; headers select whole rows/columns. Column edges drag or Alt+←/→ (double click or the 행 · 열 menu fits
  the content). Rows/columns insert and delete with references following (deleted ones → #REF!), sort by the active column
  inside the block (formulas move with their rows), copy/cut/paste as TSV (internal copies shift relative references; a single
  value fills a range; the sheet grows to fit), 100-step undo/redo, CSV download, a blank sheet with an empty state, and a
  "저장 중… / 저장됨" indicator. Ctrl+/ lists the keys. Below 720px the tool labels hide; the grid scrolls both ways.
- **폼 빌더** (`FormBuilderLayout`, `form-builder-model.ts` · `form-builder-panel.tsx`): a type palette (하나 · 여러 개 고르기, 짧은 ·
  긴 글, 이메일, 점수, 표로 평가) adds below the selected question; cards reorder by dragging the grip or ↑↓ on it
  (`shared/reorder`), ↑↓ on a card moves the selection, Delete removes (undo toast), Ctrl+D duplicates. The property panel edits
  type (title, required and choices survive a change), question, hint, required, choices (reorderable, Enter adds the next,
  Backspace on an empty one removes, 기타 = free text), multi max, scale range and end labels, matrix rows and steps, text length
  limits, and a visibility condition on an earlier choice/score question (is / is not / includes / ≥ / ≤). Drafts are plain
  data; `toSurvey` turns them into `SurveyQuestion[]` with `when`, so 미리보기 is NW-M-SURVEY as it is (wide or 375px phone
  width, restart, the submitted answers listed). `problems` (pure, `form-builder-model.test.mjs`) lists what blocks publishing —
  empty titles, fewer than two choices, duplicates, max out of range, bad score range, conditions on a deleted, later or
  changed question — shown on cards and fields; 게시하기 jumps to the first one. Publishing (settings → in progress → share link +
  embed code with copy) marks 게시됨; later edits show 게시 안 한 변경 → 변경 게시. Below 1080px the panel opens in a Drawer,
  below 720px the palette becomes the 문항 추가 menu.
- **팀 메신저** (`TeamChatLayout`): workspace rail, channel and DM sidebar (unread, mentions,
  presence), grouped messages with markdown-style formatting, reactions, pins, search,
  a thread panel, a composer with formatting, @mention completion, attachments and
  per-channel drafts, and simulated replies from teammates.
- **강의 수강** (`CourseLayout`): the course site's lesson page, inside the shared `course-site` frame
  (NEOWAVE CLASS header). A course bar (back to the detail · course title · progress · certificate) stays put
  while the body scrolls. A simulated player (chapter seek bar, speed, captions,
  shortcuts, error and retry), next-lesson countdown, completion, curriculum, and tabs for
  overview, timestamped notes, Q&A and resources. The curriculum sticks beside the player and moves under it
  below 1040px.
- **게시판** (`BoardListLayout` · `BoardViewLayout` · `BoardWriteLayout`): a Korean-style community board.
  The three pages share one in-memory store (`board-data.ts`, `useSyncExternalStore`), so a new post shows
  up in the list at once, and `board-shared.tsx` (frame, category tabs and badge, title marks, meta, the
  post table, `BoardBody` — a small markdown renderer used by VIEW and the WRITE preview). Pages link to
  each other (`&category=`, `&post=`, `&edit=`) so the sidebar follows; `useBoardParam` re-reads the hash.
  LIST: category Tabs with counts, FilterBar (search range Select + query, sort, rows per page), pinned
  notices on every page, a table (comment count, N, attachment, image and lock marks, matches highlighted)
  that becomes two-line cards below 640px, Pagination, empty and no-result states, and an admin category
  manager (add, rename, reorder, delete with “move the posts to …”). VIEW: body, attachments, recommend,
  comments and replies (core `Comment`), previous/next, the list under the post. WRITE: category, title
  with a count (Input `showCount`), a markdown body with a toolbar (Ctrl+B/K, roving arrows) and a preview
  tab, uploads with progress (images go into the body), secret / notice / comments, autosave with “load the
  saved draft”, a confirm when leaving by a link (save and leave / leave / keep writing), `&edit=<id>`.

## Behaviors to preserve

- The chat instance and its dock portal container stay mounted across mode changes.
  Closing hides the column without reparenting the portal during the dialog exit.
- Render the separator only while docked on desktop. A hidden separator remains
  registered with the panel library and can cause invalid constraints when the
  responsive layout stacks its panels.
- The separator belongs between the editor and chat. The options sidebar keeps its
  CSS width. Panel IDs are unique per example instance.
- Docked header height follows the actual content header, including wrapped badges.
  Floating chat keeps its own header size.
- Display mode is stored under `nw-chat-display-mode`. The window starts closed on
  reload. Messages, drafts, dimensions and document edits remain in memory for the
  mounted example; model preferences and display mode survive reloads.
- Browser storage failure must not prevent opening or using chat. Pointer capture,
  cursor overrides, resize observers and scheduled focus work must be cleaned up.

## Validation

```sh
npm run typecheck --workspace=apps/gallery
node --test apps/gallery/src/layouts/chatModels.test.mjs
npm run build:gallery
```

For UI changes, check document switching/reset, dock/float/close/reopen, minimized
icon drag/restore, mouse/touch/keyboard resizing, header alignment, model search and
selection, and navigation during an active drag. Check desktop and stacked layouts
in both themes, including a 320px viewport. An asynchronously loaded catalog should
restore a saved model ID; a removed model must disable sending until reselected.
