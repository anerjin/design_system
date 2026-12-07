import React, { forwardRef, useId } from 'react';
import { cx } from './utils';

export type FilterSize = 'sm' | 'md';

const SIZE: Record<FilterSize, string> = {
  sm: '',
  md: 'nw-filter--md',
};

export interface FilterOption {
  /** 값 */
  value: string;
  /** 표시할 글자 */
  label: string;
  /** 글자 뒤 흐린 개수("한식 12") — 스크린리더는 "한식 12개"로 읽는다 */
  count?: number;
}

export interface FilterProps extends Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onChange'> {
  /** 선택지 목록 */
  options: FilterOption[];

  /** 선택된 값 (제어) */
  value?: string;

  /** 처음 선택될 값 (비제어) */
  defaultValue?: string;

  /** 라디오 그룹 이름 */
  name?: string;

  /**
   * 선택 해제 버튼의 글자
   * @default '×'
   */
  resetLabel?: string;

  /** 선택이 바뀔 때 호출된다. 해제하면 빈 문자열이 온다 */
  onChange?: (value: string) => void;

  /**
   * 고르면 나머지를 접는다. false면 모두 남기고 고른 칩만 칠한다(분류 칩 줄 — 다른 칩으로 바로 옮겨 간다)
   * @default true
   */
  collapse?: boolean;

  /**
   * 칩 높이 — md는 모바일 · 넓은 도구 막대(누르기 쉬운 높이)
   * @default 'sm'
   */
  size?: FilterSize;
}

/**
 * NEOWAVE Filter — `nw-filter`
 *
 * 고르면 나머지 선택지가 접히고 해제 버튼만 남는다(`collapse={false}`면 모두 남는다).
 * 라디오 버튼이라 JS 없이도 동작한다. 선택지에 `count`를 주면 글자 뒤에 흐린 개수.
 *
 * @example
 * ```tsx
 * <Filter
 *   options={[
 *     { value: 'svelte', label: 'Svelte' },
 *     { value: 'vue', label: 'Vue' },
 *     { value: 'react', label: 'React' },
 *   ]}
 *   onChange={setFramework}
 * />
 * ```
 */
export const Filter = forwardRef<HTMLFormElement, FilterProps>(({
  options,
  value,
  defaultValue,
  name,
  resetLabel = '×',
  onChange,
  collapse = true,
  size = 'sm',
  className,
  ...props
}, ref) => {
  const autoName = useId();
  const groupName = name ?? autoName;
  const isControlled = value !== undefined;

  return (
    <form
      ref={ref}
      className={cx('nw-filter', SIZE[size], !collapse && 'nw-filter--keep', className)}
      onReset={() => onChange?.('')}
      {...props}
    >
      <input
        className="nw-filter__reset"
        type="reset"
        value={resetLabel}
        aria-label="선택 해제"
      />

      {options.map((option) => (
        <input
          key={option.value}
          className="nw-filter__option"
          type="radio"
          name={groupName}
          aria-label={option.count === undefined ? option.label : `${option.label} ${option.count}개`}
          data-label={option.label}
          data-count={option.count}
          checked={isControlled ? value === option.value : undefined}
          defaultChecked={isControlled ? undefined : defaultValue === option.value}
          onChange={() => onChange?.(option.value)}
        />
      ))}
    </form>
  );
});

Filter.displayName = 'Filter';

export default Filter;
