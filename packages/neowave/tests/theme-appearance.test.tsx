import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  APPEARANCE_STORAGE_KEY,
  THEME_CHANGE_EVENT,
  applyAppearance,
  normalizeAppearance,
  patchStoredAppearance,
  readAppearance,
  readStoredAppearance,
} from '../src/react/theme/appearance';
import { themeScript } from '../src/react/theme/themeScript';
import { useAppearance } from '../src/react/theme/useAppearance';
import { BRAND_PRESETS, NEOWAVE_STYLE_THEMES } from '../src/react/theme/registry';

const root = document.documentElement;

afterEach(() => {
  localStorage.clear();
  for (const name of ['data-nw-theme', 'data-nw-mode', 'data-nw-brand', 'data-theme', 'style']) root.removeAttribute(name);
  document.head.querySelectorAll('link[data-nw-font]').forEach((link) => link.remove());
});

describe('normalizeAppearance — 믿을 수 없는 입력을 거른다', () => {
  it('모르는 테마·모드·브랜드는 기본값', () => {
    expect(normalizeAppearance({ theme: 'nope', mode: 'dim' as never, brand: 'url(javascript:x)' })).toEqual({
      theme: 'neowave',
      mode: 'light',
      brand: null,
    });
  });

  it('프리셋 id와 hex 색은 통과한다', () => {
    expect(normalizeAppearance({ brand: 'blue' }).brand).toBe('blue');
    expect(normalizeAppearance({ brand: '#E30613' }).brand).toBe('#e30613');
  });
});

describe('normalizeAppearance — 리뷰 회귀', () => {
  it('# 없는 hex와 문자열이 아닌 값은 버린다(themeScript와 같은 규칙)', () => {
    expect(normalizeAppearance({ brand: 'e30613' }).brand).toBeNull();
    expect(normalizeAppearance({ brand: 1 as never, theme: ['swiss'] as never }).brand).toBeNull();
    expect(normalizeAppearance({ theme: ['swiss'] as never }).theme).toBe('neowave');
  });
});

describe('applyAppearance', () => {
  it('세 속성과 예전 data-theme을 적고 저장한다', () => {
    applyAppearance({ theme: 'swiss', mode: 'dark', brand: 'blue' });
    expect(root.getAttribute('data-nw-theme')).toBe('swiss');
    expect(root.getAttribute('data-nw-mode')).toBe('dark');
    expect(root.getAttribute('data-nw-brand')).toBe('blue');
    expect(root.getAttribute('data-theme')).toBe('neowave-dark');
    expect(JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY)!)).toEqual({ theme: 'swiss', mode: 'dark', brand: 'blue' });
  });

  it('hex 브랜드는 data-nw-brand="custom"과 인라인 --nw-brand로', () => {
    applyAppearance({ brand: '#e30613' });
    expect(root.getAttribute('data-nw-brand')).toBe('custom');
    expect(root.style.getPropertyValue('--nw-brand')).toBe('#e30613');
    expect(readAppearance().brand).toBe('#e30613');
    applyAppearance({ brand: null });
    expect(root.hasAttribute('data-nw-brand')).toBe(false);
    expect(root.style.getPropertyValue('--nw-brand')).toBe('');
  });

  it('일부만 바꾸면 나머지는 유지한다', () => {
    applyAppearance({ theme: 'luxury', mode: 'dark' });
    applyAppearance({ brand: 'teal' });
    expect(readAppearance()).toEqual({ theme: 'luxury', mode: 'dark', brand: 'teal' });
  });

  it('바뀌었을 때만 nw-themechange를 쏜다', () => {
    const spy = vi.fn();
    root.addEventListener(THEME_CHANGE_EVENT, spy);
    applyAppearance({ theme: 'brutalism' });
    applyAppearance({ theme: 'brutalism' });
    root.removeEventListener(THEME_CHANGE_EVENT, spy);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('테마 웹폰트를 한 번만 넣는다', () => {
    applyAppearance({ theme: 'luxury' });
    applyAppearance({ theme: 'neowave' });
    applyAppearance({ theme: 'luxury' });
    expect(document.head.querySelectorAll('link[data-nw-font="luxury"]').length).toBe(1);
  });

  it('iframe 안 요소에 적으면 글꼴도 그 문서에 넣는다', () => {
    const frame = document.createElement('iframe');
    document.body.appendChild(frame);
    const inner = frame.contentDocument!;
    const spy = vi.fn();
    inner.documentElement.addEventListener(THEME_CHANGE_EVENT, spy);
    applyAppearance({ theme: 'luxury' }, { target: inner.documentElement, storageKey: null });
    expect(inner.head.querySelectorAll('link[data-nw-font="luxury"]').length).toBe(1);
    expect(document.head.querySelectorAll('link[data-nw-font]').length).toBe(0);
    expect(spy).toHaveBeenCalledTimes(1);
    frame.remove();
  });

  it('undefined인 필드는 지금 값을 유지한다', () => {
    applyAppearance({ theme: 'swiss', brand: 'blue' });
    applyAppearance({ theme: undefined, brand: undefined, mode: 'dark' });
    expect(readAppearance()).toEqual({ theme: 'swiss', mode: 'dark', brand: 'blue' });
  });

  it('앱 고유 data-theme은 덮어쓰지 않는다', () => {
    root.setAttribute('data-theme', 'cupcake');
    applyAppearance({ theme: 'swiss', mode: 'dark' });
    expect(root.getAttribute('data-theme')).toBe('cupcake');
    expect(root.getAttribute('data-nw-mode')).toBe('dark');
  });

  it('예전 data-theme만 있는 문서는 그 값을 모드로 읽는다', () => {
    root.setAttribute('data-theme', 'neowave-dark');
    expect(readAppearance().mode).toBe('dark');
  });
});

describe('readStoredAppearance — 예전 저장 키를 옮긴다', () => {
  it.each([
    ['neowave-theme', 'neowave-dark', 'dark'],
    ['nw-appearance', 'dark', 'dark'],
    ['nw-appearance', 'light', 'light'],
  ])('%s=%s → mode %s', (key, value, mode) => {
    localStorage.setItem(key, value);
    expect(readStoredAppearance()?.mode).toBe(mode);
  });

  it('객체가 아닌 저장값은 없는 것으로 보고 예전 키를 옮긴다(themeScript와 같은 규칙)', () => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, '1');
    localStorage.setItem('nw-appearance', 'dark');
    expect(readStoredAppearance()?.mode).toBe('dark');
  });

  it('깨진 JSON은 null', () => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, '{oops');
    expect(readStoredAppearance()).toBeNull();
  });

  // 리뷰 회귀: 깨진 JSON·배열도 예전 키로 넘어가고, themeScript와 결과가 같아야 한다
  it.each([['dark'], ['neowave-dark'], ['{oops'], ['["x"]'], ['[]']])('새 키 %s + 예전 키 → 예전 키의 모드 (TS = 스크립트)', (raw) => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, raw);
    localStorage.setItem('neowave-theme', 'neowave-dark');
    expect(readStoredAppearance()?.mode).toBe('dark');
    new Function(themeScript())();
    expect(root.getAttribute('data-nw-mode')).toBe('dark');
  });
});

describe('patchStoredAppearance — 고르지 않은 필드를 저장하지 않는다', () => {
  it('저장된 객체가 없거나 객체가 아니면 patch만, 있으면 그 원문에 덮어쓴다', () => {
    patchStoredAppearance({ mode: 'dark' });
    patchStoredAppearance({ mode: 'light' });
    expect(JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY)!)).toEqual({ mode: 'light' });
    localStorage.setItem(APPEARANCE_STORAGE_KEY, '"1"');
    patchStoredAppearance({ mode: 'dark' });
    expect(JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY)!)).toEqual({ mode: 'dark' });
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: 'swiss' }));
    patchStoredAppearance({ mode: 'dark' });
    expect(JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY)!)).toEqual({ theme: 'swiss', mode: 'dark' });
  });
});

describe('applyAppearance — 브랜드를 주지 않으면 손대지 않는다', () => {
  it('손수 적은 rgb() 브랜드가 모드 변경에 지워지지 않는다', () => {
    root.setAttribute('data-nw-brand', 'custom');
    root.style.setProperty('--nw-brand', 'rgb(10 120 200)');
    applyAppearance({ mode: 'dark' }, { storageKey: null });
    expect(root.getAttribute('data-nw-brand')).toBe('custom');
    expect(root.style.getPropertyValue('--nw-brand')).toBe('rgb(10 120 200)');
    applyAppearance({ brand: null }, { storageKey: null });
    expect(root.hasAttribute('data-nw-brand')).toBe(false);
  });
});

describe('system 모드 — OS가 바뀌면 예전 data-theme 별칭을 다시 맞춘다', () => {
  it('applyAppearance와 themeScript 모두', () => {
    const listeners: ((e: { matches: boolean }) => void)[] = [];
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      matches: false,
      media: q,
      addEventListener: (_: string, fn: (e: { matches: boolean }) => void) => listeners.push(fn),
      removeEventListener() {},
    })) as never;
    try {
      applyAppearance({ mode: 'system' }, { storageKey: null });
      expect(root.getAttribute('data-theme')).toBe('neowave-light');
      listeners.forEach((fn) => fn({ matches: true }));
      expect(root.getAttribute('data-theme')).toBe('neowave-dark');
      root.setAttribute('data-theme', 'cupcake');
      listeners.forEach((fn) => fn({ matches: false }));
      expect(root.getAttribute('data-theme')).toBe('cupcake');

      // legacyAttribute: false로 적은 요소(data-theme 없음)는 그대로 둔다
      const scope = document.createElement('div');
      document.body.appendChild(scope);
      applyAppearance({ mode: 'system' }, { target: scope, storageKey: null, legacyAttribute: false });
      listeners.forEach((fn) => fn({ matches: true }));
      expect(scope.hasAttribute('data-theme')).toBe(false);
      scope.remove();

      root.removeAttribute('data-theme');
      listeners.length = 0;
      new Function(themeScript({ defaults: { mode: 'system' } }))();
      listeners.forEach((fn) => fn({ matches: true }));
      expect(root.getAttribute('data-theme')).toBe('neowave-dark');
    } finally {
      window.matchMedia = original;
    }
  });
});

describe('themeScript — 첫 페인트 전 스크립트', () => {
  const run = (options?: Parameters<typeof themeScript>[0]) => new Function(themeScript(options))();

  it('저장값을 그대로 적는다', () => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: 'aero', mode: 'dark', brand: '#ff00aa' }));
    run();
    expect(root.getAttribute('data-nw-theme')).toBe('aero');
    expect(root.getAttribute('data-nw-mode')).toBe('dark');
    expect(root.getAttribute('data-theme')).toBe('neowave-dark');
    expect(root.getAttribute('data-nw-brand')).toBe('custom');
    expect(root.style.getPropertyValue('--nw-brand')).toBe('#ff00aa');
  });

  it('applyAppearance와 같은 규칙으로 이상한 값을 거른다', () => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: '<x>', mode: 'dim', brand: 'red;}' }));
    run({ defaults: { mode: 'system' } });
    expect(root.getAttribute('data-nw-theme')).toBe('neowave');
    expect(root.getAttribute('data-nw-mode')).toBe('system');
    expect(root.hasAttribute('data-nw-brand')).toBe(false);
  });

  it('예전 갤러리 키를 읽는다', () => {
    localStorage.setItem('nw-appearance', 'dark');
    run();
    expect(root.getAttribute('data-nw-mode')).toBe('dark');
  });

  it('저장된 "브랜드 없음"(null)이 기본 브랜드보다 앞선다', () => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: 'swiss', mode: 'light', brand: null }));
    run({ defaults: { brand: 'blue' } });
    expect(root.hasAttribute('data-nw-brand')).toBe(false);
  });

  it('문자열이 아닌 브랜드는 버리고 나머지는 적는다(readStoredAppearance와 같은 결과)', () => {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: 'swiss', mode: 'dark', brand: 1 }));
    run();
    expect(root.getAttribute('data-nw-theme')).toBe('swiss');
    expect(root.hasAttribute('data-nw-brand')).toBe(false);
    expect(readStoredAppearance()).toEqual({ theme: 'swiss', mode: 'dark', brand: null });
  });

  it('예전 키는 정확한 값만 옮긴다', () => {
    localStorage.setItem('neowave-theme', 'darkish');
    run();
    expect(root.getAttribute('data-nw-mode')).toBe('light');
  });

  it('앱 고유 data-theme은 덮어쓰지 않는다', () => {
    root.setAttribute('data-theme', 'cupcake');
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ mode: 'dark' }));
    run();
    expect(root.getAttribute('data-theme')).toBe('cupcake');
    expect(root.getAttribute('data-nw-mode')).toBe('dark');
  });

  it('스크립트 문자열에 </script>를 닫을 수 있는 "<"가 없다', () => {
    expect(themeScript()).not.toMatch(/</);
  });
});

describe('useAppearance', () => {
  it('바깥에서 적은 속성을 따라오고, set으로 바꾼다', async () => {
    const { result } = renderHook(() => useAppearance({ storageKey: null }));
    expect(result.current.appearance.theme).toBe('neowave');
    root.setAttribute('data-nw-theme', 'swiss');
    // MutationObserver가 알린 뒤에 다시 그린다
    await waitFor(() => expect(result.current.appearance.theme).toBe('swiss'));
    act(() => result.current.setAppearance({ mode: 'dark', brand: 'violet' }));
    await waitFor(() => expect(result.current.appearance).toEqual({ theme: 'swiss', mode: 'dark', brand: 'violet' }));
    expect(result.current.resolvedMode).toBe('dark');
  });
});

describe('registry', () => {
  it('id가 겹치지 않는다', () => {
    const ids = NEOWAVE_STYLE_THEMES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    const brands = BRAND_PRESETS.map((p) => p.id);
    expect(new Set(brands).size).toBe(brands.length);
  });
});

describe('themeScript — 잘못된 기본값', () => {
  it('등록되지 않은 스타일·모드·브랜드 기본값은 걸러서 싣는다', () => {
    const script = themeScript({ defaults: { theme: 'nope', mode: 'dim' as never, brand: 'url(x)' } });
    expect(script).not.toContain('url(x)');
    new Function(script)();
    expect(root.getAttribute('data-nw-theme')).toBe('neowave');
    expect(root.getAttribute('data-nw-mode')).toBe('light');
    expect(root.hasAttribute('data-nw-brand')).toBe(false);
  });
});
