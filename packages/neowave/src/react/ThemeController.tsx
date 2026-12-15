import { Icon } from './Icon';
import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { cx } from './utils';
import { Select } from './Select';
import { Dropdown } from './Dropdown';
import { Swap } from './Swap';
import type { NeowaveMode } from './theme/appearance';
import { Join } from './Join';
import { Button } from './Button';
import { Swatch, SwatchGroup } from './Swatch';
import type { IconName } from './icon-registry';
import { BRAND_PRESETS, NEOWAVE_STYLE_THEMES } from './theme/registry';
import {
  APPEARANCE_STORAGE_KEY,
  applyAppearance,
  patchStoredAppearance,
  readStoredAppearance,
  resolveMode,
} from './theme/appearance';
import { useAppearance } from './theme/useAppearance';

/** NEOWAVE 테마. 값은 `src/styles/tokens.css`의 `[data-theme]` 셀렉터와 같다. */
export const NEOWAVE_THEMES = ['neowave-light', 'neowave-dark'] as const;

export type NeowaveTheme = (typeof NEOWAVE_THEMES)[number];

/**
 * 표시 형태. segmented(버튼 묶음) · swatches(색 칩)는 세 축 모두, mode에서는 light · dark · system(useAppearance)을 고른다
 */
export type ThemeControllerVariant = 'select' | 'dropdown' | 'toggle' | 'segmented' | 'swatches';
/** segmented 버튼 · swatches 칩 크기 */
export type ThemeControllerSize = 'sm' | 'md' | 'lg';

/**
 * 무엇을 고르는지.
 * - `mode`: 밝기(`data-theme` = `neowave-light|dark`, 함께 `data-nw-mode`). 예전 동작 그대로
 * - `theme`: 스타일 테마(`data-nw-theme`, `NEOWAVE_STYLE_THEMES`)
 * - `brand`: 브랜드 색(`data-nw-brand`, `BRAND_PRESETS`). 빈 값 = 스타일 기본색
 */
export type ThemeControllerAxis = 'mode' | 'theme' | 'brand';

const MODE_VALUE = /^neowave-(light|dark)$/;

/**
 * NEOWAVE 기본 테마. `data-theme`이 없을 때도 `tokens.css`의 `:root`가 이 값을 쓴다.
 */
export const DEFAULT_THEME: NeowaveTheme = 'neowave-light';

const DEFAULT_STORAGE_KEY = 'neowave-theme';

/** 새 저장 키에 값이 실제로 있는가(예전 키에서 옮겨 온 값은 아니다) */
function hasStoredAppearance(): boolean {
  try {
    return localStorage.getItem(APPEARANCE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * 처음 테마: 저장된 값 → 문서에 이미 적힌 `data-theme`(사전 스크립트 등) → `defaultValue`.
 * 기본 키를 쓰면 새 저장 키(`neowave-appearance`)의 모드가 예전 키보다 앞선다 — 다른 고르개·툴바·useAppearance가
 * 바꾼 모드가 다음 로드에서 예전 값으로 되돌아가지 않게.
 * 서버 렌더(`window` 없음)에서는 `defaultValue`를 쓴다.
 */
function readInitialTheme(storageKey: string | null, defaultValue: string): string {
  if (typeof window === 'undefined') return defaultValue;
  let saved: string | null = null;
  if (storageKey) {
    try {
      saved = window.localStorage.getItem(storageKey);
    } catch {
      // 저장소를 막아 둔 브라우저에서는 문서의 값이나 기본값을 쓴다
    }
  }
  // 예전 키에 NEOWAVE 모드가 아닌 앱 테마(`themes`로 준 cupcake 같은)가 있으면 그것이 마지막 선택이다
  if (storageKey === DEFAULT_STORAGE_KEY && (!saved || MODE_VALUE.test(saved)) && hasStoredAppearance()) {
    const stored = readStoredAppearance();
    if (stored) return `neowave-${resolveMode(stored.mode)}`;
  }
  return saved || document.documentElement.getAttribute('data-theme') || defaultValue;
}

export interface ThemeControllerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /**
   * 고르는 축. `theme`·`brand`는 `select`·`dropdown`만 지원한다(`toggle`이면 `select`로 그린다).
   * @default 'mode'
   */
  axis?: ThemeControllerAxis;

  /**
   * 고를 수 있는 값 목록. `mode`는 테마 이름, `theme`은 스타일 id, `brand`는 프리셋 id
   * @default mode: NEOWAVE_THEMES · theme: 등록된 스타일 전부 · brand: 프리셋 전부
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
   * @default mode: 'neowave-theme' · theme/brand: 'neowave-appearance'
   */
  storageKey?: string | null;

  /** 테마가 바뀔 때 호출된다 */
  onChange?: (theme: string) => void;

  /**
   * segmented 버튼 · swatches 칩 크기
   * @default segmented 'sm' · swatches 'md'
   */
  size?: ThemeControllerSize;

  /**
   * segmented를 줄 폭에 꽉 채운다(설정 시트 · 패널)
   * @default false
   */
  block?: boolean;
}

/** segmented · swatches의 mode 선택지(useAppearance의 mode) */
const APPEARANCE_MODES: { value: string; label: string; icon: IconName }[] = [
  { value: 'light', label: '라이트', icon: 'sun' },
  { value: 'dark', label: '다크', icon: 'moon' },
  { value: 'system', label: '시스템', icon: 'monitor' },
];

/** mode 칩의 색 — 화면 테마와 상관없는 실제 밝기(시스템은 반반) */
const MODE_SWATCH: Record<string, string | readonly string[]> = {
  light: 'color-mix(in srgb, white 96%, black)',
  dark: 'color-mix(in srgb, black 88%, white)',
  system: ['color-mix(in srgb, white 96%, black)', 'color-mix(in srgb, black 88%, white)'],
};

function swatchColor(axis: ThemeControllerAxis, value: string): string | readonly string[] {
  if (axis === 'mode') return MODE_SWATCH[value] ?? 'var(--nw-surface)';
  if (axis === 'theme') return NEOWAVE_STYLE_THEMES.find((t) => t.id === value)?.swatch ?? 'var(--nw-surface)';
  if (!value) return 'var(--nw-style-primary)';
  return BRAND_PRESETS.find((p) => p.id === value)?.color ?? value;
}

function patchFor(axis: ThemeControllerAxis, value: string) {
  if (axis === 'mode') return { mode: value as NeowaveMode };
  if (axis === 'theme') return { theme: value };
  return { brand: value || null };
}

/**
 * NEOWAVE ThemeController — 모드 · 스타일 테마 · 브랜드 색 고르개
 *
 * `axis="mode"`(기본)는 예전처럼 `<html data-theme>`(+ `data-nw-mode`)를 바꾸고 `neowave-theme`에 저장한다.
 * `axis="theme" | "brand"`는 `applyAppearance`로 `data-nw-theme`·`data-nw-brand`를 바꾸고 `neowave-appearance`에 저장한다.
 * 다른 곳에서 바꿔도(사전 스크립트, 다른 고르개) 따라온다.
 *
 * @example
 * ```tsx
 * <ThemeController variant="toggle" />
 * <ThemeController axis="theme" />
 * <ThemeController axis="brand" variant="dropdown" />
 * ```
 */
export const ThemeController = forwardRef<HTMLDivElement, ThemeControllerProps>(
  (
    {
      axis = 'mode',
      themes,
      value,
      defaultValue = DEFAULT_THEME,
      variant = 'select',
      toggleThemes = [DEFAULT_THEME, 'neowave-dark'],
      storageKey: storageKeyProp,
      onChange,
      size,
      block = false,
      className,
      ...props
    },
    ref,
  ) => {
    const isControlled = value !== undefined;
    // segmented · swatches는 mode도 data-nw-mode(light · dark · system)를 useAppearance로 고른다
    const usesAppearance = axis !== 'mode' || variant === 'segmented' || variant === 'swatches';
    const storageKey =
      storageKeyProp === undefined ? (usesAppearance ? APPEARANCE_STORAGE_KEY : DEFAULT_STORAGE_KEY) : storageKeyProp;

    // ---- mode: 예전 동작 ----------------------------------------------------
    // 첫 렌더부터 실제 테마로 시작한다. defaultValue로 먼저 칠한 뒤 저장값으로 바꾸면
    // 어두운 테마가 밝게 깜빡이고, <head>에서 미리 data-theme를 정한 스크립트도 덮어쓴다.
    const [innerTheme, setInnerTheme] = useState(() =>
      axis === 'mode' && !usesAppearance ? readInitialTheme(storageKey, defaultValue) : '',
    );
    const modeTheme = isControlled ? value : innerTheme;

    // 실제 적용. 이미 같은 값이면 건드리지 않는다. NEOWAVE 모드 값이면 data-nw-mode도 맞춘다.
    // 마운트 때는 `system`을 그대로 둔다(첫 값은 문서에서 읽은 것이라, 덮으면 OS 따라가기가 꺼진다).
    // 그 뒤에 값이 바뀌면(사용자 선택, 제어 value) 명시적인 모드를 적는다.
    const mounted = useRef(false);
    useEffect(() => {
      if (usesAppearance) return;
      const root = document.documentElement;
      const mode = MODE_VALUE.exec(modeTheme)?.[1];
      const keepSystem = !mounted.current && root.getAttribute('data-nw-mode') === 'system';
      mounted.current = true;
      if (keepSystem) return;
      if (root.getAttribute('data-theme') !== modeTheme) root.setAttribute('data-theme', modeTheme);
      if (mode && root.getAttribute('data-nw-mode') !== mode) root.setAttribute('data-nw-mode', mode);
    }, [usesAppearance, modeTheme]);

    // 다른 고르개 · 툴바가 문서의 테마를 바꾸면 따라간다 — 안 그러면 아이콘이 반대로 남고 다음 클릭이 헛돈다
    useEffect(() => {
      if (usesAppearance || isControlled || typeof MutationObserver === 'undefined') return;
      const root = document.documentElement;
      const observer = new MutationObserver(() => {
        const next = root.getAttribute('data-theme');
        if (next) setInnerTheme(next);
      });
      observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      return () => observer.disconnect();
    }, [usesAppearance, isControlled]);

    // ---- theme · brand: data-nw-* ------------------------------------------
    const { appearance, setAppearance } = useAppearance({ storageKey });
    const appearanceValue =
      axis === 'theme' ? appearance.theme : axis === 'mode' ? appearance.mode : (appearance.brand ?? '');

    // 사전 스크립트(themeScript) 없이 쓰면 저장된 값을 마운트 때 한 번 되살린다(첫 페인트 뒤라 잠깐 기본값이 보인다)
    useEffect(() => {
      if (!usesAppearance || isControlled || !storageKey) return;
      if (document.documentElement.hasAttribute('data-nw-theme')) return;
      const stored = readStoredAppearance(storageKey);
      if (stored) applyAppearance(stored, { storageKey: null });
      // 마운트 때만
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 제어 모드에서는 받은 값을 문서에 적는다
    useEffect(() => {
      if (!usesAppearance || !isControlled) return;
      setAppearance(patchFor(axis, value));
    }, [axis, usesAppearance, isControlled, value, setAppearance]);

    const current = !usesAppearance ? modeTheme : isControlled ? value : appearanceValue;

    const apply = useCallback(
      (next: string) => {
        if (!usesAppearance) {
          if (!isControlled) setInnerTheme(next);
          if (storageKey) {
            try {
              localStorage.setItem(storageKey, next);
            } catch {
              // 저장 실패는 무시한다 — 화면 전환에는 영향이 없다
            }
          }
          const mode = MODE_VALUE.exec(next)?.[1] as 'light' | 'dark' | undefined;
          if (mode && storageKey === DEFAULT_STORAGE_KEY) {
            // themeScript()가 읽는 새 저장 키도 맞춘다. 저장된 원문 객체에 모드만 덮어쓴다
            // (고르지 않은 스타일·브랜드를 기본값으로 채워 저장하면 나중에 바뀐 themeScript 기본값이 먹히지 않는다)
            patchStoredAppearance({ mode });
          }
        } else if (!isControlled) {
          setAppearance(patchFor(axis, next));
        }
        onChange?.(next);
      },
      [axis, usesAppearance, isControlled, storageKey, onChange, setAppearance],
    );

    const options = optionsFor(axis, themes, current, usesAppearance);

    if (variant === 'segmented') {
      return (
        <div ref={ref} className={cx('nw-theme-controller', className)} {...props}>
          <Join segmented fill={block} aria-label={ARIA_LABEL[axis]}>
            {options.map((option) => {
              const icon = axis === 'mode' ? APPEARANCE_MODES.find((mode) => mode.value === option.value)?.icon : undefined;
              return (
                <Button
                  key={option.value || 'default'}
                  size={size ?? 'sm'}
                  aria-pressed={option.value === current}
                  onClick={() => apply(option.value)}
                >
                  {icon && <Icon name={icon} size="1.1em" />}
                  {option.label}
                </Button>
              );
            })}
          </Join>
        </div>
      );
    }

    if (variant === 'swatches') {
      return (
        <div ref={ref} className={cx('nw-theme-controller', className)} {...props}>
          <SwatchGroup
            aria-label={ARIA_LABEL[axis]}
            size={size ?? 'md'}
            value={current}
            onChange={(event) => apply(event.target.value)}
          >
            {options.map((option) => (
              <Swatch
                key={option.value || 'default'}
                value={option.value}
                color={swatchColor(axis, option.value)}
                label={option.label}
              />
            ))}
          </SwatchGroup>
        </div>
      );
    }

    if (variant === 'toggle' && axis === 'mode') {
      const [lightTheme, darkTheme] = toggleThemes;

      return (
        <div ref={ref} className={cx('nw-theme-controller', className)} {...props}>
          <Swap
            effect="rotate"
            label="테마 전환"
            checked={current === darkTheme}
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
            label={options.find((option) => option.value === current)?.label ?? current}
            align="end"
            menuClassName="nw-theme-controller__menu"
            items={options.map((option) => ({
              key: option.value || 'default',
              label: option.label,
              active: option.value === current,
              onClick: () => apply(option.value),
            }))}
          />
        </div>
      );
    }

    return (
      <div ref={ref} className={cx('nw-theme-controller', 'nw-theme-controller--select', className)} {...props}>
        <Select aria-label={ARIA_LABEL[axis]} value={current} onChange={(event) => apply(event.target.value)} options={options} />
      </div>
    );
  },
);

const ARIA_LABEL: Record<ThemeControllerAxis, string> = {
  mode: '테마 선택',
  theme: '스타일 테마 선택',
  brand: '브랜드 색 선택',
};

/** 축별 선택지. 목록에 없는 현재 값(직접 고른 브랜드 hex 등)도 하나 넣어 둔다. */
function optionsFor(axis: ThemeControllerAxis, only: readonly string[] | undefined, current: string, appearanceMode = false) {
  let options: { value: string; label: string }[];
  if (axis === 'mode' && appearanceMode) {
    options = APPEARANCE_MODES.filter((m) => !only || only.includes(m.value)).map(({ value, label }) => ({ value, label }));
  } else if (axis === 'mode') {
    options = (only ?? NEOWAVE_THEMES).map((name) => ({ value: name, label: name }));
  } else if (axis === 'theme') {
    options = NEOWAVE_STYLE_THEMES.filter((t) => !only || only.includes(t.id)).map((t) => ({ value: t.id, label: t.label }));
  } else {
    options = [
      { value: '', label: '기본색' },
      ...BRAND_PRESETS.filter((p) => !only || only.includes(p.id)).map((p) => ({ value: p.id, label: p.label })),
    ];
  }
  if (current && !options.some((option) => option.value === current)) {
    options.push({ value: current, label: axis === 'brand' ? `직접 고른 색 ${current}` : current });
  }
  return options;
}

ThemeController.displayName = 'ThemeController';

export default ThemeController;
