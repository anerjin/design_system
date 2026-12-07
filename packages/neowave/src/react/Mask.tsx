import React, { forwardRef } from 'react';
import { cx } from './utils';

export type MaskShape =
  | 'squircle' | 'heart' | 'hexagon' | 'hexagon-2'
  | 'decagon' | 'pentagon' | 'diamond' | 'circle'
  | 'star' | 'star-2'
  | 'triangle' | 'triangle-2' | 'triangle-3' | 'triangle-4';

export type MaskHalf = 1 | 2;

const SHAPE: Record<MaskShape, string> = {
  squircle: 'nw-mask--squircle',
  heart: 'nw-mask--heart',
  hexagon: 'nw-mask--hexagon',
  'hexagon-2': 'nw-mask--hexagon-2',
  decagon: 'nw-mask--decagon',
  pentagon: 'nw-mask--pentagon',
  diamond: 'nw-mask--diamond',
  circle: 'nw-mask--circle',
  star: 'nw-mask--star',
  'star-2': 'nw-mask--star-2',
  triangle: 'nw-mask--triangle',
  'triangle-2': 'nw-mask--triangle-2',
  'triangle-3': 'nw-mask--triangle-3',
  'triangle-4': 'nw-mask--triangle-4',
};

const HALF: Record<MaskHalf, string> = {
  1: 'nw-mask--half-1',
  2: 'nw-mask--half-2',
};

// `as`로 어떤 태그든 렌더할 수 있으므로 속성도 넓게 받는다.
// HTMLAttributes만 쓰면 `as="img"`일 때 src/alt를 넘길 수 없다.
// AllHTMLAttributes에도 `as`(=<link as>)가 있어 이름이 겹치므로 걷어낸다.
/** 가장자리를 투명하게 — x: 양옆(흐르는 띠) · y: 위아래(스크롤 목록) · top · bottom: 한쪽(바닥으로 번지는 그림) */
export type MaskFade = 'x' | 'y' | 'top' | 'bottom';
/** 투명해지는 길이 — sm 6% · md 12% · lg 25% · full 끝까지(한쪽 fade에서 전체 그라데이션) */
export type MaskFadeSize = 'sm' | 'md' | 'lg' | 'full';

const FADE: Record<MaskFade, string> = {
  x: 'nw-mask--fade-x',
  y: 'nw-mask--fade-y',
  top: 'nw-mask--fade-top',
  bottom: 'nw-mask--fade-bottom',
};

const FADE_SIZE: Record<MaskFadeSize, string | undefined> = {
  sm: 'nw-mask--fade-sm',
  md: undefined,
  lg: 'nw-mask--fade-lg',
  full: 'nw-mask--fade-full',
};

export interface MaskProps extends Omit<React.AllHTMLAttributes<HTMLElement>, 'as'> {
  /** 잘라낼 모양. fade만 쓸 때는 비운다 */
  shape?: MaskShape;
  /** 가장자리를 투명하게 흐린다(모양과 함께 쓰지 않는다) */
  fade?: MaskFade;
  /**
   * 흐려지는 길이
   * @default 'md'
   */
  fadeSize?: MaskFadeSize;

  /** 모양의 절반만 보여준다 (1 = 위/왼쪽, 2 = 아래/오른쪽) */
  half?: MaskHalf;

  /**
   * 렌더할 태그
   * @default 'div'
   */
  as?: React.ElementType;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Mask — `nw-mask`
 *
 * 요소를 지정한 모양으로 잘라낸다. 이미지에 가장 많이 쓴다.
 *
 * @example
 * ```tsx
 * <Mask shape="squircle" as="img" src="/user.jpg" alt="" width={96} height={96} />
 * <Mask shape="heart" style={{ width: 96, height: 96, background: 'var(--nw-primary)' }} />
 * ```
 */
export const Mask = forwardRef<HTMLElement, MaskProps>(({
  shape,
  fade,
  fadeSize = 'md',
  half,
  as: Component = 'div',
  className,
  children,
  ...props
}, ref) => (
  <Component
    ref={ref}
    className={cx(
      'nw-mask',
      shape && SHAPE[shape],
      half && HALF[half],
      fade && FADE[fade],
      fade && FADE_SIZE[fadeSize],
      className,
    )}
    {...props}
  >
    {children}
  </Component>
));

Mask.displayName = 'Mask';

export default Mask;
