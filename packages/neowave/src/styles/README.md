# NEOWAVE 스타일 규칙

`@neowave/core`의 스타일은 **daisyUI 없이** Tailwind v4(preflight + 유틸리티)와 NEOWAVE 자체 CSS로 만듭니다.
색은 **흰색과 검은색 사이의 순수 회색(R = G = B)만** 씁니다. 색상이 있는 것은 상태 4가지(info·success·warning·error)뿐입니다. Pretendard 본문, 중립 그림자, 큰 라운드를 씁니다(형태 기준은 neowave.one).

## 파일

| 파일 | 역할 |
| --- | --- |
| `neowave.css` | 진입점. Tailwind → tokens → theme → base → components 순서로 import |
| `tokens.css` | `--nw-*` 토큰. `neowave-light`(기본) / `neowave-dark` 테마 |
| `theme.css` | Tailwind `@theme inline` 연결(`bg-card`, `text-ink`, `border-line` 등)과 글자 크기 |
| `base.css` | 문서 기본값, 포커스, `.nw-icon`, `.nw-sr-only` |
| `components/<kebab>.css` | 컴포넌트 하나당 파일 하나. `components/index.css`에 등록 |
| `examples.css` | 갤러리·Storybook 예제 박스 표현. 패키지 API가 아님 |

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

1. 모든 규칙은 `@layer components { … }` 안에 둡니다. 그래야 소비자의 Tailwind 유틸리티(`className="mt-4"`)가 이깁니다.
2. 색·그림자·라운드·모션은 **`--nw-*` 토큰만** 씁니다. 컴포넌트 CSS에 hex/rgb 값을 직접 쓰지 않습니다.
   투명도가 필요하면 `color-mix(in srgb, var(--nw-error) 14%, transparent)`처럼 섞습니다.
3. `var(--color-*)`는 존재하지 않습니다(`@theme inline`이라 내보내지 않음). CSS에서는 항상 `--nw-*`를 씁니다.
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
6. 포커스는 `:focus-visible { box-shadow: var(--nw-focus-ring); outline: none; }` 으로 통일합니다.
7. 전환은 `transition: <props> var(--nw-transition-fast)`. `prefers-reduced-motion`은 `base.css`가 처리합니다.
8. 다크 테마는 토큰이 처리합니다. 컴포넌트 CSS에 `[data-theme='neowave-dark']` 분기를 쓰지 않습니다.

## 색 역할

| 역할 | 라이트 | 용도 |
| --- | --- | --- |
| `primary` | 검정 `#171717` / 흰 글자 | 주요 CTA |
| `accent` | 짙은 회색 `#404040` / 흰 글자 | 선택·체크·진행·활성 표시 |
| `secondary` | 옅은 회색 `#D4D4D4` / 검정 글자 | 보조 버튼 |
| `neutral` | 중간 회색 `#525252` / 흰 글자 | 무채색 강조 |
| `info` `success` `warning` `error` | 파랑/초록/앰버/빨강 | 상태 (**유일한 유채색**) |
| `canvas` `elevated` `surface` `card` | `#FAFAFA` `#F3F3F3` `#E5E5E5` `#FFFFFF` | 바탕 → 카드 |
| `tone-1` … `tone-4` | `#525252` → `#D4D4D4` | 차트·아바타·태그용 장식 회색 (1이 가장 짙음) |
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

Pretendard(본문), Varino(영문 헤드라인·로고: `font-display`), Caveat(손글씨 포인트: `font-hand`).
Storybook `preview-head.html`과 갤러리 `index.html`이 웹폰트를 불러옵니다. 소비자는 README의 `<link>`를 추가합니다.
