import './entry-frame.css';
import type { HTMLAttributes, ReactNode } from 'react';
import { Button, Card, Icon, type IconName } from '@neowave/core';

export type EntryFrameVariant = 'center' | 'split' | 'showcase';

export interface EntryFrameProps {
  /**
   * center: 점 격자 위 가운데 카드(위에 브랜드) · split: 왼쪽 브랜드 이야기(큰 라운드 상자) + 오른쪽 카드 ·
   * showcase: 폼과 그림이 나란한 넓은 카드(좁으면 그림이 폼 위의 띠)
   */
  variant: EntryFrameVariant;
  /** 화면 영역 이름(section aria-label) */
  label: string;
  /** 카드 안 — 폼·모듈 */
  children: ReactNode;
  /** split: 브랜드 아래 이야기(SectionHeading, EntryFeatures …). 좁으면 제목만 남는다 */
  story?: ReactNode;
  /**
   * split: 이야기 상자의 자리 — start 왼쪽 · end 오른쪽(카드가 왼쪽). 좁으면 어느 쪽이든 위의 한 줄 띠
   * @default 'start'
   */
  storySide?: 'start' | 'end';
  /** showcase: 그림 칸의 그림. 좁으면 띠의 왼쪽 작은 그림 */
  visual?: ReactNode;
  /** showcase: 그림 아래 문구. 좁으면 제목만 한 줄 */
  caption?: { title: ReactNode; text?: ReactNode };
  /** showcase: 그림 칸(figure)에 붙일 속성 — 폼 상태(data-status) 등 */
  visualProps?: HTMLAttributes<HTMLElement> & { [key: `data-${string}`]: string | undefined };
  /** 카드 아래 줄(약관 안내·홈으로) */
  footer?: ReactNode;
  /**
   * 카드 폭 — center: sm 400px · md 560px / split: sm 400px · md 480px (showcase는 920px 고정)
   * @default 'sm'
   */
  width?: 'sm' | 'md';
  /** 카드에 붙일 화면 클래스 */
  cardClassName?: string;
  /** 갤러리 페이지 안이 아니라 화면 전체를 채운다(사이트 입구 로그인 등) */
  fullPage?: boolean;
}

const VARIANT: Record<EntryFrameVariant, string> = {
  center: 'entry-frame entry-frame--center',
  split: 'entry-frame entry-frame--split',
  showcase: 'entry-frame entry-frame--showcase',
};

/** NEOWAVE 마크 + 이름 */
export function EntryBrand({ compact = false }: { compact?: boolean }) {
  return compact ? (
    <div className="entry-frame-brand entry-frame-brand--compact">
      <Icon name="blocks" size={18} />
      NEOWAVE
    </div>
  ) : (
    <div className="entry-frame-brand">
      <span className="entry-frame-brand-mark">
        <Icon name="blocks" size={18} />
      </span>
      NEOWAVE
    </div>
  );
}

/** split 이야기의 기능 줄 — 아이콘 타일 + 제목 + 설명, 차례로 떠오른다 */
export function EntryFeatures({ items }: { items: { icon: IconName; title: string; description: string }[] }) {
  return (
    <ul className="entry-features">
      {items.map((item) => (
        <li key={item.title}>
          <span className="entry-features-icon">
            <Icon name={item.icon} size={18} />
          </span>
          <div>
            <strong>{item.title}</strong>
            <p>{item.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 카드 아래 '← 홈으로' 같은 조용한 링크 */
export function EntryBackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button as="a" href={href} variant="link" size="sm" quiet className="entry-frame-back">
      <Icon name="arrow-left" size={14} />
      {children}
    </Button>
  );
}

/**
 * 로그인·회원가입·비밀번호 재설정·온보딩·점검처럼 제품 밖에서 거치는 화면의 틀(기타 탭).
 * 틀(배경·브랜드·카드·그림 칸·좁을 때 바뀌는 배치)만 맡고, 카드 안은 모듈이 채운다.
 */
export function EntryFrame({
  variant,
  label,
  children,
  story,
  storySide = 'start',
  visual,
  caption,
  visualProps,
  footer,
  width = 'sm',
  cardClassName,
  fullPage = false,
}: EntryFrameProps) {
  const full = fullPage ? '' : undefined;
  const cardClass = (base: string) => [base, cardClassName].filter(Boolean).join(' ');

  if (variant === 'split') {
    return (
      <section
        className={VARIANT.split}
        aria-label={label}
        data-full-page={full}
        data-story-side={storySide === 'end' ? 'end' : undefined}
      >
        <aside className="entry-frame-story" aria-label="NEOWAVE 소개">
          <EntryBrand />
          <div className="entry-frame-story-content">{story}</div>
          <small>© {new Date().getFullYear()} NEOWAVE</small>
        </aside>
        <div className="entry-frame-main" data-width={width}>
          <Card variant="border" className={cardClass('entry-frame-card')}>
            <Card.Body>{children}</Card.Body>
          </Card>
          {footer && <div className="entry-frame-footer">{footer}</div>}
        </div>
      </section>
    );
  }

  if (variant === 'showcase') {
    return (
      <section className={VARIANT.showcase} aria-label={label} data-full-page={full}>
        <div className="entry-frame-wide">
          <Card variant="border" className={cardClass('entry-frame-card entry-frame-card--wide')}>
            <Card.Body>{children}</Card.Body>
            <Card.Figure {...visualProps} className="entry-frame-visual">
              <EntryBrand compact />
              <div className="entry-frame-art">{visual}</div>
              {caption && (
                <figcaption>
                  <strong>{caption.title}</strong>
                  {caption.text && <p>{caption.text}</p>}
                </figcaption>
              )}
            </Card.Figure>
          </Card>
          {footer && <div className="entry-frame-footer">{footer}</div>}
        </div>
      </section>
    );
  }

  return (
    <section className={VARIANT.center} aria-label={label} data-full-page={full}>
      <div className="entry-frame-stack" data-width={width}>
        <EntryBrand />
        <Card variant="border" className={cardClass('entry-frame-card')}>
          <Card.Body>{children}</Card.Body>
        </Card>
        {footer && <div className="entry-frame-footer">{footer}</div>}
      </div>
    </section>
  );
}
