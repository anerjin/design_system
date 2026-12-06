# core 컴포넌트 만들기 (`@neowave/core`)

컴포넌트는 `packages/neowave`에 산다. 갤러리 문서·미리보기는 **스토리에서 자동으로** 나오므로 스토리까지가 컴포넌트다.
기준이 되는 최근 예: `Suggestions`(필드에 붙는 목록), `Tree`(로빙 포커스 트리), `Tabs`(닫기·재정렬), `Command`.
새로 쓰기 전에 그 파일을 하나 열어 보고 모양을 맞춘다.

## 목차
1. 만들 파일과 등록 위치
2. TSX 틀
3. CSS 틀
4. 스토리 틀
5. 테스트 틀
6. 아이콘
7. 상호작용 패턴 (포커스·키보드·ARIA)
8. 기존 컴포넌트를 고칠 때

---

## 1. 만들 파일과 등록 위치

`<Name>`은 PascalCase, `<kebab>`은 그 케밥(`DatePicker` → `date-picker`), CSS 블록은 `nw-<kebab>`.

| 할 일 | 파일 |
|---|---|
| 컴포넌트 | `src/react/<Name>.tsx` |
| 스토리 | `src/react/<Name>.stories.tsx` |
| CSS | `src/styles/components/<kebab>.css` |
| CSS 등록 | `src/styles/components/index.css`에 `@import './<kebab>.css';` (알파벳 순서 자리) |
| 빌드 검사 | `scripts/build-css.js`의 `REQUIRED` 배열에 대표 클래스(`'.nw-<kebab>__item'` 같은 것) 하나 |
| 공개 API | `src/react/index.ts`의 분류 구역(공통 · Actions · Data display · Navigation · Feedback · Data input · Layout · Mockup · Extras · Effects — 스토리 분류와 같은 구역)에 `export { <Name>, 헬퍼 } from './<Name>';` + `export type { <Name>Props, … } from './<Name>';` |
| 테스트 | `tests/<Name>.test.tsx` — 키보드·상태·ARIA가 있으면 반드시 |

끝나면 `node .claude/skills/neowave-design/scripts/check.mjs component <Name>`.

## 2. TSX 틀

```tsx
import React, { forwardRef } from 'react';
import { cx } from './utils';

export type ThingSize = 'sm' | 'md' | 'lg';
export type ThingTone = 'neutral' | 'accent';

// 클래스는 리터럴 룩업 맵으로. `nw-thing--${size}`처럼 조립하면 CSS 클래스로 사용처를 검색할 수 없다.
const SIZE: Record<ThingSize, string> = {
  sm: 'nw-thing--sm',
  md: 'nw-thing--md',
  lg: 'nw-thing--lg',
};
const TONE: Record<ThingTone, string> = {
  neutral: 'nw-thing--neutral',
  accent: 'nw-thing--accent',
};

export interface ThingItem {
  /** 고유 키 */
  key: string;
  /** 보이는 이름 */
  label: React.ReactNode;
  disabled?: boolean;
}

/** 모든 props 인터페이스를 export한다. 각 prop에 한국어 JSDoc, 기본값은 @default */
export interface ThingProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  items: readonly ThingItem[];
  /** 고른 키 (제어). 없으면 defaultValue로 비제어 */
  value?: string;
  defaultValue?: string;
  onChange?: (key: string) => void;
  /**
   * 크기
   * @default 'md'
   */
  size?: ThingSize;
  tone?: ThingTone;
}

/**
 * NEOWAVE Thing — `nw-thing`
 *
 * 무엇을 위한 컴포넌트인지 한두 줄. 키보드·포커스가 어떻게 움직이는지, 모션이 무엇인지.
 *
 * @example
 * ```tsx
 * <Thing items={[{ key: 'a', label: 'A' }]} defaultValue="a" onChange={setKey} />
 * ```
 */
export const Thing = forwardRef<HTMLDivElement, ThingProps>(
  ({ items, value, defaultValue, onChange, size = 'md', tone = 'neutral', className, ...props }, ref) => {
    const [inner, setInner] = React.useState(defaultValue);
    const current = value ?? inner; // 제어/비제어 둘 다
    const pick = (key: string) => {
      if (value === undefined) setInner(key);
      onChange?.(key);
    };
    return (
      <div ref={ref} className={cx('nw-thing', SIZE[size], TONE[tone], className)} {...props}>
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            className="nw-thing__item"
            aria-pressed={item.key === current}
            disabled={item.disabled}
            onClick={() => pick(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>
    );
  },
);

Thing.displayName = 'Thing';

export default Thing;
```

규칙과 이유:
- `forwardRef` + `displayName` + `export default`. 소비자가 ref로 포커스·측정을 한다.
- `className`은 맨 뒤에 합치고 `...props`를 루트에 펼친다(소비자가 `id`, `aria-*`, `style`, 이벤트를 넘길 수 있게).
  루트에서 쓰는 이벤트(`onMouseDown` 등)는 꺼내서 **소비자 핸들러를 먼저 부르고** 자기 일을 한다.
- 크기 단계는 `xs | sm | md | lg | xl`에서 고른다. 다섯 단계를 다 지원하면 `utils.ts`의 `Size`를, 일부만 지원하면 `<Name>Size = 'sm' | 'md' | 'lg'`를 export한다(Tree·Tabs가 그렇다). 색은 `Color`/`StatusColor` 타입을 재사용.
  콘텐츠의 종류를 칠할 수 있어야 하는 표시 부품(점 · 링 · 막대)은 `fill?: string`(아무 CSS 색, 보통 `var(--nw-cat-N)`)을 더한다 —
  인라인 `--_tone`으로 넘겨 `color`보다 이기게 하고 소비자 `style`은 합친다(Status · RadialProgress가 기준). 태그형은 `category?: 1…6` 리터럴 룩업(Badge).
- **입력 필드형 컴포넌트**(텍스트·숫자·검색처럼 안에 네이티브 `<input>`이 있고 바깥 껍데기가 있는 것)는 `Input.tsx`·`input.css`를 기준으로 한다:
  `className`은 껍데기에, **`ref`와 나머지 props(`id`, `name`, `aria-*`, `onChange` …)는 안쪽 `<input>`에** 준다 — 그래야 `<label htmlFor>`·폼·접근성 이름이 필드에 닿는다.
  껍데기의 상태는 안쪽 컨트롤에서 읽는다: `:focus-within`(포커스 링), `:has(> input:disabled)`, `:has(> input[aria-invalid='true'])`. `is-*`·`data-*`로 따로 들지 않는다.
- 상태는 가능하면 ARIA·네이티브 속성(`aria-selected`, `aria-pressed`, `aria-expanded`, `:checked`, `disabled`)으로 그리고 CSS가 그 속성을 본다.
  꼭 필요할 때만 `is-*` 클래스.
- id는 `useId()`로 만든다(여러 인스턴스가 한 화면에 있다). 소비자가 `id`를 주면 그것을 쓴다.
- UI 기본 문구는 한국어(`empty = '일치하는 항목이 없습니다'`, `closeLabel = '닫기'`). 바꿀 수 있게 prop으로 연다.
- HTML 속성과 이름이 같은 prop(`onSelect`, `onChange`, `defaultValue`, `title`, `color`, `content`, `contextMenu` …)을 다른 타입으로 정의하면
  `Omit<React.HTMLAttributes<…>, 'onChange' | …>`에 넣는다. 빠뜨리면 TS2430(Tree가 `contextMenu`에서 걸렸다).
- jsdom·일부 환경에는 없는 DOM API는 선택적으로 부른다: `el.scrollIntoView?.({ block: 'nearest' })`(Tree·Suggestions·Command가 이렇게 한다).
- 외부 의존성을 새로 들이지 않는다. 이미 있는 것: `@base-ui/react`(ContextMenu·Navbar), `react-resizable-panels`, `chart.js`, `lucide-react`.
- 모션 훅(`src/react/motion/`)은 내부용이다 — 가져다 쓰되 `index.ts`로 공개하지 않는다.
- TypeScript strict + `noUnusedLocals/Parameters` + `noImplicitReturns`. 안 쓰는 import는 빌드를 깬다.

## 3. CSS 틀

```css
/* NEOWAVE Thing — 한 줄 설명
 *
 *   .nw-thing                 루트
 *     --sm | --md | --lg      크기
 *     --neutral | --accent    색 (로컬 변수 --_tone만 바꾼다)
 *     .nw-thing__item         button; [aria-pressed='true'] = 선택
 *
 * Motion: 무엇이 어떻게 움직이는지 (진입·선택·퇴장), reduced에서 무엇이 남는지.
 */
@layer components {
  .nw-thing {
    --_tone: var(--nw-ink);
    display: inline-flex;
    gap: 0.25rem;
    padding: 0.25rem;
    border: var(--nw-border-width) solid var(--nw-line);
    border-radius: var(--nw-radius-box);
    background: var(--nw-card);
    font-size: var(--nw-text-sm);
  }

  .nw-thing--accent {
    --_tone: var(--nw-selected);
  }

  .nw-thing--sm { min-height: var(--nw-control-sm); font-size: var(--nw-control-fs-sm); }
  .nw-thing--md { min-height: var(--nw-control-md); }
  .nw-thing--lg { min-height: var(--nw-control-lg); font-size: var(--nw-control-fs-lg); }

  .nw-thing__item {
    border-radius: var(--nw-radius-item);
    color: var(--nw-ink-muted);
    transition:
      color var(--nw-transition-fast),
      scale var(--nw-spring-press);
  }

  .nw-thing__item[aria-pressed='true'] {
    color: var(--nw-selected-strong);
  }

  .nw-thing__item:active:not(:disabled) {
    scale: var(--nw-scale-press);
  }

  .nw-thing__item:focus-visible {
    outline: var(--nw-focus-width) solid var(--nw-focus-color);
    outline-offset: var(--nw-focus-offset);
  }

  @media (hover: hover) and (pointer: fine) {
    .nw-thing__item:hover:not(:disabled, [aria-pressed='true']) {
      color: var(--nw-ink);
    }
  }

  @media (forced-colors: active) {
    .nw-thing__item[aria-pressed='true'] {
      outline: 1px solid Highlight;
    }
  }
}
```

- 파일 머리 주석에 **구조(클래스 지도)와 모션**을 적는다. 다음 사람이 CSS만 보고 컴포넌트를 이해한다.
- **자기 블록 클래스만 정의한다**(`nw-<kebab>`, `nw-<kebab>__*`, `nw-<kebab>--*`). 다른 컴포넌트의 클래스를 맨몸으로 다시 정의하지 않는다.
- 컴포넌트 CSS는 모두 같은 레이어라 **특이성이 같으면 `index.css`에서 나중에 import된 파일이 이긴다.** 다른 컴포넌트를 안에 품을 때
  (예: Command 안의 `nw-input`, ContextMenu 트리거 안의 트리 항목) 자기 블록을 앞에 붙인 두 클래스로 이긴다:
  `.nw-command .nw-command__input { … }`. `!important`는 쓰지 않는다(`.nw-input`의 20rem 폭이 새어 든 사례가 있었다).
- hover: **움직임이 있는 hover**(scale·translate·들림 그림자)는 반드시 `@media (hover: hover) and (pointer: fine)` 안.
  색·배경만 바꾸는 hover는 밖에 둬도 된다(core 대부분이 그렇다).
- `@property`와 `@keyframes`만 레이어 밖에 둘 수 있다. `@property` 이름은 `--_<component>-<name>`.
- 값은 전부 `--nw-*` 토큰 → `references/styling.md`의 토큰표에서 이름을 고른다. 없는 이름을 지어내지 않는다(check.mjs가 잡는다).
- 테마마다 달라야 하는 값이 생기면 `tokens.css`에 **역할 토큰**을 추가하고(기본값 = 지금 값) 컴포넌트는 그 토큰을 쓴다.
- 팝업 표면이면 팝업 토큰 묶음을 그대로 쓴다(styling.md "표면" 참고). 선택된 항목은 `--nw-selected-soft` 배경 + `--nw-selected-strong` 글자.

## 4. 스토리 틀

스토리 파일이 갤러리 상세 페이지(`#/c/<kebab>`, PAGE ID `NW-C-<KEBAB>`)와 Storybook의 원본이다.
**`title`의 이름 부분이 그대로 주소와 PAGE ID가 된다**(케밥으로 바뀜). 그래서 이름 부분은 공백 없는 PascalName이고 다른 스토리와 겹치지 않아야 한다:
`'Data Input/NumberInput'` → `#/c/number-input`, `NW-C-NUMBER-INPUT`. `'Data Input/Number Input'`은 주소가 깨진다.

```tsx
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Thing, type ThingItem } from './Thing';

const ITEMS: ThingItem[] = [
  { key: 'day', label: '일' },
  { key: 'week', label: '주' },
  { key: 'month', label: '월' },
];

const meta: Meta<typeof Thing> = {
  title: 'Data Input/Thing', // 분류: Actions | Data Display | Data Input | Navigation | Feedback | Layout | Mockup | Effects | Extras
  component: Thing,
  parameters: {
    layout: 'centered',
    gallery: {
      description: '한두 문장 설명. 갤러리 상세 페이지 맨 위에 나온다. 키보드 동작도 한 줄.',
      cssClass: 'nw-thing',
      props: [
        { name: 'items', type: 'ThingItem[]' },
        { name: 'value', type: 'string' },
        { name: 'size', type: 'sm | md | lg', defaultValue: 'md' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 기본 — 스토리 JSDoc이 갤러리 예제 제목 아래 설명이 된다 */
export const Default: Story = {
  render: () => {
    const [value, setValue] = useState('week');
    return <Thing items={ITEMS} value={value} onChange={setValue} />;
  },
};

/** 크기 */
export const Sizes: Story = {
  render: () => (
    <div className="ex-stack">
      <Thing items={ITEMS} size="sm" defaultValue="day" />
      <Thing items={ITEMS} size="lg" defaultValue="day" />
    </div>
  ),
};
```

- 예제의 배치는 `examples.css`의 `ex-*` 클래스(`ex-row`, `ex-stack`, `ex-grid`, `ex-caption`)나 인라인 style. 패키지 API가 아니다.
- 실제로 조작되는 예제를 만든다(상태를 `useState`로). 갤러리 카드에는 **첫 스토리**가 미리보기로 뜬다.
- 데모 데이터는 한국어, 실제 사람·회사 이름처럼 보이는 가짜 값.
- 스토리에서 다른 컴포넌트를 쓸 때 실제 파일에서 import한다(`Textarea`는 `./Input`, `Avatar`는 `initials` prop 등 — 타입을 확인).

## 5. 테스트 틀

Vitest + jsdom + Testing Library. `tests/setup.ts`가 ResizeObserver 대역과 cleanup을 한다.

```tsx
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Thing } from '../src/react/Thing';

const ITEMS = [
  { key: 'a', label: '가' },
  { key: 'b', label: '나', disabled: true },
];

describe('Thing', () => {
  it('고른 항목에 aria-pressed를 단다', () => {
    render(<Thing items={ITEMS} defaultValue="a" />);
    expect(screen.getByRole('button', { name: '가' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('누르면 onChange, 고를 수 없는 항목은 무시', () => {
    const onChange = vi.fn();
    render(<Thing items={ITEMS} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: '가' }));
    expect(onChange).toHaveBeenCalledWith('a');
    fireEvent.click(screen.getByRole('button', { name: '나' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
```

jsdom에는 `scrollIntoView`·레이아웃 크기가 없다(컴포넌트는 `?.()`로 부른다). 이벤트 밖에서 `el.focus()`나 상태를 바꾸는 호출은 `act(() => …)`로 감싼다.

무엇을 테스트하나: 역할·이름·ARIA 연결(`aria-controls`, `aria-activedescendant`), 키보드(화살표 순환, 비활성 건너뛰기, Home/End, Enter/Escape),
제어·비제어, 기본 동작을 막았는지(`event.defaultPrevented`), 한글 조합 중 무시, 빈 상태, 수정자 클래스.
실행: `npm test --workspace=packages/neowave` (한 파일만: `npx vitest run tests/Thing.test.tsx` — `packages/neowave`에서).

## 6. 아이콘

`<Icon name="house" size={16} />`. 이름은 `src/react/icon-registry.ts`의 `ICONS` 키(Lucide의 케밥 이름)만 된다.
없으면 그 파일에 Lucide 정적 import와 `'kebab-name': PascalName` 항목을 함께 추가한다(정적 import라 안 쓰는 아이콘은 번들에 안 들어간다).
장식 아이콘은 자동으로 `aria-hidden`; 아이콘만 있는 버튼은 버튼에 `aria-label`.
선 굵기는 테마의 `--nw-icon-stroke`를 따르므로 `strokeWidth`를 주지 않는다.

## 7. 상호작용 패턴

같은 문제를 이미 푼 컴포넌트가 있다. 새로 짜기 전에 그 파일을 본다.

| 패턴 | 참고 | 핵심 |
|---|---|---|
| 필드에 포커스를 둔 채 목록 고르기(자동완성·멘션·명령) | `Suggestions`, `Command` | 필드에 `aria-controls`·`aria-activedescendant`·`aria-autocomplete="list"`, 목록은 `role=listbox`, 항목 id = `${listId}-${key}`, 목록의 `mousedown`에서 `preventDefault`(필드 포커스·캐럿 유지), 활성 항목 `scrollIntoView({block:'nearest'})` |
| 로빙 포커스(한 탭 정지, 화살표로 이동) | `Tree`, `Tabs` | 활성 항목만 `tabIndex=0`, 나머지 `-1`. 화살표·Home·End·글자 입력 이동, 비활성 건너뛰기, 끝에서 순환 여부를 문서화 |
| 미끄러지는 선택 배경 | `Highlight`(`mode="active"`/`"hover"`), 내부 `useActiveIndicator` | 활성 표시를 ARIA 속성으로 두면 Highlight가 알아서 다시 잰다 |
| 열고 닫히는 팝업 | `Dropdown`, `DatePicker` | 화면 가장자리 보정은 `usePopupBounds`, 진입은 `@starting-style`, 퇴장은 즉시 |
| 모달·서랍 | `Modal`(네이티브 `<dialog>` + `showModal()`), `Drawer` | 포커스 트랩·Escape·포커스 복귀를 브라우저/컴포넌트가 한다. 직접 짜지 않는다 |
| 언마운트 전 퇴장 애니메이션 | `usePresence` | `presenceProps`를 루트에, `data-starting-style`/`data-ending-style` |
| 우클릭 메뉴 | `ContextMenu`(Base UI) | 같은 작업을 버튼으로도 할 수 있게 둔다 |
| 입력 필드 껍데기 | `Input`(`input.css`) | 위 §2의 필드형 규칙. 테두리·hover·`:focus-within`·disabled·`aria-invalid` 모양을 input.css에서 가져온다 |
| 숫자 올리기·내리기(spinbutton) | `NumberInput` | 필드에 `role="spinbutton"` `aria-valuenow/min/max`, ↑↓ step · PageUp/Down ×10 · Home/End, −/+ 버튼은 `tabIndex={-1}` + `aria-controls`(필드가 한 탭 정지), Enter는 폼 제출에 맡긴다. 입력 중인 글자는 따로 쥐었다가 Enter·blur에 범위로 맞춰 확정 |

키보드 처리에서 자주 틀리는 것:
- **한글 조합 중**에는 Enter·화살표를 가로채지 않는다: `if (event.nativeEvent.isComposing || event.keyCode === 229) return;`
- Escape로 목록만 닫을 때 `stopPropagation()` — 바깥 Modal/Drawer까지 닫히지 않게.
- React `onSelect`(textarea/input)는 같은 keydown 안에서도 불린다. Escape로 닫은 목록을 onSelect 핸들러가 다시 열지 않게,
  "이미 열려 있을 때만 갱신" 같은 인자를 둔다.
- 처리한 키는 `preventDefault()`, 처리하지 않은 키는 그대로 흘려보낸다(줄바꿈·보내기는 필드가 한다).
- 목록이 걸러져 활성 순서가 범위를 벗어나면 Enter가 필드로 새지 않게 첫 항목으로 옮긴다.

### 모션은 어디까지
"모든 컴포넌트에 모션"은 **상태가 바뀔 때 튀지 않게** 하라는 뜻이다. 새 효과를 지어낼 필요는 없다.
필드·버튼 같은 기본 컨트롤은 색·테두리 transition(`--nw-transition-fast`), 누름 스프링(`scale: var(--nw-scale-press)`), 포커스 링이면 충분하다.
팝업·목록·패널처럼 나타나고 사라지는 것은 진입(`@starting-style`)과 선택 배경 미끄러짐까지. 작은 아이콘 버튼의 0.97 누름이 거의 안 보이는 것은 괜찮다.

## 8. 기존 컴포넌트를 고칠 때

- 한 화면에서 이상해 보여도 그 화면 CSS로 덮지 않는다. **core에 prop/변형을 추가**(+ 스토리 + 테스트)하고 같은 패턴을 쓰는 모든 곳을 옮긴다.
  먼저 `grep -rn "nw-<kebab>\|<Name" apps/gallery/src`로 사용처를 찾는다.
- 기본값은 지금 동작 그대로 둔다(기존 사용처가 바뀌지 않게). 바뀌는 것은 새 prop을 준 곳뿐.
- 새 core 컴포넌트가 갤러리에서 손으로 만든 복사본을 대신할 수 있으면(`grep`으로 찾는다 — 예: Cart·Product·Storefront에 따로 있던 수량 스테퍼를 `NumberInput`으로 옮겼다)
  **같은 작업 안에서** 옮긴다. 커밋은 나눈다: core 컴포넌트 먼저, 갤러리 이전은 다음 커밋. 범위가 너무 크면 사용자에게 알리고 후속으로 남긴다.
- 공용 CSS·토큰을 바꾸면 영향 범위가 넓다 → `references/verification.md`의 "넓은 변경" 절차.
