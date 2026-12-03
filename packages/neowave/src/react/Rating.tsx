import React, { forwardRef, useId } from 'react';
import { cx, type Color, type Size } from './utils';

export type RatingShape = 'star' | 'star-2' | 'heart' | 'squircle' | 'circle' | 'diamond';

const SHAPE: Record<RatingShape, string> = {
  star: 'nw-rating__item--star',
  'star-2': 'nw-rating__item--star-2',
  heart: 'nw-rating__item--heart',
  squircle: 'nw-rating__item--squircle',
  circle: 'nw-rating__item--circle',
  diamond: 'nw-rating__item--diamond',
};

const SIZE: Record<Size, string> = {
  xs: 'nw-rating--xs',
  sm: 'nw-rating--sm',
  md: 'nw-rating--md',
  lg: 'nw-rating--lg',
  xl: 'nw-rating--xl',
};

/** 채움 색. 수정자가 `--_fill`을 역할색(`--nw-<역할>`)으로 바꾼다 */
const COLOR: Record<Color, string> = {
  neutral: 'nw-rating--neutral',
  primary: 'nw-rating--primary',
  secondary: 'nw-rating--secondary',
  accent: 'nw-rating--accent',
  info: 'nw-rating--info',
  success: 'nw-rating--success',
  warning: 'nw-rating--warning',
  error: 'nw-rating--error',
};

/**
 * `color` 값을 색 수정자로 바꾼다. 역할 이름(`warning`)과 예전 형식(`bg-warning`)을 받는다.
 * 역할이 아니면 `undefined` — 그 문자열은 사용자 클래스로 쓴다.
 */
function colorModifier(color: string): string | undefined {
  const role = color.startsWith('bg-') ? color.slice(3) : color;
  return Object.prototype.hasOwnProperty.call(COLOR, role) ? COLOR[role as Color] : undefined;
}

export interface RatingProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** 선택된 점수 (제어) */
  value?: number;

  /** 처음 선택될 점수 (비제어) */
  defaultValue?: number;

  /**
   * 항목 개수
   * @default 5
   */
  max?: number;

  /**
   * 모양
   * @default 'star'
   */
  shape?: RatingShape;

  /**
   * 크기
   * @default 'md'
   */
  size?: Size;

  /**
   * 채워진 항목의 색. 역할 이름을 준다:
   * `primary` · `secondary` · `accent` · `neutral` · `info` · `success` · `warning` · `error`.
   * 예전 형식 `bg-<역할>`(예: `bg-warning`)도 같은 역할로 받는다.
   * 그 밖의 문자열은 각 항목(`nw-rating__item`)에 붙는 사용자 클래스가 된다 —
   * 소비자 CSS에서 그 클래스의 `background-color`를 정한다.
   * @default 'warning'
   */
  color?: string;

  /**
   * 반 칸 단위로 선택할 수 있게 한다
   * @default false
   */
  half?: boolean;

  /**
   * 점수만 보여주고 바꿀 수 없게 한다
   * @default false
   */
  readOnly?: boolean;

  /** 라디오 그룹 이름. 한 화면에 여러 개 둘 때 겹치지 않게 한다 */
  name?: string;

  /** 점수가 바뀔 때 호출된다 */
  onChange?: (value: number) => void;
}

/**
 * NEOWAVE Rating — `nw-rating`
 *
 * 라디오 버튼 묶음이라 키보드로도 조작할 수 있다.
 * 폼 안에 두면 `name`으로 고른 점수(`"3"`, 반 칸이면 `"2.5"`, 없으면 `"0"`)가 제출된다.
 *
 * @example
 * ```tsx
 * <Rating defaultValue={4} />
 * <Rating value={3} onChange={setScore} shape="heart" color="error" />
 * <Rating value={4.5} half readOnly color="primary" />
 * ```
 */
export const Rating = forwardRef<HTMLDivElement, RatingProps>(({
  value,
  defaultValue,
  max = 5,
  shape = 'star',
  size = 'md',
  color = 'warning',
  half = false,
  readOnly = false,
  name,
  onChange,
  className,
  ...props
}, ref) => {
  const autoName = useId();
  const groupName = name ?? autoName;
  const isControlled = value !== undefined;

  // 반 칸 모드에서는 항목마다 왼쪽/오른쪽 두 개의 라디오가 들어간다
  const steps = half ? max * 2 : max;
  const unit = half ? 0.5 : 1;

  // 역할 색은 묶음의 수정자로, 그 밖의 값은 항목마다 붙는 사용자 클래스로 쓴다
  const colorClass = colorModifier(color);
  const itemClass = colorClass ? undefined : color;

  return (
    <div
      ref={ref}
      className={cx('nw-rating', half && 'nw-rating--half', SIZE[size], colorClass, className)}
      role={readOnly ? 'img' : undefined}
      aria-label={readOnly ? `${value ?? defaultValue ?? 0}점 / ${max}점` : undefined}
      {...props}
    >
      {/* 점수를 지울 수 있는 숨은 항목 */}
      <input
        type="radio"
        name={groupName}
        className="nw-rating__clear"
        value="0"
        aria-label="점수 없음"
        checked={isControlled ? value === 0 : undefined}
        defaultChecked={isControlled ? undefined : (defaultValue ?? 0) === 0}
        disabled={readOnly}
        onChange={() => onChange?.(0)}
      />

      {Array.from({ length: steps }, (_, index) => {
        const itemValue = (index + 1) * unit;

        return (
          <input
            key={itemValue}
            type="radio"
            name={groupName}
            className={cx(
              'nw-rating__item',
              SHAPE[shape],
              half && (index % 2 === 0 ? 'nw-rating__item--half-start' : 'nw-rating__item--half-end'),
              itemClass,
            )}
            value={String(itemValue)}
            aria-label={`${itemValue}점`}
            checked={isControlled ? value === itemValue : undefined}
            defaultChecked={isControlled ? undefined : defaultValue === itemValue}
            disabled={readOnly}
            onChange={() => onChange?.(itemValue)}
          />
        );
      })}
    </div>
  );
});

Rating.displayName = 'Rating';

export default Rating;
