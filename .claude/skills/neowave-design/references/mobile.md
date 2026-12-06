# 모바일 화면 (NW-MB-*) — 휴대폰 앱 한 개 분량의 화면

갤러리 상단 **모바일** 탭. 화면은 휴대폰 틀(core `MockupPhone`) 안의 **iframe**에서 돈다(360 · 390 · 430 × 기기 높이).
그래서 `position: fixed` · `<dialog>` · `100dvh` · 문서 스크롤이 진짜 휴대폰처럼 그 화면 안에서 동작하고,
"새 탭"으로 열면 틀 없이 그대로 앱처럼 쓴다(휴대폰으로 ui.xplay.kr에 들어가도 같다).

## 1. 주소 · 파일 · 등록

| 무엇 | 값 |
|---|---|
| PAGE ID | `NW-MB-<ID>` (`NW-MB-SHOP-HOME`) |
| 갤러리 주소 | `#/mobile?screen=NW-MB-<ID>` — 종류 탭 · 사이드바 · 휴대폰 틀 |
| 틀 없는 화면(iframe · 새 탭) | `#/mobile-screen/NW-MB-<ID>` |
| 목록 | `apps/gallery/src/mobile/catalog.ts` — `mobileTabs`(커머스 · 금융 · 소셜 · 생활 · 공통), `mobileCatalog` 항목 `{ id, pageId, title, tab, group, description, source }` |
| 화면 지도 | `apps/gallery/src/mobile/screens.ts` — `'<id>': lazy(() => import('./XScreen').then((m) => ({ default: m.XScreen })))` |
| 화면 파일 | `apps/gallery/src/mobile/<Name>Screen.tsx` + `mb-<id>.css` + `mb-<id>-*.ts(x)`(데이터 · 조각). 클래스는 모두 `mb-<id>-` 접두사 |
| 공용 틀 | `mobile/mobile-app.tsx` · `mobile-app.css` |
| 찍기 | `node .claude/skills/neowave-design/scripts/shot.mjs "http://localhost:5180/#/mobile-screen/NW-MB-<ID>" --width 390 --height 844 --mode light --wait 2500` |

새 화면: 목록 항목 + 화면 지도 한 줄 + 화면 파일. `scripts/locate-page.mjs`는 목록을 읽는다.

## 2. 틀 — `MobileApp` · `useMobileStack` · `MobilePage`

```tsx
const stack = useMobileStack<Page>({ kind: 'list' });   // { top, pages, depth, direction, push, pop, reset, replace }
<MobileApp
  appBar={<AppBar title="알림" large />}                  // core AppBar — 하위 화면은 onBack={stack.pop}
  tabBar={[{ id, icon, label, active, onClick, badge }]}  // core Dock 항목(아래 탭바, fixed)
  fab={<Button color="primary" shape="circle" size="xl" aria-label="추가">…</Button>}
  bottomBar={<Button block size="lg">주문하기</Button>}   // 탭바 위에 붙는 막대(sticky — 내용 흐름 안이라 가리지 않는다)
>
  <MobilePage stack={stack}>…</MobilePage>               // push는 오른쪽에서, pop은 왼쪽에서 살짝 — key로 다시 그림
</MobileApp>
```

- 여러 PAGE ID가 한 앱의 다른 시작점이면(쇼핑 홈 · 상품 · 장바구니) 앱 하나(`ShopApp start="home|product|cart"`)를 두고 접두사를 앱 이름(`mb-shop-`)으로 같이 쓴다.
- 화면 = 문서 하나. **문서가 스크롤**한다(안쪽 스크롤 상자를 만들지 않는다). 머리는 sticky, 탭바는 fixed.
- 화면 안 이동은 스택. Escape가 뒤로, pop하면 스크롤 자리를 되돌린다. 페이지마다 AppBar를 바꿔 그린다.
- 목록의 상태(읽음 · 지움 · 스크롤)를 상세에 다녀와도 지키려면 목록을 `hidden`으로 남긴다(알림 화면).
- 아래에서 올라오는 것은 core `BottomSheet`(`height` auto · half · full, 끌어내려 닫기). 토스트는 `shared/toast`의 `notify`.
- 화면 모드를 화면 안에서 바꾸면 `applyAppearance({ mode }, { storageKey: null })` — 갤러리 저장소를 건드리지 않는다.

## 3. 본문 구성 — 카드 묶음 (사용자 지시: 화면이 작으니 주요 부분과 구성을 상자로 정리한다)

바탕은 `--nw-canvas-grouped`(카드보다 한 단계 어둡다 — 틀이 깔고, AppBar도 같은 색). 화면 CSS에서 페이지 색이 필요하면 `var(--mb-page-bg)`.
**모든 내용 묶음은 상자 하나에** — 바탕에 글 · 목록이 맨몸으로 놓이지 않는다. 구역 제목 · 상자 · 바깥 여백을 화면 CSS로 짜지 않는다.

```tsx
<MobilePage stack={stack}>
  <MobileBody>                                                  {/* 좌우 16 · 구역 사이 24 */}
    <MobileSection emphasis title="내 자산">₩12,788,150 …</MobileSection>   {/* 대표 숫자 하나 — 반대 모드 상자 */}
    <MobileSection><MobileTiles items={[{ id, label, icon, onClick }]} /></MobileSection>
    <MobileSection title="최근 거래" action={{ label: '전체 보기', onClick }} box="flush">
      <List variant="plain" items={…} />
    </MobileSection>
    <MobileSection title="추천" box="none"><Carousel … /></MobileSection>
  </MobileBody>
</MobilePage>
```

| MobileSection | 쓸 때 |
|---|---|
| `box="card"`(기본) | 차트 · 폼 · 모듈 하나 · 소개 — 안쪽 여백 16 |
| `box="flush"` | 줄 목록(`List variant="plain"`) · 표 · Stat — 여백 없이 상자만 |
| `box="none"` | 안쪽이 이미 카드인 것(가로 선반 · 상품 격자 · 글 카드 · 배너) |
| `emphasis` | 화면의 대표 숫자 · 요약 **하나**(잔액, 오늘 기록, 지출 합계, 할 일 진행). 페이지와 반대 모드(`data-nw-mode`)라 안의 core 부품도 그 모드로 그려진다 |
| `action` | 제목 오른쪽 작은 링크(`{ label, onClick | href, icon }`) — 이동이 아닌 동작은 `icon: false` |
| 제목 없음 | `<div>`로 그린다. 낭독기 이름이 필요하면 `aria-label` |

모듈이 휴대폰에서 상자 안에 들어가야 하면 모듈 옵션을 더한다 — 줄을 상자 하나에 모으기 `grouped`(TodoModule · NotificationCenterModule),
요약을 화면이 그리기 `renderSummary`(TodoModule), 제목 · 상자 끄기 `title={null}` · `variant="plain"`(MusicTrackList).
로그인 · 온보딩처럼 한 가지만 하는 흐름도 버튼 묶음 · 폼은 카드 상자에 넣는다(로그인). 대화방 말풍선 화면은 바탕 그대로.

## 4. 모바일에서 쓰는 core

| 필요 | 쓸 것 |
|---|---|
| 위 머리(뒤로 · 제목 · 동작, 큰 제목이 스크롤에 접힘) | `AppBar title subtitle onBack backLabel actions large align divider` · 동작 `AppBarAction icon label badge` · 그 아래 sticky 요소의 top은 `calc(var(--nw-app-bar-height) + env(safe-area-inset-top))` |
| 아래 탭바(배지 · 링크) | `Dock` items[].`badge`(수 · true 점) · `href` |
| 아래 시트(확인 · 옵션 · 전체 화면 플레이어) | `BottomSheet open onClose title footer height dragToClose` |
| 설정 · 메뉴 목록(누르는 행 · 꺾쇠 · 위험 행) | `List variant="plain"` items[].`onClick`/`href` · `chevron` · `tone="error"` · `label` |
| 행을 밀어 동작(삭제 · 읽음 · 완료) | `SwipeActions actions startActions` — 같은 동작을 행 안 버튼 · 메뉴에도 둔다(밀기 전용 금지) |
| 넘기는 사진 · 소개 + 위치 점 | `Carousel index onIndexChange` + `CarouselDots count index onSelect` |
| 휴대폰 폭을 채우는 입력 칸 | `Input` · `Textarea` · `Select`의 `block` — 화면 CSS로 width를 덮지 않는다 |
| 원형 진행 · 활동 링 | `RadialProgress fill="var(--nw-cat-N)" size thickness` |

## 5. 데스크톱 모듈을 휴대폰에 — 모듈 옵션으로

화면에서 모듈을 다시 짜지 않는다. 모듈이 휴대폰에서 안 맞으면 **모듈에 옵션을 더한다**(기본값 = 데스크톱 그대로).

| 모듈 | 모바일 옵션 |
|---|---|
| `NotificationCenterModule` | `swipe`(밀어 읽음 · 지우기) · `grouped` · `onSettings`(링크 대신 화면 push) · `onOpen` |
| `TodoModule` | `swipe`(밀어 완료 · 지우기) · `grouped` · `renderSummary` · `addIn="sheet"` + `addOpen` · `onAddOpenChange`(+ 버튼 → 시트) |
| `ProfileCardModule` | `layout`(parts: header · stats · tabs를 따로 상자에) |
| `TransactionsModule` | `compact` |
| 음악 플레이어 | `modules/music-player-parts` — `useMusicPlayer()` 훅 + 조각(MusicArt · MusicCover · MusicSeek · MusicControls · MusicVolume · MusicTrackList). 모듈과 화면이 같은 부품을 다르게 놓는다 |
| 메신저 · 소셜 | `modules/chat-parts` · `chatData`, `socialData` · `social-art` |
| 쇼핑 · 배달 | `layouts/listing-card`의 `ListingCard cover`(제목 버튼이 카드 전체를 덮어 그림을 눌러도 열림) · `layouts/food-menu-row`의 `FoodMenuRow compact` · `CheckoutModule`(좁으면 고르는 줄이 한 줄에 하나) · `CartModule` · `MenuOptionsModule` · `OrderTrackingModule` · `ReviewWriteModule` |
| 로그인 · 비밀번호 · 프로필 · 기기 | `SignInModule providers={[]}` · `PasswordResetModule` · `PasswordChangeModule columns={1}` · `ProfileModule value onChange` · `SessionsModule` |

부품이 여러 개이고 상태를 나눠 써야 하면(미니 플레이어 + 전체 화면 플레이어) 모듈을 **상태 훅 + 조각**으로 나누고 모듈은 조립만 한다.

## 6. 규칙

- 터치 우선: 누르는 곳 44px 이상, 움직이는 hover는 `(hover: hover) and (pointer: fine)` 안, 길게 누르기 · 밀기에는 키보드 대안.
- 폭에 `@media`를 쓰지 않는다 — iframe이 휴대폰 폭이다. 360 · 390 · 430 모두 맞아야 한다.
- 동작하는 앱: 탭 전환, push/pop, 빈 · 오류 · 진행 중 상태, 메모리 데이터, 아무것도 보내지 않는다.
- 데모 브랜드는 지어낸 이름(NEOWAVE 마켓 …). 실제 서비스의 이름 · 모양을 흉내 내지 않는다.
- 확인: `npm run typecheck --workspace=apps/gallery` + 화면 2장(390×844, 라이트 · 다크 하나씩). 브라우저는 한 번에 하나.
