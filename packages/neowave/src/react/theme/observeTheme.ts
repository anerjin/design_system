/**
 * 테마가 바뀌면 알려 준다 — JS로 토큰 색을 읽어 그리는 컴포넌트(Chart 등)가 다시 읽을 때를 안다.
 *
 * 바뀌는 길은 넷이다.
 * 1. `el`과 그 조상의 범위 속성: `data-nw-theme`·`data-nw-mode`·`data-nw-brand`·`data-nw-palette`·
 *    `data-nw-motion`·별칭 `data-theme`, 그리고 `style`(`--nw-brand` 등 인라인 토큰)·`class`.
 * 2. OS 설정: `prefers-color-scheme`(mode=system), `prefers-contrast`.
 * 3. `nw-themechange` 이벤트: 속성은 그대로인데 색이 바뀌는 경우(테마 CSS가 늦게 로드됨 등).
 *    `applyTheme`이 내보낸다. 어느 노드에서 보내든(버블 여부와 상관없이) 잡도록 window 캡처 단계에서 듣는다.
 * 같은 틱에 여러 번 바뀌어도 콜백은 한 번만 부른다.
 *
 * `style`·`class` 변경은 테마와 상관없이도 잦다(포인터를 따라가는 인라인 변수 등). 그래서 콜백은 "다시 읽어 볼 때"라는
 * 신호일 뿐이다. 값싼 키로 바뀌었는지 먼저 비교하고, 바뀌었을 때만 다시 그린다. 키로는 토큰의 계산된 문자열
 * (`getPropertyValue` — `var()`가 풀려 브랜드 변경이 드러난다)과 `colorScheme`(모드 — `light-dark()`는 문자열로 안 풀린다)을 쓴다.
 *
 * @returns 관찰을 멈추는 함수
 */

/** 테마를 바꾼 쪽이 보내는 이벤트 이름 */
export const THEME_CHANGE_EVENT = 'nw-themechange';

/** 색 범위를 여는 속성들 (관찰 대상) */
export const THEME_ATTRIBUTES = [
  'data-nw-theme',
  'data-nw-mode',
  'data-nw-brand',
  'data-nw-palette',
  'data-nw-motion',
  'data-theme',
  'style',
  'class',
] as const;

const MEDIA_QUERIES = ['(prefers-color-scheme: dark)', '(prefers-contrast: more)'];

export function observeTheme(el: Element, callback: () => void): () => void {
  const view = el.ownerDocument.defaultView;
  if (!view) return () => {};

  let queued = false;
  let stopped = false;
  const notify = () => {
    if (queued || stopped) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (!stopped) callback();
    });
  };

  // 조상마다 속성만 본다(서브트리 전체를 보지 않는다 — 문서 어디서나 일어나는 class 변경에 깨지 않도록)
  const observer = new MutationObserver(notify);
  for (let node: Element | null = el; node; node = node.parentElement) {
    observer.observe(node, { attributes: true, attributeFilter: [...THEME_ATTRIBUTES] });
  }

  const media = MEDIA_QUERIES.map((q) => view.matchMedia?.(q)).filter((m): m is MediaQueryList => !!m);
  for (const m of media) m.addEventListener('change', notify);
  view.addEventListener(THEME_CHANGE_EVENT, notify, true);

  return () => {
    stopped = true;
    observer.disconnect();
    for (const m of media) m.removeEventListener('change', notify);
    view.removeEventListener(THEME_CHANGE_EVENT, notify, true);
  };
}
