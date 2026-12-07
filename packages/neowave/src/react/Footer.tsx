import React, { Children, forwardRef } from 'react';
import { cx } from './utils';

export type FooterDirection = 'vertical' | 'horizontal';

const DIRECTION: Record<FooterDirection, string> = {
  vertical: 'nw-footer--vertical',
  horizontal: 'nw-footer--horizontal',
};

export interface FooterProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * 열 배치 방향
   * @default 'horizontal'
   */
  direction?: FooterDirection;

  /**
   * 가운데 정렬 (저작권 한 줄짜리 푸터에 쓴다)
   * @default false
   */
  center?: boolean;
  /** 맨 앞 넓은 열(로고 · 한 줄 소개 · 상태). 폭이 넉넉하면 두 칸을 차지한다 */
  brand?: React.ReactNode;
  /** 맨 아래 줄(저작권 · 약관 링크) — 위에 구분선, 양 끝 정렬, 좁으면 줄바꿈 */
  bottom?: React.ReactNode;

  children: React.ReactNode;
}

export interface FooterTitleProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
}

/**
 * NEOWAVE Footer — `nw-footer`
 *
 * 직계 자식(`nav`, `aside` 등) 하나가 한 열이 된다. 가로 배치는 폭이 좁으면 다음 줄로 넘어간다.
 *
 * @example
 * ```tsx
 * <Footer>
 *   <nav>
 *     <Footer.Title>서비스</Footer.Title>
 *     <Link hoverOnly href="/branding">브랜딩</Link>
 *     <Link hoverOnly href="/design">디자인</Link>
 *   </nav>
 * </Footer>
 * ```
 */
const Footer = forwardRef<HTMLElement, FooterProps>(({
  direction = 'horizontal',
  center = false,
  brand,
  bottom,
  className,
  style,
  children,
  ...props
}, ref) => (
  <footer
    ref={ref}
    className={cx('nw-footer', DIRECTION[direction], center && 'nw-footer--center', brand != null && 'nw-footer--brand', className)}
    // The closing row spans every track, so the columns are counted to size the tracks (footer.css)
    style={
      bottom != null
        ? ({ '--_columns': Children.toArray(children).length + (brand != null ? 2 : 0), ...style } as React.CSSProperties)
        : style
    }
    {...props}
  >
    {brand != null && <div className="nw-footer__brand">{brand}</div>}
    {children}
    {bottom != null && <div className="nw-footer__bottom">{bottom}</div>}
  </footer>
));

Footer.displayName = 'Footer';

/** Footer.Title — 각 열의 제목 */
export const FooterTitle = forwardRef<HTMLElement, FooterTitleProps>(({
  className,
  children,
  ...props
}, ref) => (
  <h6 ref={ref as React.Ref<HTMLHeadingElement>} className={cx('nw-footer__title', className)} {...props}>
    {children}
  </h6>
));

FooterTitle.displayName = 'FooterTitle';

export interface FooterComponent
  extends React.ForwardRefExoticComponent<FooterProps & React.RefAttributes<HTMLElement>> {
  Title: typeof FooterTitle;
}

const FooterWithSubcomponents = Footer as FooterComponent;
FooterWithSubcomponents.Title = FooterTitle;

export { FooterWithSubcomponents as Footer };
export default FooterWithSubcomponents;
