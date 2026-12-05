import './section-nav.css';
import { useCallback, useEffect, useState, type MouseEvent, type ReactNode, type RefObject } from 'react';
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
 */

export function useSectionSpy<T extends string>(rootRef: RefObject<HTMLElement | null>, ids: readonly T[], elementId: (id: T) => string) {
  const [active, setActive] = useState<T>(ids[0]);
  const key = ids.join('|');

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => seen.set(entry.target.id, entry.isIntersecting));
        const inBand = ids.filter((id) => seen.get(elementId(id)));
        if (inBand.length) setActive(inBand[inBand.length - 1]);
      },
      { root, rootMargin: '-72px 0px -60% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(elementId(id));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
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
  className,
}: {
  label: string;
  items: readonly SectionNavItem<T>[];
  active: T;
  /** 구역 딥 링크 */
  href: (id: T) => string;
  onJump: (id: T) => void;
  className?: string;
}) {
  return (
    <nav className={['section-nav', className].filter(Boolean).join(' ')} aria-label={label}>
      {items.map((item) => (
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
      ))}
    </nav>
  );
}
