import { Icon } from './Icon';
import React, { forwardRef, useCallback, useEffect, useState } from 'react';
import { cx } from './utils';
import { Select } from './Select';
import { Dropdown } from './Dropdown';
import { Swap } from './Swap';

/** NEOWAVE 테마. 값은 `src/styles/tokens.css`의 `[data-theme]` 셀렉터와 같다. */
export const NEOWAVE_THEMES = ['neowave-light', 'neowave-dark'] as const;

export type NeowaveTheme = (typeof NEOWAVE_THEMES)[number];

export type ThemeControllerVariant = 'select' | 'dropdown' | 'toggle';

/**
 * NEOWAVE 기본 테마. `data-theme`이 없을 때도 `tokens.css`의 `:root`가 이 값을 쓴다.
 */
export const DEFAULT_THEME: NeowaveTheme = 'neowave-light';

const DEFAULT_STORAGE_KEY = 'neowave-theme';

/**
 * 처음 테마: 저장된 값 → 문서에 이미 적힌 `data-theme`(사전 스크립트 등) → `defaultValue`.
 * 서버 렌더(`window` 없음)에서는 `defaultValue`를 쓴다.
 */
function readInitialTheme(storageKey: string | null, defaultValue: string): string {
  if (typeof window === 'undefined') return defaultValue;
  if (storageKey) {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) return saved;
    } catch {
      // 저장소를 막아 둔 브라우저에서는 문서의 값이나 기본값을 쓴다
    }
  }
  return document.documentElement.getAttribute('data-theme') || defaultValue;
}

export interface ThemeControllerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /**
   * 고를 수 있는 테마 목록
   * @default NEOWAVE_THEMES (neowave-light, neowave-dark)
   */
  themes?: readonly string[];

  /** 선택된 테마 (제어) */
  value?: string;

  /**
   * 처음 테마. 저장된 값이 있으면 그쪽이, 없으면 `<html>`에 이미 적힌 `data-theme`이 우선한다.
   * @default 'neowave-light'
   */
  defaultValue?: string;

  /**
   * 표시 형태.
   * `toggle`은 밝은 테마와 어두운 테마 둘 사이만 오간다.
   * @default 'select'
   */
  variant?: ThemeControllerVariant;

  /** `variant="toggle"`에서 쓸 두 테마 */
  toggleThemes?: [light: string, dark: string];

  /**
   * localStorage 키. `null`을 주면 저장하지 않는다.
   * @default 'neowave-theme'
   */
  storageKey?: string | null;

  /** 테마가 바뀔 때 호출된다 */
  onChange?: (theme: string) => void;
}

/**
 * NEOWAVE ThemeController — `<html data-theme>` 전환
 *
 * 테마는 `--nw-*` 토큰을 `[data-theme]`로 바꿔 끼우는 방식이라, 고른 값을
 * 문서 루트의 `data-theme`에 적고 localStorage에 저장한다.
 *
 * @example
 * ```tsx
 * <ThemeController />
 * <ThemeController variant="toggle" />
 * <ThemeController variant="dropdown" />
 * ```
 */
export const ThemeController = forwardRef<HTMLDivElement, ThemeControllerProps>(
  (
    {
      themes = NEOWAVE_THEMES,
      value,
      defaultValue = DEFAULT_THEME,
      variant = 'select',
      toggleThemes = [DEFAULT_THEME, 'neowave-dark'],
      storageKey = DEFAULT_STORAGE_KEY,
      onChange,
      className,
      ...props
    },
    ref,
  ) => {
    const isControlled = value !== undefined;
    // 첫 렌더부터 실제 테마로 시작한다. defaultValue로 먼저 칠한 뒤 저장값으로 바꾸면
    // 어두운 테마가 밝게 깜빡이고, <head>에서 미리 data-theme를 정한 스크립트도 덮어쓴다.
    const [innerTheme, setInnerTheme] = useState(() => readInitialTheme(storageKey, defaultValue));
    const theme = isControlled ? value : innerTheme;

    // 실제 적용. 이미 같은 값이면 건드리지 않는다.
    useEffect(() => {
      const root = document.documentElement;
      if (root.getAttribute('data-theme') !== theme) root.setAttribute('data-theme', theme);
    }, [theme]);

    const apply = useCallback(
      (next: string) => {
        if (!isControlled) setInnerTheme(next);
        if (storageKey) {
          try {
            localStorage.setItem(storageKey, next);
          } catch {
            // 저장 실패는 무시한다 — 화면 전환에는 영향이 없다
          }
        }
        onChange?.(next);
      },
      [isControlled, storageKey, onChange],
    );

    if (variant === 'toggle') {
      const [lightTheme, darkTheme] = toggleThemes;

      return (
        <div ref={ref} className={cx('nw-theme-controller', className)} {...props}>
          <Swap
            effect="rotate"
            label="테마 전환"
            checked={theme === darkTheme}
            onChange={(checked) => apply(checked ? darkTheme : lightTheme)}
            on={<Icon name="moon" size="1em" className="nw-theme-controller__icon" />}
            off={<Icon name="sun" size="1em" className="nw-theme-controller__icon" />}
          />
        </div>
      );
    }

    if (variant === 'dropdown') {
      return (
        <div ref={ref} className={cx('nw-theme-controller', className)} {...props}>
          <Dropdown
            label={theme}
            align="end"
            menuClassName="nw-theme-controller__menu"
            items={themes.map((name) => ({
              key: name,
              label: name,
              active: name === theme,
              onClick: () => apply(name),
            }))}
          />
        </div>
      );
    }

    return (
      <div ref={ref} className={cx('nw-theme-controller', 'nw-theme-controller--select', className)} {...props}>
        <Select
          aria-label="테마 선택"
          value={theme}
          onChange={(event) => apply(event.target.value)}
          options={themes.map((name) => ({ value: name, label: name }))}
        />
      </div>
    );
  },
);

ThemeController.displayName = 'ThemeController';

export default ThemeController;
