import React, { forwardRef } from 'react';
import { Icon } from './Icon';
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
   * 바깥 사이트 — 새 창으로 열고(`target="_blank"` · `rel="noopener noreferrer"`), 끝에 ↗ 표시와
   * 화면 읽기용 `externalLabel`을 붙인다
   * @default false
   */
  external?: boolean;

  /**
   * 새 창 안내(화면 읽기 프로그램만 읽는다)
   * @default '새 창에서 열림'
   */
  externalLabel?: string;

  /**
   * 끝에 → 화살표 — '자세히 보기' 같은 따로 선 링크. 올리거나 포커스하면 화살표가 앞으로 조금 나간다
   * @default false
   */
  arrow?: boolean;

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
 * <Link href="https://github.com" external>GitHub</Link>
 * <Link href="/changelog" arrow hoverOnly>변경 내역 보기</Link>
 * ```
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(({
  color,
  hoverOnly = false,
  external = false,
  externalLabel = '새 창에서 열림',
  arrow = false,
  as: Component = 'a',
  className,
  children,
  ...props
}, ref) => (
  <Component
    ref={ref}
    className={cx('nw-link', color && COLOR[color], hoverOnly && 'nw-link--hover', arrow && 'nw-link--arrow', className)}
    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : null)}
    {...props}
  >
    {children}
    {external && (
      <>
        <Icon name="arrow-up-right" size="0.9em" className="nw-link__mark" aria-hidden="true" />
        <span className="nw-sr-only"> ({externalLabel})</span>
      </>
    )}
    {arrow && <Icon name="arrow-right" size="0.9em" className="nw-link__arrow" aria-hidden="true" />}
  </Component>
));

Link.displayName = 'Link';

export default Link;
