# 갤러리 모듈 만들기 (`apps/gallery/src/modules`)

모듈은 **카드 한 장 크기의, 실제로 동작하는 기능 하나**다(로그인 폼, 주문 목록, FAQ, 알림 설정 …).
`#/modules` 그리드에 분류별로 놓이고, 각 모듈은 `NW-M-<ID>` 페이지 ID를 갖는다(`#/modules?module=NW-M-FAQ`).
**core 컴포넌트만으로 조립**하고, 페이지(레이아웃)가 다시 모듈을 조립한다.
가까운 예: `FaqModule`(검색·탭·아코디언), `ApiKeysModule`·`SessionsModule`(목록 + 만들기·폐기 + 확인 Modal), `DangerZoneModule`.

## 목차
1. 파일과 등록
2. TSX 틀
3. CSS 틀과 공용 module-* 클래스
4. 동작 기준
5. 페이지가 조립할 수 있게 (props)

---

## 1. 파일과 등록

`<id>`는 케밥(`invite-links`), `<Name>`은 파스칼(`InviteLinks`).

| 할 일 | 위치 |
|---|---|
| 컴포넌트 | `modules/<Name>Module.tsx` — `export function <Name>Module(props)` |
| 스타일 | `modules/<id>.css` — TSX 맨 위에서 `import './<id>.css';` |
| 샘플 데이터(길면) | `modules/<id>Data.ts` |
| 목록 | `modules/catalog.ts`의 `moduleCatalog`에 항목 하나(같은 분류의 마지막 항목 뒤) |
| 화면 연결 | `pages/Modules.tsx`: `import { <Name>Module } from '../modules/<Name>Module';` + `components` 맵에 `'<id>': <Name>Module` |

`catalog.ts` 항목:
```ts
{
  id: 'invite-links',                   // 케밥, 고유
  pageId: 'NW-M-INVITE-LINKS',          // NW-M- + id 대문자
  title: '초대 링크',                     // 카드 제목 (한국어, 짧게)
  description: '역할과 만료를 정해 초대 링크를 만들고 관리하세요.', // 한 문장, "-하세요." 말투
  category: '관리자',                    // moduleCategories 중 하나
  icon: 'link',                         // IconName — icon-registry.ts에 없으면 거기 먼저 추가(component.md §6)
  components: ['List', 'Join', 'Button', 'Badge', 'Modal', 'Toast', 'Icon'], // 화면에 보이는 core 컴포넌트(간접으로 쓰는 Toast·Icon 포함, Card는 자동)
  source: 'InviteLinksModule.tsx',
  wide: true,                           // 두 칸 차지 — 표·차트처럼 넓은 것만
},
```
분류(`moduleCategories`): 대시보드 · 업무 관리 · 폼 & 설정 · 커머스 · 커뮤니케이션 · 콘텐츠 · 인증 & 계정 · 관리자 · AI 어시스턴트 · 마케팅 · 소셜 & 미디어.
새 분류가 필요하면 그 배열 끝에 더한다.

`ModuleFrame`이 바깥 Card, 아이콘+제목, 설명, "사용한 컴포넌트" 링크, PAGE ID 복사 버튼을 그린다.
**모듈은 내용만 그린다**(자기 Card로 한 번 더 감싸지 않는다).

끝나면 `node .claude/skills/neowave-design/scripts/check.mjs module <id>`.

## 2. TSX 틀

아래 이름(`Example…`)은 자리표시다. 실제로 쓰는 import만 남긴다 — `noUnusedLocals`가 안 쓰는 import를 빌드 오류로 만든다.

```tsx
import './example.css';
import { useState } from 'react';
import { Badge, Button, EmptyState, List } from '@neowave/core';
import { newId } from '../shared/ids';
import { LiveRegion, useAnnouncer } from '../shared/announce';

export interface ExampleItem {
  id: string;
  name: string;
  revoked: boolean;
}

export interface ExampleModuleProps {
  /** 처음 보여 줄 항목 (기본: 데모 데이터). []를 주면 빈 상태부터 */
  initialItems?: ExampleItem[];
  /** 만들었을 때 — 페이지가 자기 상태와 잇는다 */
  onCreate?: (item: ExampleItem) => void;
}

const DEMO: ExampleItem[] = [{ id: 'e1', name: '디자인 팀', revoked: false }];

export function ExampleModule({ initialItems = DEMO, onCreate }: ExampleModuleProps) {
  const [items, setItems] = useState(initialItems);
  const [pending, setPending] = useState(false);
  const [announcement, announce] = useAnnouncer();

  const create = () => {
    setPending(true);
    // 서버 대신 짧은 가짜 지연 — 진행 중 상태를 보여 주려고
    window.setTimeout(() => {
      const item = { id: newId('example'), name: '새 항목', revoked: false };
      setItems((list) => [item, ...list]);
      setPending(false);
      onCreate?.(item);
      announce('새 항목을 만들었습니다.');
    }, 500);
  };

  return (
    <div className="example">
      <Button color="primary" size="sm" loading={pending} onClick={create}>
        만들기
      </Button>
      {items.length ? (
        <List>{/* 항목들 */}</List>
      ) : (
        <EmptyState size="sm" variant="dashed" title="아직 항목이 없습니다" description="‘만들기’로 첫 항목을 추가해 보세요." />
      )}
      <Badge size="sm">{items.length}</Badge>
      <LiveRegion message={announcement} />
    </div>
  );
}
```

## 3. CSS 틀과 공용 module-* 클래스

```css
/* 초대 링크 (InviteLinksModule) — 모든 규칙은 .invite-links… 클래스 아래, 토큰만.
 *
 * Motion
 * - 새 링크 행이 떠오르며 들어온다(nw-rise-in), 복사 확인 체크가 튄다(nw-pop, --nw-spring-bounce).
 * - core에서 오는 것: Modal 진입, Badge pop, Join 선택 배경.
 * Reduced motion: 거리·scale이 × --nw-motion(0) — 모두 페이드만.
 */
.invite-links {
  container: invite-links / inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  min-width: 0;
}
.invite-links-row-new {
  animation: nw-rise-in var(--nw-transition-base) both;
}
@container invite-links (max-width: 420px) {
  .invite-links-actions { flex-direction: column; align-items: stretch; }
}
```

- 머리 주석은 한국어·영어 어느 쪽이든 된다. 무엇이 움직이는지(Motion)와 reduced에서 무엇이 남는지는 꼭 쓴다. `owner:` 표시는 필요 없다.
- 자기 클래스는 전부 `<id>` 또는 `<id>-…`. 갤러리 셸(`src/styles.css`)·다른 모듈과 이름이 겹치면 엉뚱한 화면이 깨진다.
- **공용 `module-*` 클래스**(`modules/modules.css`)는 TSX에서 그대로 쓴다 — 모듈들이 함께 쓰는 배치다:
  `module-row`(가로 줄), `module-stack`(세로 쌓기), `module-form`, `module-field`, `module-inline-fields`, `module-fill`(남는 폭),
  `module-muted`(보조 글자), `module-small`(작은 글자), `module-note`, `module-placeholder`. 빈 상태·완료 화면은 core `EmptyState`.
  그 밖의 `module-*`(inbox·kanban·emoji…)는 특정 모듈 것이니 가져다 쓰지 않는다. 자기 CSS에서 `module-*`를 다시 정의하지 않는다.
- core 클래스(`.nw-*`)를 건드리는 것은 **배치(자리·간격·폭)만**. 색·라운드·모양을 바꾸고 싶으면 core에 옵션을 추가한다.
  core 컴포넌트의 자식 모드가 BEM 클래스를 직접 쓰라고 하면(예: `List`의 children 모드 `nw-list__row`·`nw-list__grow`) TSX에서 그 클래스를 쓴다 — 컴포넌트 JSDoc이 정한다.
- `.x dd span`처럼 넓은 셀렉터는 안쪽의 CountingNumber·SlidingNumber까지 닿는다 → 단위·숫자에 자기 클래스를 준다.
- `List` 행의 자식을 `display: none`으로 숨기면 List의 열 계산(`:has(> .nw-list__grow:nth-child(n))`)이 어긋난다. 숨길 칸은 렌더링하지 않는다.

## 4. 동작 기준

모듈은 스크린샷용 목업이 아니라 **조작해서 끝까지 되는 데모**다.
- 상태가 실제로 바뀐다: 추가·삭제·필터·정렬·검색·저장. 데이터는 메모리에만, 서버로 아무것도 보내지 않는다(실제 계정·결제·메일 없음).
- **진행 중**: 400~800ms 가짜 지연 + `Button loading`. **빈 상태**(`EmptyState`): 데모 안에서 조작으로 도달할 수 있어야 한다(지우기 등). 그럴 수 없으면 `initial…=[]`로 볼 수 있게.
  **오류·검증**: `aria-invalid` + `aria-describedby`, 첫 오류 필드에 포커스.
- 버튼 색: 확인·저장·만들기 `color="primary"`, **삭제·폐기·해지 같은 파괴적 확인은 `color="error"`**, 취소·닫기 `variant="surface"`.
  되돌릴 수 없는 일은 Modal로 확인한다(`notify` 토스트에는 되돌리기 버튼이 없다). core `Button`은 기본 `type="button"`이라 폼 안에서도 제출하지 않는다(제출 버튼만 `type="submit"`).
- 키보드만으로 모두 된다. 아이콘 버튼에 `aria-label`. 바뀐 결과는 `useAnnouncer` + `<LiveRegion>`으로 알린다.
- **포커스를 잃지 않게**: 누른 버튼이 사라지는 동작(폐기·삭제·Modal 확인 뒤 원래 버튼이 없어짐)에서는 다음 자연스러운 요소(다음 행의 버튼, 없으면 목록 제목이나 만들기 버튼)로 포커스를 옮긴다.
- 고르기 묶음(`Join segmented`)에 보이는 이름표를 달 때: 이름표 `<span id=…>` + Join에 `role="group"` `aria-labelledby`(이름표가 없으면 `aria-label`). 각 버튼은 `aria-pressed`.
- 문구는 한국어 존댓말, 짧게. 숫자·날짜·돈·용량은 `shared/format`·`shared/time`으로. `relativeTime`은 **지난 시각만** 다룬다(미래는 "방금 전"이 된다) — 만료 같은 미래 시각은 `shortDate`/`dateTime`으로 "… 만료".
- 공용 헬퍼(`shared/*`)를 쓴다 — 목록은 `references/inventory.md`.
- 넓이는 카드 한 칸(좁음)부터 `wide` 두 칸까지 → `@container`로 좁을 때를 먼저 확인한다.

## 5. 페이지가 조립할 수 있게 (props)

사용자가 정한 구조: **컴포넌트 → 모듈 → 페이지**. 페이지는 모듈을 조립해서 만든다.
그래서 새 모듈은 처음부터 props를 받는다: 데이터(`initial…`/`items`), 핸들러(`onCreate`, `onChange`), 문구(`title` 등).
**기본값 = 지금 데모**라서 모듈 그리드에서는 props 없이 그대로 동작한다. props 인터페이스는 `export`한다.

기존 모듈 대부분은 아직 props가 없다. 페이지가 그 모듈의 구역을 필요로 하면 **복사하지 말고** 그 모듈에 props를 추가한다
(기본값을 지금 값으로 두어 모듈 그리드가 바뀌지 않게).
