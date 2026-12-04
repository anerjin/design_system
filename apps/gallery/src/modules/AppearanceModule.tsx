import './appearance.css';
import { useEffect, useId, useState, type CSSProperties } from 'react';
import { Avatar, Badge, Button, Icon, Progress, Radio, RadioGroup, Range, Toggle, type IconName } from '@neowave/core';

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

const DEFAULTS = { theme: 'system' as ThemeChoice, fontSize: 14, density: 'comfortable' as Density, reduce: false };

const themeAttr = (dark: boolean) => (dark ? 'neowave-dark' : 'neowave-light');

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

export function AppearanceModule() {
  const id = useId();
  const [theme, setTheme] = useState<ThemeChoice>(DEFAULTS.theme);
  const [fontSize, setFontSize] = useState(DEFAULTS.fontSize);
  const [density, setDensity] = useState<Density>(DEFAULTS.density);
  const [reduce, setReduce] = useState(DEFAULTS.reduce);
  const prefersDark = usePrefersDark();
  const dark = theme === 'dark' || (theme === 'system' && prefersDark);
  const changed =
    theme !== DEFAULTS.theme || fontSize !== DEFAULTS.fontSize || density !== DEFAULTS.density || reduce !== DEFAULTS.reduce;

  // 미리보기 안에서만 바뀐다 — 갤러리 전체 테마·모션은 그대로 둔다
  const previewStyle = {
    '--appearance-fs': `${fontSize}px`,
    '--appearance-gap': DENSITY[density].gap,
    '--appearance-pad': DENSITY[density].pad,
    ...(reduce && {
      '--nw-motion': 0,
      '--nw-spring-press': 'var(--nw-duration-fast) var(--nw-ease-out)',
      '--nw-spring-pop': 'var(--nw-duration-fast) var(--nw-ease-out)',
      '--nw-spring-bounce': 'var(--nw-duration-fast) var(--nw-ease-out)',
      '--nw-scale-press': 1,
      '--nw-scale-menu': 1,
      '--nw-scale-popover': 1,
      '--nw-scale-tooltip': 1,
      '--nw-blur-sm': '0px',
      '--nw-blur-md': '0px',
      '--nw-stagger': '0ms',
    }),
  } as CSSProperties;

  const summary = `${THEMES.find((t) => t.value === theme)?.label}${theme === 'system' ? `(${dark ? '다크' : '라이트'})` : ''} · 글자 ${fontSize}px · 밀도 ${DENSITY[density].label}${reduce ? ' · 애니메이션 줄임' : ''}`;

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
                <span key={String(isDark)} className="appearance-swatch-half" data-theme={themeAttr(isDark)}>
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

      <Toggle
        label="애니메이션 줄이기 (미리보기에만 적용)"
        checked={reduce}
        onChange={(event) => setReduce(event.target.checked)}
      />

      <div className="appearance-preview" data-theme={themeAttr(dark)} style={previewStyle} aria-label="미리보기" role="group">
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
          }}
        >
          기본값으로
        </Button>
      </div>
    </div>
  );
}
