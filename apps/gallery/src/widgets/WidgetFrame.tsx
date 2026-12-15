import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Card, CopyButton, Link } from '@neowave/core';
import { detailHref } from '../router';
import type { WidgetDefinition } from './catalog';
import { WidgetActiveContext } from './widget-parts';

/** 자기 문서 페이지가 없는 부품 → 함께 설명된 페이지 */
const DOC_PAGE: Record<string, string> = { IconTile: 'icon' };
const docHref = (name: string) => detailHref(DOC_PAGE[name] ?? name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase());

/** 화면 가까이 있고 탭이 앞에 있을 때만 true — 30개 위젯의 타이머가 보이는 것만 돈다 */
function useOnScreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden');
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '120px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return [ref, inView && visible] as const;
}

/**
 * 위젯 한 칸 — 타일(core Card, 정사각형 · 넓으면 2 : 1)과 그 아래 이름 · 번호 · 설명 · 사용한 컴포넌트 · PAGE ID.
 * 위젯은 내용만 그린다. 타일 안쪽 `.widget-stage`가 size container(`widget`)라 위젯은 cqi · cqb로 크기를 맞춘다.
 */
export function WidgetFrame({ widget, index, children }: { widget: WidgetDefinition; index: number; children: ReactNode }) {
  const [ref, active] = useOnScreen<HTMLElement>();
  const number = String(index + 1).padStart(2, '0');
  return (
    <article
      ref={ref}
      id={widget.pageId}
      className={widget.wide ? 'widget-slot widget-slot--wide' : 'widget-slot'}
      data-page-id={widget.pageId}
      aria-labelledby={`${widget.id}-widget-title`}
      style={{ '--i': index } as CSSProperties}
    >
      <Card className="widget-tile">
        <div className="widget-stage">
          <WidgetActiveContext.Provider value={active}>{children}</WidgetActiveContext.Provider>
        </div>
      </Card>
      <div className="widget-caption">
        <div className="widget-caption-title">
          <h3 id={`${widget.id}-widget-title`}>{widget.title}</h3>
          <span className="widget-caption-number" aria-hidden="true">
            {number}
          </span>
        </div>
        <p>{widget.description}</p>
        <div className="widget-caption-meta">
          <span className="widget-caption-links" aria-label="사용한 컴포넌트">
            {widget.components.map((name) => (
              <Link key={name} href={docHref(name)} hoverOnly>
                {name}
              </Link>
            ))}
          </span>
          <CopyButton
            value={widget.pageId}
            label={widget.pageId}
            failedMessage="ID 텍스트를 선택해 복사해 주세요."
            variant="ghost"
            size="xs"
            aria-label={`${widget.pageId} 복사`}
          />
        </div>
      </div>
    </article>
  );
}
