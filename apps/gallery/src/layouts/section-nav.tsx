import './section-nav.css';
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { Highlight } from '@neowave/core';
import { scrollBehavior } from '../shared/motion';
import { hashParam } from '../shared/hash';

/*
 * 구역 목차 — 상세 페이지(강의 상세 · 서비스 상세)의 붙어 있는 링크 줄.
 *   useSectionSpy(rootRef, ids, elementId) → { active, jump }
 *     스크롤 상자(rootRef)의 목차 아래 띠(위에서 72px ~ 40%)에 걸친 구역 중 마지막 것이 active.
 *     jump는 그 상자만 스크롤해 구역 제목을 목차 아래에 두고(제목의 scroll-margin-top) 포커스를 옮긴다
 *     (제목에 tabIndex가 없으면 -1). 바깥 갤러리 페이지는 움직이지 않는다. &section=id로 들어오면 그 구역에서 시작.
 *   <SectionNav label items active href onJump />
 *     링크는 &section= 딥 링크(새 탭으로 열어도 그 구역) — 보조 키 없는 왼쪽 클릭만 페이지 안에서 옮긴다.
 *     orientation="vertical"이면 옆 칸 목차(도움말 글): 세로 줄 위로 지금 구역 표시가 미끄러진다(core Highlight).
 */

export function useSectionSpy<T extends string>(rootRef: RefObject<HTMLElement | null>, ids: readonly T[], elementId: (id: T) => string) {
  const [active, setActive] = useState<T>(ids[0]);
  const key = ids.join('|');
  // 목차로 뛰는 동안은 고른 구역을 지킨다 — 짧은 구역이 이어지면 다음 구역도 띠에 들어와 그것이 켜진다
  const locked = useRef(false);
  const unlock = useRef<() => void>();
  useEffect(() => () => unlock.current?.(), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    // 마지막 구역이 짧으면 띠까지 올라오지 못한다 — 맨 아래에 닿았으면 마지막 구역(스크롤이 없는 짧은 페이지는 제외)
    const atBottom = () =>
      root.scrollHeight > root.clientHeight + 2 && root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 2;
    const last = () => [...ids].reverse().find((id) => document.getElementById(elementId(id)));
    const toLast = () => {
      const id = last();
      if (id) setActive(id);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => seen.set(entry.target.id, entry.isIntersecting));
        if (locked.current) return;
        if (atBottom()) return toLast();
        const inBand = ids.filter((id) => seen.get(elementId(id)));
        if (inBand.length) setActive(inBand[inBand.length - 1]);
      },
      { root, rootMargin: '-72px 0px -60% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(elementId(id));
      if (el) observer.observe(el);
    });
    // 맨 아래에서는 띠를 지나가는 제목이 없을 수 있어 스크롤로도 본다
    const onScroll = () => {
      if (!locked.current && atBottom()) toLast();
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      root.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
    // ids는 key로, elementId는 페이지마다 같은 규칙이라 다시 걸지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootRef, key]);

  const jump = useCallback(
    (id: T) => {
      const section = document.getElementById(elementId(id));
      if (!section) return;
      const heading = section.querySelector<HTMLElement>('h1, h2, h3') ?? section;
      if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
      const root = rootRef.current;
      // 스크롤이 멈추고 조금 뒤(관찰 콜백이 다 지나간 뒤)에 풀린다. scrollend가 없거나 움직이지 않으면 1초 뒤.
      unlock.current?.();
      locked.current = true;
      let timer = 0;
      const release = () => {
        window.clearTimeout(timer);
        root?.removeEventListener('scrollend', settle);
        locked.current = false;
        unlock.current = undefined;
      };
      function settle() {
        window.clearTimeout(timer);
        timer = window.setTimeout(release, 150);
      }
      root?.addEventListener('scrollend', settle);
      timer = window.setTimeout(release, 1000);
      unlock.current = release;
      if (root) {
        const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
        const top = heading.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - margin;
        root.scrollTo({ top, behavior: scrollBehavior() });
      } else {
        heading.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
      heading.focus({ preventScroll: true });
      setActive(id);
    },
    [elementId, rootRef],
  );

  /* &section=으로 들어오면 그 구역에서 시작 */
  useEffect(() => {
    const section = hashParam('section');
    if (section && (ids as readonly string[]).includes(section)) requestAnimationFrame(() => jump(section as T));
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { active, jump };
}

export interface SectionNavItem<T extends string> {
  id: T;
  label: string;
  /** 이름 옆에 흐리게(개수 등) */
  extra?: ReactNode;
}

const isPlainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export function SectionNav<T extends string>({
  label,
  items,
  active,
  href,
  onJump,
  orientation = 'horizontal',
  className,
}: {
  label: string;
  items: readonly SectionNavItem<T>[];
  active: T;
  /** 구역 딥 링크 */
  href: (id: T) => string;
  onJump: (id: T) => void;
  /** 가로 줄(스크롤 상자 맨 위에 붙음) · 세로 목록(옆 칸) @default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}) {
  // 가로 줄: 지금 구역 링크가 줄 밖에 있으면 그 링크가 보이게 줄만 민다(바깥 스크롤은 그대로)
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current]');
    if (orientation !== 'horizontal' || !nav || !link || nav.scrollWidth <= nav.clientWidth) return;
    const start = link.offsetLeft;
    const end = start + link.offsetWidth;
    if (start < nav.scrollLeft) nav.scrollTo({ left: start - 16, behavior: scrollBehavior() });
    else if (end > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: end - nav.clientWidth + 16, behavior: scrollBehavior() });
  }, [active, orientation]);
  const links = items.map((item) => (
        <a
          key={item.id}
          href={href(item.id)}
          aria-current={active === item.id ? 'location' : undefined}
          onClick={(event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            onJump(item.id);
          }}
        >
          {item.label}
          {item.extra !== undefined && <span className="section-nav-extra">{item.extra}</span>}
        </a>
  ));
  if (orientation === 'vertical') {
    return (
      <nav className={['section-nav-vertical', className].filter(Boolean).join(' ')} aria-label={label}>
        <Highlight variant="rail" mode="active" activeSelector='[aria-current="location"]' className="section-nav-rail">
          {links}
        </Highlight>
      </nav>
    );
  }
  return (
    <nav ref={navRef} className={['section-nav', className].filter(Boolean).join(' ')} aria-label={label}>
      {links}
    </nav>
  );
}
