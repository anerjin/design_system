import './appearance.css';
import { useEffect, useId, useState, type CSSProperties } from 'react';
import {
  Avatar,
  Badge,
  BRAND_PRESETS,
  Button,
  Icon,
  NEOWAVE_STYLE_THEMES,
  Progress,
  Radio,
  RadioGroup,
  Range,
  SettingRow,
  Toggle,
  type IconName,
} from '@neowave/core';

export interface AppearanceModuleProps {
  /**
   * 스타일 테마(네오웨이브·스위스·브루탈리즘…)와 강조 색(브랜드 프리셋)도 고른다.
   * 모드·글자 크기처럼 미리보기에만 적용된다(`data-nw-theme`·`data-nw-brand`)
   */
  styles?: boolean;
}

type ThemeChoice = 'light' | 'dark' | 'system';
type Density = 'compact' | 'comfortable' | 'spacious';

const THEMES: { value: ThemeChoice; label: string; icon: IconName }[] = [
  { value: 'light', label: '라이트', icon: 'sun' },
  { value: 'dark', label: '다크', icon: 'moon' },
  { value: 'system', label: '시스템', icon: 'monitor' },
];

const DENSITY: Record<Density, { label: string; gap: string; pad: string }> = {
  compact: { label: '좁게', gap: '6px', pad: '12px' },
  comfortable: { label: '보통', gap: '10px', pad: '16px' },
  spacious: { label: '넓게', gap: '14px', pad: '22px' },
};

const DEFAULTS = { theme: 'system' as ThemeChoice, fontSize: 14, density: 'comfortable' as Density, reduce: false, style: 'neowave', brand: '' };
const BRANDS: { id: string; label: string }[] = [{ id: '', label: '기본' }, ...BRAND_PRESETS];

/** 운영체제의 다크 모드 여부를 따라간다 */
function usePrefersDark() {
  const query = '(prefers-color-scheme: dark)';
  const [dark, setDark] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const change = () => setDark(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  return dark;
}

export function AppearanceModule({ styles = false }: AppearanceModuleProps = {}) {
  const id = useId();
  const [theme, setTheme] = useState<ThemeChoice>(DEFAULTS.theme);
  const [fontSize, setFontSize] = useState(DEFAULTS.fontSize);
  const [density, setDensity] = useState<Density>(DEFAULTS.density);
  const [reduce, setReduce] = useState(DEFAULTS.reduce);
  const [style, setStyle] = useState(DEFAULTS.style);
  const [brand, setBrand] = useState(DEFAULTS.brand);
  const prefersDark = usePrefersDark();
  const dark = theme === 'dark' || (theme === 'system' && prefersDark);
  const mode = dark ? 'dark' : 'light';
  const changed =
    theme !== DEFAULTS.theme ||
    fontSize !== DEFAULTS.fontSize ||
    density !== DEFAULTS.density ||
    reduce !== DEFAULTS.reduce ||
    style !== DEFAULTS.style ||
    brand !== DEFAULTS.brand;

  // 미리보기 안에서만 바뀐다 — 갤러리 전체 테마·모션은 그대로 둔다.
  // 애니메이션 줄이기는 코어의 data-nw-motion="reduced"(prefs 레이어)를 미리보기에만 붙인다
  const previewStyle = {
    '--appearance-fs': `${fontSize}px`,
    '--appearance-gap': DENSITY[density].gap,
    '--appearance-pad': DENSITY[density].pad,
  } as CSSProperties;

  const styleLabel = NEOWAVE_STYLE_THEMES.find((item) => item.id === style)?.label ?? style;
  const brandLabel = BRANDS.find((item) => item.id === brand)?.label ?? brand;
  const summary = `${THEMES.find((t) => t.value === theme)?.label}${theme === 'system' ? `(${dark ? '다크' : '라이트'})` : ''}${styles ? ` · ${styleLabel} · 강조 ${brandLabel}` : ''} · 글자 ${fontSize}px · 밀도 ${DENSITY[density].label}${reduce ? ' · 애니메이션 줄임' : ''}`;

  return (
    <div className="appearance">
      <fieldset className="appearance-themes">
        <legend className="appearance-legend">테마</legend>
        {THEMES.map((option) => (
          <label key={option.value} className="appearance-theme">
            <input
              type="radio"
              name={`${id}-theme`}
              value={option.value}
              checked={theme === option.value}
              onChange={() => setTheme(option.value)}
              className="appearance-theme-input nw-sr-only"
            />
            <span className="appearance-swatch" data-system={option.value === 'system' ? '' : undefined} aria-hidden="true">
              {(option.value === 'system' ? [false, true] : [option.value === 'dark']).map((isDark) => (
                <span key={String(isDark)} className="appearance-swatch-half" data-nw-mode={isDark ? 'dark' : 'light'}>
                  <span className="appearance-swatch-bar" />
                  <span className="appearance-swatch-line" />
                  <span className="appearance-swatch-line appearance-swatch-line--short" />
                </span>
              ))}
              <span className="appearance-swatch-check">
                <Icon name="check" size={12} />
              </span>
            </span>
            <span className="appearance-theme-label">
              <Icon name={option.icon} size={14} />
              {option.label}
            </span>
          </label>
        ))}
      </fieldset>

      {styles && (
        <fieldset className="appearance-styles">
          <legend className="appearance-legend">스타일</legend>
          {NEOWAVE_STYLE_THEMES.map((option) => (
            <label key={option.id} className="appearance-theme appearance-style">
              <input
                type="radio"
                name={`${id}-style`}
                value={option.id}
                checked={style === option.id}
                onChange={() => setStyle(option.id)}
                className="appearance-theme-input nw-sr-only"
              />
              {/* each card renders with that style's own tokens (font, radius, primary) */}
              <span className="appearance-swatch appearance-style-swatch" data-nw-theme={option.id} data-nw-mode={mode} aria-hidden="true">
                <span className="appearance-style-aa">Aa</span>
                <span className="appearance-style-chip" />
                <span className="appearance-swatch-check">
                  <Icon name="check" size={12} />
                </span>
              </span>
              <span className="appearance-theme-label">{option.label}</span>
            </label>
          ))}
        </fieldset>
      )}

      {styles && (
        <fieldset className="appearance-brands">
          <legend className="appearance-legend">
            강조 색 <span className="module-small">{brandLabel}</span>
          </legend>
          {BRANDS.map((option) => (
            <label key={option.id || 'style'} className="appearance-brand" title={option.label}>
              <input
                type="radio"
                name={`${id}-brand`}
                value={option.id}
                checked={brand === option.id}
                onChange={() => setBrand(option.id)}
                aria-label={option.id ? option.label : '스타일 기본색'}
                className="appearance-theme-input nw-sr-only"
              />
              <span
                className="appearance-brand-dot"
                data-nw-theme={style}
                data-nw-mode={mode}
                data-nw-brand={option.id || undefined}
                aria-hidden="true"
              >
                <Icon name="check" size={12} />
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <div className="module-field">
        <label className="appearance-legend" htmlFor={`${id}-size`}>
          글자 크기 <span className="module-small">{fontSize}px</span>
        </label>
        <Range
          id={`${id}-size`}
          min={12}
          max={18}
          step={1}
          value={fontSize}
          onChange={(event) => setFontSize(Number(event.target.value))}
          showTicks
          tickLabels={['작게', '', '기본', '', '', '', '크게']}
          size="sm"
          aria-valuetext={`${fontSize}픽셀`}
        />
      </div>

      <RadioGroup label="밀도" name={`${id}-density`} value={density} onChange={(event) => setDensity(event.target.value as Density)} inline>
        {(Object.keys(DENSITY) as Density[]).map((value) => (
          <Radio key={value} value={value} label={DENSITY[value].label} />
        ))}
      </RadioGroup>

      <SettingRow label="애니메이션 줄이기" description="아래 미리보기에만 적용됩니다.">
        <Toggle id={`${id}-reduce`} checked={reduce} onChange={(event) => setReduce(event.target.checked)} />
      </SettingRow>

      <div
        className="appearance-preview"
        data-nw-mode={mode}
        data-nw-theme={styles ? style : undefined}
        data-nw-brand={styles && brand ? brand : undefined}
        data-nw-motion={reduce ? 'reduced' : undefined}
        style={previewStyle}
        aria-label="미리보기"
        role="group"
      >
        {/* 설정이 바뀔 때마다 다시 그려 전환을 보여 준다 */}
        <div key={summary} className="appearance-preview-body">
          <div className="appearance-preview-head">
            <Avatar size="sm" initials="하윤" color="primary" />
            <div className="appearance-preview-title">
              <strong>이하윤</strong>
              <span>디자인 리뷰 · 오후 3:00</span>
            </div>
            <Badge size="sm" variant="soft" color="info">
              진행 중
            </Badge>
          </div>
          <p className="appearance-preview-text">새 대시보드 시안을 공유했습니다. 회의 전에 한 번 확인해 주세요.</p>
          <Progress value={68} aria-label="리뷰 진행률" />
          <div className="appearance-preview-actions">
            <Button size="sm" color="primary">
              시안 열기
            </Button>
            <Button size="sm" variant="ghost">
              나중에
            </Button>
          </div>
        </div>
      </div>

      <div className="module-row">
        <span className="module-small" role="status">
          {summary}
        </span>
        <Button
          size="xs"
          variant="ghost"
          disabled={!changed}
          onClick={() => {
            setTheme(DEFAULTS.theme);
            setFontSize(DEFAULTS.fontSize);
            setDensity(DEFAULTS.density);
            setReduce(DEFAULTS.reduce);
            setStyle(DEFAULTS.style);
            setBrand(DEFAULTS.brand);
          }}
        >
          기본값으로
        </Button>
      </div>
    </div>
  );
}
