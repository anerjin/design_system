import './site-frame.css';
import { useId, type FormEvent, type ReactNode, type Ref } from 'react';
import { Icon, Input, type IconName } from '@neowave/core';

/*
 * 사이트 틀 — 쇼핑몰·강의 사이트·서비스 마켓의 머리줄(브랜드 · 메뉴 · 검색 · 동작) + 안에서 스크롤하는 본문.
 * 높이는 갤러리 화면에 맞춰 고정이고 본문만 스크롤한다 — 서랍이 늘 화면 위에서 열리고, 옆 칸·목차가
 * 그 스크롤 상자 안에서 붙는다. 내용 폭은 머리줄 · 본문 모두 1360px까지(넓으면 가운데) — 화면은 본문 맨 바깥
 * 상자에 padding-inline: var(--site-frame-pad)만 준다(site-frame.css).
 * 좁을 때(컨테이너 900px 이하) 검색이 둘째 줄로, 599px 이하에서 브랜드 글자를 숨긴다(아이콘만).
 *
 * SiteHero — 목록 첫 화면의 소개 띠(작은 머리글 · h1 · 한 줄 소개 · 그 아래 화면이 넣는 것).
 */

export interface SiteFrameLink {
  label: string;
  href: string;
  current?: boolean;
  /** 옆에 붙는 작은 개수 */
  count?: number;
}

export interface SiteFrameSearch {
  /** 스크린 리더 이름 */
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter — 없으면 아무 일도 하지 않는다(입력하는 대로 거르는 화면) */
  onSubmit?: (value: string) => void;
}

export interface SiteFrameProps {
  brand: { icon: IconName; label: string; href: string };
  nav?: SiteFrameLink[];
  /** @default '사이트 메뉴' */
  navLabel?: string;
  search?: SiteFrameSearch;
  /** 머리줄 오른쪽 끝(찜·장바구니 등) */
  actions?: ReactNode;
  /** 스크롤 상자 — 위치 추적(목차)이나 맨 위로 보낼 때 */
  bodyRef?: Ref<HTMLDivElement>;
  className?: string;
  children: ReactNode;
}

export function SiteFrame({ brand, nav, navLabel = '사이트 메뉴', search, actions, bodyRef, className, children }: SiteFrameProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    search?.onSubmit?.(search.value);
  };

  return (
    <div className={['site-frame', className].filter(Boolean).join(' ')}>
      <header className="site-frame-header">
        <a href={brand.href} className="site-frame-brand" aria-label={`${brand.label} 홈`}>
          <Icon name={brand.icon} size={20} />
          <span>{brand.label}</span>
        </a>
        {nav && nav.length > 0 && (
          <nav className="site-frame-nav" aria-label={navLabel}>
            {nav.map((link) => (
              <a key={link.href + link.label} href={link.href} aria-current={link.current ? 'page' : undefined}>
                {link.label}
                {link.count !== undefined && link.count > 0 && <span className="site-frame-count">{link.count}</span>}
              </a>
            ))}
          </nav>
        )}
        {search && (
          <form role="search" className="site-frame-search" onSubmit={submit}>
            <Input
              type="search"
              size="sm"
              leftIcon={<Icon name="search" size={14} />}
              placeholder={search.placeholder}
              aria-label={search.label}
              clearable
              value={search.value}
              onChange={(event) => search.onChange(event.target.value)}
            />
          </form>
        )}
        {actions && <div className="site-frame-actions">{actions}</div>}
      </header>
      <div ref={bodyRef} className="site-frame-body">
        {children}
      </div>
    </div>
  );
}

/* ---- 소개 띠 -------------------------------------------------------------- */

export interface SiteHeroProps {
  /** h1 위 작은 머리글 */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** 한 줄 소개(숫자 정렬) */
  lead?: ReactNode;
  /** 그 아래 줄(인기 검색어 등) */
  children?: ReactNode;
  className?: string;
}

export function SiteHero({ eyebrow, title, lead, children, className }: SiteHeroProps) {
  const id = useId();
  return (
    <section className={['site-frame-hero', className].filter(Boolean).join(' ')} aria-labelledby={`${id}-title`}>
      {eyebrow && <p className="site-frame-hero-eyebrow">{eyebrow}</p>}
      <h1 id={`${id}-title`}>{title}</h1>
      {lead && <p className="site-frame-hero-lead">{lead}</p>}
      {children}
    </section>
  );
}
