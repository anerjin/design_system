import React, { forwardRef, useCallback, useEffect, useRef } from 'react';
import { BadgedIcon, iconBadgeText } from './badged-icon';
import { Button, type ButtonProps } from './Button';
import { Icon } from './Icon';
import { cx } from './utils';

export type AppBarAlign = 'start' | 'center';

/** 아래선 — 스크롤했을 때만 · 늘 · 없음 */
export type AppBarDivider = 'scroll' | 'always' | 'none';

export type AppBarTitleTag = 'h1' | 'h2' | 'h3' | 'div';

const ALIGN: Record<AppBarAlign, string> = {
  start: 'nw-app-bar--start',
  center: 'nw-app-bar--center',
};

const DIVIDER: Record<AppBarDivider, string> = {
  scroll: 'nw-app-bar--divider-scroll',
  always: 'nw-app-bar--divider-always',
  none: '',
};

export interface AppBarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** 화면 제목 */
  title?: React.ReactNode;

  /** 제목 아래 작은 글(장소 · 상태 · 개수) */
  subtitle?: React.ReactNode;

  /** 제목 앞 — 닫기 · 메뉴 버튼, 로고. `onBack`이 있으면 뒤로 버튼 다음에 온다 */
  leading?: React.ReactNode;

  /** 주면 맨 앞에 뒤로 버튼을 그린다 */
  onBack?: () => void;

  /**
   * 뒤로 버튼 이름
   * @default '뒤로'
   */
  backLabel?: string;

  /** 오른쪽 버튼들 — 보통 `AppBarAction` */
  actions?: React.ReactNode;

  /**
   * 큰 제목 — 머리 아래 큰 제목이 있고, 스크롤하면 머리 밑으로 들어가며 작은 제목으로 바뀐다(`sticky`일 때)
   * @default false
   */
  large?: boolean;

  /**
   * 화면 위에 붙어 있는다
   * @default true
   */
  sticky?: boolean;

  /**
   * 아래선 — `scroll`이면 본문이 밑으로 스크롤됐을 때(큰 제목은 접혔을 때)만
   * @default 'scroll'
   */
  divider?: AppBarDivider;

  /**
   * 작은 제목의 정렬
   * @default 'start'
   */
  align?: AppBarAlign;

  /**
   * 제목 요소. 화면 하나에 머리 하나면 `h1`
   * @default 'h1'
   */
  titleAs?: AppBarTitleTag;

  /**
   * 머리 아래에 붙어 함께 따라오는 줄 — 탭 · 묶음 칩 · 검색칸. 큰 제목이 접혀도 남는다
   */
  bottom?: React.ReactNode;

  /**
   * 머리 아래 가장자리의 진행 선(0–100) — 단계가 있는 흐름(운동 · 가입) · 불러오는 중
   */
  progress?: number;

  /**
   * 진행 선의 이름
   * @default '진행'
   */
  progressLabel?: string;

  /**
   * 스크롤하기 전엔 바탕 없이 투명하다 — 위에 큰 사진이 있는 상세 화면. 본문이 밑으로 들어가면 바탕이 생긴다(`sticky`일 때).
   * 사진을 머리 밑까지 올리려면 사진에 `margin-top: calc(var(--nw-app-bar-height) * -1)`
   * @default false
   */
  transparent?: boolean;
}

/** 머리를 스크롤하는 상자. 문서가 스크롤하면 null(= window) */
function scrollParent(node: HTMLElement): HTMLElement | null {
  let el = node.parentElement;
  while (el && el !== document.body && el !== document.documentElement) {
    if (/(auto|scroll|overlay)/.test(getComputedStyle(el).overflowY)) return el;
    el = el.parentElement;
  }
  return null;
}

/**
 * NEOWAVE AppBar — `nw-app-bar`
 *
 * 모바일 화면 위의 머리(`<header>` 랜드마크): 뒤로 · 앞 버튼, 제목과 작은 글, 오른쪽 버튼.
 * 기본으로 화면 위에 붙어 있고(sticky) 본문이 밑으로 스크롤되면 아래선이 생긴다.
 * `large`면 큰 제목이 머리 아래에 있다가 스크롤하면 머리 밑으로 들어가고, 그때 머리에 작은 제목이 나타난다.
 * 바탕은 페이지 색(`--nw-canvas`) — 카드 묶음 바탕(`--nw-canvas-grouped`) 화면이면 조상에 `--nw-app-bar-bg`를 준다.
 * 머리 아래에 따라오는 줄(`bottom` — 탭 · 칩), 가장자리 진행 선(`progress`), 사진 위 투명한 머리(`transparent`)를 고를 수 있다.
 *
 * @example
 * ```tsx
 * <AppBar
 *   title="장바구니"
 *   onBack={stack.pop}
 *   actions={<AppBarAction icon={<Icon name="search" />} label="검색" />}
 * />
 * ```
 */
export const AppBar = forwardRef<HTMLElement, AppBarProps>(
  (
    {
      title,
      subtitle,
      leading,
      onBack,
      backLabel = '뒤로',
      actions,
      large = false,
      sticky = true,
      divider = 'scroll',
      align = 'start',
      titleAs = 'h1',
      bottom,
      progress,
      progressLabel = '진행',
      transparent = false,
      className,
      ...props
    },
    ref,
  ) => {
    const innerRef = useRef<HTMLElement | null>(null);
    const setRefs = useCallback(
      (node: HTMLElement | null) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    // 스크롤 상태를 속성으로: data-scrolled(아래선), data-collapsed(큰 제목이 머리 밑으로 들어감)
    useEffect(() => {
      const header = innerRef.current;
      if (!header || !sticky) return undefined;
      const scroller = scrollParent(header);
      const target: HTMLElement | Window = scroller ?? window;
      let frame = 0;
      const measure = () => {
        frame = 0;
        let scrolled = (scroller ? scroller.scrollTop : window.scrollY) > 0;
        if (large) {
          const bar = header.querySelector<HTMLElement>('.nw-app-bar__bar');
          const big = header.querySelector<HTMLElement>('.nw-app-bar__large');
          // 큰 제목 줄이 머리 밑으로 60% 넘게 들어갔으면 접힌 것
          scrolled =
            !!bar &&
            !!big &&
            big.getBoundingClientRect().bottom - bar.getBoundingClientRect().bottom < big.offsetHeight * 0.4;
          header.toggleAttribute('data-collapsed', scrolled);
        }
        header.toggleAttribute('data-scrolled', scrolled);
      };
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(measure);
      };
      measure();
      target.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        target.removeEventListener('scroll', onScroll);
        if (frame) cancelAnimationFrame(frame);
        header.removeAttribute('data-scrolled');
        header.removeAttribute('data-collapsed');
      };
    }, [sticky, large]);

    const Title = titleAs;
    const hasTitle = title !== undefined && title !== null && title !== false;
    const hasLeading = !!onBack || (leading !== undefined && leading !== null && leading !== false);

    return (
      <header
        ref={setRefs}
        className={cx(
          'nw-app-bar',
          ALIGN[align],
          DIVIDER[divider],
          sticky && 'nw-app-bar--sticky',
          large && 'nw-app-bar--large',
          transparent && 'nw-app-bar--transparent',
          className,
        )}
        {...props}
      >
        <div className="nw-app-bar__bar">
          {hasLeading && (
            <div className="nw-app-bar__leading">
              {onBack && (
                <Button variant="ghost" shape="circle" size="xl" aria-label={backLabel} onClick={onBack}>
                  <Icon name="chevron-left" size={24} />
                </Button>
              )}
              {leading}
            </div>
          )}
          {/* 큰 제목이 있으면 머리의 작은 제목은 그 복사본 — 낭독기에서 숨긴다 */}
          <div className="nw-app-bar__heading" aria-hidden={large || undefined}>
            {hasTitle &&
              (large ? (
                <span className="nw-app-bar__title">{title}</span>
              ) : (
                <Title className="nw-app-bar__title">{title}</Title>
              ))}
            {!large && subtitle && <p className="nw-app-bar__subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="nw-app-bar__actions">{actions}</div>}
        </div>
        {large && (
          <div className="nw-app-bar__large">
            {hasTitle && <Title className="nw-app-bar__large-title">{title}</Title>}
            {subtitle && <p className="nw-app-bar__subtitle">{subtitle}</p>}
          </div>
        )}
        {bottom != null && bottom !== false && <div className="nw-app-bar__bottom">{bottom}</div>}
        {progress !== undefined && (
          <div
            className="nw-app-bar__progress"
            role="progressbar"
            aria-label={progressLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(Math.min(100, Math.max(0, progress)))}
            style={{ '--_progress': Math.min(100, Math.max(0, progress)) / 100 } as React.CSSProperties}
          />
        )}
      </header>
    );
  },
);

AppBar.displayName = 'AppBar';

export interface AppBarActionProps extends Omit<ButtonProps, 'children' | 'shape'> {
  /** 아이콘 */
  icon: React.ReactNode;

  /** 버튼 이름 — 아이콘만 보이므로 낭독기가 읽는 이름이 된다 */
  label: string;

  /** 아이콘 모서리 표시 — 수 > 0이면 개수(99+), `true`면 점 */
  badge?: number | boolean;

  /**
   * 표시를 읽어 줄 문구
   * @default 수면 'N개', 점이면 '새 소식 있음'
   */
  badgeLabel?: string;
}

/**
 * AppBar 오른쪽 · 앞의 아이콘 버튼(48px 누르는 곳). `badge`로 장바구니 수 · 새 알림 점을 단다.
 *
 * ```tsx
 * <AppBarAction icon={<Icon name="shopping-cart" />} label="장바구니" badge={3} onClick={openCart} />
 * ```
 */
export const AppBarAction = forwardRef<HTMLButtonElement, AppBarActionProps>(
  ({ icon, label, badge, badgeLabel, variant = 'ghost', size = 'xl', className, ...props }, ref) => {
    const badgeText = iconBadgeText(badge, badgeLabel);
    return (
      <Button
        ref={ref as React.Ref<HTMLElement>}
        variant={variant}
        size={size}
        shape="circle"
        className={cx('nw-app-bar__action', className)}
        aria-label={badgeText ? `${label}, ${badgeText}` : label}
        {...props}
      >
        {badge === undefined ? icon : <BadgedIcon icon={icon} badge={badge} />}
      </Button>
    );
  },
);

AppBarAction.displayName = 'AppBarAction';

export default AppBar;
