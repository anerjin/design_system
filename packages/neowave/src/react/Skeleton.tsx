import React, { forwardRef } from 'react';
import { cx } from './utils';

/** 자리 표시 모양 — 상자 · 원(아바타) · 글 한 줄 · 입력칸 */
export type SkeletonShape = 'rect' | 'circle' | 'text' | 'field';

/** 움직임 — 빛이 지나감 · 깜빡임 · 없음(한 화면에 아주 많을 때) */
export type SkeletonAnimation = 'sheen' | 'pulse' | 'none';

const SHAPE: Record<SkeletonShape, string> = {
  rect: 'nw-skeleton--rect',
  circle: 'nw-skeleton--circle',
  text: 'nw-skeleton--text',
  field: 'nw-skeleton--field',
};

const ANIMATION: Record<SkeletonAnimation, string> = {
  sheen: 'nw-skeleton--sheen',
  pulse: 'nw-skeleton--pulse',
  none: 'nw-skeleton--still',
};

/** 숫자는 px */
const length = (value: number | string | undefined) => (typeof value === 'number' ? `${value}px` : value);

// `as`로 어떤 태그든 렌더할 수 있으므로 속성도 넓게 받는다.
// AllHTMLAttributes에도 `as`(=<link as>)가 있어 이름이 겹치므로 걷어낸다.
export interface SkeletonProps extends Omit<React.AllHTMLAttributes<HTMLDivElement>, 'as' | 'size' | 'width' | 'height'> {
  /**
   * 렌더할 태그
   * @default 'div'
   */
  as?: React.ElementType;

  /**
   * 모양. circle은 정사각형 원(`size` 하나로), text는 글 한 줄 높이(1em) · 작은 라운드,
   * field는 입력칸 높이(`--nw-control-md`) · 입력칸 라운드
   * @default 'rect'
   */
  shape?: SkeletonShape;

  /** 너비 · 높이를 한 번에(원 · 정사각형). 숫자는 px */
  size?: number | string;

  /** 너비. 숫자는 px */
  width?: number | string;

  /** 높이. 숫자는 px */
  height?: number | string;

  /**
   * 움직임. pulse는 빛 대신 흐려졌다 밝아지고, none은 멈춘다(한 화면에 아주 많을 때 · 다른 움직임 안)
   * @default 'sheen'
   */
  animation?: SkeletonAnimation;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Skeleton — `nw-skeleton`
 *
 * 크기는 스스로 정하지 않는다 — `width` · `height` · `size`(숫자는 px)나 소비자 CSS로 준다.
 * 모양(`shape`)이 라운드와 기본 높이를 정한다(원 · 글 한 줄 · 입력칸).
 *
 * @example
 * ```tsx
 * <Skeleton width="100%" height="8rem" />
 * <Skeleton shape="circle" size={40} />
 * <Skeleton shape="text" width="60%" />
 * <Skeleton shape="field" />
 * ```
 */
export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(({
  as: Component = 'div',
  shape = 'rect',
  size,
  width = size,
  height = size,
  animation = 'sheen',
  className,
  style,
  children,
  ...props
}, ref) => (
  <Component
    ref={ref}
    aria-hidden="true"
    className={cx('nw-skeleton', SHAPE[shape], ANIMATION[animation], className)}
    style={width === undefined && height === undefined ? style : { width: length(width), height: length(height), ...style }}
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
