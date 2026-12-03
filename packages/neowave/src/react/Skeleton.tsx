import React, { forwardRef } from 'react';
import { cx } from './utils';

// `as`로 어떤 태그든 렌더할 수 있으므로 속성도 넓게 받는다.
// AllHTMLAttributes에도 `as`(=<link as>)가 있어 이름이 겹치므로 걷어낸다.
export interface SkeletonProps extends Omit<React.AllHTMLAttributes<HTMLDivElement>, 'as'> {
  /**
   * 렌더할 태그
   * @default 'div'
   */
  as?: React.ElementType;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Skeleton — `nw-skeleton`
 *
 * 크기는 스스로 정하지 않는다. `style`이나 소비자 CSS로 `width` / `height`를 준다.
 *
 * @example
 * ```tsx
 * <Skeleton style={{ width: '100%', height: '8rem' }} />
 * <Skeleton style={{ width: '4rem', height: '4rem', borderRadius: '50%' }} />
 * ```
 */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(({
  as: Component = 'div',
  className,
  children,
  ...props
}, ref) => (
  <Component
    ref={ref}
    aria-hidden="true"
    className={cx('nw-skeleton', className)}
    {...props}
  >
    {children}
  </Component>
));

Skeleton.displayName = 'Skeleton';

export interface SkeletonTextProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 줄 수
   * @default 3
   */
  lines?: number;

  /**
   * 마지막 줄을 짧게 만들어 문단처럼 보이게 한다
   * @default true
   */
  shortLastLine?: boolean;
}

/**
 * NEOWAVE SkeletonText — 여러 줄짜리 글 자리 표시 (`nw-skeleton-text`)
 *
 * @example
 * ```tsx
 * <SkeletonText lines={4} />
 * ```
 */
export const SkeletonText = forwardRef<HTMLDivElement, SkeletonTextProps>(({
  lines = 3,
  shortLastLine = true,
  className,
  ...props
}, ref) => (
  <div ref={ref} className={cx('nw-skeleton-text', className)} {...props}>
    {Array.from({ length: lines }, (_, i) => (
      <Skeleton
        key={i}
        className={cx(
          'nw-skeleton-text__line',
          shortLastLine && i === lines - 1 && 'nw-skeleton-text__line--short',
        )}
      />
    ))}
  </div>
));

SkeletonText.displayName = 'SkeletonText';

export default Skeleton;
