# NEOWAVE Gallery

NEOWAVE 디자인 시스템의 모듈, 컴포넌트 카탈로그와 사용 가이드입니다.
shadcn/ui의 문서 탐색 구조와 절제된 시각적 위계를 참고했습니다.

## 실행

저장소 루트에서:

~~~sh
npm install
npm run gallery
~~~

기본 주소: http://localhost:5180/

- `#/` 또는 `#/modules`: 전체 화면 너비를 사용하는 반응형 모듈 그리드
- `#/widgets`: 홈 화면 위젯 30종(시간 · 날씨 · 건강 · 미디어 · 기기 · 생활). 아래 "위젯" 절
- `#/layout?layout=NW-L-…`: 화면 하나 전체를 채우는 레이아웃 19종(인증·대시보드·업무 앱·에디터·콘텐츠·커머스·시스템). 목록과 추가 규칙은 `src/layouts/README.md`
- `#/components`: 실제 컴포넌트 미리보기, 검색 및 카테고리 필터
- `#/docs`: 설치, 개발 환경, 테마
- `#/c/button`: 컴포넌트 문서
- `#/preview/button/Default`: 격리된 예제 프레임

Ctrl/Cmd+K로 검색을 열고, 방향키와 Enter로 이동합니다. 모바일 메뉴와
검색은 native dialog를 사용해 포커스 이동과 Escape를 처리합니다.

## 배포 — https://ui.xplay.kr

저장소 루트에서 `npm run deploy:gallery`를 실행하면 빌드한 뒤 `dist/`를 NAS로 복사합니다(`scripts/deploy-nas.mjs`).
새 파일을 모두 올린 다음 지난 빌드의 파일을 지웁니다. 라우팅이 `#/`라서 서버 쪽 리라이트 규칙은 필요 없습니다.

- 대상: `\\192.168.0.2\web\ui`(내부망 SMB). 다른 경로는 `NW_DEPLOY_DIR`로 지정합니다(맥은 `/Volumes/web/ui`).
  탐색기에서 `\\192.168.0.2\web`에 한 번 로그인할 때 자격 증명을 저장해 두어야 합니다.
- NAS(Synology): Web Station 정적 웹사이트 `neowave-ui`(문서 루트 `web/ui`) + 이름 기반 웹 포털 `ui.xplay.kr`(80/443).
  인증서는 제어판 › 보안 › 인증서의 Let's Encrypt `ui.xplay.kr`이며 DSM이 자동으로 갱신합니다.
- https: 포털의 **HSTS**를 켜 두었습니다. Web Station이 HSTS 헤더와 http → https 301을 함께 넣습니다.
- gzip: Web Station UI에는 압축 옵션이 없습니다. 그래서 `/usr/local/etc/nginx/conf.d/<서비스 UUID>/user.conf.neowave`에
  압축 설정을 두었습니다(JS 3.5MB → 1.1MB). 이 파일이 사라지면 `scripts/nas-nginx-gzip.sh`를 NAS에서 root로 한 번 실행합니다.
  예를 들어 제어판 › 작업 스케줄러 › 사용자 정의 스크립트를 root로 만들어 `bash <스크립트 경로>`로 한 번 돌리고, 끝나면 작업을 지웁니다.
- DNS: 가비아 `xplay.kr`에 `ui` CNAME → `anerjin.synology.me.`(시놀로지 DDNS)
- 입구 로그인: 배포 빌드는 첫 화면이 로그인입니다(`src/components/AccessGate.tsx`, 로그인 템플릿 NW-L-LOGIN-1의 틀 + SignInModule).
  개발 서버는 그대로 열립니다. 정적 파일이라 화면 잠금일 뿐 보안 장치가 아닙니다. 계정은 번들에 SHA-256 값으로만 있고, 바꾸는 법은 그 파일 머리 주석에 있습니다.

## 페이지 ID로 위치 찾기

컴포넌트 문서 상단의 PAGE ID 옆 복사 버튼은 `NW-C-BUTTON` 같은 ID만 복사합니다.
사용자가 이 ID를 전달하면 다음 명령으로 페이지 URL, 컴포넌트 소스, 스토리 소스를 확인합니다.
이름과 소스 파일이 다른 경우도 실제 import를 따라 찾습니다.

~~~sh
node apps/gallery/scripts/locate-page.mjs NW-C-BUTTON
node apps/gallery/scripts/locate-page.mjs NW-C-BROWSER
node apps/gallery/scripts/locate-page.mjs --list
~~~

Node.js 22.18 이상이 필요합니다. ID는 기존 페이지 경로에서 생성하므로 카테고리나 정렬 순서에
영향받지 않습니다. 갤러리 검색창과 카탈로그에서도 ID로 검색할 수 있습니다.

## 소스 구조

- `src/pages`: 홈, 카탈로그, 상세, 가이드, 예제 렌더러
- `src/components`: 검색, 탐색, 코드 복사, 반응형 미리보기
- `src/registry`: 컴포넌트 메타데이터와 지연 로딩
- `plugins/story-manifest.ts`: TypeScript AST로 스토리 메타데이터/소스 추출
- `src/styles.css`: 문서와 모듈의 레이아웃
- `src/pages/Modules.tsx`: 모듈 등록 목록과 구현. 목록에 항목을 추가하면 그리드에 자동 배치
- `../../packages/neowave/src/styles`: 공유 색상, 모서리, 타이포그래피

스토리는 계속 단일 원본입니다. 빌드/개발 서버가 메타데이터를 읽으며,
브라우저는 선택한 스토리와 Storybook 런타임을 필요할 때만 불러옵니다.
스토리 파일 변경·추가·삭제는 개발 서버의 메타데이터에도 반영됩니다.

예제는 같은 출처의 iframe에서 실행합니다. 모달, 타이머, 테마 변경을
문서 셸과 분리하고, 출처와 송신 프레임을 확인한 메시지로 높이를 맞춥니다.
상세 페이지의 예제 아코디언은 기본으로 모두 열려 있습니다. 사용자가 접으면 해당 예제 렌더링을 해제합니다.

카탈로그의 각 카드에도 첫 번째 스토리를 표시합니다. 화면 주변의 미리보기만 마운트하고,
멀리 벗어나면 해제하여 많은 컴포넌트를 탐색할 때 프레임 수를 제한합니다.
미리보기에서 직접 조작할 수 있으며, 카드 하단을 누르면 상세 문서로 이동합니다.
화면 밖으로 멀리 스크롤한 미리보기의 임시 입력 상태는 다시 진입할 때 초기화됩니다.

예제 내부의 카드·패널·알림·메뉴 등 박스에는 `packages/neowave/src/styles/examples.css`를
공통으로 적용합니다. Stack의 앞쪽 카드와 같은 1px 회색 테두리와 중간 그림자를 사용하며,
갤러리와 Storybook에 동일하게 반영됩니다. 미리보기 외곽과 입력 컨트롤에는 적용하지 않습니다.

Fieldset은 `bordered`일 때 흰색/다크 표면, 둥근 모서리와 내부 여백을 적용합니다.
기본형은 테두리 없는 입력 묶음이며, 예제 공통 그림자도 박스형에만 적용됩니다.
제목/라벨/설명은 18/16/14px이고, 여러 입력은 `fieldset-field`로 묶어 간격을 맞춥니다.

Menu의 공통 디자인은 `packages/neowave/src/styles/menu.css`에서 관리합니다.
흰색/다크 표면, 기본 16px 항목, 프라임 선택 상태, 회색 배지·그룹 구분선을 사용합니다.
메뉴 예제는 항목 선택과 하위 메뉴 접기를 실제로 조작할 수 있습니다.

Indicator 예제는 프라임 숫자 배지, 9방향 배치 비교, 무채색 아바타와 상태 점,
버튼 배지로 구성합니다. 배지 경계와 아바타 위치 보정은 `styles/examples.css`에서 관리합니다.

## 위젯 — `#/widgets`

상단 **위젯** 탭은 홈 화면에 놓는 타일 한 장 분량의 위젯(`NW-W-*`)을 분류별 격자로 모두 보여 줍니다. 시계는 흐르고 시세 · 심박은
움직이며, 누르고 끌면 바로 반응합니다. 아이디어는 [Doto UI](https://doto-ui.ahmadraza.cv/)(MIT)의 위젯에서 가져왔고, 코드와 모양은
NEOWAVE core(DotMatrix · Sparkline · RadialProgress …)와 토큰으로 새로 만들었습니다.

- 목록 `src/widgets/catalog.ts`, 페이지 `src/pages/Widgets.tsx`(분류 머리 · `?widget=NW-W-…`로 내려가기)
- 위젯 `src/widgets/<Name>Widget.tsx` + `wg-<id>.css`(클래스는 `wg-<id>-` 접두사)
- 틀 `src/widgets/WidgetFrame.tsx` — 정사각형 타일(넓으면 2 : 1) 안쪽이 size container `widget`, 위젯은 cqi · cqb로 크기를 맞춘다
- 공용 `src/widgets/widget-parts.tsx`(WidgetHead · WidgetDial · 화면에 보일 때만 도는 useWidgetNow · useWidgetInterval · useWidgetFrame) · `src/widgets/widgets.css`

만드는 법은 `.claude/skills/neowave-design/references/widget.md`.

## 모바일 — `#/mobile`

상단 **모바일** 탭은 휴대폰 앱 한 개 분량의 화면(`NW-MB-*`)을 종류별(커머스 · 금융 · 소셜 · 생활 · 공통)로 보여 줍니다.
화면은 core `MockupPhone` 틀 안의 iframe(`#/mobile-screen/NW-MB-<ID>`)에서 돌기 때문에 고정 탭바 · 대화상자 · `100dvh` ·
문서 스크롤이 휴대폰과 같게 동작합니다. 기기 폭(360 · 390 · 430)은 툴바에서 바꾸고, **새 탭**으로 열면 틀 없이 그대로 —
휴대폰으로 https://ui.xplay.kr 에 들어가 열면 앱처럼 씁니다. 갤러리의 모드 · 스타일 · 브랜드가 iframe에 그대로 넘어갑니다.

- 목록 `src/mobile/catalog.ts`(`mobileTabs` · `mobileCatalog`), 화면 지도 `src/mobile/screens.ts`(지연 로딩)
- 화면 `src/mobile/<Name>Screen.tsx` + `mb-<id>.css`(클래스는 `mb-<id>-` 접두사)
- 공용 틀 `src/mobile/mobile-app.tsx` — `MobileApp`(AppBar · 아래 탭바 Dock · FAB · 아래 막대), `useMobileStack`(화면 안 push/pop · Escape 뒤로 · 스크롤 복원), `MobilePage`
- 본문은 카드 묶음: 바탕 `--nw-canvas-grouped` 위에 `MobileBody` · `MobileSection`(제목 + 카드 상자, 대표 숫자 하나는 `emphasis` — 반대 모드 상자) · `MobileTiles`(아이콘 바로가기). 바탕에 내용이 맨몸으로 놓이지 않게 한다
- 페이지 `src/pages/Mobile.tsx`(종류 탭 · 기기 폭 · 휴대폰 틀) · `src/pages/MobileScreen.tsx`(틀 없는 화면, 부모 테마 따라가기)

화면은 데스크톱 모듈을 그대로 쓰고, 휴대폰에서 다르게 동작할 것은 모듈 옵션으로 둡니다(알림 센터 · 할 일의 `swipe`,
할 일의 `addIn="sheet"`, 음악 플레이어 부품 `modules/music-player-parts` …). 만드는 법은
`.claude/skills/neowave-design/references/mobile.md`.

## 디자인

- 테마: 스타일 6종(neowave·swiss·brutalism·aero·luxury·glass) × 모드(light·dark·system) × 브랜드 색.
  헤더의 팔레트 버튼이 여는 테마 패널(`src/components/ThemePanel.tsx`)에서 고르고, 예제 iframe도 따라간다
- 기본 글자 크기: 18px; 모듈 본문·버튼 14~16px, 작은 보조 문구 최소 12px
- 버튼/입력: 0.5rem, 카드: 0.75rem 모서리
- 문서 셸: 화이트·다크 바탕, 회색 농도로 구분하는 표면·박스·테두리
- 프라임: 검정 (라이트 #000000 / 다크 #fafafa), 주요 동작·핵심 데이터
- 서브: 바이올렛 (라이트 #7c3aed / 다크 #a78bfa), 보조 강조·중요 지표
- 확인·삭제·저장은 `Button color="primary"`, 취소·닫기·나가기는 `Button variant="surface"`로 통일
- `surface`는 라이트에서 흰색, 다크에서 어두운 표면과 회색 테두리를 사용하며 공통 버튼 라운드를 따름
- 회색은 영역 구분에, 프라임·서브 컬러는 중요한 요소에만 사용
- 예제 배경과 차트 면은 그라데이션 없이 단색을 사용하며, Diff의 오른쪽 비교 영역은 프라임 컬러로 표시
- 갤러리 테마 저장 키: `neowave-appearance`(JSON `{theme, mode, brand}`). 예전 `nw-appearance`는 첫 로드 때 모드로 옮겨 온다.
  첫 페인트 전에는 `index.html`의 themeScript가 적는다(`vite.config.ts`의 플러그인이 넣는다)
- 컴포넌트 테마 저장 키: `neowave-theme`

모듈의 계정 생성, 결제 저장, 팀 초대는 로컬 상태만 바꾸는 예제입니다.
서버에 입력을 전송하거나 실제 계정/결제를 만들지 않습니다.

## 검증

~~~sh
npm run build:gallery
npm run typecheck
npm run build:all
npm run build-storybook
node --test apps/gallery/plugins/story-manifest.test.mjs
~~~

마지막 AST 회귀 테스트는 Node.js 22.18 이상에서 실행합니다.
JSX, 문자열, 주석 속 중괄호와 메타데이터 참조, 선언 순서를 검증합니다.

브라우저 검증: 1440px/768px/390px 레이아웃, 검색 키보드 탐색, 필터,
코드 복사, 미리보기 크기, 모달 Escape, 테마 격리, 폼 상호작용과
64개 컴포넌트의 기본 예제 렌더링을 확인했습니다.
전체 338개 변형에 대한 접근성 인증이나 회귀 검증을 의미하지는 않습니다.
