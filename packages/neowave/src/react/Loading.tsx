import React, { forwardRef } from 'react';
import { cx, type Color, type Size } from './utils';

export type LoadingVariant = 'spinner' | 'dots' | 'ring' | 'ball' | 'bars' | 'infinity';
export type LabelPosition = 'top' | 'right' | 'bottom' | 'left';

const VARIANT: Record<LoadingVariant, string> = {
  spinner: 'nw-loading--spinner',
  dots: 'nw-loading--dots',
  ring: 'nw-loading--ring',
  ball: 'nw-loading--ball',
  bars: 'nw-loading--bars',
  infinity: 'nw-loading--infinity',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-loading--xs',
  sm: 'nw-loading--sm',
  md: 'nw-loading--md',
  lg: 'nw-loading--lg',
  xl: 'nw-loading--xl',
};

/** 로딩 표시는 글자색(currentColor)을 따라간다. 색 수정자는 역할색으로 바꾼다 */
const COLOR: Record<Color, string> = {
  neutral: 'nw-loading--neutral',
  primary: 'nw-loading--primary',
  secondary: 'nw-loading--secondary',
  accent: 'nw-loading--accent',
  info: 'nw-loading--info',
  success: 'nw-loading--success',
  warning: 'nw-loading--warning',
  error: 'nw-loading--error',
};

/** 문구 위치 — 표시와 문구를 감싼 `nw-loading-field`의 배치 방향 */
const LABEL_POSITION: Record<LabelPosition, string> = {
  top: 'nw-loading-field--top',
  right: 'nw-loading-field--right',
  bottom: 'nw-loading-field--bottom',
  left: 'nw-loading-field--left',
};

export interface LoadingProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 표시 형태
   * @default 'spinner'
   */
  variant?: LoadingVariant;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /** 색상 */
  color?: Color;

  /** 함께 보여줄 문구 */
  label?: React.ReactNode;

  /**
   * 문구 위치
   * @default 'bottom'
   */
  labelPosition?: LabelPosition;
}

/**
 * NEOWAVE Loading — NEOWAVE `loading` 기반
 *
 * 이전 `Spinner`를 대체한다. NEOWAVE 이름을 따라 `Loading`으로 바뀌었고,
 * `type` 속성은 `variant`가 되었으며 `ring` / `ball` / `infinity`가 추가됐다.
 *
 * @example
 * ```tsx
 * <Loading />
 * <Loading variant="dots" color="primary" size="lg" />
 * <Loading label="불러오는 중" />
 * ```
 */
export const Loading = forwardRef<HTMLDivElement, LoadingProps>(({
  variant = 'spinner',
  size = 'md',
  color,
  label,
  labelPosition = 'bottom',
  className,
  ...props
}, ref) => {
  const indicator = (
    <span className={cx('nw-loading', VARIANT[variant], SIZE[size], color && COLOR[color])} />
  );

  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      aria-label={typeof label === 'string' ? label : '불러오는 중'}
      className={cx(
        'nw-loading-field',
        label && LABEL_POSITION[labelPosition],
        className,
      )}
      {...props}
    >
      {indicator}
      {label && <span className="nw-loading-field__label">{label}</span>}
    </div>
  );
});

Loading.displayName = 'Loading';

export interface LoadingOverlayProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * 표시 여부
   * @default true
   */
  visible?: boolean;

  /**
   * 화면 전체를 덮는다. 끄면 `position: relative`인 부모를 덮는다.
   * @default false
   */
  fullScreen?: boolean;

  /** 함께 보여줄 문구 */
  label?: React.ReactNode;

  /** 안쪽 Loading에 전달할 속성 */
  loadingProps?: LoadingProps;
}

/**
 * NEOWAVE LoadingOverlay — 영역을 덮는 로딩 표시
 *
 * `nw-loading-overlay`는 `position: relative`인 부모를 덮고,
 * `fullScreen`이면 `nw-loading-overlay--fullscreen`이 화면 전체를 덮는다.
 *
 * @example
 * ```tsx
 * <div style={{ position: 'relative' }}>
 *   …내용…
 *   <LoadingOverlay visible={loading} label="처리 중" />
 * </div>
 * ```
 */
export const LoadingOverlay = forwardRef<HTMLDivElement, LoadingOverlayProps>(({
  visible = true,
  fullScreen = false,
  label,
  loadingProps,
  className,
  ...props
}, ref) => {
  if (!visible) return null;

  return (
    <div
      ref={ref}
      aria-busy="true"
      className={cx(
        'nw-loading-overlay',
        fullScreen && 'nw-loading-overlay--fullscreen',
        className,
      )}
      {...props}
    >
      <Loading size="lg" label={label} {...loadingProps} />
    </div>
  );
});

LoadingOverlay.displayName = 'LoadingOverlay';

export default Loading;
