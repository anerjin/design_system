import React, { Children, createContext, forwardRef, isValidElement, useContext, useId } from 'react';
import { Icon } from './Icon';
import { cx, type Size } from './utils';

const SIZE: Record<Size, string> = {
  xs: 'nw-swatch--xs',
  sm: 'nw-swatch--sm',
  md: 'nw-swatch--md',
  lg: 'nw-swatch--lg',
  xl: 'nw-swatch--xl',
};

export type SwatchShape = 'circle' | 'square';
/** 고른 표시 — ring: 칩 바깥 고리(기본) · check: 칩 가운데 체크(상품 색처럼 칩이 커서 고리가 무거울 때) */
export type SwatchIndicator = 'ring' | 'check';

const SHAPE: Record<SwatchShape, string> = {
  circle: 'nw-swatch--circle',
  square: 'nw-swatch--square',
};

interface SwatchGroupContextValue {
  name: string;
  value?: string;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  size?: Size;
  shape?: SwatchShape;
  indicator?: SwatchIndicator;
}

const SwatchGroupContext = createContext<SwatchGroupContextValue | null>(null);

/** 색 하나면 그대로, 여럿이면 같은 몫으로 나눈 원(conic-gradient) */
function swatchBackground(color: string | readonly string[]): string {
  if (typeof color === 'string') return color;
  if (color.length === 1) return color[0];
  // 정지점을 0.4%씩 겹쳐 경계에 안티에일리어싱을 준다(딱 끊으면 1배율에서 계단이 보인다)
  const step = 100 / color.length;
  const soft = 0.4;
  const stops = color.map((c, i) => {
    const from = i === 0 ? 0 : i * step + soft;
    const to = i === color.length - 1 ? 100 : (i + 1) * step - soft;
    return `${c} ${from.toFixed(3)}% ${to.toFixed(3)}%`;
  });
  return `conic-gradient(from -45deg, ${stops.join(', ')})`;
}

export interface SwatchProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'color' | 'value' | 'type'> {
  /**
   * 보여 줄 색. 역할 이름이 아니라 CSS 색이다(`#2563eb`, `var(--nw-style-primary)` …).
   * 배열을 주면 같은 몫으로 나눠 그린다(테마 미리보기: 바탕·글자·강조).
   */
  color: string | readonly string[];

  /** 고를 때 넘어가는 값 */
  value: string;

  /** 이 Swatch만의 변경 이벤트. 주면 그룹의 onChange 대신 이것이 불린다 */
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;

  /** 색 이름. 화면 낭독기 이름(aria-label)이자 마우스를 올리면 뜨는 설명(title)이다 — 색만 있는 컨트롤이라 꼭 준다 */
  label: string;

  /**
   * 크기 (16 / 20 / 24 / 32 / 40px, 선택 고리 제외)
   * @default 'md' — 그룹 안에서는 그룹의 size
   */
  size?: Size;

  /**
   * 모양
   * @default 'circle' — 그룹 안에서는 그룹의 shape
   */
  shape?: SwatchShape;
  /**
   * 고른 표시
   * @default 'ring' — 그룹 안에서는 그룹의 indicator
   */
  indicator?: SwatchIndicator;
  /**
   * 칩에 사선을 긋는다(품절 · 쓸 수 없는 색). 고를 수는 있다 — 막으려면 disabled를 함께 준다
   * @default false
   */
  crossed?: boolean;
}

/**
 * NEOWAVE Swatch — `nw-swatch`
 *
 * 색 하나를 고르는 라디오. 네이티브 `<input type="radio">`가 칩 위에 투명하게 겹쳐 있어
 * 키보드(Tab으로 들어가 방향키로 이동)와 폼 제출이 브라우저에서 나온다.
 * 고른 칩은 바깥 고리(selected 색)로 표시하고, 칩과 고리 사이 틈은 비어 있어 어느 면 위에서도 보인다.
 *
 * @example
 * ```tsx
 * <SwatchGroup label="브랜드 색" value={brand} onChange={(e) => setBrand(e.target.value)}>
 *   <Swatch value="blue" color="#2563eb" label="파랑" />
 *   <Swatch value="red" color="#dc2626" label="빨강" />
 * </SwatchGroup>
 * ```
 */
export const Swatch = forwardRef<HTMLInputElement, SwatchProps>(({
  color,
  value,
  label,
  size,
  shape,
  indicator,
  crossed = false,
  className,
  style,
  name,
  checked,
  onChange,
  title,
  ...props
}, ref) => {
  const group = useContext(SwatchGroupContext);
  const resolvedSize = size ?? group?.size ?? 'md';
  const resolvedShape = shape ?? group?.shape ?? 'circle';
  const resolvedIndicator = indicator ?? group?.indicator ?? 'ring';
  const resolvedChecked = checked
    ?? (group && group.value !== undefined ? group.value === value : undefined);

  return (
    <label
      className={cx(
        'nw-swatch',
        SIZE[resolvedSize],
        SHAPE[resolvedShape],
        resolvedIndicator === 'check' && 'nw-swatch--check',
        crossed && 'nw-swatch--crossed',
        className,
      )}
      title={title ?? label}
      style={style}
    >
      <input
        ref={ref}
        type="radio"
        className="nw-swatch__input"
        name={name ?? group?.name}
        value={value}
        checked={resolvedChecked}
        onChange={onChange ?? group?.onChange}
        aria-label={label}
        {...props}
      />
      <span
        className="nw-swatch__chip"
        aria-hidden="true"
        style={{ '--_swatch': swatchBackground(color) } as React.CSSProperties}
      />
      {resolvedIndicator === 'check' && (
        <span className="nw-swatch__check" aria-hidden="true">
          <Icon name="check" />
        </span>
      )}
    </label>
  );
});

Swatch.displayName = 'Swatch';

export interface SwatchGroupProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange'> {
  /** 그룹 제목(`<legend>`). 없으면 `aria-label`을 준다 */
  label?: React.ReactNode;

  /** 자식 Swatch가 공유할 name. 주지 않으면 그룹마다 고유한 이름을 만든다 */
  name?: string;

  /** 선택된 값 (제어 컴포넌트) */
  value?: string;

  /** 선택 변경 이벤트 — `event.target.value`가 고른 Swatch의 value */
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;

  /** 자식 Swatch의 기본 크기 */
  size?: Size;

  /** 자식 Swatch의 기본 모양 */
  shape?: SwatchShape;
  /** 자식 Swatch의 고른 표시 */
  indicator?: SwatchIndicator;
  /**
   * 제목 뒤에 고른 색의 이름(그 Swatch의 label)을 흐리게 붙인다 — "색상 차콜"
   * @default false
   */
  showValue?: boolean;
  children: React.ReactNode;
}

/**
 * NEOWAVE SwatchGroup — `nw-swatch-group` (`<fieldset>` + `<legend>`)
 *
 * 자식 Swatch에 name·선택값·크기·모양을 컨텍스트로 내려준다.
 */
export const SwatchGroup = forwardRef<HTMLFieldSetElement, SwatchGroupProps>(({
  label,
  name,
  value,
  onChange,
  size,
  shape,
  indicator,
  showValue = false,
  className,
  children,
  ...props
}, ref) => {
  const autoName = useId();
  let valueLabel: string | undefined;
  if (showValue && value !== undefined) {
    for (const child of Children.toArray(children)) {
      if (isValidElement<SwatchProps>(child) && child.props.value === value) valueLabel = child.props.label;
    }
  }
  return (
    <SwatchGroupContext.Provider value={{ name: name ?? autoName, value, onChange, size, shape, indicator }}>
      <fieldset ref={ref} className={cx('nw-swatch-group', className)} {...props}>
        {label && (
          <legend className="nw-swatch-group__legend">
            {label}
            {valueLabel && (
              <>
                {' '}
                <span className="nw-swatch-group__value">{valueLabel}</span>
              </>
            )}
          </legend>
        )}
        <div className="nw-swatch-group__items">{children}</div>
      </fieldset>
    </SwatchGroupContext.Provider>
  );
});

SwatchGroup.displayName = 'SwatchGroup';

export default Swatch;
