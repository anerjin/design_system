import { useCallback, useSyncExternalStore } from 'react';
import {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_APPEARANCE,
  applyAppearance,
  readAppearance,
  resolveMode,
  type NeowaveAppearance,
} from './appearance';

export interface UseAppearanceOptions {
  /** 관찰하고 적을 요소. 기본 `<html>` */
  target?: HTMLElement;
  /** 저장 키. `null`이면 저장하지 않는다 */
  storageKey?: string | null;
  /** 예전 `data-theme` 모드 속성도 적는다(앱 고유 `data-theme`은 어차피 건드리지 않는다). 기본 true */
  legacyAttribute?: boolean;
}

export interface UseAppearanceResult {
  /** 지금 적힌 값 */
  appearance: NeowaveAppearance;
  /** `system`을 푼 실제 모드 */
  resolvedMode: 'light' | 'dark';
  /** 일부만 바꿔도 된다 */
  setAppearance: (next: Partial<NeowaveAppearance>) => void;
}

const WATCHED = ['data-nw-theme', 'data-nw-mode', 'data-nw-brand', 'data-theme', 'style'];

/** 요소별 스냅샷 캐시: 값이 같으면 같은 객체를 돌려줘야 useSyncExternalStore가 다시 그리지 않는다. */
const cache = new WeakMap<HTMLElement, { key: string; value: NeowaveAppearance & { resolved: 'light' | 'dark' } }>();

function snapshot(el: HTMLElement) {
  const value = readAppearance(el);
  const resolved = resolveMode(value.mode);
  const key = `${value.theme}|${value.mode}|${value.brand}|${resolved}`;
  const hit = cache.get(el);
  if (hit && hit.key === key) return hit.value;
  const next = { ...value, resolved };
  cache.set(el, { key, value: next });
  return next;
}

const SERVER_SNAPSHOT = { ...DEFAULT_APPEARANCE, resolved: 'light' as const };

/**
 * 문서의 스타일 테마·모드·브랜드를 읽고 바꾼다. 다른 곳(사전 스크립트, 다른 고르개, 직접 적은 속성)에서
 * 바꿔도 따라온다. `system` 모드는 OS 설정 변화에도 다시 그린다.
 */
export function useAppearance({
  target,
  storageKey = APPEARANCE_STORAGE_KEY,
  legacyAttribute = true,
}: UseAppearanceOptions = {}): UseAppearanceResult {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const el = target ?? document.documentElement;
      const observer = new MutationObserver(onChange);
      observer.observe(el, { attributes: true, attributeFilter: WATCHED });
      const media = window.matchMedia?.('(prefers-color-scheme: dark)');
      media?.addEventListener?.('change', onChange);
      return () => {
        observer.disconnect();
        media?.removeEventListener?.('change', onChange);
      };
    },
    [target],
  );
  const state = useSyncExternalStore(
    subscribe,
    () => snapshot(target ?? document.documentElement),
    () => SERVER_SNAPSHOT,
  );
  const setAppearance = useCallback(
    (next: Partial<NeowaveAppearance>) => {
      applyAppearance(next, { target, storageKey, legacyAttribute });
    },
    [target, storageKey, legacyAttribute],
  );
  const { resolved, ...appearance } = state;
  return { appearance, resolvedMode: resolved, setAppearance };
}
