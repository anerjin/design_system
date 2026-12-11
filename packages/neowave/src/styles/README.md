# NEOWAVE 스타일 규칙

`@neowave/core`의 스타일은 **프레임워크 없는 순수 CSS**입니다(daisyUI·Tailwind 없음). 유틸리티 클래스는 없습니다.
UI는 **흰색과 검은색 사이의 순수 회색(R = G = B)만** 씁니다. 색상이 있는 것은 상태 4가지(info·success·warning·error)와, 콘텐츠에만 쓰는 분류색 6개(`cat-1…6`)뿐입니다. Pretendard 본문, 중립 그림자, 큰 라운드를 씁니다(형태 기준은 neowave.one).

## 파일

| 파일 | 역할 |
| --- | --- |
| `neowave.css` | 진입점. `@layer tokens, themes, prefs, base, components;` 선언 후 tokens → brand → base → components 순서로 import |
| `tokens.css` | `--nw-*` 토큰(색·글자 크기 `--nw-text-*`·라운드·그림자·모션). 색은 `light-dark(라이트, 다크)` 한 줄, 모드는 `data-nw-mode`(예전 `data-theme="neowave-light\|dark"`도 별칭) |
| `brand.css` | 브랜드 색(`data-nw-brand`) → `--nw-primary*`·`--nw-selected*` 계산. 스타일 테마의 입력 `--nw-style-*`도 여기서 출력으로 바뀐다 |
| `neowave-tokens.css` | 토큰만 묶는 진입점(tokens + brand) → `dist/neowave-tokens.css` |
| `themes/` | 스타일 테마(`data-nw-theme`: swiss·brutalism·aero·luxury·glass). 규칙·만드는 법은 `themes/README.md`, 검사는 `scripts/check-themes.js` |
| `base.css` | 리셋(Tailwind preflight에서 옮김), 문서 기본값, 포커스, `.nw-icon`, `.nw-sr-only` |
| `components/<kebab>.css` | 컴포넌트 하나당 파일 하나. `components/index.css`에 등록 |
| `examples.css` | 갤러리·Storybook 예제 전용 배치 클래스(`ex-row`, `ex-stack`, `ex-grid`, `ex-caption` …). 패키지 API가 아님 |

## 클래스 이름 (BEM + `nw-` 접두사)

- 블록: `nw-<component>` — `nw-button`, `nw-card`, `nw-chat-bubble`
- 요소: `nw-card__body`, `nw-card__title`, `nw-modal__backdrop`
- 수정자: `nw-button--primary`, `nw-button--outline`, `nw-button--sm`, `nw-card--bordered`
- 상태: `is-active`, `is-open`, `is-disabled`, `is-loading`, `is-invalid` (neowave.one과 같은 관례)
- 상태는 가능하면 네이티브 속성/ARIA로 잡습니다: `:disabled`, `[aria-disabled='true']`, `[aria-expanded='true']`, `[aria-current='page']`, `:checked`, `[open]`
- **daisyUI 클래스 이름(`btn`, `card-body`, `menu`, `join-item` …)은 남기지 않습니다.** 컴포넌트 TSX, 스토리, CSS 모두.

TSX에서는 기존처럼 **리터럴 룩업 맵**을 씁니다(템플릿 리터럴로 클래스 조립 금지).

```tsx
const COLOR: Record<ButtonColor, string> = {
  primary: 'nw-button--primary',
  secondary: 'nw-button--secondary',
};
<button className={cx('nw-button', COLOR[color], SIZE[size], className)} />
```

## CSS 작성 규칙

1. 모든 규칙은 `@layer components { … }` 안에 둡니다. 그래야 소비자가 레이어 없이 쓴 CSS(`.my-card { margin-top: 16px }`)가 항상 이깁니다.
2. 색·그림자·라운드·모션은 **`--nw-*` 토큰만** 씁니다. 컴포넌트 CSS에 hex/rgb 값을 직접 쓰지 않습니다.
   투명도가 필요하면 `color-mix(in srgb, var(--nw-error) 14%, transparent)`처럼 섞습니다.
3. 글자 크기는 `var(--nw-text-sm)` / `var(--nw-text-sm-leading)`처럼 토큰으로 씁니다. 유틸리티 클래스(`text-sm`, `flex` …)는 존재하지 않습니다.
4. 색 × 변형 조합은 **로컬 변수**로 풉니다. 색 수정자는 `--_tone`/`--_on-tone`만 바꾸고, 변형은 그 값을 소비합니다.

```css
@layer components {
  .nw-button {
    --_tone: var(--nw-ink);
    --_on-tone: var(--nw-card);
    background: var(--_tone);
    color: var(--_on-tone);
  }
  .nw-button--primary { --_tone: var(--nw-primary); --_on-tone: var(--nw-primary-content); }
  .nw-button--error   { --_tone: var(--nw-error);   --_on-tone: var(--nw-error-content); }
  .nw-button--outline { background: transparent; color: var(--_tone); border-color: var(--_tone); }
  .nw-button--soft    { background: color-mix(in srgb, var(--_tone) 14%, transparent); color: var(--_tone); }
}
```

5. 크기 수정자(`--xs`…`--xl`)는 `--nw-control-*` 높이와 `--nw-control-fs-*` 글자 크기를 씁니다.
6. 포커스는 `:focus-visible { outline: var(--nw-focus-width) solid var(--nw-focus-color); outline-offset: var(--nw-focus-offset); }`로 통일합니다.
   안쪽 링이 필요한 곳(잘리는 목록 항목 등)만 `box-shadow: var(--nw-focus-ring-inset)`.
   **필드(Input·Textarea·Composer·DatePicker·NumberInput·Select)는 예외** — 바깥 링 없이 테두리 색(`--nw-field-focus`)만 바꾼다.
   안쪽 `<input>`·`<textarea>`는 `outline: none`. 버튼·체크·라디오·탭 같은 나머지는 위 outline 그대로.
7. 전환은 `transition: <props> var(--nw-transition-fast)`. `prefers-reduced-motion`은 `base.css`가 처리합니다.
8. 다크 모드·스타일 테마·브랜드는 토큰이 처리합니다. 컴포넌트 CSS에 `[data-theme]`·`[data-nw-mode]`·`[data-nw-theme]`·`[data-nw-brand]` 분기를 쓰지 않습니다.
   테마마다 달라야 하는 값은 역할 토큰으로 빼고(기본값 = 지금 값) 테마가 그 토큰을 정합니다.

## 색 역할

| 역할 | 라이트 | 용도 |
| --- | --- | --- |
| `primary` | 검정 `#171717` / 흰 글자 | 주요 CTA |
| `accent` | 짙은 회색 `#404040` / 흰 글자 | 선택·체크·진행·활성 표시 |
| `secondary` | 옅은 회색 `#D4D4D4` / 검정 글자 | 보조 버튼 |
| `neutral` | 중간 회색 `#525252` / 흰 글자 | 무채색 강조 |
| `info` `success` `warning` `error` | 파랑/초록/앰버/빨강 | 상태 — 상태를 말할 때만 |
| `cat-1` … `cat-6` (+ `-soft` `-strong`, `cat-content`) | 남색/황토/청록/분홍/보라/올리브 | **콘텐츠의 분류**만: 차트 계열, 분류 태그(Badge `category`), 트랙·분야·제품 구분. 버튼·메뉴·제목·바탕에는 쓰지 않는다. `-soft`(14% tint) 위 `-strong` 글자는 AA |
| `canvas` `elevated` `surface` `card` | `#FAFAFA` `#F3F3F3` `#E5E5E5` `#FFFFFF` | 바탕 → 카드 |
| `tone-1` … `tone-4` | `#525252` → `#D4D4D4` | 아바타·그림의 장식 회색 (1이 가장 짙음). 뜻이 있는 분류는 `cat-*` |
| `ink` `ink-muted` `ink-subtle` | 본문 / 보조 / 플레이스홀더 전용 | 텍스트 |
| `<역할>-strong` | 역할색의 진한 버전 | 밝은 바탕 위 역할색 **텍스트·아이콘** (outline·soft·ghost·link). `accent`는 `accent-strong` |

선택·체크·진행 같은 "켜짐" 상태의 기본색은 `accent`, 주요 버튼의 기본색은 `primary`입니다.

## 크기

| 요소 | xs | sm | md (기본) | lg | xl |
| --- | --- | --- | --- | --- | --- |
| 버튼·입력창·셀렉트 높이 (`--nw-control-*`) | 24px | 32px | 36px | 40px | 48px |
| 글자 (`--nw-control-fs-*`) | 12px | 13px | 14px | 15px | 16px |
| 체크박스·라디오 | 12px | 14px | 16px | 20px | 24px |
| 스위치 높이 | 16px | 18px | 20px | 24px | 28px |

라운드: 버튼은 알약(`--nw-radius-pill`, 정사각 아이콘 버튼 제외), 입력창 `--nw-radius-md`(12), 카드·패널 `--nw-radius-lg`(20), 큰 섹션 `--nw-radius-xl`(28).

## 폰트

Pretendard(본문, `--nw-font-sans`), Varino(영문 헤드라인·로고, `--nw-font-display`), Caveat(손글씨 포인트, `--nw-font-hand`).
Storybook `preview-head.html`과 갤러리 `index.html`이 웹폰트를 불러옵니다. 소비자는 README의 `<link>`를 추가합니다.

## 모션

NEOWAVE의 특징은 모든 컴포넌트에 잘 다듬어진 애니메이션이 들어 있다는 것입니다. 모션 라이브러리(Motion 등)는 쓰지 않습니다.
CSS로 상태를 그리고, CSS로 안 되는 몇 가지만 `src/react/motion/`의 작은 훅이 맡습니다.
(참고한 패턴: Animate UI — 코드가 아니라 수치와 관례만 참고합니다. 그쪽 라이선스는 재배포 금지 조건이 있습니다.)

### 토큰 (`tokens.css`)

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--nw-duration-instant` / `fast` / `base` / `slow` | .12 / .2 / .3 / .45s | 퇴장 / hover·press·메뉴 진입 / popover·체크·하이라이트·높이 / modal·drawer·toast 진입 |
| `--nw-duration-count` | 1.2s | 숫자 카운트업 |
| `--nw-ease-out` | `cubic-bezier(.16,1,.3,1)` | 진입·상태 변화 (기본) |
| `--nw-ease-in-out` | `cubic-bezier(.65,0,.35,1)` | 두 위치 사이 이동, 롤링 |
| `--nw-ease-drawer` | `cubic-bezier(.34,1.2,.64,1)` | 패널 진입(살짝 넘침) |
| `--nw-spring-press` | 0.47s linear(…) — 550/30, 7% | 버튼 누름, 토글 손잡이 늘어남 |
| `--nw-spring-pop` | 0.43s linear(…) — 400/29, 3.5% | 토글 손잡이, popover·tooltip scale, toast 진입, 화살표 회전, 마커 |
| `--nw-spring-bounce` | 0.76s linear(…) — 200/16, 11% | 라디오 점, 체크·별·배지 pop |
| `--nw-transition-instant/fast/base/slow` | 지속 시간 + ease-out | `transition: opacity var(--nw-transition-fast)` |
| `--nw-stagger` | 30ms | 형제 순차 지연 `calc(var(--i) * var(--nw-stagger))` |
| `--nw-shift-sm/md/lg` | 6 / 12 / 24px | 진입 이동 거리 |
| `--nw-blur-sm/md` | 2 / 4px | 교체·표면 진입 blur |
| `--nw-scale-press/menu/popover/tooltip` | .97 / .9 / .8 / .7 | 시작 scale ("작은 요소일수록 멀리서") |
| `--nw-motion` | 1 (reduced: 0) | 모든 이동 거리·scale 차이에 곱한다 |
| 공용 keyframes (`base.css`) | `nw-pop` `nw-fade-in` `nw-rise-in` `nw-shake` `nw-pulse` `nw-flash` | 방금 더해지거나 바뀐 줄 반짝임 `animation: nw-flash 1.6s var(--nw-ease-out)` — 색은 `--nw-flash`(기본 selected 16%) |

### 규칙

1. **진입은 `--nw-ease-out`, 퇴장은 더 빠르게(`instant`).** UI에 ease-in을 쓰지 않습니다. 퇴장은 진입을 되감는 모양입니다.
2. **스프링은 transform(scale·rotate·translate)에만.** width·height·fr 같은 크기에는 `--nw-transition-base`(ease-out)를 씁니다.
   미끄러지는 하이라이트와 높이 변화도 스프링이 아니라 `.3s ease-out`입니다.
3. **이동 거리와 시작 scale은 반드시 `--nw-motion`을 곱합니다.**
   `translate: 0 calc(var(--nw-motion) * var(--nw-shift-md));` · `scale: calc(1 - var(--nw-motion) * 0.1);`
   시작 scale 토큰(`--nw-scale-*`)은 reduced에서 이미 1이 됩니다.
4. **reduced motion**: 이동은 없어지고 opacity·색·blur(0)는 남습니다. 무한 반복(스피너·ping·shimmer)은 컴포넌트마다
   `@media (prefers-reduced-motion: reduce)`에서 느린 opacity 펄스(`nw-pulse`) 같은 대체를 줍니다(멈추지 않게).
   scroll-driven 애니메이션과 View Transition은 `(prefers-reduced-motion: no-preference)` 안에서만 켭니다.
5. **진입은 `@starting-style`**, 닫힌 상태로 사라지는 요소(dialog·popover·`hidden`)는 `transition`에
   `display … allow-discrete, overlay … allow-discrete`를 넣어 퇴장도 보이게 합니다. 언마운트되는 React 요소는 `usePresence`.
6. **transform·opacity 위주.** top/left/margin을 애니메이션하지 않습니다. hover 효과는 `@media (hover: hover) and (pointer: fine)` 안에.
7. 눌린 요소는 hover로 scale하지 않습니다. 자주 쓰는 것(press·tooltip·menu·tabs·toggle)은 빠르게.
8. 재트리거는 재시작이 아니라 목표만 바꿉니다(transition은 자연히 그렇다 — keyframe으로 상태를 그리지 말 것).

### 훅 (`src/react/motion/`, 내부용 — `index.ts`로 공개하지 않음)

```ts
// 언마운트 전에 퇴장 애니메이션을 보여 준다. presenceProps를 애니메이션할 루트에 펼친다.
// 진입 첫 프레임: data-starting-style, 퇴장 중: data-ending-style (Base UI와 같은 속성 이름).
// 루트의 transitionend/animationend(또는 계산된 최대 지속 시간 타임아웃)로 끝난다. reduced에서는 즉시.
const { isMounted, presenceProps } = usePresence(open, ref);

// 활성(또는 hover) 항목의 위치·크기를 컨테이너에 CSS 변수로 쓴다:
// --_ind-x, --_ind-y, --_ind-w, --_ind-h  +  data-indicator="init" | "ready" | "hidden"
// (첫 측정은 transition 없이 init → 다음 프레임에 ready). ResizeObserver로 다시 잰다.
useActiveIndicator(containerRef, { active: '[aria-selected="true"]', hover?: '.nw-menu__item', deps: [activeKey] });

// View Transition으로 상태 변경을 감싼다(미지원·reduced면 그냥 실행). flushSync 사용.
withViewTransition(() => setSort(next));

// 숫자 카운트업 문자열. start: 'mount' | 'visible'(IntersectionObserver). reduced면 바로 최종값.
const text = useCountUp(value, { duration?, format?: Intl.NumberFormatOptions, locale?, start? });

// 포인터 위치를 --_px, --_py (0~1)로 쓴다. (pointer: fine)에서만, rAF로 묶는다.
usePointerVars(ref);

// SSR 안전한 reduced motion 여부 (useSyncExternalStore).
const reduced = useReducedMotion();
```

CSS 쪽 예 — 미끄러지는 하이라이트:

```css
.nw-tabs__list[data-indicator]::before {
  content: '';
  position: absolute;
  translate: var(--_ind-x) var(--_ind-y);
  width: var(--_ind-w);
  height: var(--_ind-h);
  transition: translate var(--nw-transition-base), width var(--nw-transition-base), height var(--nw-transition-base);
}
.nw-tabs__list[data-indicator='init']::before { transition: none; }
.nw-tabs__list[data-indicator='hidden']::before { opacity: 0; }
```

### 추가 규칙 (구현 중 정한 것)

9. **미끄러지는 하이라이트**(useActiveIndicator): 위치·크기 transition의 지속 시간에 `--nw-motion`을 곱합니다.
   `transition: translate calc(var(--nw-duration-base) * var(--nw-motion)) var(--nw-ease-out), width calc(var(--nw-duration-base) * var(--nw-motion)) var(--nw-ease-out), opacity var(--nw-transition-fast);`
   reduced에서는 즉시 옮겨 가고, 나타나고 사라지는 opacity 페이드만 남습니다. 모든 컴포넌트(Tabs, Navbar, Pagination, Menu, Dock, Join, Highlight)가 같은 방식을 씁니다.
10. **높이 변화**(grid-template-rows 0fr→1fr, `::details-content`, AutoHeight)는 `var(--nw-transition-height)`를 씁니다. reduced에서는 `0s`라 바로 바뀝니다.
11. **`@property`로 등록하는 변수는 문서 전체에서 이름이 하나입니다.** 반드시 컴포넌트 이름을 붙입니다: `--_radial-v`, `--_progress-v`, `--_countdown-v`. `--_v`처럼 짧은 이름은 `@property`로 등록하지 않습니다.
