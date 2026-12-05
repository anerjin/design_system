import './features.css';
import { useEffect, useId, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import {
  Badge,
  Card,
  Highlight,
  Icon,
  Link,
  SectionHeading,
  Tilt,
  type IconName,
  type SectionHeadingAlign,
  type SectionHeadingSize,
  type SectionHeadingTitleTag,
} from '@neowave/core';

/* ---- Data ------------------------------------------------------------ */

export interface FeaturesItem {
  icon: IconName;
  title: string;
  text: string;
  href: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

const features: FeaturesItem[] = [
  {
    icon: 'blocks',
    title: '72개 컴포넌트',
    text: '버튼부터 캐러셀·차트·효과까지. 필요한 화면 조각을 고르기만 하면 바로 조립할 수 있어요.',
    href: '#/components',
  },
  {
    icon: 'moon',
    title: '라이트·다크 테마',
    text: '속성 하나로 두 테마를 오가요. 색은 토큰이 맡으니 다크 모드를 따로 그릴 필요가 없어요.',
    href: '#/c/theme-controller',
  },
  {
    icon: 'accessibility',
    title: '키보드·스크린리더 접근성',
    text: '모든 동작을 키보드로 할 수 있고, 상태가 바뀌면 스크린리더에 알려 줘요.',
    href: '#/docs',
  },
  {
    icon: 'palette',
    title: '디자인 토큰',
    text: '색·크기·라운드·모션을 --nw-* 토큰으로 관리해 브랜드에 맞게 한 번에 바꿔요.',
    href: '#/docs',
  },
  {
    icon: 'monitor-smartphone',
    title: '어떤 화면에서도',
    text: '넓은 대시보드부터 360px 휴대폰까지, 컨테이너 쿼리로 알아서 배치가 바뀌어요.',
    href: '#/layout',
  },
];

/* ---- Module ---------------------------------------------------------- */

export interface FeaturesModuleProps {
  /** 제목 위 알약 글자 */
  eyebrow?: string;
  eyebrowIcon?: IconName;
  title?: string;
  description?: string;
  /** 머리 오른쪽 "전체 보기" 링크. null이면 없음 */
  more?: { label: string; href: string; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void } | null;
  /** 첫 칸의 큰 카드. null이면 카드 없이 항목만 */
  featured?: ReactNode | null;
  items?: FeaturesItem[];
  /** 페이지 안 섹션으로 쓸 때 h2·lg·가운데 */
  titleAs?: SectionHeadingTitleTag;
  headingSize?: SectionHeadingSize;
  headingAlign?: SectionHeadingAlign;
  /** 제목 요소에 더할 속성(페이지의 섹션 이동이 포커스를 옮길 표시 등) */
  titleProps?: Record<`data-${string}`, string>;
}

/** 기본값은 NEOWAVE 기능 소개 데모. 랜딩 페이지는 문구·항목을 넘겨 자기 기능 섹션으로 쓴다. */
export function FeaturesModule({
  eyebrow = '기능',
  eyebrowIcon = 'sparkles',
  title = '제품을 만드는 데 필요한 모든 것',
  description = '컴포넌트부터 모션·테마·접근성까지 기본으로 들어 있어요. 처음부터 다시 만들지 말고 조립해서 출시하세요.',
  more = { label: '모든 기능 보기', href: '#/components' },
  featured,
  items = features,
  titleAs = 'h3',
  headingSize,
  headingAlign,
  titleProps,
}: FeaturesModuleProps = {}) {
  const uid = useId();
  const rootRef = useRef<HTMLElement>(null);

  // Each card rises in the first time it scrolls into view; cards entering together are staggered.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-features-reveal]'));
    const show = (node: HTMLElement, order: number) => {
      node.style.setProperty('--features-order', String(order));
      node.setAttribute('data-shown', '');
    };
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((node) => show(node, 0));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target as HTMLElement)
          .sort((a, b) => targets.indexOf(a) - targets.indexOf(b))
          .forEach((node, order) => {
            show(node, order);
            observer.unobserve(node);
          });
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={rootRef} className="features" aria-labelledby={`${uid}-title`}>
      <SectionHeading
        data-features-reveal
        size={headingSize}
        align={headingAlign}
        eyebrow={
          <Badge variant="outline" size="sm">
            <Icon name={eyebrowIcon} size={14} />
            {eyebrow}
          </Badge>
        }
        title={title}
        titleAs={titleAs}
        titleProps={{ ...titleProps, id: `${uid}-title`, tabIndex: -1 }}
        description={description}
        actions={
          more && (
            <Link href={more.href} hoverOnly className="features-all" onClick={more.onClick}>
              {more.label}
              <Icon name="arrow-right" size={16} />
            </Link>
          )
        }
      />

      <Highlight className="features-grid" data-featured={featured === null ? undefined : ''}>
        {featured === null ? null : featured !== undefined ? (
          <div className="features-slot features-slot-featured" data-features-reveal>
            {featured}
          </div>
        ) : (
        <div className="features-slot features-slot-featured" data-features-reveal>
          <Tilt max={4} className="features-tilt">
            <Card className="features-featured" aria-labelledby={`${uid}-featured`} role="group">
              <Card.Body className="features-featured-body">
                <div className="features-featured-copy">
                  <div className="features-featured-top">
                    <span className="features-icon features-icon-solid" aria-hidden="true">
                      <Icon name="zap" size={20} />
                    </span>
                    <Badge size="sm" variant="outline">
                      3.1 신규
                    </Badge>
                  </div>
                  <h4 id={`${uid}-featured`} className="features-featured-title">
                    모든 컴포넌트에 모션이 들어 있어요
                  </h4>
                  <p className="features-text">
                    진입은 부드럽게, 퇴장은 즉시. 72개 컴포넌트가 같은 모션 규칙을 따르고, 동작 줄이기 설정을 켜면
                    움직임만 빼고 그대로 동작해요.
                  </p>
                  <ul className="features-chips" aria-label="모션 구성">
                    <li>스프링 3종</li>
                    <li>공용 keyframes 5종</li>
                    <li>reduced motion 자동 대응</li>
                  </ul>
                  <Link href="#/docs" hoverOnly className="features-more">
                    모션 가이드 읽기
                    <Icon name="arrow-right" size={14} />
                  </Link>
                </div>
                <EaseCurve />
              </Card.Body>
            </Card>
          </Tilt>
        </div>
        )}

        {items.map((feature, index) => (
          <article
            key={feature.title}
            className="features-item"
            data-highlight-item
            data-features-reveal
            style={{ '--features-i': index } as CSSProperties}
          >
            <span className="features-icon" aria-hidden="true">
              <Icon name={feature.icon} size={20} />
            </span>
            <h4 className="features-item-title">
              <a className="features-link" href={feature.href} onClick={feature.onClick}>
                {feature.title}
              </a>
            </h4>
            <p className="features-text">{feature.text}</p>
            <Icon name="arrow-up-right" size={16} className="features-go" aria-hidden="true" />
          </article>
        ))}
      </Highlight>
    </section>
  );
}

/** The system's enter easing drawn as a curve; a dot rides it (x linear in time, y on the same easing). */
function EaseCurve() {
  return (
    <figure className="features-curve">
      <svg viewBox="0 0 240 96" className="features-curve-svg" aria-hidden="true" focusable="false">
        <path className="features-curve-grid" d="M0 95.5H240M0 0.5H240M0.5 0V96M239.5 0V96" />
        <path className="features-curve-line" d="M0 96C38.4 0 72 0 240 0" pathLength={1} />
        <g className="features-curve-x">
          <g className="features-curve-y">
            <circle className="features-curve-dot" cx="0" cy="96" r="5" />
          </g>
        </g>
      </svg>
      <figcaption className="features-curve-caption">
        <span>진입 곡선</span>
        <code>cubic-bezier(.16, 1, .3, 1)</code>
      </figcaption>
    </figure>
  );
}
