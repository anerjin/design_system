import { useSyncExternalStore } from 'react';

/*
 * 갤러리 주소(#/layout?layout=NW-L-…&name=value)의 값 읽기·만들기.
 * 레이아웃끼리 링크로 옮겨 다녀야 사이드바의 지금 항목과 뒤로 가기가 따라온다.
 */

/** 레이아웃 페이지 주소 — `layoutPage('NW-L-COURSE-DETAIL', { course: 'ds' })` */
export function layoutPage(pageId: string, params: Record<string, string | number | null | undefined> = {}): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => `&${key}=${encodeURIComponent(String(value))}`)
    .join('');
  return `#/layout?layout=${pageId}${query}`;
}

/** 지금 주소의 &name= 값(없으면 null) */
export function hashParam(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.hash.split('?')[1] ?? '').get(name);
}

const subscribeHash = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

/** &name= 값 — 같은 페이지 안에서 링크가 바뀌어도(다음 글, 다른 강의) 따라온다 */
export function useHashParam(name: string): string | null {
  return useSyncExternalStore(subscribeHash, () => hashParam(name), () => null);
}
