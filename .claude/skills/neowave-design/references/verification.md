# 확인과 커밋

검증은 **영향 범위만큼만** 한다. 사용자는 열어 볼 수 있는 완성된 기능으로 진행을 판단한다.
작은 UI 변경에 전체 스크린샷 비교를 몇 번씩 돌리다 40분을 쓴 일이 있다 — 커밋을 먼저, 확인은 한 번.

## 목차
1. 명령
2. 화면 확인 (헤드리스 브라우저)
3. 범위별 절차
4. 커밋

---

## 1. 명령 (저장소 루트에서)

| 무엇 | 명령 |
|---|---|
| 규칙·등록 검사 | `node .claude/skills/neowave-design/scripts/check.mjs component <Name> \| module <id> \| layout <id> \| mobile <id>` |
| 패키지 타입 | `npm run typecheck` |
| 갤러리 타입 | `npm run typecheck --workspace=apps/gallery` |
| 패키지 테스트 | `npm test --workspace=packages/neowave` (한 파일: `packages/neowave`에서 `npx vitest run tests/<Name>.test.tsx`) |
| 테스트 파일 타입 | `packages/neowave`에서 `npx tsc -p tests/tsconfig.json` (`npm run typecheck`는 tests/를 보지 않는다) |
| CSS 번들 + 테마 계약·대비 검사 | `npm run build:css --workspace=packages/neowave` |
| 갤러리 Node 테스트 | `node --test apps/gallery/plugins/story-manifest.test.mjs apps/gallery/src/layouts/chatModels.test.mjs apps/gallery/src/shared/shared.test.mjs` |
| CI 전체(머지 전) | `npm run build:neowave && npm run build:bundle --workspace=packages/neowave && npm test --workspace=packages/neowave && node --test …(위) && npm run build:gallery && npm run build-storybook --workspace=packages/neowave` |

느린 명령(빌드·전체 테스트)은 백그라운드로 돌리고 기다리는 동안 다른 일을 한다. CI 정의는 `.github/workflows/ci.yml`.

## 2. 화면 확인

개발 서버: 갤러리 `npm run gallery` → http://localhost:5180, Storybook `npm run storybook` → http://localhost:6006.
이미 떠 있는지 먼저 본다: `curl -s -o /dev/null -w "%{http_code}" http://localhost:5180/`.

이 컴퓨터의 Chrome 확장 브라우저는 localhost를 열지 못한다. 대신:
```sh
node .claude/skills/neowave-design/scripts/shot.mjs NW-L-TEAM-CHAT --width 1440 --out <scratch>/team-chat.png
node .claude/skills/neowave-design/scripts/shot.mjs NW-M-FAQ --mode dark --selector "#NW-M-FAQ"
node .claude/skills/neowave-design/scripts/shot.mjs NW-L-MAIL --width 390 --theme swiss --reduced
node .claude/skills/neowave-design/scripts/shot.mjs "http://localhost:6006/iframe.html?id=navigation-tree--default&viewMode=story&globals=theme:neowave-dark;style:aero"
# 상호작용: 찍기 전에 페이지에서 식을 실행한다
node .claude/skills/neowave-design/scripts/shot.mjs NW-L-TEAM-CHAT --eval "(() => { const t = document.querySelector('textarea'); t.focus(); t.value = '@'; t.dispatchEvent(new Event('input', { bubbles: true })); return 'typed'; })()"
```
PNG를 Read 도구로 열어 본다. 출력에 페이지 오류(console.error·예외)와 문서 가로 넘침이 나온다.

주의:
- **한 번에 브라우저 하나.** 여러 개를 동시에 띄우면 메모리가 바닥나 다른 세션의 작업까지 죽는다.
- React 입력은 `value`만 바꾸면 반응하지 않는다. 네이티브 setter(`Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, '@')`) 뒤 `input` 이벤트를 보낸다.
- 스크립트는 화면이 다 뜰 때까지(예제 미리보기 iframe, 지연 로딩, 글꼴) 기다린 뒤 `--wait`(기본 800ms)만큼 더 기다리고 찍는다.
  차트·긴 진입 애니메이션이 있는 화면은 `--wait 2500`. 처음 여는 화면은 Vite가 컴파일하느라 느리다 —
  `△ …초 안에 화면이 다 뜨지 않았다`가 나오면 버그라고 하기 전에 `--timeout 40000`으로 다시 찍는다.
- 안쪽에서 스크롤하는 레이아웃은 문서가 아니라 그 스크롤러의 `scrollWidth - clientWidth`로 넘침을 본다(`--eval`).
- 확인할 폭: 1440 · 768 · 390(필요하면 320). 모드: 라이트·다크. 스타일 테마는 공용 CSS·토큰을 바꿨을 때만.

**전체 점검**(`scripts/sweep.mjs`) — 레이아웃 · 모듈을 브라우저 하나로 차례로 열어 깨진 배치를 찾는다. 화면 하나에 2초쯤이라 백그라운드로.
```sh
node .claude/skills/neowave-design/scripts/sweep.mjs                       # 레이아웃 + 모듈, 1440 · 420 (10분 남짓)
node .claude/skills/neowave-design/scripts/sweep.mjs layout --widths 768   # 레이아웃만, 한 폭
node .claude/skills/neowave-design/scripts/sweep.mjs --only NW-L-CALENDAR,NW-M-PHOTO-GALLERY
```
찾는 것: 글자 폭으로 쪼그라든 core 부품(작음 · 가운데 쪼그라듦), 한두 글자씩 꺾인 글, 카드 밖으로 삐져나온 내용, 예제 가로 넘침, console.error · 예외,
개수 · 배지 글자의 대비 3 미만(`--mode light`와 `--mode dark`를 따로 — 고치는 법은 `styling.md` 2절 "개수 · 숫자 표시").
처음 열린 상태만 본다 — 대화상자 · 서랍을 연 상태는 shot.mjs `--eval`로. 공용 CSS(core 배치 · site-frame · detail-page 같은 공용 틀)를 바꿨거나
"가끔 화면이 이상하다"는 말을 들으면 돌린다. 고치는 법은 `styling.md` 5절.

## 3. 범위별 절차

| 바꾼 것 | 확인 |
|---|---|
| 갤러리 모듈·레이아웃 추가/수정 | check.mjs + 갤러리 타입 + 그 화면 2~3장(넓게·좁게·다크) → **커밋**. 문제가 보이면 다음 커밋으로 고친다 |
| core 컴포넌트 추가 | check.mjs + 패키지 타입 + 그 컴포넌트 테스트 + `build:css` + 스토리 1~2장 → 커밋 |
| core 컴포넌트 동작·모양 변경 | 위 + 그 컴포넌트를 쓰는 화면 몇 장(`grep -rln "<Name" apps/gallery/src`) |
| 토큰·공용 CSS(base·tokens·brand·themes) | 위 + 바뀐 컴포넌트의 스토리를 테마 5종 × 라이트/다크로 **한 번**. 움직이는 화면(시계·타이머·회전 글자)의 차이는 잡음 |
| 머지 전 | CI 전체 명령 한 번 |

리뷰는 만든 사람이 아닌 다른 눈으로(다른 세션이나 리뷰 에이전트). 같은 맥락에서 자기 작업을 승인하지 않는다.

## 4. 커밋

- 자기가 바꾼 경로만 커밋한다: `git commit -- <paths>` (작업 트리를 다른 세션과 함께 쓸 수 있다). `git add -A`를 쓰지 않는다.
- `.omc/`·`.claude/settings.local.json`은 커밋하지 않는다.
- 다른 세션과 같은 작업 트리를 쓰면 브랜치를 바꾸지 않는다(조정하는 세션만 바꾼다).
- 메시지: `feat(core): …`, `feat(gallery): …`, `fix: …`, `refactor(gallery): …` + 한국어 요약. 세션이 정한 Co-Authored-By 줄을 붙인다.
- core 변경과 그것을 쓰는 갤러리 변경은 커밋을 나눈다(core 먼저).
- 푸시·main 머지는 사용자가 시킬 때만.
