import { useEffect, useRef, useState } from 'react';
import { withViewTransition } from './viewTransition';

export type Route =
  | { name: 'home' }
  | { name: 'widgets' }
  | { name: 'layout'; id?: string }
  | { name: 'mobile'; id?: string }
  | { name: 'catalog' }
  | { name: 'docs' }
  | { name: 'detail'; id: string };
function parse(hash: string): Route {
  const path = hash.replace(/^#/, '').split('?')[0];
  const match = /^\/c\/([\w-]+)$/.exec(path);
  if (match) return { name: 'detail', id: match[1] };
  if (path === '/components') return { name: 'catalog' };
  if (path === '/docs') return { name: 'docs' };
  if (path === '/layout') {
    const query = new URLSearchParams(hash.split('?')[1]);
    return { name: 'layout', id: query.get('layout') ?? undefined };
  }
  if (path === '/mobile') {
    const query = new URLSearchParams(hash.split('?')[1]);
    return { name: 'mobile', id: query.get('screen') ?? undefined };
  }
  if (path === '/widgets') return { name: 'widgets' };
  if (path === '/modules') return { name: 'home' };
  return { name: 'home' };
}
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));
  const current = useRef(route);
  useEffect(() => {
    const onChange = () => {
      const next = parse(window.location.hash);
      // Same layout, other query (&section=, &course=, &post=): the layout reads the value itself — no page change
      const samePage =
        (current.current.name === 'layout' || current.current.name === 'mobile') &&
        next.name === current.current.name &&
        current.current.id === next.id;
      current.current = next;
      const update = () => {
        setRoute(next);
        window.scrollTo({ top: 0 });
      };
      if (samePage) update();
      // The page cross-fades and the active nav pills glide to their new item.
      else withViewTransition(update, 'vt-page');
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
export const detailHref = (id: string) => '#/c/' + id;
export const catalogHref = '#/components';
export const homeHref = '#/';
export const modulesHref = '#/modules';
export const widgetsHref = '#/widgets';
export const layoutHref = '#/layout';
export const mobileHref = '#/mobile';
/** 틀 없는 모바일 화면 — 휴대폰 틀의 iframe과 "새 탭에서 열기" */
export const mobileScreenHref = (pageId: string) => '#/mobile-screen/' + pageId;
export const docsHref = '#/docs';
// Section navigation must not overwrite the fragment used by the router.
export function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
