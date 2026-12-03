import React, { forwardRef } from 'react';
import { cx } from './utils';

export type TypographyVariant =
  | 'display1' | 'display2' | 'display3' | 'display4'
  | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  | 'subtitle1' | 'subtitle2'
  | 'body1' | 'body2'
  | 'caption' | 'overline';

export type TypographyAlign = 'left' | 'center' | 'right' | 'justify';
export type TypographyWeight = 'light' | 'regular' | 'medium' | 'semibold' | 'bold' | 'black';
export type TypographyColor =
  | 'primary' | 'secondary' | 'accent' | 'neutral'
  | 'info' | 'success' | 'warning' | 'error'
  | 'muted' | 'inherit';
export type TypographyTransform = 'none' | 'capitalize' | 'uppercase' | 'lowercase';
export type TypographyDecoration = 'none' | 'underline' | 'line-through' | 'overline';
export type TypographyDisplay = 'inline' | 'inline-block' | 'block';

const VARIANT: Record<TypographyVariant, string> = {
  display1: 'nw-typography--display1',
  display2: 'nw-typography--display2',
  display3: 'nw-typography--display3',
  display4: 'nw-typography--display4',
  h1: 'nw-typography--h1',
  h2: 'nw-typography--h2',
  h3: 'nw-typography--h3',
  h4: 'nw-typography--h4',
  h5: 'nw-typography--h5',
  h6: 'nw-typography--h6',
  subtitle1: 'nw-typography--subtitle1',
  subtitle2: 'nw-typography--subtitle2',
  body1: 'nw-typography--body1',
  body2: 'nw-typography--body2',
  caption: 'nw-typography--caption',
  overline: 'nw-typography--overline',
};

/** 변형별 기본 태그 */
const ELEMENT: Record<TypographyVariant, React.ElementType> = {
  display1: 'h1',
  display2: 'h1',
  display3: 'h2',
  display4: 'h2',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  h5: 'h5',
  h6: 'h6',
  subtitle1: 'h6',
  subtitle2: 'h6',
  body1: 'p',
  body2: 'p',
  caption: 'span',
  overline: 'span',
};

const ALIGN: Record<TypographyAlign, string> = {
  left: 'nw-typography--align-left',
  center: 'nw-typography--align-center',
  right: 'nw-typography--align-right',
  justify: 'nw-typography--align-justify',
};

const WEIGHT: Record<TypographyWeight, string> = {
  light: 'nw-typography--weight-light',
  regular: 'nw-typography--weight-regular',
  medium: 'nw-typography--weight-medium',
  semibold: 'nw-typography--weight-semibold',
  bold: 'nw-typography--weight-bold',
  black: 'nw-typography--weight-black',
};

/** 역할색 글자는 밝은 바탕에서 읽히는 `--nw-<역할>-strong`을 쓴다 */
const COLOR: Record<TypographyColor, string> = {
  primary: 'nw-typography--primary',
  secondary: 'nw-typography--secondary',
  accent: 'nw-typography--accent',
  neutral: 'nw-typography--neutral',
  info: 'nw-typography--info',
  success: 'nw-typography--success',
  warning: 'nw-typography--warning',
  error: 'nw-typography--error',
  muted: 'nw-typography--muted',
  inherit: 'nw-typography--inherit',
};

const TRANSFORM: Record<TypographyTransform, string> = {
  none: 'nw-typography--transform-none',
  capitalize: 'nw-typography--transform-capitalize',
  uppercase: 'nw-typography--transform-uppercase',
  lowercase: 'nw-typography--transform-lowercase',
};

const DECORATION: Record<TypographyDecoration, string> = {
  none: 'nw-typography--decoration-none',
  underline: 'nw-typography--decoration-underline',
  'line-through': 'nw-typography--decoration-line-through',
  overline: 'nw-typography--decoration-overline',
};

const DISPLAY: Record<TypographyDisplay, string> = {
  inline: 'nw-typography--inline',
  'inline-block': 'nw-typography--inline-block',
  block: 'nw-typography--block',
};

/**
 * 줄 수 제한.
 *
 * 클래스는 조립하지 않고 지원하는 값을 여기에 모두 리터럴로 적어 둔다.
 */
const CLAMP: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'nw-typography--clamp-1',
  2: 'nw-typography--clamp-2',
  3: 'nw-typography--clamp-3',
  4: 'nw-typography--clamp-4',
  5: 'nw-typography--clamp-5',
  6: 'nw-typography--clamp-6',
};

export interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * 텍스트 역할
   * @default 'body1'
   */
  variant?: TypographyVariant;

  /** 렌더할 태그를 직접 지정한다 */
  as?: React.ElementType;

  /** 정렬 */
  align?: TypographyAlign;

  /** 굵기. 지정하면 변형의 기본 굵기를 덮어쓴다 */
  weight?: TypographyWeight;

  /** 색상 */
  color?: TypographyColor;

  /** 대소문자 변환 */
  transform?: TypographyTransform;

  /** 밑줄·취소선 */
  decoration?: TypographyDecoration;

  /** 표시 방식 */
  display?: TypographyDisplay;

  /** 기울임 */
  italic?: boolean;

  /** 한 줄로 자르고 말줄임표 */
  truncate?: boolean;

  /** 지정한 줄 수로 자른다 (1~6) */
  clamp?: 1 | 2 | 3 | 4 | 5 | 6;

  /** 드래그 선택 방지 */
  noSelect?: boolean;

  /** 아래쪽 여백 추가 */
  gutterBottom?: boolean;

  children?: React.ReactNode;
}

/**
 * NEOWAVE Typography — `nw-typography`
 *
 * 변형별 크기·굵기·자간을 NEOWAVE 타입 스케일로 묶는다(neowave.one 섹션 제목의 촘촘한 자간,
 * `overline`은 강조색 라벨). 큰 제목(display1~3, h1)은 화면 폭에 따라 줄어든다.
 * 나머지 속성도 모두 `@layer components` 안의 `nw-typography--*` 수정자로 붙으므로
 * `className`으로 준 소비자 CSS(레이어 밖)가 이긴다.
 *
 * @example
 * ```tsx
 * <Typography variant="h2">제목</Typography>
 * <Typography variant="body2" color="muted" clamp={2}>긴 설명…</Typography>
 * ```
 */
export const Typography = forwardRef<HTMLElement, TypographyProps>(({
  variant = 'body1',
  as,
  align,
  weight,
  color,
  transform,
  decoration,
  display,
  italic = false,
  truncate = false,
  clamp,
  noSelect = false,
  gutterBottom = false,
  className,
  children,
  ...props
}, ref) => {
  const Component = (as ?? ELEMENT[variant]) as React.ElementType;

  return (
    <Component
      ref={ref}
      className={cx(
        'nw-typography',
        VARIANT[variant],
        align && ALIGN[align],
        weight && WEIGHT[weight],
        color && COLOR[color],
        transform && TRANSFORM[transform],
        decoration && DECORATION[decoration],
        display && DISPLAY[display],
        italic && 'nw-typography--italic',
        truncate && 'nw-typography--truncate',
        clamp && CLAMP[clamp],
        noSelect && 'nw-typography--no-select',
        gutterBottom && 'nw-typography--gutter',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
});

Typography.displayName = 'Typography';

export default Typography;
