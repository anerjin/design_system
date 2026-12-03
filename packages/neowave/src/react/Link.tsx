import React, { forwardRef } from 'react';
import { cx, type Color } from './utils';

const COLOR: Record<Color, string> = {
  neutral: 'nw-link--neutral',
  primary: 'nw-link--primary',
  secondary: 'nw-link--secondary',
  accent: 'nw-link--accent',
  info: 'nw-link--info',
  success: 'nw-link--success',
  warning: 'nw-link--warning',
  error: 'nw-link--error',
};

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** 색상 */
  color?: Color;

  /**
   * 평소엔 밑줄을 감추고, 마우스를 올리거나 키보드로 포커스하면 글자 시작 쪽부터 밑줄을 그린다.
   * 동작 줄이기 설정에서는 그리지 않고 페이드인한다.
   * @default false
   */
  hoverOnly?: boolean;

  /**
   * 렌더할 컴포넌트. Next.js의 `Link` 등을 끼워 넣을 때 쓴다.
   * @default 'a'
   */
  as?: React.ElementType;

  children: React.ReactNode;
}

/**
 * NEOWAVE Link — `nw-link`
 *
 * 색을 주지 않으면 주변 글자색을 따른다. 색을 주면 밝은 바탕에서도 읽히는
 * `--nw-<역할>-strong` 글자색을 쓴다.
 *
 * @example
 * ```tsx
 * <Link href="/docs">문서 보기</Link>
 * <Link href="/pricing" color="primary" hoverOnly>가격</Link>
 * ```
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(({
  color,
  hoverOnly = false,
  as: Component = 'a',
  className,
  children,
  ...props
}, ref) => (
  <Component
    ref={ref}
    className={cx('nw-link', color && COLOR[color], hoverOnly && 'nw-link--hover', className)}
    {...props}
  >
    {children}
  </Component>
));

Link.displayName = 'Link';

export default Link;
