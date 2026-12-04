/**
 * 문서(또는 아무 요소)에 스타일 테마·모드·브랜드 색을 적고, 저장하고, 다시 읽는다.
 *
 *   data-nw-theme  = 'neowave' | 'swiss' | …       스타일
 *   data-nw-mode   = 'light' | 'dark' | 'system'   color-scheme
 *   data-nw-brand  = 프리셋 id | 'custom'           + style="--nw-brand: #…" (custom일 때)
 *
 * 하위 호환을 위해 `data-theme="neowave-light|neowave-dark"`(예전 모드 속성)도 함께 적는다.
 * DOM이 없는 환경(SSR)에서는 아무것도 하지 않는다.
 */
import { BRAND_PRESETS, DEFAULT_STYLE_THEME, NEOWAVE_STYLE_THEMES, findBrandPreset, findStyleTheme } from './registry';
import { THEME_CHANGE_EVENT } from './observeTheme';

export type NeowaveMode = 'light' | 'dark' | 'system';

export interface NeowaveAppearance {
  /** 스타일 테마 id (`NEOWAVE_STYLE_THEMES`) */
  theme: string;
  /** 밝기 모드 */
  mode: NeowaveMode;
  /** 브랜드 색: 프리셋 id(`BRAND_PRESETS`) 또는 `#rrggbb`. null이면 스타일의 기본 프라이머리 */
  brand: string | null;
}

export const DEFAULT_APPEARANCE: NeowaveAppearance = { theme: DEFAULT_STYLE_THEME, mode: 'light', brand: null };

/** 저장 키. 값은 JSON `{theme, mode, brand}` */
export const APPEARANCE_STORAGE_KEY = 'neowave-appearance';
/** 예전 저장 키: ThemeController(`neowave-light|dark`), 갤러리(`light|dark`) */
const LEGACY_KEYS = ['neowave-theme', 'nw-appearance'] as const;

// 테마가 바뀌면 대상 요소에서 THEME_CHANGE_EVENT('nw-themechange')가 버블링된다.
// 정의는 observeTheme.ts 한 곳에 있다(차트처럼 색을 다시 읽는 쪽이 그 이벤트를 듣는다).
export { THEME_CHANGE_EVENT };

const MODES: readonly NeowaveMode[] = ['light', 'dark', 'system'];
const hasDom = () => typeof document !== 'undefined';

/** 브랜드 hex는 `#rgb` 또는 `#rrggbb`만 받는다(themeScript와 같은 규칙. `#` 없는 값은 CSS에서 무효가 된다). */
const BRAND_HEX = /^#(?:[0-9a-f]{3}){1,2}$/i;

/** 알 수 없는 값은 기본값으로 바꾼다. 저장소·URL처럼 믿을 수 없는 입력을 거른다. 문자열이 아니면 버린다. */
export function normalizeAppearance(input: Partial<NeowaveAppearance> | null | undefined): NeowaveAppearance {
  const text = (v: unknown) => (typeof v === 'string' ? v : undefined);
  const theme = findStyleTheme(text(input?.theme))?.id ?? DEFAULT_APPEARANCE.theme;
  const rawMode = text(input?.mode);
  const mode = MODES.includes(rawMode as NeowaveMode) ? (rawMode as NeowaveMode) : DEFAULT_APPEARANCE.mode;
  const rawBrand = text(input?.brand);
  const brand = rawBrand && (findBrandPreset(rawBrand) || BRAND_HEX.test(rawBrand)) ? rawBrand.toLowerCase() : null;
  return { theme, mode, brand };
}

/** `system`이면 지금 OS 설정으로 푼다. */
export function resolveMode(mode: NeowaveMode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** 요소에 적힌 현재 값. 아무것도 없으면 기본값. 예전 `data-theme`만 있으면 그것을 모드로 읽는다. */
export function readAppearance(target?: HTMLElement): NeowaveAppearance {
  if (!hasDom()) return DEFAULT_APPEARANCE;
  const el = target ?? document.documentElement;
  const legacy = el.getAttribute('data-theme');
  const brandAttr = el.getAttribute('data-nw-brand');
  const brand = brandAttr === 'custom' ? el.style.getPropertyValue('--nw-brand').trim() || null : brandAttr;
  return normalizeAppearance({
    theme: el.getAttribute('data-nw-theme') ?? undefined,
    mode: (el.getAttribute('data-nw-mode') as NeowaveMode | null) ?? (legacy === 'neowave-dark' ? 'dark' : legacy === 'neowave-light' ? 'light' : undefined),
    brand,
  });
}

/** 요소가 속한 창의 이벤트 생성자로 만든다(iframe 안 요소에 부모 창에서 적을 때도 그 창의 이벤트가 되게). */
function themeChangeEvent(el: Element, detail?: NeowaveAppearance): Event {
  const View = (el.ownerDocument.defaultView ?? window) as typeof window;
  return new View.CustomEvent(THEME_CHANGE_EVENT, { bubbles: true, detail });
}

/**
 * 테마의 웹폰트 스타일시트를 한 번만 `<head>`에 넣는다. `doc`을 주면 그 문서에(iframe 미리보기 등).
 * 글꼴이 늦게 오면 글자 폭이 바뀌므로, 다 받은 뒤 그 문서에서 `nw-themechange`를 쏜다.
 */
export function loadThemeFonts(theme: string, doc?: Document): void {
  if (!doc && !hasDom()) return;
  const d = doc ?? document;
  const loaded = new Set([...d.head.querySelectorAll('link[data-nw-font]')].map((link) => link.getAttribute('href')));
  for (const href of findStyleTheme(theme)?.fonts ?? []) {
    if (loaded.has(href)) continue;
    const link = d.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.setAttribute('data-nw-font', theme);
    link.addEventListener('load', () => d.documentElement.dispatchEvent(themeChangeEvent(d.documentElement)));
    d.head.appendChild(link);
  }
}

const watched = new WeakSet<Document>();

/**
 * `system` 모드에서 OS 설정이 바뀌면 예전 `data-theme` 별칭(neowave-light|dark)을 다시 맞춘다.
 * 문서마다 한 번만 듣는다. 앱 고유 `data-theme`은 건드리지 않는다.
 */
export function watchSystemMode(doc: Document): void {
  const view = doc.defaultView;
  if (watched.has(doc) || !view?.matchMedia) return;
  watched.add(doc);
  view.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (event) => {
    doc.querySelectorAll<HTMLElement>('[data-nw-mode="system"]').forEach((el) => {
      // 우리가 적은 별칭(neowave-*)만 고친다. 비어 있으면 legacyAttribute: false로 적은 요소라 그대로 둔다
      const legacy = el.getAttribute('data-theme');
      if (legacy?.startsWith('neowave-')) el.setAttribute('data-theme', event.matches ? 'neowave-dark' : 'neowave-light');
    });
  });
}

export interface ApplyAppearanceOptions {
  /** 적을 요소. 기본은 `<html>`. 다른 문서(iframe)의 요소도 된다 — 글꼴은 그 문서에 넣는다 */
  target?: HTMLElement;
  /** 저장 키. `null`이면 저장하지 않는다. 기본 `APPEARANCE_STORAGE_KEY` */
  storageKey?: string | null;
  /**
   * 예전 `data-theme` 모드 속성(`neowave-light|dark`)도 적는다. 기본 true.
   * 요소에 이미 다른 값(`data-theme="cupcake"` 같은 앱 고유 테마)이 있으면 true여도 건드리지 않는다.
   */
  legacyAttribute?: boolean;
  /** 테마 웹폰트를 불러온다. 기본 true */
  loadFonts?: boolean;
}

/**
 * 값을 요소에 적는다. 일부만 주면(또는 `undefined`인 필드는) 지금 값을 유지한다. 브랜드를 지우려면 `brand: null`.
 * 실제로 적은 값을 돌려준다. 바뀐 것이 있으면 `nw-themechange` 이벤트를 쏜다.
 */
export function applyAppearance(
  next: Partial<NeowaveAppearance>,
  { target, storageKey = APPEARANCE_STORAGE_KEY, legacyAttribute = true, loadFonts = true }: ApplyAppearanceOptions = {},
): NeowaveAppearance {
  if (!hasDom()) return normalizeAppearance(next);
  const el = target ?? document.documentElement;
  const current = readAppearance(el);
  const value = normalizeAppearance({
    theme: next.theme ?? current.theme,
    mode: next.mode ?? current.mode,
    brand: next.brand === undefined ? current.brand : next.brand,
  });

  const set = (name: string, v: string | null) => {
    if (v === null) el.removeAttribute(name);
    else if (el.getAttribute(name) !== v) el.setAttribute(name, v);
  };
  set('data-nw-theme', value.theme);
  set('data-nw-mode', value.mode);
  const legacy = el.getAttribute('data-theme');
  if (legacyAttribute && (legacy === null || legacy.startsWith('neowave-'))) set('data-theme', `neowave-${resolveMode(value.mode)}`);

  if (next.brand === undefined) {
    // 브랜드를 주지 않았으면 손대지 않는다 — 읽을 수 없는 손수 적은 브랜드(rgb() 같은)를 지우지 않게
  } else if (!value.brand) {
    set('data-nw-brand', null);
    el.style.removeProperty('--nw-brand');
  } else if (findBrandPreset(value.brand)) {
    set('data-nw-brand', value.brand);
    el.style.removeProperty('--nw-brand');
  } else {
    set('data-nw-brand', 'custom');
    el.style.setProperty('--nw-brand', value.brand);
  }

  if (value.mode === 'system' && legacyAttribute) watchSystemMode(el.ownerDocument);
  if (loadFonts) loadThemeFonts(value.theme, el.ownerDocument);
  if (storageKey) writeStoredAppearance(value, storageKey);
  if (value.theme !== current.theme || value.mode !== current.mode || value.brand !== current.brand) {
    el.dispatchEvent(themeChangeEvent(el, value));
  }
  return value;
}

/** 저장된 값. 새 키가 없으면 예전 키의 모드를 옮겨 온다. 저장소를 막은 브라우저에서는 null. */
export function readStoredAppearance(storageKey: string = APPEARANCE_STORAGE_KEY): NeowaveAppearance | null {
  try {
    const stored = storedObject(localStorage.getItem(storageKey));
    if (stored) return normalizeAppearance(stored as Partial<NeowaveAppearance>);
    for (const key of LEGACY_KEYS) {
      const legacy = localStorage.getItem(key);
      if (legacy === 'dark' || legacy === 'neowave-dark') return { ...DEFAULT_APPEARANCE, mode: 'dark' };
      if (legacy === 'light' || legacy === 'neowave-light') return { ...DEFAULT_APPEARANCE, mode: 'light' };
    }
  } catch {
    // 저장소 접근이 막혔거나 JSON이 깨졌다 — 기본값으로
  }
  return null;
}

/**
 * 저장된 원문이 일반 객체일 때만 그 객체. 깨진 JSON·문자열·숫자·null·배열(손댄 저장소)은 null —
 * 없는 것으로 보고 예전 키로 넘어간다. themeScript와 같은 규칙.
 */
function storedObject(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * 저장된 객체에 일부만 덮어쓴다. 저장된 객체가 없으면 `patch`만 적는다 — 고르지 않은 필드를 기본값으로 채워 저장하면
 * 나중에 바뀐 themeScript 기본값이 먹히지 않는다. ThemeController의 모드 축이 쓴다.
 */
export function patchStoredAppearance(patch: Partial<NeowaveAppearance>, storageKey: string = APPEARANCE_STORAGE_KEY): void {
  try {
    writeStoredAppearance({ ...storedObject(localStorage.getItem(storageKey)), ...patch }, storageKey);
  } catch {
    // 저장소 접근이 막혔다 — 무시
  }
}

/** 일부만 저장하면 빠진 필드는 다음 로드에서 themeScript의 기본값을 따른다. */
export function writeStoredAppearance(value: Partial<NeowaveAppearance>, storageKey: string = APPEARANCE_STORAGE_KEY): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // 저장 실패는 무시한다 — 화면 전환에는 영향이 없다
  }
}

/** 고르개용: 등록된 스타일 id와 브랜드 프리셋 id */
export const STYLE_THEME_IDS = NEOWAVE_STYLE_THEMES.map((t) => t.id);
export const BRAND_PRESET_IDS = BRAND_PRESETS.map((p) => p.id);
